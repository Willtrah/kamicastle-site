import { useRef, type ReactNode } from 'react';
import { GLYPHES, RACCOURCIS } from '../v2/ambiance/RaccourcisDimensions';
import type { AmbianceDecor } from '../v2/decor/DecorPeint';

export const traits = {
  vigie: 'M3 9 18 3l3 7-15 5zM7 8l2 5m3-7 2 5M3 12l-2 1m11 1-4 7m4-7 5 7',
  observatoire: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5zM4 3v4M2 5h4m13 12v4m-2-2h4',
  atelier: 'm4 15 13-13 5 5L9 20l-7 2zm10-10 5 5M4 15l5 5M2 22l3-3',
  mur: 'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M16 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  chambre: 'M12 12a5.7 5.7 0 1 1 1.8 1.8L6 21H2v-4h3v-3h4zM18 7h.01',
  scenes: 'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
  fermer: 'M5 5l14 14m0-14L5 19',
  porte: 'M3 21V10a9 9 0 1 1 18 0v11zM8 21V10a4 4 0 0 1 8 0v11m-3-7h.01',
  chateau: 'M2 21V8h2V5l3 3v3h2V6l3-4 3 4v5h2V8l3-3v3h2v13H2zm8 0v-5a2 2 0 1 1 4 0v5M3 15h2m14 0h2',
  son: 'M3 10v4m4-9v14m5-17v20m5-16v12m4-8v4',
  orbite: 'M4 9c-6 3-1 8 8 8s14-5 8-8M7 13l-4-3 1-5M17 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  aller: 'm9 5 7 7-7 7',
  garder: 'M5 21V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17l-7-5z',
  envoi: 'M12 20V4m-7 7 7-7 7 7',
  film: 'M3 4h18v16H3zM3 8h18M3 16h18M8 4v4m8-4v4M8 16v4m8-4v4',
  trouver: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6',
  valider: 'm4 12 5 5L20 6',
};
export function Signe({ nom, plein = false }: { nom: keyof typeof traits; plein?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={plein ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={traits[nom]} />
    </svg>
  );
}

export const SCENES = {
  'chateau-vivant': 'Château de papier',
  chateau: 'Archives à 360°',
  kami: 'Planète Kami',
  'dark-kami': 'Dark Kami',
  sanctuaire: 'Arbre de Kami',
  igloo: 'Igloo des offres',
  orbitwell: 'Deck orbital',
  astrolabe: 'Astrolabe 3D',
  planete: 'Planète orbitale',
  hologramme: 'Hologramme',
} as const;
export type Scene = keyof typeof SCENES;
const mondes: Partial<Record<Scene, AmbianceDecor>> = {
  'dark-kami': 'dark',
  kami: 'nexus',
  sanctuaire: 'sakura',
  igloo: 'glace',
  hologramme: 'nexus',
};
import {useMasse} from './nexus/naissance';
export function Boussole({
  scene,
  ambiance,
  accueil,
  onScene,
  onAmbiance,
  children,
}: {
  scene: Scene;
  ambiance: AmbianceDecor;
  accueil: boolean;
  onScene: (s: Scene) => void;
  onAmbiance: (a: AmbianceDecor) => void;
  children: ReactNode;
}) {
  const nexus=!useMasse()&&(ambiance==='nexus'||ambiance==='dark');
  const cadre = useRef<HTMLDialogElement>(null);
  const fermer = () => cadre.current?.close();
  return (
    <>
      <button
        className="kc-scenes"
        type="button"
        aria-haspopup="dialog"
        onClick={() => cadre.current?.showModal()}
      >
        <Signe nom="scenes" /> Scènes
      </button>
      <dialog
        ref={cadre}
        className="kc-dialog kc-carte"
        aria-label="Explorer le château"
        onClick={(e) => {
          if (e.target === e.currentTarget) fermer();
        }}
      >
        <div>
          <div className="kc-ligne">
            <h2>Les scènes</h2>
            <button className="kc-close" type="button" onClick={fermer} aria-label="Fermer les scènes">
              <Signe nom="fermer" />
            </button>
          </div>
          <div className="kc-choix">
            {(Object.keys(SCENES) as Scene[]).filter(s=>nexus||!['kami','dark-kami','planete','hologramme'].includes(s)).map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => {
                  fermer();
                  onScene(s);
                }}
                aria-pressed={accueil && scene === s}
              >
                {mondes[s] ? (
                  GLYPHES[mondes[s]]
                ) : (
                  <Signe
                    nom={s === 'chateau-vivant' ? 'chateau' : s === 'astrolabe' ? 'observatoire' : 'orbite'}
                  />
                )}
                {SCENES[s]}
              </button>
            ))}
          </div>
          <h3>Dimensions</h3>
          <div className="kc-mondes">
            {(Object.keys(RACCOURCIS) as AmbianceDecor[]).filter(a=>a!=='dark').map((a) => (
              <button
                type="button"
                key={a}
                aria-pressed={ambiance === a}
                onClick={() => {
                  fermer();
                  onAmbiance(a);
                }}
              >
                {GLYPHES[a]}
                {RACCOURCIS[a].nom}
              </button>
            ))}
          </div>
          <div className="kc-prefs" onClick={fermer}>
            <a href="#salaires">Salaires</a>
            <a href="#contacts">Contacts</a>
            <a href="#chambre">Chambre</a>
            {children}
          </div>
        </div>
      </dialog>
    </>
  );
}
