import { expect, it } from 'vitest';
import { exemples } from './exemples';
import { offreSchema, offresFichierSchema } from './types';
import { dedoublonner, estOffreEnFrance, filtresInitiaux, filtrer, fusionnerOffresActives, rangLieu, repartitionVillesFrance, villeOffreEnFrance } from './offres';
import { analyserOffre } from '../collector/scoring/score';
import { profil } from './profil-joanna';

it('12 exemples sans contacts, dates de publication ni liens actuels', () => {
  expect(exemples.offres).toHaveLength(12);
  expect(exemples.offres.every(o => o.origine === 'exemple' && o.titre.startsWith('[EXEMPLE]') && !o.contacts.length && !o.datePublication)).toBe(true);
  expect(offresFichierSchema.safeParse({ ...exemples, origine: 'reelle' }).success).toBe(false);
});
it('refuse lien script et date non ISO', () => {
  expect(offreSchema.safeParse({ ...exemples.offres[0], urlOrigine: 'javascript:alert(1)' }).success).toBe(false);
  expect(offreSchema.safeParse({ ...exemples.offres[0], dateCollecte: '123' }).success).toBe(false);
  expect(offreSchema.safeParse({ ...exemples.offres[0], dateCollecte: '2026-02-30' }).success).toBe(false);
});
it('fusionne une offre multi-source sans perdre la provenance', () => {
  const a = { ...exemples.offres[0]!, origine: 'reelle' as const, urlOrigine: 'https://studio.invalid/jobs/42' };
  const b = { ...a, id: 'autre-id', urlOrigine: 'https://agence.invalid/annonce/42', sources: [{ ...a.sources[0]!, url: 'https://agence.invalid/annonce/42' }] };
  const result = dedoublonner([a, b]); expect(result).toHaveLength(1); expect(result[0]!.sources).toHaveLength(2);
  expect(a.sources).toHaveLength(1);
});
it('conserve les références différentes avec lieu différent et refuse collision d’id', () => {
  const a = exemples.offres[0]!;
  expect(() => dedoublonner([a, { ...exemples.offres[1]!, id: a.id, origine: 'reelle' }])).toThrow('Collision');
});
it('filtres combinés réellement appliqués', () => {
  const offres = exemples.offres.map(o => ({ ...o, analyse: analyserOffre(o, profil) }));
  const result = filtrer(offres, { ...filtresInitiaux, recherche: 'Moho', specialites: ['cut_out_2d'], contrat: 'CDD', origine: 'exemple' }, {});
  expect(result.map(o => o.id)).toEqual(['exemple-8']);
  expect(filtrer(offres, { ...filtresInitiaux, statut: 'postule' }, { 'exemple-8': 'postule' }).map(o => o.id)).toEqual(['exemple-8']);
  expect(filtrer(offres, { ...filtresInitiaux, depuis: '2026-10-01' }, {})).toHaveLength(0);
});

it('compte uniquement les offres situées en France, y compris outre-mer', () => {
  const lieu = (pays: string | null, codePays: string | null) => ({ lieu: { ville: null, pays, codePays } });
  expect(estOffreEnFrance(lieu('France', 'FR'))).toBe(true);
  expect(estOffreEnFrance(lieu('France', null))).toBe(true);
  expect(estOffreEnFrance(lieu('La Réunion', 'RE'))).toBe(true);
  expect(estOffreEnFrance(lieu('Martinique', 'MQ'))).toBe(true);
  expect(estOffreEnFrance(lieu('Belgique', 'BE'))).toBe(false);
  expect(estOffreEnFrance(lieu('France', 'BE'))).toBe(false);
  expect(estOffreEnFrance(lieu(null, null))).toBe(false);
  expect(estOffreEnFrance(lieu('À distance', null))).toBe(false);
});

