import { useSyncExternalStore } from 'react';

type Compagnon = 'kami' | 'dark';
const cle = 'kami-astre-du-nexus';
let provisoire: Compagnon | null = null;

function lire() {
  try {
    const q = localStorage.getItem(cle);
    return q === 'kami' || q === 'dark' ? q : provisoire;
  } catch {
    return provisoire;
  }
}
export function selectionnerCompagnon(q: Compagnon) {
  try {
    localStorage.setItem(cle, q);
    provisoire = null;
  } catch {
    provisoire = q;
  }
  window.dispatchEvent(new Event(cle));
}
function observer(fn: () => void) {
  const sync = (e: StorageEvent) => {
    if (e.key === cle || e.key === null) fn();
  };
  window.addEventListener('storage', sync);
  window.addEventListener(cle, fn);
  return () => {
    window.removeEventListener('storage', sync);
    window.removeEventListener(cle, fn);
  };
}
export function useCompagnon() {
  return useSyncExternalStore(observer, lire, () => null);
}
