import type { ReactNode } from 'react';
import type { AmbianceDecor } from '../decor/DecorPeint';
import { ORDRE_DIMENSIONS } from './PortailDimensions';
import './raccourcis-dimensions.css';

/**
 * Raccourcis de dimensions (maquette validée par Codex, forme voulue par le propriétaire le 29 octobre 2026) :
 * un bouton isolé par dimension dans la barre du haut, sans menu. Un clic change de dimension sur la page,
 * et c'est la dimension qui joue son entrée (le site se cryogénise en direct, le Nexus s'ouvre…).
 * Le portail plein écran reste le seul menu, derrière « Ambiance ».
 */
export const RACCOURCIS: Record<AmbianceDecor, { nom: string; action: string }> = {
  nuit: { nom: 'Étoiles filantes', action: 'Retour aux étoiles filantes' },
  nexus: { nom: 'Nexus', action: 'Ouvrir le Nexus' },
  glace: { nom: 'Glace', action: 'Glacer le site' },
  sakura: { nom: 'Sakura', action: 'Faire fleurir Sakura' },
  dark: { nom: 'Dark Kami', action: 'Invoquer Dark Kami' },
  bureau: { nom: 'Bureau', action: 'Passer au Bureau' },
};

const petale = (a: number) => <path key={a} transform={`rotate(${a})`} d="M0-2.2c-2.3-1.9-3.4-5-1.7-7.6l1.7 1.2 1.7-1.2C3.4-7.2 2.3-4.1 0-2.2z" />;
export const GLYPHES: Record<AmbianceDecor, ReactNode> = {
  nuit: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round"><path d="M17 2.8l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" fill="currentColor" strokeWidth="1" /><path d="M12.5 10.5 3 20" strokeWidth="2" /><path d="M14.2 14.2 9 19.4" strokeWidth="1.4" opacity=".7" /><path d="M9.6 8.8 6 12.4" strokeWidth="1.4" opacity=".55" /></svg>,
  nexus: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="7.5" /><ellipse cx="12" cy="12" rx="10.5" ry="3.4" transform="rotate(-24 12 12)" strokeWidth="1.3" /><circle cx="12" cy="12" r="2.6" fill="currentColor" /></svg>,
  glace: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" /><path d="m9.5 3.8 2.5 2 2.5-2M9.5 20.2l2.5-2 2.5 2M4.4 10.6l3.1-.4-1.2-2.9M19.6 13.4l-3.1.4 1.2 2.9M4.4 13.4l3.1-.4-1.2 2.9M19.6 10.6l-3.1-.4 1.2-2.9" /></svg>,
  sakura: <svg viewBox="0 0 24 24" fill="currentColor"><g transform="translate(12 12)">{[0, 72, 144, 216, 288].map(petale)}<circle r="1.3" className="rd-coeur" /></g></svg>,
  dark: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="6.5" fill="currentColor" fillOpacity="0.22" /><ellipse cx="12" cy="12" rx="10.5" ry="3.3" transform="rotate(-18 12 12)" strokeWidth="1.5" /><path d="M9.2 11.2h2.2M12.8 10.7l2.2-.6M10 14.3q2 .9 4-.5" strokeWidth="1.5" /></svg>,
  bureau: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3.5" y="4" width="17" height="15" rx="1.5" /><path d="M12 4v15M3.5 11.5h17M7 22h10" strokeLinecap="round" /></svg>,
};

export function RaccourcisDimensions({ ambiance, onAmbiance }: { ambiance: AmbianceDecor; onAmbiance: (a: AmbianceDecor) => void }) {
  return (
    <div className="rd" role="group" aria-label="Changer de dimension en un clic">
      {ORDRE_DIMENSIONS.map(a => {
        const actuelle = a === ambiance, r = RACCOURCIS[a];
        return (
          <button key={a} type="button" className={`rd-b rd-${a}`} data-ambiance={a}
            aria-current={actuelle ? 'true' : undefined}
            aria-label={actuelle ? `${r.nom}, dimension actuelle` : r.action}
            // Dimension déjà active : aucun effet rejoué (décision Codex).
            onClick={() => { if (!actuelle) onAmbiance(a); }}>
            <span className="rd-glyphe" aria-hidden="true">{GLYPHES[a]}</span>
            {actuelle && <span className="rd-nom" aria-hidden="true">{r.nom}</span>}
            {!actuelle && <span className="rd-bulle" aria-hidden="true">{r.action}</span>}
          </button>
        );
      })}
    </div>
  );
}
