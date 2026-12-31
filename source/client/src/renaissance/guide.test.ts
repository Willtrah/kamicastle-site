import { describe, it, expect, vi } from 'vitest';
import type { OffreAnalysee as Offre } from '../../../shared/types';
import { creerFil } from '../../../shared/renaissance/dialogue-planetes';
import { guide } from './guide';
import { scenarioMetier } from './nexus/scenarioMetier';
import prises from './nexus/prises.json';
import { existsSync } from 'node:fs';

describe('Missions des deux planètes', () => {
  const pistes = Array.from({ length: 7 }, (_, i) => ({
    ...offres[1]!,
    id: 'réf/' + i,
    entreprise: ['Studio A', 'MadLab Animations', 'Ankama Games', 'FauxAnkama', 'Autre'][i] || 'Studio',
    description: 'Layout · référence artistique Ankama',
    datePublication: '2026-12-' + (20 + i),
    analyse: {
      ...offres[1]!.analyse, score: 88 - i,
      pointsForts: ['Harmony'],
      manques: [{ terme: 'anglais', categorie: 'langue' as const, message: 'Détail privé' }],
    },
  }));
  it.each(['kami','dark'] as const)('cherche Ankama par employeur seul dans le salon %s', planete => {
    const lire = guide(planete, () => [...pistes, { ...pistes[1]!, id: 'demo', origine: 'exemple' },
      { ...pistes[0]!, id: 'court', entreprise: 'Pixel' }, { ...pistes[0]!, id: 'long', entreprise: 'Pixel Bleu' }]);
    expect(lire('Offres chez Ankama')?.liens.map(l => l.href)).toEqual([
      '#offre/r%C3%A9f%2F2', '#offre/r%C3%A9f%2F1', '#offres',
    ]);
    expect(lire('Entreprise Studio A')?.liens.map(l => l.href)).toEqual(['#offre/r%C3%A9f%2F0', '#offres']);
    expect(lire('Offres chez Pixel Bleu')?.liens.map(l => l.href)).toEqual(['#offre/long', '#offres']);
    const vide = guide(planete, () => [pistes[0]!])('Ankama');
    expect(vide?.liens[0]?.href).toBe('#offres/historique');
    expect(vide?.texte).toMatch(/Aucune fiche/);
  });
  it('repère les autres studios par métier, sans doublon ni offre du groupe Ankama', () => {
    const lire=guide('kami',()=>pistes.map((o,i)=>({...o, entreprise:i===3?'Studio A':o.entreprise,
      titre:'Layout artist',analyse:{...o.analyse,specialites:['layout_posing']}})));
    const resultat=lire('Autres studios')!;
    expect(resultat.liens.map(v=>v.href)).toEqual(['#offre/r%C3%A9f%2F0','#offre/r%C3%A9f%2F4','#offre/r%C3%A9f%2F5','#offres']);
  });
  it('Kami motive ses choix et Dark Kami compare les limites sans confondre fiche et CV', () => {
    const statut = { 'réf/0': 'ecartee', 'réf/1': 'postule', 'réf/2': 'reponse' } as const;
    const kami = guide('kami', () => pistes, () => statut);
    const dark = guide('dark', () => pistes, () => statut);
    const choix = kami('Mes meilleures pistes')!;
    expect(choix.liens).toHaveLength(4);
    expect(choix.liens[0]).toMatchObject({ href: '#offre/r%C3%A9f%2F3', detail: expect.stringContaining('Harmony') });
    expect(choix.liens[0]?.detail).toContain('23/12/2026');
    const avis = dark('Comparer mes pistes')!;
    expect(avis.texte).toContain('1 point d’avance');
    expect(avis.liens).toHaveLength(3);
    expect(avis.liens[0]?.detail).toContain('anglais');
    expect(avis.liens[0]?.detail).not.toContain('Détail privé');
    expect(dark('La suite')?.liens[0]?.href).toBe('#offre/r%C3%A9f%2F5');
    expect(kami('Offres chez Ankama')?.liens).toHaveLength(3);
  });
  it.each(['kami', 'dark'] as const)('garde la recherche et les conseils de %s hors du modèle', async planete => {
    const lire = guide(planete, () => pistes);
    const fil = creerFil(planete, q => lire(q)?.texte);
    const gen = vi.fn(async (_d: unknown) => 'Une lueur.');
    const envoyer = (q: string) => fil(q, gen, new AbortController().signal);
    for (const q of ['Mes meilleures pistes', 'Comparer mes pistes', 'Offres chez Ankama', 'Quelles offres pour mon profil ?']) {
      expect((await envoyer(q)).source).toBe('reflexe');
    }
    expect(gen).not.toHaveBeenCalled();
    await envoyer('Imagine un phare en sucre.');
    expect(gen.mock.calls[0]?.[0]).toMatchObject({ tours: [{ role: 'user', content: 'Imagine un phare en sucre.' }] });
  });
});
const offres = ['Poseur de vitrine', 'Layout artist', 'Character posing artist', 'Storyboard artist'].map(
  (titre, i) =>
    ({
      id: String(i),
      origine: i === 3 ? 'exemple' : 'reelle',
      titre,
      description: 'Équipe test',
      entreprise: 'Studio fictif',
      lieu: { ville: 'Lyon' },
      analyse: { score: 90 - i, specialites: ['layout_posing'] },
    }) as unknown as Offre,
);
describe('Habitants du château', () => {
  it.each(['dark', 'kami'] as const)('le guide de %s consulte la Vigie localement', async (planete) => {
    const lire = guide(planete, () => offres);
    const gen = vi.fn(async (_d: unknown) => 'Une lune bleue.');
    const fil = creerFil(planete, (q) => lire(q)?.texte);
    const ecrire = (q: string) => fil(q, gen, new AbortController().signal);
    expect((await ecrire('Tu peux voir les offres ?')).texte).toMatch(/3 fiches/);
    expect((await ecrire('Et les offres en posing à Lyon ?')).texte).toMatch(/2 fiches/);
    const rep = await ecrire('Compare les deux premières');
    expect(rep.texte).toContain('Layout artist');
    expect(rep.texte).not.toContain('Poseur');
    expect((await ecrire('Tu connais le site ?')).texte).toContain('château');
    await ecrire('Postule pour moi');
    expect(gen).not.toHaveBeenCalled();
    await ecrire('Imagine un phare en sucre.');
    expect(gen).toHaveBeenCalledTimes(1);
    expect(gen.mock.calls[0]?.[0]).toMatchObject({
      tours: [{ role: 'user', content: 'Imagine un phare en sucre.' }],
    });
  });
  it('les 16 répliques ont chacune une prise audio', () => {
    const textes = new Set<string>();
    for (const [numero, n] of [6, 6, 4].entries())
      for (let i = 0; i < n; i++) {
        const l = scenarioMetier(numero).ligne(
          { camp: i % 2 ? 'dark' : 'kami', texte: '', sujet: 'nexus', moment: 'pique', humeur: 'calme' },
          i + 1,
          false,
        );
        textes.add(l.texte);
        const f = (prises as Record<string, string>)[l.camp + '|' + l.texte];
        expect(existsSync('client/public/audio/nexus/' + f + '.mp3')).toBe(true);
      }
    expect(textes.size).toBe(16);
  });
});

