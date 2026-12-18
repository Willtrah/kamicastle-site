import { describe, expect, it } from 'vitest';
import { Plasma } from './plasma';

function exemple() {
  let graine = 7;
  return new Plasma(() => (graine = (graine * 16807) % 2147483647) / 2147483647);
}

function naissance(dt: number) {
  const etat = exemple();
  let t = 0;
  while (!etat.fusion && t < 90000) {
    etat.avancer(t, true);
    t += dt;
  }
  expect(etat.fusion).toBe(true);
  return { etat, t };
}

describe('Plasma du Nexus', () => {
  it('un contact entrant compte une fois, deux particules qui s’éloignent ne comptent pas', () => {
    for (const sens of [1, -1]) {
      const etat = exemple();
      etat.grains.length = 2;
      for (const [i, a] of etat.grains.entries()) {
        a.x = 24 + i * 2;
        a.y = a.vy = 0;
        a.camp = 1;
        a.vx = (1 - 2 * i) * sens;
      }
      etat.avancer(0, true);
      expect(etat.hz).toBe(sens === 1 ? 1 : 0);
      expect(etat.collisions).toBe(etat.hz);
      expect(etat.pression > 0).toBe(sens === 1);
      expect(etat.grains[0]!.vx).toBeLessThan(0);
    }
  });

  it('sans paire, aucun Hz et aucune naissance, même en maintenant', () => {
    const etat = exemple();
    etat.grains.length = 1;
    for (let i = 0; i < 900; i++) etat.avancer(i * 17, true);
    expect(etat.agitation).toBeGreaterThan(0);
    expect(etat.hz).toBe(0);
    expect(etat.pression).toBe(0);
    expect(etat.fusion).toBe(false);
  });

  it('rapporte exactement les chocs du dernier intervalle glissant et l’énergie calculée sur les vitesses', () => {
    const etat = exemple();
    const totaux = [0];
    for (let i = 0; i < 155; i++) {
      etat.avancer(i * 20, true);
      totaux.push(etat.collisions);
      expect(etat.hz).toBe(etat.collisions - totaux[Math.max(0, i + 1 - 50)]!);
      const energie = etat.grains.reduce((s, a) => s + (a.vx * a.vx + a.vy * a.vy) / 2, 0);
      expect(etat.agitation).toBeCloseTo(energie / etat.masse, 8);
    }
    const avant = etat.collisions;
    etat.avancer(8100, false);
    expect(etat.hz).toBe(etat.collisions - avant);
    const apres = etat.collisions;
    expect(etat.avancer(8100, true)).toBe(false);
    expect(etat.collisions).toBe(apres);
  });

  it('interdit un déclenchement au repos et efface les impulsions en suspension', () => {
    const etat = exemple();
    etat.relancer();
    etat.avancer(0, false);
    expect(etat.pousse).toBe(true);
    etat.suspendre();
    expect(etat.pousse).toBe(false);
    expect(etat.hz).toBe(0);
    const pression = etat.pression;
    for (let i = 1; i <= 600; i++) etat.avancer(i * 17, false);
    expect(etat.pression).toBe(pression);
    expect(etat.fusion).toBe(false);
  });

  it('allège le calcul et ralentit vraiment la naissance à faible cadence', () => {
    const normal = naissance(16.67),
      moyen = naissance(33.34),
      lent = naissance(50);
    expect(normal.etat.masse).toBe(48);
    expect(moyen.etat.masse).toBe(36);
    expect(lent.etat.masse).toBe(24);
    expect(lent.t).toBeGreaterThan(moyen.t);
    expect(moyen.t).toBeGreaterThan(normal.t);
    expect(lent.etat.hz).toBeLessThan(normal.etat.hz);
    const fige = normal.etat.collisions;
    expect(normal.etat.avancer(1e6, true)).toBe(false);
    expect(normal.etat.collisions).toBe(fige);
  });

  it('les impulsions seules ne fusionnent jamais les planètes, même à pression maximale', () => {
    const etat = exemple();
    let tours = 0;
    for (let i = 0; i < 3000 && !etat.fusion; i++) {
      if (i % 240 === 0) {
        etat.relancer();
        tours++;
      }
      etat.avancer(i * 16.67, false);
    }
    expect(etat.fusion).toBe(false);
    expect(tours).toBe(13);
    for(let i=3000;i<6000&&!etat.fusion;i++) etat.avancer(i*16.67,true);
    expect(etat.fusion).toBe(true);
  });
});
