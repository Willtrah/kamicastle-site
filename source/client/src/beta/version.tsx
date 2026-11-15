/**
 * Bascule entre la version originale et la BÊTA. Seul ce petit module (et `bascule.css`)
 * fait partie du lot initial : tout le reste de la BÊTA se charge à la demande.
 * La version vit dans l'URL (`?version=beta`) et sur `<html data-kami-version>`.
 */
export type VersionKami = 'originale' | 'beta';

export function lireVersionKami(): VersionKami {
  return new URLSearchParams(location.search).get('version') === 'beta' ? 'beta' : 'originale';
}

export function appliquerVersionKami(version: VersionKami) {
  document.documentElement.dataset.kamiVersion = version;
}

export function ecrireVersionKami(version: VersionKami) {
  const url = new URL(location.href);
  if (version === 'beta') url.searchParams.set('version', 'beta');
  else url.searchParams.delete('version');
  history.replaceState(history.state, '', url);
}

/** Habillage de la BÊTA (feuilles, chambre), chargé seulement quand la BÊTA est active. */
export function chargerHabillageBeta() {
  return import('./habillage');
}

export function BasculerVersion({ beta, onClick }: { beta: boolean; onClick: () => void }) {
  return (
    <button className="kami-version" type="button" onClick={onClick}>
      <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <path d={beta ? 'M16 5H7l3-3M7 5l3 3M4 15h9l-3-3m3 3-3 3' : 'M4 5h9l-3-3m3 3-3 3m6 7H7l3-3m-3 3 3 3'}/>
      </svg>
      <span>{beta ? 'Version originale' : 'Essayer la BÊTA'}</span>
    </button>
  );
}
