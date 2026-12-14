import { expect, it } from 'vitest';
import { repondreCerveauKami, type EtatDiscoursKami } from './cerveau-kami';

function conversation() {
  let fil: EtatDiscoursKami | undefined;
  return (message: string) => {
    const rep = repondreCerveauKami(message, { persona: 'dark', offres: [], discoursPrecedent: fil });
    fil = rep.discours;
    return rep;
  };
}

it.each([['mer', 'coquillage'], ['ciel', 'phare']])('improvise une histoire dans le décor choisi (%s)', (lieu, maison) => {
  const dire = conversation();
  expect(dire('On invente une histoire ?').texte).toContain('baleine');
  expect(dire('Dans le ' + lieu).texte).toContain('prénom');
  expect(dire('Elle s’appelle Lune').texte).toContain('Lune');
  const fin = dire('On frappe');
  expect(fin.texte).toContain(maison);
  expect(fin.texte).toContain('Lune');
  expect(fin.discours.conte).toBeUndefined();
  expect(fin.offresIds).toEqual([]);
});

it('ne transforme pas un dessin en recherche et accepte un changement de sujet', () => {
  const dire = conversation();
  expect(dire('J’ai dessiné un chat').conversationPure).toBe(true);
  expect(dire('les yeux').texte).toContain('reflet');
  dire('On invente une histoire ?');
  const suite = dire('Ya du boulot ?');
  expect(suite.discours.conte).toBeUndefined();
  expect(suite.discours.pistes).toBeDefined();
});
