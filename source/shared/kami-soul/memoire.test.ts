import { expect, it } from 'vitest';
import { CONSERVATION_KAMI, creerDepotMemoireKami, creerStockageSessionKami, UNIVERS_KAMI, type DemandeMemoireKami, type FaitMemoireKami, type PreuveMemoireKami, type ResultatMemoireKami, type StockageMemoireKami } from './memoire';
import { creerStockageAppareilKami } from '../../client/src/utils/memoire-kami';

const style: FaitMemoireKami = { categorie: 'preference', cle: 'style-dialogue', valeur: 'concis' };
const ville: FaitMemoireKami = { categorie: 'professionnel', cle: 'ville-recherche', valeur: 'Paris' };
const demande: DemandeMemoireKami = { fait: style, sourceId: 'message-1', confirmationId: 'confirmation-1', extrait: 'réponses courtes' };
function valeur<T>(r: ResultatMemoireKami<T>) { if (!r.ok) throw new Error(r.erreur); return r.valeur; }
function recette(stockage: StockageMemoireKami = creerStockageSessionKami()) {
  let date = 1000;
  const preuves = new Map<string, PreuveMemoireKami>([
    ['message-1', { type: 'message', id: 'message-1', profil: 'profil-a', auteur: 'utilisateur', texte: 'Je préfère des réponses courtes.', observeLe: 800 }],
    ['confirmation-1', { type: 'confirmation', id: 'confirmation-1', profil: 'profil-a', sourceId: 'message-1', fait: style, confirmeLe: 900 }],
  ]);
  const depot = (profil = 'profil-a') => creerDepotMemoireKami({ profil, stockage, preuve: id => preuves.get(id), maintenant: () => date });
  return { preuves, depot, avancer: (t: number) => { date = t; } };
}
function appareil() {
  const textes = new Map<string, string>();
  const stockage = { getItem: (cle: string) => textes.get(cle) ?? null, setItem: (cle: string, v: string) => { textes.set(cle, v); } };
  let queue: Promise<unknown> = Promise.resolve();
  const verrous = { request<T>(_cle: string, operation: () => T | Promise<T>) {
    const r = queue.then(operation); queue = r.catch(() => {}); return r;
  } };
  return { textes, stockage, verrous, adaptateur: creerStockageAppareilKami(stockage, verrous) };
}

it('commence vide, sépare les profils et ne crée aucun souvenir depuis l’identité ou l’univers', async () => {
  const r = recette();
  expect(valeur(await r.depot().lire()).souvenirs).toEqual([]);
  expect(UNIVERS_KAMI).toEqual([]);
  const confirme = await r.depot().confirmer(demande, 0);
  expect(confirme.ok && confirme.portee).toBe('session');
  expect(valeur(confirme).souvenirs[0]?.source).toEqual({ type: 'message', id: 'message-1', extrait: 'réponses courtes', observeLe: 800 });
  expect(valeur(await r.depot('profil-b').lire()).souvenirs).toEqual([]);
});

it.each(['absente', 'kami', 'autre-profil', 'extrait-invente', 'future'] as const)('refuse une source %s', async erreur => {
  const r = recette();
  const preuve = r.preuves.get('message-1')!;
  if (erreur === 'absente') r.preuves.delete('message-1');
  else if (preuve.type === 'message') {
    if (erreur === 'kami') preuve.auteur = 'kami';
    if (erreur === 'autre-profil') preuve.profil = 'profil-b';
    if (erreur === 'future') preuve.observeLe = 2000;
  }
  expect(await r.depot().confirmer({ ...demande, ...(erreur === 'extrait-invente' ? { extrait: 'Je travaille chez Studio X' } : {}) }, 0)).toEqual({ ok: false, erreur: 'source-invalide' });
  expect(valeur(await r.depot().lire()).souvenirs).toEqual([]);
});

it.each(['absente', 'autre-profil', 'autre-source', 'autre-fait', 'ancienne', 'future'] as const)('refuse une confirmation %s', async erreur => {
  const r = recette();
  const p = r.preuves.get('confirmation-1')!;
  if (erreur === 'absente') r.preuves.delete('confirmation-1');
  else if (p.type === 'confirmation') {
    if (erreur === 'autre-profil') p.profil = 'profil-b';
    if (erreur === 'autre-source') p.sourceId = 'absent';
    if (erreur === 'autre-fait') p.fait = ville;
    if (erreur === 'ancienne') r.avancer(400000);
    if (erreur === 'future') p.confirmeLe = 2000;
  }
  expect(await r.depot().confirmer(demande, 0)).toEqual({ ok: false, erreur: 'consentement-absent' });
});

