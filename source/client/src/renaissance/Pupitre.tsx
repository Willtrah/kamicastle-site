import { useMemo, useRef, useState } from 'react';
import { formaterSalaire, salaireDeOffre } from '../../../shared/salaires';
import {
  LIBELLE_SPECIALITE,
  LIBELLE_TELETRAVAIL,
  LIBELLE_CONTRAT,
  type OffreAnalysee,
  type Statut,
} from '../../../shared/types';
import { dateLisible } from '../components/Offre';
import './pupitre.css';

export function Pupitre({
  offres,
  statuts,
  garder,
  premiere,
}: {
  offres: readonly OffreAnalysee[];
  statuts: Record<string, Statut>;
  garder: (id: string, statut: Statut) => void;
  premiere?: string;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [choix, choisir] = useState(['', '']);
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
  const a = liste.find((o) => o.id === choix[0]) ?? liste[0]!;
  const b = liste.find((o) => o.id === choix[1] && o.id !== a.id) ?? liste.find((o) => o.id !== a.id)!;
  const ouvrir = () => {
    const une = liste.find((o) => o.id === premiere) ?? liste[0]!;
    choisir([une.id, liste.find((o) => o.id !== une.id)!.id]);
    activer(true);
    dlg.current?.showModal();
  };
  return (
    <div className="pc-pupitre">
      <button className="pc-duel" type="button" onClick={ouvrir}>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <rect x="2" y="5" width="7" height="16" rx="2" />
          <rect x="15" y="3" width="7" height="16" rx="2" />
        </svg>
        Comparer deux offres
      </button>
      <dialog ref={dlg} onClose={() => activer(false)} aria-label="Comparer deux offres">
        {actif && (
          <>
            <header>
              <h2>Face à face</h2>
              <button type="button" onClick={() => dlg.current?.close()} aria-label="Fermer le comparateur">
                ×
              </button>
            </header>
            <p>Les offres gardées passent en tête de liste. Tu peux changer chaque colonne.</p>
            <div className="pc-duo">
              {[a, b].map((o, i) => {
                const sal = salaireDeOffre(o);
                const autre = i ? a : b;
                const selection = statuts[o.id] === 'a_regarder';
                return (
                  <section key={i}>
                    <select
                      aria-label={'Offre ' + (i + 1)}
                      value={o.id}
                      onChange={(e) => choisir(i ? [a.id, e.target.value] : [e.target.value, b.id])}
                    >
                      {liste.map((m, k) => (
                        <option key={m.id} disabled={m.id === autre.id} value={m.id}>
                          {k + 1} · {m.entreprise} — {m.titre} · {m.lieu.ville ?? m.lieu.pays}
                        </option>
                      ))}
                    </select>
                    <strong>{o.analyse.score} %</strong>
                    <div>
                      <small>Correspondance avec le profil</small>
                      <a href={'#offre/' + encodeURIComponent(o.id)} onClick={() => dlg.current?.close()}>
                        {o.titre} →
                      </a>
                      {o.entreprise}
                    </div>
                    <div>
                      <small>Lieu et rythme</small>
                      {[o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ') || 'Lieu à confirmer'}
                      <br />
                      {LIBELLE_TELETRAVAIL[o.teletravail]}
                    </div>
                    <div>
                      <small>Contrat et salaire</small>
                      {LIBELLE_CONTRAT[o.contrat]}
                      <br />
                      {sal ? formaterSalaire(sal) : 'Salaire non précisé'}
                    </div>
                    <div>
                      <small>Spécialités détectées</small>
                      {o.analyse.specialites.map((s) => LIBELLE_SPECIALITE[s]).join(' · ') || 'À vérifier'}
                    </div>
                    <div>
                      <small>{o.datePublication ? 'Publication' : 'Collecte'}</small>
                      {dateLisible(o.datePublication ?? o.dateCollecte)}
                    </div>
                    {!statuts[o.id] || ['nouvelle', 'a_regarder'].includes(statuts[o.id]!) ? (
                      <button
                        type="button"
                        aria-pressed={selection}
                        onClick={() => garder(o.id, selection ? 'nouvelle' : 'a_regarder')}
                      >
                        {selection ? 'Gardée ✓' : 'Garder'}
                      </button>
                    ) : (
                      <a href={'#offre/' + encodeURIComponent(o.id)} onClick={() => dlg.current?.close()}>
                        Suivi →
                      </a>
                    )}
                  </section>
                );
              })}
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
