import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, lstat, realpath } from 'node:fs/promises';
import { resolve } from 'node:path';
import ts from 'typescript';
import * as css from 'css-tree';

export const CHEMINS = {
  dessin: 'source/client/src/beta/ChateauPapier.tsx',
  style: 'source/client/src/beta/chateau-papier.css',
  catalogue: 'source/docs/medias/production-20261112.json',
};
const MAX_SOURCE = 1024 * 1024;
export const shaGit = octets => createHash('sha1').update('blob ' + octets.length + '\0').update(octets).digest('hex');
export const estRevision = s => typeof s === 'string' && /^[0-9a-f]{40}$/.test(s);
const ident = /^[A-Za-z][A-Za-z0-9_-]{0,79}$/;
function racineDessin(texte) {
  const fichier = ts.createSourceFile('ChateauPapier.tsx', texte, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const fonctions = fichier.statements.filter(n => ts.isFunctionDeclaration(n) && n.name?.text === 'ChateauPapier');
  if (fichier.parseDiagnostics.length || fonctions.length !== 1 || !fonctions[0].body) return null;
  const racines = [];
  function visiter(n) {
    if (ts.isFunctionLike(n)) return;
    if (ts.isReturnStatement(n)) {
      let e = n.expression;
      while (e && ts.isParenthesizedExpression(e)) e = e.expression;
      const el = e && (ts.isJsxElement(e) ? e.openingElement : ts.isJsxSelfClosingElement(e) ? e : null);
      const attribut = el?.attributes.properties.find(a => ts.isJsxAttribute(a) && a.name.getText(fichier) === 'className');
      if (!el || !/^[a-z]/.test(el.tagName.getText(fichier)) || el.attributes.properties.some(ts.isJsxSpreadAttribute) ||
          !attribut?.initializer || !ts.isStringLiteral(attribut.initializer)) racines.push(null);
      else racines.push(ident.test(attribut.initializer.text) ? attribut.initializer.text : null);
      return;
    }
    ts.forEachChild(n, visiter);
  }
  visiter(fonctions[0].body);
  return racines.length && racines.every(r => r === racines[0]) ? racines[0] : null;
}
function ciblesStyle(texte) {
  const cibles = new Set();
  let incomplet = false;
  const feuille = css.parse(texte, { onParseError() { incomplet = true; } });
  css.walk(feuille, { visit: 'Rule', enter(regle) {
    if (regle.prelude?.type !== 'SelectorList') return;
    for (const sel of regle.prelude.children) {
      // Seule une classe directe du sujet final compte. Une classe d’ancêtre
      // ou l’argument de :not() ne suffit pas à raccorder les deux œuvres.
      const sujet = [];
      for (const mot of sel.children) {
        if (mot.type === 'Combinator') sujet.length = 0;
        if (mot.type === 'ClassSelector' && ident.test(mot.name)) sujet.push(mot.name);
      }
      for (const nom of sujet) cibles.add(nom);
    }
  } });
  return { cibles: [...cibles].sort(), incomplet };
}
export function lireEdition(origine, dessin, style, catalogue = null) {
  function fragment(octets, chemin, facts) {
    if (octets.length > MAX_SOURCE) throw Error('Fragment trop grand.');
    return { chemin, blob: shaGit(octets), ...facts(octets.toString('utf8')) };
  }
  const edition = { v: 1, type: 'edition', origine,
    dessin: fragment(dessin, CHEMINS.dessin, t => ({ racine: racineDessin(t) })),
    style: fragment(style, CHEMINS.style, ciblesStyle),
    catalogue: null,
  };
  if (catalogue) {
    edition.catalogue = fragment(catalogue, CHEMINS.catalogue, t => {
      const doc = JSON.parse(t);
      if (doc.schema_version !== 1 || !Array.isArray(doc.existing) || !Array.isArray(doc.queue)) throw Error('Inventaire média non reconnu.');
      return { inventoriees: doc.existing.length, suivi: doc.queue.length };
    });
  }
  return edition;
}
function git(depot, args) {
  return execFileSync('git', ['-C', depot, ...args], { maxBuffer: MAX_SOURCE + 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}
export function lireGit(depot, revision) {
  if (!estRevision(revision) || git(depot, ['cat-file', '-t', revision]).toString().trim() !== 'commit')
    throw Error('Un commit Git complet est nécessaire.');
  const chemins = Object.values(CHEMINS);
  const presents = git(depot, ['ls-tree', '-r', '-z', '--full-tree', revision, '--', ...chemins]).toString().split('\0').filter(Boolean);
  function extraire(chemin, requis) {
    const entree = presents.find(s => s.split('\t')[1] === chemin);
    if (!entree && !requis) return null;
    const m = /^100(?:644|755) blob ([a-f0-9]{40})\t/.exec(entree || '');
    if (!m) throw Error('Source ordinaire indisponible dans cette révision.');
    const octets = git(depot, ['cat-file', 'blob', m[1]]);
    if (shaGit(octets) !== m[1]) throw Error('Objet Git incohérent.');
    return octets;
  }
  return [extraire(CHEMINS.dessin, true), extraire(CHEMINS.style, true), extraire(CHEMINS.catalogue, false)];
}
export async function lireBrouillon(depot) {
  const base = (await realpath(depot));
  async function lire(chemin) {
    const p = resolve(base, chemin);
    if ((await realpath(p)) !== p) throw Error('Lien symbolique exclu de la capture.');
    const st = await lstat(p);
    if (!st.isFile() || st.size > MAX_SOURCE) throw Error('Fragment local illisible ou trop grand.');
    return readFile(p);
  }
  const revision = git(base, ['rev-parse', '--verify', 'HEAD^{commit}']).toString().trim();
  const instantane = () => Promise.all([lire(CHEMINS.dessin),lire(CHEMINS.style)]);
  const [dessin,style] = await instantane();
  const [finDessin,finStyle] = await instantane();
  if (!dessin.equals(finDessin) || !style.equals(finStyle) ||
      revision !== git(base, ['rev-parse','--verify','HEAD^{commit}']).toString().trim()) {
    throw Error('Le brouillon a changé pendant la capture. Relancer après la sauvegarde.');
  }
  return { origine: { mode: 'brouillon', revision }, octets: [dessin, style, null] };
}
