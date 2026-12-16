import { useEffect, useState, type ReactElement } from 'react';

// Une seule liste, dans l’ordre déjà choisi par les filtres. En montant les
// fiches par groupes, le navigateur peut peindre les premiers résultats et
// répondre au doigt avant d’avoir composé le reste du catalogue.
export function SuiteOffres({ children }: { children: ReactElement[] }) {
  const [limite, afficher] = useState(24);
  const nombre = children.length;
  useEffect(() => {
    if (limite >= nombre) return;
    const id = requestAnimationFrame(() => afficher(n => n + 32));
    return () => cancelAnimationFrame(id);
  }, [limite, nombre]);
  return children.slice(0, limite);
}
