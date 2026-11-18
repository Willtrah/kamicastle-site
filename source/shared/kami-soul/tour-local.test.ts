import { expect, it } from 'vitest';
import { analyserOffre } from '../../collector/scoring/score';
import { comprendre } from '../dialogue-planete';
import { exemples } from '../exemples';
import { profil } from '../profil-joanna';
import { jouerTourLocal, DIALOGUE_PLANETE, type PersonnageDialogue } from './tour-local';

it('deux identités partagent les faits et les références tout en gardant leur voix écrite', () => {
  const temoin: PersonnageDialogue<'calme'> = { id: 'temoin', emotion: () => 'calme', social: () => 'Bonjour du témoin.' };
  const offres = exemples.offres.map(o => ({ ...o, analyse: analyserOffre(o, profil) }));
  const demande = comprendre('layout à Paris');
  const kami = jouerTourLocal(DIALOGUE_PLANETE, demande, offres);
  const autre = jouerTourLocal(temoin, demande, offres);
  expect(kami.references).toContain('exemple-6');
  expect(autre.references).toEqual(kami.references);
  expect(autre.texte).toBe(kami.texte);
  expect(autre.personnage).not.toBe(kami.personnage);
  expect(autre.emotion).not.toBe(kami.emotion);
  const merci = comprendre('merci');
  expect(jouerTourLocal(temoin, merci, offres).texte).toBe('Bonjour du témoin.');
  expect(jouerTourLocal(DIALOGUE_PLANETE, merci, offres).texte).toContain('Avec plaisir');
});
