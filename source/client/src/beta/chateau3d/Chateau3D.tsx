import { useLayoutEffect } from 'react';
import type { Chateau3DProps } from './types';

/**
 * Scène 3D provisoire : elle se déclare indisponible dès le montage et ne rend rien,
 * ce qui laisse le château SVG en place. L'agent suivant la remplace par la vraie scène three.js
 * en gardant ce contrat (export par défaut, props de `Chateau3DProps`).
 */
export default function Chateau3D({ onIndisponible }: Chateau3DProps) {
  // Avant la première peinture : aucun cadre vide entre le chargement et le repli.
  useLayoutEffect(() => { onIndisponible(); }, [onIndisponible]);
  return null;
}
