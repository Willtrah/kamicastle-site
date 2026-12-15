#!/usr/bin/env node
/**
 * Banc de mesure mobile AVANT / APRÈS sous Chromium headless (390×844, émulation CPU ×4).
 * Mesure des chiffres RÉELS (taille modèle, octets HTTP transférés, temps chargement,
 * temps de premier mot TTFT, mémoire JS Heap & RSS navigateur, 0 requête externe,
 * question unique, anti-double-envoi, voix coupée en muet, persistance session entre visites).
 *
 * NOTE D'HONNÊTETÉ : exécuté en émulation Chromium mobile (390×844, CPU ×4) sur la VM Linux,
 * pas sur un téléphone physique Redmi Note 11.
 *
 * Commande canonique (cwd = `source/`) :
 *   node distillation/mesurer_mobile.mjs
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(SOURCE_DIR, 'dist');
const MODEL_DIR = path.join(SOURCE_DIR, 'client', 'public', 'modeles', 'dark-kami-q4f16');
const WASM_DIR = path.join(SOURCE_DIR, 'client', 'public', 'ort-wasm');
const OUT_FILE = path.join(__dirname, 'out', 'mesures_mobile_avant_apres.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream',
  '.onnx_data': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
};

function mimePour(fichier) {
  if (fichier.endsWith('.onnx_data')) return 'application/octet-stream';
  return MIME[path.extname(fichier).toLowerCase()] ?? 'application/octet-stream';
}

function lireRssArbreMiB(tag) {
  try {
    const raw = execSync('ps -eo pid,ppid,rss,args --no-headers', { encoding: 'utf8' });
    const procs = [];
    let rootPid = null;
    for (const line of raw.split('\n')) {
      const m = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.+)$/);
      if (!m) continue;
      const pid = Number(m[1]);
      const ppid = Number(m[2]);
      const rssKiB = Number(m[3]);
      const args = m[4];
      procs.push({ pid, ppid, rssKiB, args });
      if (rootPid === null && args.includes(tag)) {
        rootPid = pid;
      }
    }
    if (rootPid === null) return null;
    const tree = new Set([rootPid]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const p of procs) {
        if (tree.has(p.ppid) && !tree.has(p.pid)) {
          tree.add(p.pid);
          changed = true;
        }
      }
    }
    let totalKiB = 0;
    let rendererMaxKiB = 0;
    for (const p of procs) {
      if (!tree.has(p.pid)) continue;
      totalKiB += p.rssKiB;
      if (p.args.includes('--type=renderer') && p.rssKiB > rendererMaxKiB) {
        rendererMaxKiB = p.rssKiB;
      }
    }
    return {
      totalMiB: Number((totalKiB / 1024).toFixed(2)),
      rendererMaxMiB: Number((rendererMaxKiB / 1024).toFixed(2)),
    };
  } catch {
    return null;
  }
}

function demarrerServeurLocal({ servirModele }) {
  const stats = {
    requetes: [],
    octetsModele: 0,
    octetsWasm: 0,
    fichiersModeleServis: new Set(),
  };

  const server = http.createServer((req, res) => {
    const urlObj = new URL(req.url ?? '/', 'http://127.0.0.1');
    const relPath = decodeURIComponent(urlObj.pathname).replace(/^\/+/, '');

    let filePath = null;
    if (relPath.startsWith('modeles/dark-kami-q4f16/')) {
      if (!servirModele) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'absent_en_mode_avant' }));
        return;
      }
      const sub = relPath.slice('modeles/dark-kami-q4f16/'.length);
      const cand = path.resolve(MODEL_DIR, sub);
      if (cand.startsWith(MODEL_DIR) && fs.existsSync(cand) && fs.statSync(cand).isFile()) {
        filePath = cand;
      }
    } else if (relPath.startsWith('ort-wasm/')) {
      if (!servirModele) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('not found');
        return;
      }
      const sub = relPath.slice('ort-wasm/'.length);
      const cand = path.resolve(WASM_DIR, sub);
      if (cand.startsWith(WASM_DIR) && fs.existsSync(cand) && fs.statSync(cand).isFile()) {
        filePath = cand;
      }
    } else {
      const target = relPath === '' ? 'index.html' : relPath;
      const cand = path.resolve(DIST_DIR, target);
      if (cand.startsWith(DIST_DIR) && fs.existsSync(cand) && fs.statSync(cand).isFile()) {
        filePath = cand;
      }
    }

    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const st = fs.statSync(filePath);
    res.writeHead(200, {
      'Content-Type': mimePour(filePath),
      'Content-Length': st.size,
      'Cache-Control': 'no-store',
    });

    stats.requetes.push({ method: req.method, path: '/' + relPath, status: 200, bytes: req.method === 'HEAD' ? 0 : st.size });
    if (req.method !== 'HEAD') {
      if (relPath.startsWith('modeles/dark-kami-q4f16/')) {
        stats.octetsModele += st.size;
        stats.fichiersModeleServis.add(relPath.slice('modeles/dark-kami-q4f16/'.length));
      } else if (relPath.startsWith('ort-wasm/')) {
        stats.octetsWasm += st.size;
      }
    }

    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        url: `http://127.0.0.1:${addr.port}/`,
        stats,
        fermer: () => new Promise(r => server.close(r)),
      });
    });
  });
}

async function entrerDansDarkKami(page) {
  // 1) Ouvrir le Nexus (raccourci direct ou tiroir mobile « Ambiance »)
  const btnNexusDirect = page.locator('button.rd-nexus[data-ambiance="nexus"]').first();
  if (await btnNexusDirect.isVisible().catch(() => false)) {
    await btnNexusDirect.click();
  } else {
    const btnAmbiance = page.locator('button.ambiance-declencheur').first();
    await btnAmbiance.waitFor({ state: 'visible', timeout: 15000 });
    await btnAmbiance.click();
    const apercuNexus = page.locator('.pd-apercu[data-ambiance="nexus"]').first();
    await apercuNexus.waitFor({ state: 'visible', timeout: 15000 });
    await apercuNexus.click();
    const btnEntrer = page.locator('li.pd-dim.est-ouvert button.pd-entrer').first();
    await btnEntrer.waitFor({ state: 'visible', timeout: 15000 });
    await btnEntrer.click();
  }
  // 2) Une fois dans le Nexus, ouvrir Dark Kami (`button.pc-dark`) sans survol
  const btnDark = page.locator('button.pc-dark').first();
  await btnDark.waitFor({ state: 'visible', timeout: 25000 });
  await btnDark.click();
  await page.locator('#dk-input').waitFor({ state: 'visible', timeout: 25000 });
}

async function ouvrirDarkKamiMobile(page, url) {
  await page.addInitScript(() => {
    // Château muet dès l'ouverture pour vérifier le respect strict de la préférence muet
    localStorage.setItem('kami-sound-v1', 'off');
    window.__speakCalls = 0;
    const origSpeak = window.speechSynthesis?.speak?.bind(window.speechSynthesis);
    if (window.speechSynthesis) {
      window.speechSynthesis.speak = (...args) => {
        window.__speakCalls += 1;
        return origSpeak?.(...args);
      };
    }
  });

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await entrerDansDarkKami(page);
}

async function mesurerScenario({ nom, servirModele }) {
  const srv = await demarrerServeurLocal({ servirModele });
  const benchTag = `--kami-bench-tag=${nom}-${Date.now()}`;
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-precise-memory-info', benchTag],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const requetesExternes = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2.75,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();

    // Émulation CPU faible (×4) via CDP
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', err => pageErrors.push(String(err)));
    page.on('request', req => {
      const u = req.url();
      if (/^https?:\/\//i.test(u) && !u.startsWith('http://127.0.0.1:')) {
        requetesExternes.push(u);
      }
    });

    await ouvrirDarkKamiMobile(page, srv.url);

    const heapAvant = await page.evaluate(() => {
      const m = performance.memory;
      return m ? Number((m.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null;
    });
    const rssAvant = lireRssArbreMiB(benchTag);
    let rssPicTotal = rssAvant?.totalMiB ?? 0;
    let rssPicRenderer = rssAvant?.rendererMaxMiB ?? 0;
    const rssTimer = setInterval(() => {
      const snap = lireRssArbreMiB(benchTag);
      if (snap) {
        if (snap.totalMiB > rssPicTotal) rssPicTotal = snap.totalMiB;
        if (snap.rendererMaxMiB > rssPicRenderer) rssPicRenderer = snap.rendererMaxMiB;
      }
    }, 1000);

    const question = 'Yo Dark Kami, tu veilles ce soir ?';
    const input = page.locator('#dk-input');
    const submitBtn = page.locator('.dk-form button[type="submit"]');

    await input.fill(question);
    const t0 = Date.now();
    await submitBtn.click();
    // Tente un double-envoi immédiat pour vérifier la garde anti-double-envoi
    await page.locator('.dk-form').evaluate(f => f.requestSubmit?.()).catch(() => {});

    // Attend la fin de la bulle en cours (jusqu'à 240s pour chargement + inférence WASM sous CPU ×4)
    try {
      await page.waitForFunction(
        () => {
          const pending = document.querySelector('.dk-bulle.is-pending');
          const replies = document.querySelectorAll('.dk-bulle--dark[data-source-moteur="onnx-local"], .dk-bulle--dark[data-source-moteur="repli-deterministe"]');
          return !pending && replies.length >= 1;
        },
        null,
        { timeout: 240000 },
      );
    } finally {
      clearInterval(rssTimer);
    }
    const dureeTotaleUiMs = Date.now() - t0;

    const etatUi = await page.evaluate(q => {
      const bandeau = document.querySelector('.dk-statut-moteur');
      const questions = Array.from(document.querySelectorAll('.dk-bulle--toi p')).filter(el => el.textContent?.trim() === q);
      const reponses = Array.from(document.querySelectorAll('.dk-bulle--dark')).map(li => ({
        source: li.getAttribute('data-source-moteur'),
        texte: li.querySelector('p')?.textContent?.trim() ?? '',
      }));
      const pose = document.querySelector('.dk-visage-svg')?.getAttribute('data-pose') ?? null;
      const m = performance.memory;
      return {
        statutMoteur: bandeau?.getAttribute('data-moteur-dark') ?? null,
        modeleCharge: bandeau?.getAttribute('data-modele-charge') ?? null,
        texteBandeau: bandeau?.textContent?.trim() ?? '',
        nbQuestionsIdentiques: questions.length,
        derniereReponse: reponses[reponses.length - 1] ?? null,
        pose,
        speakCalls: window.__speakCalls ?? 0,
        heapApresMiB: m ? Number((m.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
        sessionStockee: localStorage.getItem('kami-dark-session-v1'),
      };
    }, question);

    const rssApres = lireRssArbreMiB(benchTag);
    if (rssApres) {
      if (rssApres.totalMiB > rssPicTotal) rssPicTotal = rssApres.totalMiB;
      if (rssApres.rendererMaxMiB > rssPicRenderer) rssPicRenderer = rssApres.rendererMaxMiB;
    }

    // Extraire temps de 1er mot (TTFT) si mentionné dans le bandeau ONNX
    const matchTtft = etatUi.texteBandeau.match(/1er mot (\d+)\s*ms/i);
    const ttftMs = matchTtft ? Number.parseInt(matchTtft[1], 10) : dureeTotaleUiMs;

    // Test de persistance session entre visites : rechargement complet de la page puis réouverture de Dark Kami
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await entrerDansDarkKami(page);

    const sessionRelue = await page.evaluate(q => {
      const bulles = Array.from(document.querySelectorAll('.dk-bulle--toi p')).map(p => p.textContent?.trim());
      return bulles.includes(q);
    }, question);

    return {
      scenario: nom,
      environnement: 'Chromium headless 390x844 (deviceScaleFactor=2.75, touch, CPU throttle x4 — émulation, pas téléphone physique)',
      servir_modele_local: servirModele,
      octets_modele_transferes: srv.stats.octetsModele,
      mib_modele_transferes: Number((srv.stats.octetsModele / (1024 * 1024)).toFixed(2)),
      octets_wasm_transferes: srv.stats.octetsWasm,
      mib_wasm_transferes: Number((srv.stats.octetsWasm / (1024 * 1024)).toFixed(2)),
      fichiers_modele_servis: Array.from(srv.stats.fichiersModeleServis).sort(),
      requetes_externes_hors_localhost: requetesExternes,
      duree_totale_premier_message_ms: dureeTotaleUiMs,
      temps_premier_mot_ms: ttftMs,
      statut_moteur: etatUi.statutMoteur,
      modele_charge: etatUi.modeleCharge === 'oui',
      bandeau_moteur_visible: etatUi.texteBandeau,
      question_presente_une_seule_fois: etatUi.nbQuestionsIdentiques === 1,
      nb_occurrences_question: etatUi.nbQuestionsIdentiques,
      voix_muette_respectee: etatUi.speakCalls === 0,
      session_relue_entre_visites: sessionRelue,
      pose_dark: etatUi.pose,
      derniere_reponse: etatUi.derniereReponse,
      memoire_js_heap_avant_mib: heapAvant,
      memoire_js_heap_apres_mib: etatUi.heapApresMiB,
      memoire_chromium_rss_arbre_avant_mib: rssAvant?.totalMiB ?? null,
      memoire_chromium_rss_renderer_avant_mib: rssAvant?.rendererMaxMiB ?? null,
      memoire_chromium_rss_arbre_pic_mib: rssPicTotal || null,
      memoire_chromium_rss_renderer_pic_mib: rssPicRenderer || null,
      memoire_chromium_rss_arbre_apres_mib: rssApres?.totalMiB ?? null,
      memoire_chromium_rss_renderer_apres_mib: rssApres?.rendererMaxMiB ?? null,
      console_errors: consoleErrors,
      page_errors: pageErrors,
    };
  } finally {
    await browser.close();
    await srv.fermer();
  }
}

async function main() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('source/dist/index.html manquant : exécutez `npm run build` avant mesurer_mobile.mjs');
  }
  const manifestPath = path.join(MODEL_DIR, 'manifest.json');
  const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : null;

  const avant = await mesurerScenario({ nom: 'avant_sans_modele_onnx', servirModele: false });
  let apres = null;
  if (manifest && fs.existsSync(path.join(MODEL_DIR, 'onnx', 'model_q4f16.onnx')) && fs.existsSync(path.join(MODEL_DIR, 'onnx', 'model_q4f16.onnx_data'))) {
    apres = await mesurerScenario({ nom: 'apres_modele_onnx_q4f16_local', servirModele: true });
  } else {
    apres = {
      scenario: 'apres_modele_onnx_q4f16_local',
      bloque: true,
      raison: 'client/public/modeles/dark-kami-q4f16/onnx/model_q4f16.onnx(.onnx_data) absent',
    };
  }

  const resultat = {
    mesure_le: new Date().toISOString(),
    avertissement_honnetete:
      'Mesures exécutées sur Chromium headless émulé mobile (390x844, CPU x4) sur VM Linux ; aucun téléphone physique Redmi Note 11 n’est connecté dans cet environnement.',
    manifest_modele: manifest
      ? {
          base_model: manifest.base_model,
          training_mode: manifest.training_mode,
          dtype: manifest.dtype,
          noyau_sha256: manifest.noyau_sha256,
          onnx_bytes: manifest.onnx_bytes,
          external_data_bytes: manifest.external_data_bytes,
          total_bytes: manifest.total_bytes,
          total_mib: manifest.total_mib,
        }
      : null,
    avant,
    apres,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(resultat, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(resultat, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
