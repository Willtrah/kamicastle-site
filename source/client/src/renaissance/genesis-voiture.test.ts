import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  arretDevantAnnonce,
  BATIMENT_ANNONCE,
  commandeVersCible,
  conduireVoiture,
  VOITURE_DEPART,
  voitureProche,
} from './genesis-voiture';

describe('voiture facultative de Joanna', () => {
  it('attend garée pendant que Joanna commence à pied', () => {
    expect(VOITURE_DEPART.vitesse).toBe(0);
    expect(voitureProche({ x: 0, z: 5.63 }, VOITURE_DEPART)).toBe(true);
    const monde = readFileSync(new URL('./genesis-monde.ts', import.meta.url), 'utf8');
    expect(monde).toContain("let mode: ModeGenesis = etatRetour?.mode ?? 'pied'");
    expect(monde).not.toContain("mode: ModeGenesis = 'voiture'");
  });

  it('accélère, freine, recule et ne pivote pas à l’arrêt', () => {
    let etat = VOITURE_DEPART;
    for (let i = 0; i < 40; i++) etat = conduireVoiture(etat, { gaz: 1, direction: 0 }, 1 / 60);
    expect(etat.vitesse).toBeGreaterThan(2.5);
    // L’emplacement est incliné. L’accélération doit suivre le cap, quel que soit le stationnement.
    const dx=etat.x-VOITURE_DEPART.x, dz=etat.z-VOITURE_DEPART.z, angle=VOITURE_DEPART.rotationY;
    expect(dx*Math.sin(angle)+dz*Math.cos(angle)).toBeGreaterThan(1);
    expect(dx*Math.cos(angle)-dz*Math.sin(angle)).toBeCloseTo(0,5);
    const avantFrein = etat.vitesse;
    for (let i = 0; i < 40; i++) etat = conduireVoiture(etat, { gaz: -1, direction: 0 }, 1 / 60);
    expect(etat.vitesse).toBeLessThan(avantFrein);
    const immobile = conduireVoiture(VOITURE_DEPART, { gaz: 0, direction: 1 }, 1 / 60);
    expect(immobile.rotationY).toBe(VOITURE_DEPART.rotationY);
  });

  it('tourne dans le sens demandé en roulant', () => {
    const roulant = { ...VOITURE_DEPART, vitesse: 3 };
    const droite = conduireVoiture(roulant, { gaz: 0.4, direction: 1 }, 1 / 60);
    const gauche = conduireVoiture(roulant, { gaz: 0.4, direction: -1 }, 1 / 60);
    expect(droite.rotationY).toBeLessThan(roulant.rotationY);
    expect(gauche.rotationY).toBeGreaterThan(roulant.rotationY);
  });

  it('conduit au clic vers le stationnement puis exige un arrêt pour interagir', () => {
    let etat = { ...VOITURE_DEPART };
    for (let i = 0; i < 900; i++) {
      const commande = commandeVersCible(etat, { x: BATIMENT_ANNONCE.arretX, z: BATIMENT_ANNONCE.arretZ });
      etat = conduireVoiture(etat, commande, 1 / 60);
      if (commande.arrivee && Math.abs(etat.vitesse) < 0.18) break;
    }
    expect(arretDevantAnnonce(etat)).toBe(true);
    expect(arretDevantAnnonce({ ...etat, vitesse: 1.2 })).toBe(false);

    // Même arrivée avec de gros pas de temps (téléphone chargé / rendu logiciel).
    let grosPas = { ...VOITURE_DEPART, rotationY: 0.4, vitesse: 2.4 };
    for (let i = 0; i < 240; i++) {
      const commande = commandeVersCible(grosPas, { x: BATIMENT_ANNONCE.arretX, z: BATIMENT_ANNONCE.arretZ });
      if (commande.arrivee) { grosPas = { ...grosPas, vitesse: 0 }; break; }
      grosPas = conduireVoiture(grosPas, commande, 0.2);
    }
    expect(arretDevantAnnonce(grosPas)).toBe(true);
  });
});

it('la dérive se résorbe quand le volant revient au centre',()=>{
  let v=conduireVoiture({...VOITURE_DEPART,vitesse:11},{direction:1,gaz:1},.05);
  expect(v.derive).toBeGreaterThan(0);
  for(let i=0;i<20;i++)v=conduireVoiture(v,{direction:0,gaz:0},.05);
  expect(v.derive).toBeLessThan(.001);
});