it('enregistre uniquement un événement d’interface accompli, avec sa preuve et sa confirmation', async () => {
  const r = recette();
  const fait: FaitMemoireKami = { categorie: 'relation', cle: 'fiche-consultee', valeur: 'offre-test' };
  r.preuves.set('ouverture', { type: 'fiche-ouverte', id: 'ouverture', profil: 'profil-a', offreId: 'offre-test', resultat: 'echoue', observeLe: 800 });
  r.preuves.set('confirmation-1', { type: 'confirmation', id: 'confirmation-1', profil: 'profil-a', sourceId: 'ouverture', fait, confirmeLe: 900 });
  const d = { fait, sourceId: 'ouverture', confirmationId: 'confirmation-1' };
  expect(await r.depot().confirmer(d, 0)).toEqual({ ok: false, erreur: 'source-invalide' });
  const preuve = r.preuves.get('ouverture')!;
  if (preuve.type === 'fiche-ouverte') preuve.resultat = 'reussi';
  expect(await r.depot().confirmer({ ...d, fait: { ...fait, valeur: 'autre-offre' } }, 0)).toEqual({ ok: false, erreur: 'source-invalide' });
  const s = valeur(await r.depot().confirmer(d, 0)).souvenirs[0]!;
  expect(s.source).toEqual({ type: 'fiche-ouverte', id: 'ouverture', offreId: 'offre-test', observeLe: 800 });
  expect(s.expireLe - s.creeLe).toBe(CONSERVATION_KAMI.relation);
});

it('conserve une préférence dans l’adaptateur appareil puis la relit dans une nouvelle instance', async () => {
  const a = appareil(), r = recette(a.adaptateur);
  const ecrit = await r.depot().confirmer(demande, 0);
  expect(ecrit.ok && ecrit.portee).toBe('appareil');
  const recharge = recette(creerStockageAppareilKami(a.stockage, a.verrous));
  expect(valeur(await recharge.depot().lire())).toEqual(valeur(ecrit));
  expect(a.textes.size).toBe(1);
  expect(a.textes.get('kami-soul-memoire-v1:profil-a')).not.toContain('Je préfère des');
});

it('refuse une révision ancienne et une contradiction, puis remplace explicitement sans copie cachée', async () => {
  const a = appareil(), r = recette(a.adaptateur);
  await r.depot().confirmer(demande, 0);
  const detail: FaitMemoireKami = { ...style, valeur: 'detaille' };
  r.preuves.set('message-2', { type: 'message', id: 'message-2', profil: 'profil-a', auteur: 'utilisateur', texte: 'Je veux des réponses détaillées.', observeLe: 950 });
  r.preuves.set('confirmation-2', { type: 'confirmation', id: 'confirmation-2', profil: 'profil-a', sourceId: 'message-2', fait: detail, confirmeLe: 990 });
  const correction = { fait: detail, sourceId: 'message-2', confirmationId: 'confirmation-2', extrait: 'réponses détaillées' };
  expect(await r.depot().confirmer(correction, 0)).toEqual({ ok: false, erreur: 'conflit' });
  expect(await r.depot().confirmer(correction, 1)).toEqual({ ok: false, erreur: 'conflit' });
  expect(valeur(await r.depot().confirmer({ ...correction, remplaceId: 'confirmation-1' }, 1)).souvenirs).toHaveLength(1);
  const exporte = valeur(await r.depot().exporter());
  expect(exporte).toContain('détaillées');
  expect(exporte).not.toMatch(/courtes|confirmation-1|message-1/);
});

it('sérialise deux écritures concurrentes et conserve celle validée sans écrasement silencieux', async () => {
  const r = recette(appareil().adaptateur);
  const resultat = await Promise.all([r.depot().confirmer(demande, 0), r.depot().confirmer(demande, 0)]);
  expect(resultat.filter(x => x.ok)).toHaveLength(1);
  expect(resultat.find(x => !x.ok)).toEqual({ ok: false, erreur: 'conflit' });
  expect(valeur(await r.depot().lire()).souvenirs).toHaveLength(1);
});

it('retire les expirés à la lecture et dans l’export sans prolonger leur durée', async () => {
  const a = appareil(), r = recette(a.adaptateur);
  const d = valeur(await r.depot().confirmer(demande, 0));
  r.avancer(d.souvenirs[0]!.expireLe);
  const exporte = valeur(await r.depot().exporter());
  expect(JSON.parse(exporte).souvenirs).toEqual([]);
  expect([...a.textes.values()].join('')).not.toMatch(/courtes|message-1/);
  expect(await r.depot().confirmer(demande, 2)).toEqual({ ok: false, erreur: 'consentement-absent' });
});

