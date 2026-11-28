import type { StockageMemoireKami } from '../../../shared/kami-soul/memoire';

interface Verrous { request<T>(nom: string, operation: () => T | Promise<T>): Promise<T> }
/** Aucun accès implicite au navigateur. L'intégration devra fournir son stockage et ses verrous. */
export function creerStockageAppareilKami(
  stockage: Pick<Storage, 'getItem' | 'setItem'>,
  verrous: Verrous,
): StockageMemoireKami {
  return { portee: 'appareil', async transaction(profil, operation) {
    // Web Locks fournit l'exclusion entre onglets. Sans verrou, l'appel échoue explicitement.
    const cle = `kami-soul-memoire-v1:${profil}`;
    return verrous.request(cle, () => {
      const avant = stockage.getItem(cle);
      const r = operation(avant);
      if (r.texte !== avant) stockage.setItem(cle, r.texte);
      return r.valeur; // succès seulement après l'écriture effective
    });
  } };
}
