import { PlaneteEnOrbite } from './PlaneteEnOrbite';

export function KamiEnOrbite({ anime, attente }: { anime: boolean; attente: boolean }) {
  return <PlaneteEnOrbite genre="kami" anime={anime} attente={attente} />;
}
