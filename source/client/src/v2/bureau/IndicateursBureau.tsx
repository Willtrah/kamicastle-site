import './bureau.css';

/**
 * Bureau, cinquième ambiance : trois indicateurs réels (revue Codex), dont le total situé en France.
 * Annonces disponibles, nouvelles depuis la dernière visite (ou « première visite »), sélection gardée.
 * Aucun chiffre décoratif, aucun score moyen inventé.
 */
export function IndicateursBureau({ total, enFrance, nouvelles, selection, premiereVisite = false }: { total: number; enFrance: number; nouvelles: number; selection: number; premiereVisite?: boolean }) {
  const ligne = (n: number, libelle: string, detail: string) => (
    <li><b>{n.toLocaleString('fr-FR')}</b><span>{libelle}</span><small>{detail}</small></li>
  );
  return (
    <ul className="bureau-indicateurs" aria-label="Indicateurs du jour">
      {ligne(total, 'Annonces disponibles', `${enFrance.toLocaleString('fr-FR')} en France`)}
      {premiereVisite
        // Sans visite précédente, aucune comparaison n'existe : on ne prétend pas en faire une.
        ? ligne(nouvelles, nouvelles > 1 ? 'Nouvelles disponibles' : 'Nouvelle disponible', 'première visite')
        : ligne(nouvelles, nouvelles > 1 ? 'Nouvelles' : 'Nouvelle', 'depuis ta dernière visite')}
      {ligne(selection, 'Ma sélection', selection > 1 ? 'annonces gardées' : 'annonce gardée')}
    </ul>
  );
}
