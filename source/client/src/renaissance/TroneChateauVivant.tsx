import { Palais } from './Palais';
import type { Monde, Seuil } from './dimensions';
import type { OffreAnalysee } from '../../../shared/types';
import type { EtatDiscoursKami, NavigationChateauSuggeree } from '../../../shared/renaissance/cerveau-kami';
import './trone-chateau-vivant.css';

export function TroneChateauVivant({
  children,
  pause = false,
  onOuvrirPorte,
  monde,
  changer,
  habiter,
  second,
  associer,
  onOuvrirDarkKami,
  onOuvrirPlaneteKami,
}: {
  offres: readonly OffreAnalysee[];
  filDark: React.MutableRefObject<EtatDiscoursKami>;
  children: React.ReactNode;
  pause?: boolean;
  onOuvrirPorte: (id: Seuil) => void;
  onOuvrirPlaneteKami: () => void;
  onOuvrirDarkKami: () => void;
  monde: Monde;
  changer: (m: Monde) => void;
  habiter: () => void;
  entrerDark: () => void;
  entrerKami: () => void;
  second: Monde | null;
  associer: (m: Monde | null) => void;
  onNaviguerChateau?: (nav: NavigationChateauSuggeree) => void;
}) {
  return (
    <section className="kc-trone" data-testid="trone-chateau-vivant" aria-label="Le château des dimensions">
      <div className="kc-paysage" data-pause={pause}>
        <Palais
          monde={monde}
          changer={changer}
          pause={pause}
          ouvrir={onOuvrirPorte}
          habiter={habiter}
          second={second}
          associer={associer}
          dialoguer={(q) => (q === 'dark' ? onOuvrirDarkKami() : onOuvrirPlaneteKami())}
        />
      </div>
      {children}
    </section>
  );
}
