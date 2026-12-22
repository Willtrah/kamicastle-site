import { dateFiche, destinations } from './tableau';
import { describe, expect, it } from 'vitest';
import { cible, jour, preparer, type Carte } from './fiches';
import { comparer, lotSchema, offresDuLot } from './lot';
import { fusionnerOffresActives } from '../../shared/offres';

const date = '2026-12-18T07:30:00.000Z';
const modele: Carte = {
  nom: 'Jobotropo',
  url: 'https://www.jobotropo.com/jobs/123456789',
  titre: 'Animation 2D cut-out',
  studio: 'Studio Aquarelle',
  lieu: 'Paris',
  pays: 'France',
  date: '2026-12-04',
  tags: 'Harmony · CDD',
  texte: 'Série animée. Une adresse non retenue dans un extrait : equipe@exemple.fr',
};
function piste(variantes: Partial<Carte> = {}) {
  const p = preparer({ ...modele, ...variantes }, date);
  if (!p) throw Error('Carte de contrôle non reconnue');
  return p;
}

describe('Prospecteur du Nexus', () => {
  it('lit les dates françaises et filtre ancienneté, futures et zones hors Europe', () => {
    expect(jour('publiée le 4 décembre 2026')).toBe('2026-12-04');
    expect(jour('31 février 2026')).toBe('');
    for (const changement of [
      { date: '2026-09-10' },
      { date: '2027-01-03' },
      { date: '' },
      { pays: 'Canada', lieu: 'Vancouver' },
      { texte: '' },
    ])
      expect(preparer({ ...modele, ...changement }, date)).toBeNull();
  });
  it('sépare métiers recherchés et pistes voisines', () => {
    expect(cible('Animateur 2D cut-out')?.annexe).toBe(false);
    expect(cible('Storyboard artist')?.annexe).toBe(true);
    expect(cible('Technicienne vidéo mapping')?.proche).toBe('Vidéo mapping');
    expect(cible('Character Layout')?.proche).toBe('Layout et poses');
    expect(cible('3D rigging')).toBeNull();
  });
  it('ne transmet aucune adresse de membre et refuse les sources arbitraires', () => {
    const p = piste();
    expect(p.offre.description).not.toContain('@');
    expect(p.offre.contacts).toEqual([]);
    const lot = {
      genereLe: date,
      moteur: 'lexical',
      sources: [{ nom: 'Jobotropo', lues: 1, indisponible: false }],
      pistes: [p],
    };
    expect(lotSchema.safeParse(lot).success).toBe(true);
    p.offre.urlOrigine = 'https://www.jobotropo.com/jobs/123456789?redir=1';
    expect(lotSchema.safeParse(lot).success).toBe(false);
  });
  it('compare au catalogue et au lot, sans écraser une fiche ou publier de doublon', () => {
    const p = piste();
    const autre = piste({ titre: 'Animateur 2D', url: 'https://www.jobotropo.com/jobs/777' });
    const different = piste({ studio: 'Lanterne', url: 'https://www.jobotropo.com/jobs/888' });
    const catalogue = [{ ...p.offre, origine: 'import_manuel' as const }];
    const avant = JSON.stringify(catalogue);
    const tri = comparer([p, autre, different, different], catalogue);
    expect(tri.dejaVues).toBe(2);
    expect(tri.aVoir).toEqual([different]);
    expect(tri.douteuses).toEqual([autre]);
    expect(JSON.stringify(catalogue)).toBe(avant);
  });
});

describe('publication Agent Ninja dans les annonces générales', () => {
  it('expose la source et dédoublonne avec le catalogue commun', () => {
    const p = piste();
    const lot = lotSchema.parse({
      genereLe: date,
      moteur: 'lexical',
      sources: [{ nom: 'Jobotropo', lues: 1, indisponible: false }],
      pistes: [p, p],
    });
    const publiees = offresDuLot(lot);
    expect(publiees[0]?.sources[0]?.nom).toBe('Agent Ninja · Jobotropo');
    const catalogue = fusionnerOffresActives(null, { origine: 'reelle', offres: [p.offre] }, publiees);
    expect(catalogue).toHaveLength(1);
    expect(catalogue[0]?.sources.some((source) => source.nom === 'Agent Ninja · Jobotropo')).toBe(true);
  });
});


it('lit la date publiée du bon lien et ferme la navigation aux URL étrangères',()=>{
  const lien='https://job-boards.greenhouse.io/spcareers/jobs/364';
  expect(destinations('spcareers',[lien,lien,lien+'?retour=x',lien+'/apply',lien.replace('spcareers','nmcareers'),lien.replace('https','http')])).toEqual([lien]);
  const html=JSON.stringify([{absolute_url:lien+'0',published_at:'2026-01-01T10:00:00Z'},{absolute_url:lien,published_at:'2026-02-20T10:00:00Z'}]);
  expect(dateFiche(html,lien)).toEqual('2026-02-20');
  expect(dateFiche(html.replace('02-20','02-31'),lien)).toBe('');
  expect(dateFiche(html.replaceAll('published_at','updated_at'),lien)).toBe('');
});
