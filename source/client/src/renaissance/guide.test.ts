import { describe, it, expect, vi } from 'vitest';
import type { OffreAnalysee as Offre } from '../../../shared/types';
import { creerFil } from '../../../shared/renaissance/dialogue-planetes';
import { guide } from './guide';
import { scenarioMetier } from './nexus/scenarioMetier';
import prises from './nexus/prises.json';
import { existsSync } from 'node:fs';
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
