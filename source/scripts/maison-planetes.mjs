// Passerelle limitée à deux personnages, sur la boucle locale exclusivement.
// Ne sert ni les PHP, ni les données de veille, ni l'API native d'Ollama.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { demande } from './modele-planetes.mjs';

export const adresse = '127.0.0.1:4147';
const origine = 'http://' + adresse;
const ollama = 'http://127.0.0.1:11462/api/';
// Seuls les deux modèles vérifiés sont sélectionnables, au démarrage du PC.
export const model = process.env.KAMI_RAPIDE === '1' ? 'gemma4:e2b' : 'gemma4:e4b';
const dist = resolve(import.meta.dirname, '../dist');
const mime = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  mjs: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  wasm: 'application/wasm',
  onnx: 'application/octet-stream',
  webp: 'image/webp',
  png: 'image/png',
  svg: 'image/svg+xml',
  jpg: 'image/jpeg',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  webm: 'video/webm',
};

export function valide(d) {
  return (
    d &&
    ['dark', 'kami'].includes(d.planete) &&
    typeof d.sobre === 'boolean' &&
    Array.isArray(d.tours) &&
    d.tours.length % 2 === 1 &&
    d.tours.length <= 11 &&
    d.tours.every(
      (m, i) =>
        m &&
        Object.keys(m).length === 2 &&
        m.role === (i % 2 ? 'assistant' : 'user') &&
        typeof m.content === 'string' &&
        m.content.trim() &&
        m.content.length <= (i % 2 ? 360 : 1200),
    ) &&
    d.tours.reduce((n, m) => n + m.content.length, 0) <= 2450
  );
}

async function inference(d, signal) {
  const res = await fetch(ollama + 'chat', {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(demande(model, d)),
    signal,
  });
  if (!res.ok) throw Error('Modèle indisponible');
  const r = await res.json();
  if (!r.done || r.done_reason !== 'stop' || typeof r.message?.content !== 'string')
    throw Error('Réponse incomplète');
  return r.message.content;
}

export function serveur(repondre = inference) {
  let occupe = false;
  return createServer({ requestTimeout: 12000, headersTimeout: 10000 }, async (req, res) => {
    const fin = (code, body = '', type = 'text/plain') => {
      if (!res.destroyed) {
        res.writeHead(code, { 'Content-Type': type });
        res.end(body);
      }
    };
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const page = req.headers.origin;
    if (req.headers.host !== adresse || (page && page !== origine && page !== 'https://kamicastle.art'))
      return fin(403);
    const chemin = req.url;
    if (chemin !== '/dialogue') {
      if (req.method !== 'GET' || (page && page !== origine)) return fin(403);
      const fichier = chemin === '/' ? 'index.html' : chemin.slice(1);
      const type = mime[fichier.split('.').at(-1)];
      if (
        !type ||
        fichier.includes('..') ||
        !/^(?:index\.html|favicon\.svg|(?:assets|audio|media|modeles)\/[a-zA-Z0-9._/-]+)$/.test(fichier)
      )
        return fin(404);
      try {
        return fin(200, await readFile(resolve(dist, fichier)), type);
      } catch {
        return fin(404);
      }
    }
    if (!page) return fin(403);
    res.setHeader('Access-Control-Allow-Origin', page);
    res.setHeader('Vary', 'Origin');
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'POST');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
      return fin(204);
    }
    if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') return fin(415);
    if (!req.headers['content-length'] || Number(req.headers['content-length']) > 16000) return fin(413);
    let d;
    try {
      const data = [];
      for await (const b of req) data.push(b);
      d = JSON.parse(Buffer.concat(data).toString('utf8'));
    } catch {
      return fin(400);
    }
    if (d?.etat === true) {
      try {
        const r = await fetch(ollama + 'tags', { signal: AbortSignal.timeout(2000), redirect: 'error' });
        if (r.ok && (await r.json()).models.some((m) => m.name === model))
          return fin(200, JSON.stringify({ model }), 'application/json');
      } catch {}
      return fin(503);
    }
    if (!valide(d)) return fin(400);
    if (occupe) return fin(429);
    occupe = true;
    const arret = new AbortController();
    res.once('close', () => arret.abort());
    try {
      const texte = await repondre(d, AbortSignal.any([arret.signal, AbortSignal.timeout(105000)]));
      return fin(200, JSON.stringify({ texte }), 'application/json');
    } catch {
      return fin(503);
    } finally {
      occupe = false;
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  serveur().listen(4147, '127.0.0.1', () => console.log(origine + '/#dark-kami', origine + '/#kami'));
}
