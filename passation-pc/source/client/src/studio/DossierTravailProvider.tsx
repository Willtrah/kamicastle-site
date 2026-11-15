import { createContext, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { useStudio } from './Studio';
import { nouveauDossier, type DossierTravail } from './dossierTravail';

interface EtatDossier { dossier: DossierTravail; setDossier: Dispatch<SetStateAction<DossierTravail>>; nonEnregistre: boolean; setNonEnregistre: Dispatch<SetStateAction<boolean>> }
const Dossier = createContext<EtatDossier | null>(null);
/** Le brouillon reste uniquement en mémoire entre les pages ; stockage durable sur choix explicite. */
export function DossierTravailProvider({ children }: { children: ReactNode }) {
  const { admin } = useStudio();
  const [dossier, setDossier] = useState(nouveauDossier);
  const [nonEnregistre, setNonEnregistre] = useState(false);
  useEffect(() => { if (!admin) { setDossier(nouveauDossier()); setNonEnregistre(false); } }, [admin]);
  useEffect(() => {
    if (!admin || !nonEnregistre) return;
    const prevenir = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', prevenir); return () => window.removeEventListener('beforeunload', prevenir);
  }, [admin, nonEnregistre]);
  return <Dossier.Provider value={{ dossier, setDossier, nonEnregistre, setNonEnregistre }}>{children}</Dossier.Provider>;
}
export function useDossierTravail() {
  const etat = useContext(Dossier); if (!etat) throw new Error('DossierTravailProvider manquant.'); return etat;
}
