import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import type { OffreAnalysee, Statut } from '../../../shared/types';
import './pupitre.css';
const Arene = lazy(() => import('./Arene'));

export function Pupitre({
  offres,
  statuts,
  premiere,
}: {
  offres: readonly OffreAnalysee[];
  statuts: Record<string, Statut>;
  garder?: (id: string, statut: Statut) => void;
  premiere?: string;
}) {
  const dlg = useRef<HTMLDialogElement>(null);

  const [actif, activer] = useState(false);
  const liste = useMemo(
    () =>
      offres
        .filter((o) => o.origine !== 'exemple')
        .sort(
          (a, b) =>
            Number(statuts[b.id] === 'a_regarder') - Number(statuts[a.id] === 'a_regarder') ||
            b.analyse.score - a.analyse.score ||
            b.dateCollecte.localeCompare(a.dateCollecte),
        ),
    [offres, statuts],
  );
  if (liste.length < 2) return null;
  const ouvrir = () => {
    activer(true);
    dlg.current?.showModal();
  };
  return (
    <div className="pc-pupitre">
      <button className="pc-duel" type="button" onClick={ouvrir}>
        <svg
          width="26"
          height="24"
          viewBox="0 0 26 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="M1 4h11L6 20H1zM25 20H14l6-16h5zM17 1 9 23" />
        </svg>
        Comparer deux offres
      </button>
      <dialog ref={dlg} onClose={() => activer(false)} aria-label="Comparer deux offres" className="ka-duel">
        {actif && (
          <Suspense
            fallback={
              <button type="button" onClick={() => dlg.current?.close()}>
                Fermer le comparateur
              </button>
            }
          >
            <Arene offres={liste} premiere={premiere} fermer={() => dlg.current?.close()} />
          </Suspense>
        )}
      </dialog>
    </div>
  );
}
