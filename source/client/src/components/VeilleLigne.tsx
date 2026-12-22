import { MissionNinja } from '../prospecteur/MissionNinja';
import type { Offre } from '../../../shared/types';
import { useEffect, useState } from 'react';
import type { VeilleVue } from '../useVeille';
import './veille.css';

/** « à l'instant », « il y a 12 min », « il y a 3 h », « hier »… */
export function depuis(iso: string | null, maintenant = Date.now()): string {
  if (!iso) return 'jamais';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 'récemment';
  const s = Math.max(0, Math.round((maintenant - t) / 1000));
  if (s < 90) return 'à l’instant';
  const min = Math.round(s / 60);
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.round(h / 24);
  return j === 1 ? 'hier' : `il y a ${j} jours`;
}

export function VeilleLigne({ vue, actualiser, catalogue }: { vue: VeilleVue; actualiser: () => void; catalogue?: Offre[] }) {
  const [, battre] = useState(0);
  // Le « il y a X min » reste juste sans recharger la page.
  useEffect(() => {
    const t = window.setInterval(() => battre(n => n + 1), 30000);
    return () => window.clearInterval(t);
  }, []);
  const mission = catalogue && typeof location !== 'undefined' && location.hash === '#offres'
    ? <MissionNinja catalogue={catalogue} /> : null;
  if (!vue.disponible) return mission;
  const n = vue.nbOffres;
  return (
    <>
    {mission}
    <div className={`veille-ligne${vue.enCours ? ' est-en-cours' : ''}`} role="status" aria-live="polite">
      <span className="veille-pouls" aria-hidden="true" />
      <p className="veille-texte">
        <strong>Veille automatique</strong>
        <span className="veille-sep" aria-hidden="true">·</span>
        {vue.enCours
          ? <span>lecture des sources en cours…</span>
          : <span>{n === 0 ? 'aucune annonce vérifiée pour l’instant' : `${n} annonce${n > 1 ? 's' : ''} vérifiée${n > 1 ? 's' : ''}`}, relue {depuis(vue.maj)}</span>}
      </p>
      {!mission && <button type="button" className="veille-bouton" onClick={actualiser} disabled={vue.enCours} title="Relire les sources maintenant">
        <span aria-hidden="true">↻</span> {vue.enCours ? 'Lecture…' : 'Actualiser'}
      </button>}
      <a className="veille-lien" href="#sources">Sources</a>
      {vue.evenement && <p className="veille-evenement">{vue.evenement}</p>}
    </div>
    </>
  );
}
