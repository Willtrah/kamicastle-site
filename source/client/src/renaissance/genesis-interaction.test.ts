import { BATIMENT_ANNONCE } from './genesis-voiture';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Offre } from '../../../shared/types';
import {
  annonceAccessible, studioAccessible,
  derniereTrouvaille,
  lireEtatRetour,
  planeteAInteragir,
  positionMessager,
  SPAWN_JOANNA,
  type EtatRetourGenesis,
} from './genesis-interaction';

const offre = (id: string, entreprise: string, dateCollecte: string, origine: Offre['origine'] = 'reelle'): Offre => ({
  id,
  origine,
  titre: 'Animatrice 2D',
  entreprise,
  lieu: { ville: 'Paris', pays: 'France', codePays: 'FR' },
  teletravail: 'hybride',
  contrat: 'CDD',
  dureeLibelle: null,
  experienceLibelle: null,
  datePublication: dateCollecte,
  dateCollecte,
  description: 'Poste réel',
  urlOrigine: 'https://example.com/offre',
  sources: [{ sourceId: 'test', nom: 'Source', url: 'https://example.com/offre', vuLe: dateCollecte }],
  contacts: [],
  contactsNote: null,
});

describe('interaction explicite dans la Chambre', () => {
  it('garde un point de départ sûr au centre de la cour', () => {
    expect(Math.hypot(SPAWN_JOANNA.x, SPAWN_JOANNA.z)).toBeLessThan(10);
    expect(SPAWN_JOANNA.y).toBe(0);
  });

  it('signale une planète proche sans ouvrir quoi que ce soit au contact', () => {
    const astres = [
      { id: 'kami' as const, x: -4.6, z: 2.4 },
      { id: 'dark' as const, x: 4.6, z: 2.4 },
    ];
    expect(planeteAInteragir({ x: -4.6, z: 2.4 }, astres)).toBe('kami');
    expect(planeteAInteragir({ x: 4.2, z: 2.4 }, astres)).toBe('dark');
    expect(planeteAInteragir({ x: 0, z: 5.6 }, astres)).toBeNull();
  });

  it('ne contient ni escorte imposée ni ouverture automatique au contact', () => {
    const monde = readFileSync(new URL('./genesis-monde.ts', import.meta.url), 'utf8');
    expect(monde).toContain('compagnonVol === astre.id');
    expect(monde).toContain('Compagnon explicite seulement');
    expect(monde).not.toContain('astreArme');
    expect(monde).not.toContain('peinent à suivre');
    expect(monde).toContain('planeteAInteragir');
  });

  it('restaure exactement position, orientation, caméra, nuage et vol', () => {
    const etat: EtatRetourGenesis = {
      x: 1.25, y: 3.4, z: -2.75, rotationY: 2.1, yaw: -0.7, tilt: 0.42,
      distance: 7.3, vol: true, altitude: 3.4, boost: 3,
      nuageX: 1.25, nuageY: 3.62, nuageZ: -2.75,
      mode: 'voiture', voitureX: -5.47, voitureZ: -3.59,
      voitureRotationY: 0.99, voitureVitesse: 0,
    };
    expect(lireEtatRetour(JSON.stringify(etat))).toEqual(etat);
    const booste={...etat,mode:'z',vol:false,propulsion:true};
    expect(lireEtatRetour(JSON.stringify(booste))).toEqual(booste);
    expect(lireEtatRetour(JSON.stringify({...etat,mode:'pied',propulsion:true}))?.propulsion).toBeUndefined();
    expect(lireEtatRetour('{"x":1,"z":2}')).toBeNull();
    expect(lireEtatRetour('cassé')).toBeNull();
  });

  it('choisit la dernière trouvaille Ninja réelle, sinon le catalogue réel', () => {
    const catalogue = [
      offre('catalogue-recent', 'Studio Catalogue', '2026-12-19'),
      offre('exemple', 'Faux Studio', '2026-12-20', 'exemple'),
    ];
    const ninja = [
      offre('eclaireur-ancien', 'Studio Ancien', '2026-12-18'),
      offre('eclaireur-dernier', 'Studio Ninja', '2026-12-19'),
    ];
    expect(derniereTrouvaille(catalogue, ninja)?.entreprise).toBe('Studio Ninja');
    expect(derniereTrouvaille(catalogue)?.entreprise).toBe('Studio Catalogue');
    expect(derniereTrouvaille([])).toBeNull();
  });

  it('fait voler le messager haut, en périphérie et sans contact', () => {
    const a = positionMessager(0);
    const b = positionMessager(20);
    expect(Math.hypot(a.x, a.z)).toBeGreaterThan(8);
    expect(a.y).toBeGreaterThan(4.7);
    expect(b).not.toEqual(a);
    expect(positionMessager(20, true)).toEqual(positionMessager(0, true));
  });
});

describe('Accès volontaire à un studio depuis le ciel',()=>{
  const proches=[{x:0,z:10,id:'a'},{x:0,z:-5,id:'b'}];
  const auto={x:0,z:0,rotationY:0,vitesse:0};
  it.each(['pied','z','nuage'] as const)('choisit le bâtiment le plus proche en mode %s',mode=>{
    expect(studioAccessible({x:0,z:0},proches,mode,12)?.id).toBe('b');
    expect(studioAccessible({x:12,z:10},proches,mode,0)).toBeUndefined();
  });
  it('conserve le freinage obligatoire au volant',()=>{
    expect(studioAccessible(auto,proches,'voiture',-.18)).toBeUndefined();
    expect(studioAccessible(auto,proches,'voiture',.01)?.id).toBe('b');
  });
  it('ouvre aussi la dernière annonce en vol et garde le seuil piéton',()=>{
    const toit={x:BATIMENT_ANNONCE.x,z:BATIMENT_ANNONCE.z};
    for (const mode of ['nuage','z'] as const)expect(annonceAccessible(toit,mode,auto)).toBe(true);
    expect(annonceAccessible(toit,'pied',auto)).toBe(false);
  });
});
