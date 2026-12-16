import { describe, expect, it } from 'vitest';
import { compter, simuler } from './bancJoute';
import { prochaine, ouvrirPartie } from './moteurJoute';
import { dialogues, lignes } from './repliques';
import prises from './prises.json';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Joute à deux voix du Nexus', () => {
  it('ne multiplie pas artificiellement les entrées en variant les attributs', () => {
    const banque = lignes();
    expect(banque).toHaveLength(244);
    expect(new Set(banque.map((l) => l.texte)).size).toBe(banque.length);
    for (const voix of compter()) {
      expect(voix.total).toBe(122);
      expect(Object.keys(voix.humeurs)).toHaveLength(8);
      expect(Object.keys(voix.moments)).toHaveLength(11);
      expect(Object.keys(voix.sujets)).toHaveLength(21);
    }
    for (const d of dialogues.filter((d) => d.reponse)) expect(d.reponse!.camp !== d.entree.camp).toBe(true);
  });
  it('garde une vraie réponse à l’amorce et change de sujet sur une coupure', () => {
    const depart = prochaine(ouvrirPartie('dark', 'glace', 7), 'suite', 0, () => 0);
    expect(depart.courante).toMatchObject({ camp: 'dark', sujet: 'glace' });
    const suite = prochaine(depart, 'suite', 0.9);
    expect(suite.courante).toEqual(depart.reponse);
    const coupe = prochaine(depart, 'interruption', 0);
    expect(coupe.courante).toMatchObject({ camp: 'kami', moment: 'interruption' });
    expect(coupe.courante !== depart.reponse).toBe(true);
    expect(prochaine(suite, 'suite', 0.9).courante?.moment).toBe('bascule');
  });
  it('ouvre sur le bon contexte et sélectionne l’heure de la visite', () => {
    expect(ouvrirPartie('kami', 'bureau', 0).heure).toBe('minuit');
    expect(ouvrirPartie('kami', 'bureau', 8).heure).toBe('aube');
    expect(ouvrirPartie('kami', 'bureau', 10).heure).toBe('jour');
    expect(ouvrirPartie('kami', 'bureau', 19).heure).toBe('soir');
    const p = prochaine(ouvrirPartie('kami', 'aura', 19), 'suite', 0);
    expect(p.courante).toMatchObject({ camp: 'kami', sujet: 'aura' });
  });
  it('banc de 120 joutes reproductibles sans deux transcriptions identiques', () => {
    const b = simuler();
    expect(b.doublons).toBe(0);
    expect(b.empreintes).toBe(b.nombre);
    expect(b.victoires.kami).toBeGreaterThan(0);
    expect(b.victoires.dark).toBeGreaterThan(0);
    expect(b).toEqual(simuler());
  });
  it('tranche même quand toutes les ripostes sont interrompues', () => {
    for (const camp of ['kami', 'dark'] as const) {
      let p = ouvrirPartie(camp, 'nexus', 10);
      for (let i = 0; i < 18; i++) p = prochaine(p, 'interruption', 0, () => 0.15);
      expect(p.vainqueur).toBeTruthy();
      expect(p.courante?.moment).toBe('victoire');
      expect(p.tour).toBeLessThanOrEqual(15);
      expect(p.points.kami !== p.points.dark).toBe(true);
      expect(prochaine(p, 'rire', 0)).toEqual(p);
    }
  });
  it('associe chaque phrase à la prise de son propre personnage', () => {
    for (const l of lignes()) {
      const fichier = (prises as Record<string,string>)[l.camp + '|' + l.texte];
      expect(fichier).toMatch(new RegExp('^' + l.camp + '-'));
      expect(existsSync(resolve('client/public/audio/nexus', fichier + '.mp3'))).toBe(true);
    }
  });
});
