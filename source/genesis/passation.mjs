import { estId, identifiant, canonique } from './coffre.mjs';
import { signatureValide } from './signatures.mjs';
import { eprouver } from './contrat.mjs';
import { CHEMINS, estRevision } from './lire-sources.mjs';

const cles = (o, attendues) => o && typeof o === 'object' && !Array.isArray(o) &&
  Object.keys(o).sort().join('|') === [...attendues].sort().join('|');
const liste = a => Array.isArray(a) && a.length <= 128 && a.every(estId) && new Set(a).size === a.length;
const classe = s => typeof s === 'string' && /^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(s);
const nombre = n => Number.isSafeInteger(n) && n >= 0 && n <= 1_000_000;
const fragment = (f,role,extras) => cles(f,['blob','chemin',...extras]) && estRevision(f.blob) && f.chemin === CHEMINS[role];
const ordre = a => a.every((v,i) => i === 0 || a[i-1] < v);

function parents(d) {
  if (d.type === 'attestation') return [d.objet];
  if (d.type === 'edition') return [];
  if (d.type === 'proposition') return [d.base];
  if (d.type === 'filiation-declaree') return [d.de,d.vers];
  if (d.type === 'epreuve') return [d.dessin,d.style];
  if (d.type === 'collection') return [...d.essais,...d.autresEssais,...(d.media ? [d.media] : [])];
  throw Error('Type d’objet inconnu.');
}
function verifierDoc(d, lus) {
  const ed = id => lus.get(id)?.type === 'edition';
  if (d.v !== 1) return false;
  switch (d.type) {
    case 'edition': {
      const f=d.dessin, s=d.style, m=d.catalogue;
      return cles(d,['v','type','origine','dessin','style','catalogue']) &&
        cles(d.origine,['mode','revision']) && ['brouillon','git'].includes(d.origine.mode) && estRevision(d.origine.revision) &&
        fragment(f,'dessin',['racine']) && (f.racine === null || classe(f.racine)) &&
        fragment(s,'style',['cibles','incomplet']) && typeof s.incomplet === 'boolean' &&
        Array.isArray(s.cibles) && s.cibles.length <= 2048 && s.cibles.every(classe) && ordre(s.cibles) &&
        (m === null || fragment(m,'catalogue',['inventoriees','suivi']) && nombre(m.inventoriees) && nombre(m.suivi));
    }
    case 'attestation':
      return cles(d,['v','type','objet','publique','signature']) && lus.has(d.objet) && signatureValide(d);
    case 'proposition':
      return cles(d,['v','type','base','role','intention']) && ed(d.base) && ['dessin','style','catalogue'].includes(d.role) && ['adapter','enrichir','remplacer'].includes(d.intention);
    case 'filiation-declaree':
      return cles(d,['v','type','de','vers']) && ed(d.de) && ed(d.vers) && d.de !== d.vers;
    case 'epreuve':
      return cles(d,['v','type','dessin','style','contrat','verdict']) && d.contrat === 'ancrage-css/1' &&
        ed(d.dessin) && ed(d.style) && canonique(d.verdict) === canonique(eprouver(lus.get(d.dessin).dessin,lus.get(d.style).style));
    case 'collection': {
      if (!cles(d,['v','type','essais','autresEssais','media']) || !liste(d.essais) || !d.essais.length || d.essais.length > 8 ||
          !ordre(d.essais) || !liste(d.autresEssais) || !ordre(d.autresEssais) || !(d.media === null || ed(d.media) && lus.get(d.media).catalogue)) return false;
      const choisis=d.essais.map(id=>lus.get(id));
      if (!choisis.every(e=>e?.type==='epreuve' && e.verdict.etat==='raccorde')) return false;
      const attendus = new Set(choisis.flatMap(g=>choisis.map(s=>g.dessin+' '+s.style)));
      const tous=[...d.essais,...d.autresEssais];
      return tous.length === attendus.size && tous.every(id=>{
        const e=lus.get(id); return e?.type==='epreuve' && attendus.delete(e.dessin+' '+e.style);
      });
    }
    default: return false;
  }
}
export async function exporter(c, racines) {
  if (!liste(racines) || !racines.length) throw Error('Choisir au moins un objet à transmettre.');
  const docs = new Map();
  async function ajouter(id) {
    if (docs.has(id)) return;
    if (docs.size >= 256) throw Error('La passation dépasse 256 objets.');
    const objet = await c.lire(id); docs.set(id,objet);
    for (const p of parents(objet)) await ajouter(p);
  }
  for (const id of racines) await ajouter(id);
  return { format:'kami-genesis/1', racines:[...racines].sort(), objets:Object.fromEntries([...docs].sort(([a],[b])=>a<b?-1:1)) };
}
export async function importer(c, paquet) {
  if (!cles(paquet,['format','racines','objets']) || paquet.format !== 'kami-genesis/1' ||
      !liste(paquet.racines) || !paquet.racines.length || !paquet.objets || typeof paquet.objets !== 'object' ||
      Array.isArray(paquet.objets) || Object.keys(paquet.objets).length > 256) throw Error('Paquet hors format.');
  const valides = new Map(), ouverts = new Set();
  function visiter(id) {
    if (valides.has(id)) return;
    const d=paquet.objets[id];
    if (!estId(id) || !Object.hasOwn(paquet.objets,id) || !d || identifiant(d)!==id || ouverts.has(id)) throw Error('Objet manquant, altéré ou cyclique.');
    ouverts.add(id);
    for(const p of parents(d)) visiter(p);
    if (!verifierDoc(d,valides)) throw Error('Preuve ou relation de provenance invalide.');
    ouverts.delete(id); valides.set(id,d);
  }
  for(const id of paquet.racines) visiter(id);
  if (valides.size!==Object.keys(paquet.objets).length) throw Error('Présence d’objets sans lien avec la passation.');
  // Toutes les validations précèdent la première écriture. Un échec disque peut être repris à l’identique.
  for(const doc of valides.values()) await c.mettre(doc);
  return {racines:paquet.racines, objets:valides.size};
}
