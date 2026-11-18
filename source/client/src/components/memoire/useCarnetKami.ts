import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { creerDepotMemoireKami, type DocumentMemoireKami, type FaitMemoireKami, type PreuveMemoireKami } from '../../../../shared/kami-soul/memoire';
import { creerStockageAppareilKami } from '../../utils/memoire-kami';

export const PROFILS_CARNET = ['carnet-1', 'carnet-2', 'carnet-3'] as const;
export type ProfilCarnet = typeof PROFILS_CARNET[number];
export function estProfilCarnet(v: unknown): v is ProfilCarnet { return PROFILS_CARNET.some(p => p === v); }
const CLE_ACTIF = 'kami-carnet-actif-v1';
export function lireProfilOnglet(): ProfilCarnet | null {
  try { const v = sessionStorage.getItem(CLE_ACTIF); return estProfilCarnet(v) ? v : null; } catch { return null; }
}
export function choisirProfilOnglet(v: ProfilCarnet | null) {
  try { if (v) sessionStorage.setItem(CLE_ACTIF, v); else sessionStorage.removeItem(CLE_ACTIF); } catch { /* choix en mémoire pour cet onglet */ }
}
const ECHEC = 'Le carnet est inaccessible sur cet appareil. Tu peux toujours chercher des offres.';
interface Proposition {
  fait: FaitMemoireKami; sourceId: string; extrait?: string; revision: number; remplaceId?: string; avant?: FaitMemoireKami;
}
export function useCarnetKami(profil: ProfilCarnet | null) {
  const [doc, setDoc] = useState<DocumentMemoireKami | null>(null);
  const [statut, setStatut] = useState('');
  const [proposition, setProposition] = useState<Proposition | null>(null);
  const vivant = useRef(true);
  const preuves = useRef(new Map<string, PreuveMemoireKami>());
  const depot = useMemo(() => {
    if (!profil) return null;
    try {
      if (!navigator.locks?.request) return null;
      const stockage = creerStockageAppareilKami(window.localStorage, navigator.locks);
      return creerDepotMemoireKami({ profil, stockage, preuve: id => preuves.current.get(id) });
    } catch { return null; }
  }, [profil]);
  const lire = useCallback(async () => {
    if (!depot) {
      if (vivant.current) { setDoc(null); setStatut(profil ? ECHEC : 'Choisis un carnet sur cet appareil.'); }
      return null;
    }
    const r = await depot.lire();
    if (!vivant.current) return null;
    if (!r.ok) { setDoc(null); setStatut(ECHEC); return null; }
    setDoc(r.valeur);
    return r.valeur;
  }, [depot, profil]);
  useEffect(() => {
    vivant.current = true;
    void lire();
    const actualiser = () => { void lire(); };
    const stockage = (e: StorageEvent) => { if (!e.key || e.key === 'kami-soul-memoire-v1:' + profil) actualiser(); };
    if (profil) { window.addEventListener('focus', actualiser); window.addEventListener('storage', stockage); }
    return () => {
      vivant.current = false; preuves.current.clear();
      window.removeEventListener('focus', actualiser); window.removeEventListener('storage', stockage);
    };
  }, [lire, profil]);
  function annuler() { preuves.current.clear(); setProposition(null); }
  async function proposer(fait: FaitMemoireKami, d: DocumentMemoireKami, texte?: string) {
    if (!profil || !vivant.current || d.profil !== profil) return;
    annuler(); setStatut('');
    const sourceId = crypto.randomUUID(), observeLe = Date.now();
    const source: PreuveMemoireKami = texte === undefined
      ? { type: 'choix', id: sourceId, profil, fait, observeLe }
      : { type: 'message', id: sourceId, profil, auteur: 'utilisateur', texte, observeLe };
    preuves.current.set(sourceId, source);
    const avant = d.souvenirs.find(s => s.fait.cle === fait.cle);
    setProposition({ fait, sourceId, extrait: texte, revision: d.revision, remplaceId: avant?.id, avant: avant?.fait });
  }
  async function resultat(r: Awaited<ReturnType<NonNullable<typeof depot>['lire']>>, message: string) {
    if (!vivant.current) return false;
    annuler();
    if (r.ok) { setDoc(r.valeur); setStatut(message); return true; }
    await lire();
    if (vivant.current) setStatut(r.erreur === 'conflit' ? 'Le carnet a changé. Relis la préférence et confirme de nouveau.' : 'Modification impossible. Vérifie le carnet avant de réessayer.');
    return false;
  }
  async function confirmer() {
    if (!depot || !profil || !proposition) return false;
    const p = proposition, confirmationId = crypto.randomUUID();
    preuves.current.set(confirmationId, { type: 'confirmation', id: confirmationId, profil, sourceId: p.sourceId, fait: p.fait, confirmeLe: Date.now() });
    return resultat(await depot.confirmer({ fait: p.fait, sourceId: p.sourceId, confirmationId, extrait: p.extrait, remplaceId: p.remplaceId }, p.revision), 'Préférence enregistrée sur cet appareil.');
  }
  async function oublier(id: string | null, revision: number) {
    if (!depot) return false;
    const r = await (id === null ? depot.toutOublier(revision) : depot.oublier(id, revision));
    return resultat(r, id === null ? 'Le carnet est vide.' : 'Préférence oubliée.');
  }
  async function exporter() {
    const r = await depot?.exporter();
    if (!vivant.current) return;
    if (!r?.ok) { setStatut('Export impossible sur cet appareil.'); return; }
    const url = URL.createObjectURL(new Blob([r.valeur], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'kami-' + profil + '.json';
    a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatut('Export du carnet préparé.');
  }
  return { doc, statut, proposition, lire, proposer, annuler, confirmer, oublier, exporter };
}