it.each(['kami','dark'] as const)('la Vigie de %s explique les données réellement disponibles',async planete=>{
 const liste=offres.map((o,i)=>({...o,id:String(i),description:'Pas de télétravail',teletravail:i===0?'sur_site' as const:'total' as const}));
 const lire=guide(planete,()=>liste);
 const fil=creerFil(planete,q=>lire(q)?.texte);
 const r=await fil('As-tu accès aux offres du site ?',undefined,new AbortController().signal);
 expect(r.texte).toContain('3 fiches');
 const reponse=lire('Combien d’offres en télétravail ?');
 expect(reponse?.texte).toContain('2 fiches');
 expect(reponse?.liens.map(l=>l.href)).not.toContain('#offre/0');
 expect(lire('Comment fonctionne le Roi des Pingouins ?')?.liens[0]?.href).toBe('#emeraude');
});

it.each(['kami','dark'] as const)('le guide de %s ne ressort jamais une fiche retirée au changement de page',planete=>{
 let catalogue=[...offres,...offres.slice(0,2).map((o,i)=>({...o,id:'bis'+i,analyse:{...o.analyse,score:61-i}}))];
 const lire=guide(planete,()=>catalogue);
 expect(lire('Tu as accès à toutes les offres du site ?')?.texte).toMatch(/5 fiches/);
 catalogue=catalogue.filter(o=>o.id!=='bis0');
 expect(lire('La suite')?.liens.map(l=>l.href)).toEqual(['#offre/bis1','#offres']);
 expect(lire('La dernière')?.liens[0]?.href).toBe('#offre/bis1');
 expect(lire('Des offres à Atlantis ?')?.liens).toHaveLength(1);
});