it('regroupe les vraies villes françaises sans inventer de ville aux annonces nationales et à distance', () => {
  const lieu = (ville: string | null, pays: string | null, codePays: string | null) => ({ lieu: { ville, pays, codePays } });
  const offres = [
    lieu('Paris', 'France', 'FR'),
    lieu('PARIS', 'France', 'FR'),
    lieu('Angoulême', 'France', 'FR'),
    lieu('Angouleme', 'France', 'FR'),
    lieu('Marseille', 'France', 'FR'),
    lieu('Paris', 'Belgique', 'BE'),
    lieu('France', 'France', 'FR'),
    lieu('À distance', 'France', 'FR'),
    lieu(null, 'France', 'FR'),
    lieu('Saint-Denis', 'La Réunion', 'RE'),
  ];
  const regroupement = repartitionVillesFrance(offres);
  expect(regroupement.villes.map(v => [v.ville, v.nombre])).toEqual([
    ['Angoulême', 2], ['Paris', 2], ['Marseille', 1], ['Saint-Denis', 1]
  ]);
  expect(regroupement.sansVille).toBe(3);
  expect(villeOffreEnFrance(lieu('France', 'France', 'FR'))).toBeNull();
  expect(villeOffreEnFrance(lieu('Paris, France', 'France', 'FR'))).toBe('Paris');
  expect(villeOffreEnFrance(lieu('Paris', 'Belgique', 'BE'))).toBeNull();
});

it('France, outre-mer et Belgique passent avant le reste de l’Europe', () => {
  const lieu = (ville: string | null, pays: string | null, codePays: string | null) => ({ lieu: { ville, pays, codePays } });
  expect(rangLieu(lieu('Paris', 'France', 'FR'))).toBe(0);
  expect(rangLieu(lieu('Valence', 'France', 'FR'))).toBe(0);
  expect(rangLieu(lieu('Avignon', 'France', 'FR'))).toBe(0);
  expect(rangLieu(lieu('Rennes', 'France', 'FR'))).toBe(0);
  expect(rangLieu(lieu('Valencia', 'Espagne', 'ES'))).toBe(2);
  expect(rangLieu(lieu('Grenoble', 'France', 'FR'))).toBe(1);
  expect(rangLieu(lieu('Saint-Denis', 'La Réunion', 'RE'))).toBe(1);
  expect(rangLieu(lieu('Liège', 'Belgique', 'BE'))).toBe(1);
  expect(rangLieu(lieu('Barcelona', 'Espagne', 'ES'))).toBe(2);
});

it('fusionnerOffresActives préserve le secours statique si la veille serveur chute brutalement', () => {
  const mk = (i: number) => ({
    ...exemples.offres[0]!,
    id: `offre-${i}`,
    origine: 'reelle' as const,
    titre: `Animateur 2D #${i}`,
    urlOrigine: `https://studio.invalid/jobs/${i}`,
    sources: [{ ...exemples.offres[0]!.sources[0]!, url: `https://studio.invalid/jobs/${i}` }],
  });
  const statique = { origine: 'reelle' as const, offres: Array.from({ length: 120 }, (_, i) => mk(i)) };
  const degradee = fusionnerOffresActives([mk(999)], statique, []);
  expect(degradee).toHaveLength(121);
  const saine = fusionnerOffresActives(Array.from({ length: 110 }, (_, i) => mk(i)), statique, []);
  expect(saine).toHaveLength(110);
});

it('dedoublonner borne le nombre de liens ajoutés pour un même sourceId', () => {
  const base = { ...exemples.offres[0]!, origine: 'reelle' as const, urlOrigine: 'https://studio.invalid/jobs/99' };
  const clones = Array.from({ length: 10 }, (_, i) => ({
    ...base,
    id: `offre-clone-${i}`,
    urlOrigine: `https://tracker.invalid/ad/${i}`,
    sources: [{ ...base.sources[0]!, url: `https://tracker.invalid/ad/${i}` }],
  }));
  const res = dedoublonner([base, ...clones]);
  expect(res).toHaveLength(1);
  expect(res[0]!.sources.length).toBeLessThanOrEqual(4);
});

