import { useSyncExternalStore } from 'react';
import './aura.css';

const cle = 'kami-face-a-face-v1';
const abonnes = new Set<() => void>();
let reperes: ReadonlySet<string> | undefined;
const vide: ReadonlySet<string> = new Set<string>();

function lire(): ReadonlySet<string> {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(cle) ?? '[]');
    return Array.isArray(ids) ? new Set(ids.filter((id) => typeof id === 'string')) : vide;
  } catch {
    return vide;
  }
}

function actualiser() {
  reperes = lire();
  abonnes.forEach((fn) => fn());
}

function changement(e: StorageEvent) {
  if (e.key === cle || e.key === null) actualiser();
}

// Un seul abonnement natif, même pour des centaines de fiches.
function abonner(fn: () => void) {
  if (!abonnes.size) {
    window.addEventListener('storage', changement);
    reperes = lire();
  }
  abonnes.add(fn);
  return () => {
    abonnes.delete(fn);
    if (!abonnes.size) {
      window.removeEventListener('storage', changement);
      reperes = undefined;
    }
  };
}

export function useAura() {
  return useSyncExternalStore(
    abonner,
    () => (reperes ??= lire()),
    () => vide,
  );
}

/** Chaque confrontation remplace les marques des deux offres en lice, les autres restent intactes. */
export function attribuerAura(a: string, b: string, elu: string | null) {
  if (a === b || (elu !== null && elu !== a && elu !== b)) return false;
  try {
    const ids = new Set(lire());
    ids.delete(a);
    ids.delete(b);
    if (elu) ids.add(elu);
    localStorage.setItem(cle, JSON.stringify([...ids]));
    actualiser();
    return true;
  } catch {
    return false;
  }
}

export function Aura({ offre }: { offre: { id: string } }) {
  const ids = useAura();
  if (!ids.has(offre.id)) return null;
  return (
    <span className="ka-aura" title="Offre distinguée en Face à face">
      <svg viewBox="0 0 24 20" aria-hidden="true">
        <path
          d="M2 5l5 4 5-7 5 7 5-4-3 10H5ZM5 18h14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      Face à face
    </span>
  );
}
