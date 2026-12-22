import { connecterNinja, signalDepart, cloturer } from './prospecteur/mission';
import { useCallback, useEffect, useRef, useState } from 'react';
import { chargerVeille, demanderRafraichissement, type EtatVeille } from './veille';

export interface VeilleVue {
  /** Le serveur de veille répond (sinon le site garde les annonces enregistrées à la mise en ligne). */
  disponible: boolean;
  maj: string | null;
  enCours: boolean;
  nbOffres: number;
  /** Phrase affichée un instant après une relecture ou un clic sur « Actualiser ». */
  evenement: string | null;
}

const VIDE: VeilleVue = { disponible: false, maj: null, enCours: false, nbOffres: 0, evenement: null };
const accord = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

/**
 * Charge la veille au démarrage, demande une relecture si elle date de plus de six heures,
 * puis suit le résultat : les annonces changent sous les yeux, sans recharger la page.
 */
export function useVeille(onEtat: (e: EtatVeille) => void): { vue: VeilleVue; actualiser: () => void } {
  const [vue, setVue] = useState<VeilleVue>(VIDE);
  const rappel = useRef(onEtat);
  useEffect(() => { rappel.current = onEtat; });
  const controleur = useRef<AbortController | null>(null);
  const minuteurs = useRef<number[]>([]);
  const derniere = useRef<{ maj: string | null; ids: Set<string> }>({ maj: null, ids: new Set() });

  const annoncer = useCallback((texte: string) => {
    setVue(v => ({ ...v, evenement: texte }));
    minuteurs.current.push(window.setTimeout(() => setVue(v => (v.evenement === texte ? { ...v, evenement: null } : v)), 14000));
  }, []);

  const appliquer = useCallback((e: EtatVeille, apresRelecture: boolean) => {
    const ids = new Set(e.offres.offres.map(o => o.id));
    const avant = derniere.current;
    let texte: string | null = null;
    if (apresRelecture && avant.maj !== null) {
      const nouvelles = [...ids].filter(id => !avant.ids.has(id)).length;
      const retirees = [...avant.ids].filter(id => !ids.has(id)).length;
      const nouv = nouvelles ? accord(nouvelles, 'nouvelle annonce', 'nouvelles annonces') : 'aucune nouvelle annonce';
      const ret = retirees ? `, ${accord(retirees, 'annonce retirée', 'annonces retirées')} (non retrouvées dans cette collecte ; voir l’historique)` : '';
      texte = nouvelles || retirees ? `Veille actualisée : ${nouv}${ret}.` : 'Veille actualisée : tout est à jour, rien ne change.';
    }
    derniere.current = { maj: e.maj, ids };
    rappel.current(e);
    setVue({ disponible: true, maj: e.maj, enCours: e.enCours, nbOffres: e.offres.offres.length, evenement: null });
    if (texte) annoncer(texte);
  }, [annoncer]);

  /** Revient voir toutes les quelques secondes jusqu'à ce que la relecture soit terminée (environ 10 s en tout). */
  const suivre = useCallback((signal: AbortSignal, depart: string | null) => {
    const delais = [6000, 9000, 14000, 20000, 30000, 45000, 60000];
    const tour = (i: number) => {
      minuteurs.current.push(window.setTimeout(() => {
        void chargerVeille(signal).then(e => {
          if (signal.aborted) return;
          if (e && e.maj !== depart) { appliquer(e, true); cloturer('retour', e); return; }
          if (i + 1 < delais.length) tour(i + 1);
          else { cloturer('delai'); setVue(v => ({ ...v, enCours: false })); annoncer('La lecture prend plus de temps que prévu : le site garde les annonces déjà vérifiées.'); }
        });
      }, delais[i] ?? 20000));
    };
    tour(0);
  }, [appliquer, annoncer]);

  useEffect(() => {
    const c = new AbortController();
    controleur.current = c;
    void (async () => {
      const e = await chargerVeille(c.signal);
      if (c.signal.aborted) return;
      if (e) {
        appliquer(e, false);
        if (e.enCours) { suivre(c.signal, e.maj); return; }
        if (e.ageSec <= e.intervalle) return;
      }
      // Rien de lu encore, ou lecture ancienne : on demande une relecture (le serveur décide s'il y a lieu).
      const r = await demanderRafraichissement(false, c.signal);
      if (c.signal.aborted) return;
      if (r === 'demarre' || r === 'en_cours') {
        setVue(v => ({ ...v, disponible: true, enCours: true }));
        suivre(c.signal, e?.maj ?? null);
      }
    })();
    return () => {
      c.abort();
      minuteurs.current.forEach(t => window.clearTimeout(t));
      minuteurs.current = [];
    };
  }, [appliquer, suivre]);

  const actualiser = useCallback(() => {
    const c = controleur.current;
    if (!c || c.signal.aborted) { cloturer('indisponible'); return; }
    setVue(v => ({ ...v, evenement: null }));
    void demanderRafraichissement(true, c.signal).then(r => {
      if (c.signal.aborted) return;
      signalDepart(r);
      if (r === 'demarre' || r === 'en_cours') {
        setVue(v => ({ ...v, enCours: true }));
        suivre(c.signal, derniere.current.maj);
      } else if (r === 'frais') {
        annoncer('Déjà à jour : la veille vient d’être relue (au plus une fois tous les quarts d’heure).');
      } else {
        annoncer('La veille ne répond pas pour l’instant.');
      }
    });
  }, [suivre, annoncer]);

  useEffect(() => connecterNinja(() => {
    if (vue.enCours) signalDepart('en_cours');
    else actualiser();
  }), [vue.enCours, actualiser]);

  return { vue, actualiser };
}
