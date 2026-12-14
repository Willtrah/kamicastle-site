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

it('improvise à partir de la proposition de Joanna et reprend le récit', () => {
  const dire = conversation();
  expect(dire('J’ai inventé un dragon qui a peur du vide.').texte).toContain('caméra');
  expect(dire('Dans une tour').texte).toContain('vertige');
  expect(dire('Il s’appelle Silex.').texte).toContain('Silex');
  expect(dire('Il construit un ascenseur.').texte).toContain('tour');
  const suite = dire('De quoi on parlait ?');
  expect(suite.texte).toMatch(/dragon.*tour.*Silex.*ascenseur/);
  expect(suite.memoireMaj).toBeUndefined();
  expect(dire('À toi !').texte).toContain('Silex');
  expect(dire('Ya du boulot ?').discours.recit).toBeUndefined();
});
it('corrige un élément du récit et sépare deux univers', () => {
  const dire = conversation();
  dire('J’imagine une ville sur le dos d’une tortue.');
  const modif = dire('Remplace la tortue par une baleine');
  expect(modif.texte).toContain('baleine');
  expect(modif.texte).not.toContain('tortue');
  expect(dire('Comment produire de l’électricité ?').texte).toContain('éoliennes');
  dire('J’ai imaginé un lapin bleu.');
  expect(dire('Résume notre histoire').texte).not.toContain('baleine');
  expect(dire('Autre sujet').discours.recit).toBeUndefined();
});
