import { expect, it } from 'vitest';
import { relireCV } from './coach-cv';
it('resserre la phrase en gardant le rôle, les chiffres et les limites déclarés',()=>{
  const avant='Dans le cadre de mon stage, j’ai effectué la vérification des 12 fichiers avec une tutrice. Je ne maîtrise pas Maya.';
  const r=relireCV(avant);
  expect(r.original).toBe(avant);
  expect(r.proposition).toBe('Pendant mon stage, j’ai vérifié les 12 fichiers avec une tutrice. Je ne maîtrise pas Maya.');
});
it('demande le fait manquant et préserve les titres cités',()=>{
  expect(relireCV('J’ai fait un peu de tout.')).toMatchObject({proposition:null,question:expect.stringContaining('réellement')});
  expect(relireCV('Affiche du film « Des des » pour pour une association.').proposition).toBe('Affiche du film « Des des » pour une association.');
  expect(relireCV('Je débute en animation.').proposition).toBeNull();
});

it('place les annotations sur les mots d’origine et conserve contribution, quantités et noms',()=>{
  const original='Je viens de De Gaulle. J’ai aidé à la préparation des 12 décors. « dans dans » puis pour pour un stage.';
  const r=relireCV(original);
  expect(r.proposition).toBe('Je viens de De Gaulle. J’ai aidé à préparer les 12 décors. « dans dans » puis pour un stage.');
  expect(r.corrections.map(c=>original.slice(c.debut,c.fin))).toEqual(['J’ai aidé à la préparation des','pour pour']);
  expect(relireCV('Affiche « pour pour un film').proposition).toBeNull();
});
