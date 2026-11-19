import { expect, it } from 'vitest';
import { comparer, indexer, verifierRecu, type Lot } from './protocole';

it('compare des identifiants stables, refuse les doublons, les corps modifiés et les champs libres', async () => {
  const lot: Lot = { domaine: 'registre', edition: 'a'.repeat(40), fiches: [
    { cle: 'entite:nexus', champs: ['Nexus'] }, { cle: 'entite:porte', champs: ['Porte'] },
  ] };
  const avant = await indexer(lot);
  const apres = await indexer({ ...lot, fiches: [{ cle: 'entite:nexus', champs: ['Nexus vivant'] }, { cle: 'entite:sakura', champs: ['Sakura'] }] });
  expect(comparer(apres, await verifierRecu(avant, 'registre'))).toEqual({
    ajouts: ['entite:sakura'], changements: ['entite:nexus'], retraits: ['entite:porte'], stables: 0,
  });
  await expect(indexer({ ...lot, fiches: [...lot.fiches, ...lot.fiches] })).rejects.toThrow(/ambiguë/);
  await expect(verifierRecu({ ...avant, lignes: avant.lignes.slice(1) }, 'registre')).rejects.toThrow(/Empreinte/);
  await expect(verifierRecu({ ...avant, note: 'contenu privé' }, 'registre')).rejects.toThrow(/Format/);
  await expect(verifierRecu(avant, 'offres')).rejects.toThrow(/source/);
});
