import type { Offre, SourceEtat } from '../../../shared/types';
import { indexOffres } from '../../../shared/offres';
import type { EtatVeille, ReponseRafraichir } from '../veille';

// Partagé par les vues Annonces et Ninja. La veille reste montée lorsque l’on
// change d’écran. Le journal de l’onglet ne garde aucun profil ni contact.
export type Rapport = {
  debut: number;
  fin: number;
  etat: 'retour' | 'rejoint' | 'frais' | 'indisponible' | 'delai';
  maj?: string;
  sources: SourceEtat[];
  nouvelles: string[];
  deja: number;
};
type Carnet = { enCours: boolean; rejoint: boolean; journal: Rapport[] };
let carnet: Carnet = { enCours: false, rejoint: false, journal: [] };
let depart: { heure: number; existe: (o: Offre) => boolean } | null = null;
let declencher: (() => void) | null = null;
const auditeurs = new Set<() => void>();

export function connecterNinja(action: () => void) {
  declencher = action;
  return () => { if (declencher === action) declencher = null; };
}
export function observerNinja(action: () => void) {
  auditeurs.add(action);
  return () => { auditeurs.delete(action); };
}
export const lireCarnet = () => carnet;
function publier(etat: Carnet) {
  carnet = etat;
  auditeurs.forEach(fn => fn());
}
export function envoyer(catalogue: Offre[]) {
  if (depart) return;
  depart = { heure: Date.now(), existe: indexOffres(catalogue) };
  publier({ ...carnet, enCours: true, rejoint: false });
  if (declencher) declencher();
  else cloturer('indisponible');
}
export function signalDepart(r: ReponseRafraichir) {
  if (!depart) return;
  if (r === 'en_cours') publier({ ...carnet, rejoint: true });
  else if (r !== 'demarre') cloturer(r);
}
export function cloturer(etat: 'retour' | 'delai' | 'indisponible' | 'frais', e?: EtatVeille) {
  if (!depart) return;
  const { heure, existe } = depart;
  depart = null;
  const offres = e?.offres.offres.filter(o => o.origine === 'reelle') ?? [];
  const nouvelles = offres.filter(o => !existe(o)).map(o => o.id);
  const ligne: Rapport = {
    debut: heure, fin: Date.now(),
    etat: etat === 'retour' && carnet.rejoint ? 'rejoint' : etat,
    maj: e?.maj, sources: e?.sources?.sources ?? [], nouvelles,
    deja: offres.length - nouvelles.length,
  };
  publier({ enCours: false, rejoint: false, journal: [ligne, ...carnet.journal].slice(0, 6) });
  if (e) window.dispatchEvent(new Event('kami:ninja-retour'));
}