it.each(['un', 'tous'] as const)('oublie %s sans effacer les autres données et interdit la réutilisation du consentement', async mode => {
  const a = appareil(), r = recette(a.adaptateur);
  a.textes.set('kami-planete-voix-v1', 'réglage existant');
  a.textes.set('donnees-joanna', 'inchangées');
  await r.depot().confirmer(demande, 0);
  const depot = r.depot();
  const d = valeur(await (mode === 'un' ? depot.oublier('confirmation-1', 1) : depot.toutOublier(1)));
  expect(d.souvenirs).toEqual([]);
  expect(a.textes.get('kami-planete-voix-v1')).toBe('réglage existant');
  expect(a.textes.get('donnees-joanna')).toBe('inchangées');
  expect(await depot.confirmer(demande, d.revision)).toEqual({ ok: false, erreur: 'consentement-absent' });
  expect(valeur(await depot.exporter())).not.toMatch(/courtes|message-1|confirmation-1/);
});

it.each(['json', 'profil', 'version', 'provenance'] as const)('refuse un document invalide (%s) sans le remplacer par une mémoire vide', async corruption => {
  const a = appareil(), r = recette(a.adaptateur);
  const d = valeur(await r.depot().confirmer(demande, 0));
  const cle = 'kami-soul-memoire-v1:profil-a';
  if (corruption === 'profil') d.profil = 'profil-b';
  if (corruption === 'provenance') d.souvenirs[0]!.source.observeLe = 2000;
  const brut = corruption === 'json' ? '{cassé' : JSON.stringify(corruption === 'version' ? { ...d, version: 99 } : d);
  a.textes.set(cle, brut);
  expect(await r.depot().lire()).toEqual({ ok: false, erreur: 'donnees-invalides' });
  expect(a.textes.get(cle)).toBe(brut);
});

it.each(['lecture', 'ecriture', 'verrou'] as const)('annonce un échec de %s sans succès fictif ni secours silencieux en session', async panne => {
  const a = appareil();
  if (panne === 'lecture') a.stockage.getItem = () => { throw new Error('interdit'); };
  if (panne === 'ecriture') a.stockage.setItem = () => { throw new Error('quota'); };
  if (panne === 'verrou') a.verrous.request = () => Promise.reject(new Error('indisponible'));
  const r = recette(a.adaptateur);
  expect(await r.depot().confirmer(demande, 0)).toEqual({ ok: false, erreur: 'stockage-indisponible' });
  expect(a.textes.size).toBe(0);
});

it('refuse une catégorie sensible ou un champ hors contrat', async () => {
  const r = recette();
  const entree = { ...demande, fait: { categorie: 'sante', cle: 'diagnostic', valeur: 'à ne pas garder' } };
  expect(await r.depot().confirmer(entree as unknown as DemandeMemoireKami, 0)).toEqual({ ok: false, erreur: 'donnees-invalides' });
  expect(await r.depot().confirmer({ ...demande, cv: 'texte privé' } as DemandeMemoireKami, 0)).toEqual({ ok: false, erreur: 'donnees-invalides' });
});

it('borne le dépôt sans évincer silencieusement les souvenirs déjà confirmés', async () => {
  const r = recette();
  const depot = r.depot();
  for (let i = 0; i <= 100; i++) {
    const fait: FaitMemoireKami = { categorie: 'relation', cle: 'fiche-consultee', valeur: `offre-${i}` };
    r.preuves.set(`vue-${i}`, { type: 'fiche-ouverte', id: `vue-${i}`, profil: 'profil-a', offreId: fait.valeur, resultat: 'reussi', observeLe: 800 });
    r.preuves.set(`accord-${i}`, { type: 'confirmation', id: `accord-${i}`, profil: 'profil-a', sourceId: `vue-${i}`, fait, confirmeLe: 900 });
    const resultat = await depot.confirmer({ fait, sourceId: `vue-${i}`, confirmationId: `accord-${i}` }, i);
    if (i < 100) expect(resultat.ok).toBe(true);
    else expect(resultat).toEqual({ ok: false, erreur: 'limite' });
  }
  const d = valeur(await depot.lire());
  expect(d.souvenirs).toHaveLength(100);
  expect(d.souvenirs[0]?.id).toBe('accord-0');
});

it('sépare deux personnages sur le même profil et le même adaptateur', async () => {
  const stockage = creerStockageSessionKami(), premier = recette(stockage);
  valeur(await premier.depot().confirmer(demande, 0));
  const autre = creerDepotMemoireKami({ personnage: 'personnage-de-test', profil: 'profil-a', stockage, preuve: () => undefined, maintenant: () => 1000 });
  expect(valeur(await autre.lire()).souvenirs).toEqual([]);
  expect(valeur(await autre.lire()).personnage).toBe('personnage-de-test');
  valeur(await autre.toutOublier(0));
  expect(valeur(await premier.depot().lire()).souvenirs).toHaveLength(1);
});
