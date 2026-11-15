import './bureau.css';

/**
 * Bureau, cinquième ambiance : quatre indicateurs réels, dont une case France cliquable.
 * Annonces disponibles, offres en France, nouveautés depuis la visite, sélection gardée.
 * Aucun chiffre décoratif, aucun score moyen inventé.
 */
export function IndicateursBureau({ total, enFrance, nouvelles, selection, premiereVisite = false }: { total: number; enFrance: number; nouvelles: number; selection: number; premiereVisite?: boolean }) {
  const ligne = (n: number, libelle: string, detail: string) => (
    <li><b>{n.toLocaleString('fr-FR')}</b><span>{libelle}</span><small>{detail}</small></li>
  );
  return (
    <ul className="bureau-indicateurs" aria-label="Indicateurs du jour">
      {ligne(total, 'Annonces disponibles', 'France et Europe, après tri')}
      {premiereVisite
        // Sans visite précédente, aucune comparaison n'existe : on ne prétend pas en faire une.
        ? ligne(nouvelles, nouvelles > 1 ? 'Nouvelles disponibles' : 'Nouvelle disponible', 'première visite')
        : ligne(nouvelles, nouvelles > 1 ? 'Nouvelles' : 'Nouvelle', 'depuis ta dernière visite')}
      {ligne(selection, 'Ma sélection', selection > 1 ? 'annonces gardées' : 'annonce gardée')}
      <li className="bureau-france"><a href="#offres/france" aria-label={`Voir les ${enFrance.toLocaleString('fr-FR')} offres en France`}><b>{enFrance.toLocaleString('fr-FR')}</b><span>France</span><small>Voir les offres françaises ↗</small></a></li>
    </ul>
  );
}
