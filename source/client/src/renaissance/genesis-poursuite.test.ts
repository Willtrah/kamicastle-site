import {expect, it} from 'vitest';
import {detour, hauteurRoi, QueteRoyale} from './genesis-roi';
import {BORD_INTERIEUR, RAYON_MAP_GENESIS} from './genesis-pouvoirs-z';

it('descend en continu du plateau au district puis invite à la hauteur locale en bord de carte', () => {
  const roi = new QueteRoyale(false);
  const p = {x: 40, z: 0};
  const jo = Object.freeze({x: RAYON_MAP_GENESIS - .4, z: 0});
  expect(hauteurRoi(p)).toBe(0);
  expect(hauteurRoi({x: BORD_INTERIEUR, z: 0})).toBe(-24);
  let descente = false;
  let transition = 0;
  let pasMax = 0;
  for (let i = 0; i < 4200 && !roi.proche; i++) {
    const y = hauteurRoi(p);
    const x = p.x;
    roi.avancer(p, jo, -24 - y, .05, []);
    const suivant = hauteurRoi(p);
    if (suivant < 0 && suivant > -24) descente = true;
    transition = Math.max(transition, Math.abs(suivant - y));
    pasMax = Math.max(pasMax, Math.hypot(p.x - x, p.z));
  }
  expect(descente).toBe(true);
  expect(transition).toBeLessThan(.5);
  expect(pasMax).toBeLessThanOrEqual(.081);
  expect(jo.x - p.x).toBeGreaterThan(0);
  expect(jo.x - p.x).toBeLessThanOrEqual(2.6);
  expect(roi.peutDefier()).toBe(true);
});

it('corrige sa route quand Joanna tourne derrière une rangée de piliers', () => {
  const roi = new QueteRoyale(false);
  const p = {x: 80, z: -6};
  const murs = [-4, -2, 0, 2, 4].map(z => ({x: 85, z, r: 1.1, sommet: 4}));
  let marge = Infinity;
  for (let i = 0; i < 600 && !roi.proche; i++) {
    const jo = i < 50 ? {x: 93, z: -8} : {x: 92, z: 6};
    roi.avancer(p, jo, 0, .05, murs);
    for (const m of murs) marge = Math.min(marge, Math.hypot(m.x - p.x, m.z - p.z) - m.r);
  }
  expect(marge).toBeGreaterThanOrEqual(.51);
  expect(Math.hypot(p.x - 92, p.z - 6)).toBeLessThanOrEqual(2.6);
  expect(roi.peutDefier()).toBe(true);
});

it('attend une invitation autorisée à portée, puis respecte le refus pendant la visite', () => {
  const roi = new QueteRoyale(false);
  const p = {x: 80, z: 0}, jo = {x: 82, z: 0};
  roi.avancer(p, jo, 0, .05, [], false);
  expect(roi.peutDefier()).toBe(false);
  roi.avancer(p, jo, 1.5, .05, [], true);
  expect(roi.peutDefier()).toBe(false);
  roi.avancer(p, jo, 0, .05, [], true);
  expect(roi.peutDefier()).toBe(true);
  roi.refuser();
  for (let i = 0; i < 50; i++) roi.avancer(p, jo, 0, .05, []);
  const repos = {...p};
  roi.avancer(p, {x: p.x + 1, z: p.z}, 0, .05, []);
  expect(roi.peutDefier()).toBe(false);
  roi.avancer(p, {x: 105, z: 0}, 0, .05, []);
  expect(p).toEqual(repos);
});

it('salue une seule fois après la victoire et ne relance jamais le défi après rechargement', () => {
  const roi = new QueteRoyale(false);
  const p = {x: 1, z: 0}, jo = {x: 3, z: 0};
  roi.avancer(p, jo, 0, .05, []);
  roi.gagner();
  expect(roi.salut).toBeGreaterThan(0);
  roi.avancer(p, jo, 0, 3, []);
  roi.gagner();
  for (const visite of [roi, new QueteRoyale(roi.vaincu)]) {
    visite.avancer(p, jo, 0, .05, []);
    expect(visite.peutDefier()).toBe(false);
    expect(visite.salut).toBe(0);
    visite.avancer(p, {x: 15, z: 0}, 0, .05, []);
    expect(p).toEqual({x: 1, z: 0});
  }
});

it('peut proposer la course à pied contre une façade sans entrer dans le bâtiment', () => {
  const roi = new QueteRoyale(false);
  const p = {x: 66, z: 0};
  const jo = {x: 77.6, z: 0};
  const mur = {x: 80, z: 0, r: 2, sommet: 6};
  for (let i = 0; i < 300 && !roi.proche; i++) roi.avancer(p, jo, 0, .05, [mur]);
  expect(roi.peutDefier()).toBe(true);
  expect(Math.hypot(mur.x - p.x, mur.z - p.z)).toBeGreaterThanOrEqual(mur.r + .51);
});

it('contourne la bibliothèque si Joanna attend contre le mur arrière', () => {
  const roi = new QueteRoyale(false);
  const p = {x: 0, z: -35};
  const jo = Object.freeze({x: 0, z: -43.541});
  const murs = [
    {x: 0, z: -39.5, r: 3.64, sommet: 23},
    ...[-1, 1].flatMap(c => [
      {x: 9*c, z: -37.5, r: 1.75, sommet: 13},
      {x: 5.2*c, z: -41.2, r: 2.1, sommet: 17},
      {x: 2.52*c, z: -35.34, r: 1.17, sommet: 10},
      ...[4.2, 5.9, 7.44].map(x => ({x: c*x, z: -39.04, r: 2.29, sommet: 7.6})),
    ]),
  ];
  let marge = Infinity;
  for (let i = 0; i < 600 && !roi.proche; i++) {
    roi.avancer(p, jo, 0, .05, murs);
    for (const m of murs) marge = Math.min(marge, Math.hypot(p.x - m.x, p.z - m.z) - m.r);
  }
  expect(marge).toBeGreaterThanOrEqual(.51);
  expect(roi.peutDefier()).toBe(true);
  expect(Math.hypot(p.x - jo.x, p.z - jo.z)).toBeLessThanOrEqual(2.6);
});

it('ne transmet aucun parent de la grille au point de passage ni au personnage', () => {
  const roi = new QueteRoyale(false);
  const p = {x: 66, y: -24, z: 0};
  const jo = Object.freeze({x: 78, z: 0});
  const murs = Object.freeze([Object.freeze({x: 72, z: 0, r: 2, sommet: 4})]);
  const prochain = detour(p, jo, murs);
  expect(Object.keys(prochain).sort()).toEqual(['x', 'z']);
  expect(p).toEqual({x: 66, y: -24, z: 0});
  for (let i = 0; i < 300 && !roi.proche; i++) roi.avancer(p, jo, 0, .05, murs);
  expect(roi.proche).toBe(true);
  expect(Object.keys(p).sort()).toEqual(['x', 'y', 'z']);
  expect(p.y).toBe(-24);
});
