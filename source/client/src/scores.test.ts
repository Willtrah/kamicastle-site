import { afterEach, expect, it, vi } from 'vitest';
import { analyserOffre } from '../../collector/scoring/score';
import { profil } from '../../shared/profil-joanna';
import { offreSchema, type Offre } from '../../shared/types';
import fichier from '../public/data/offres.json';
import { analyseMemo, preparerScores } from './scores';

const reference = offreSchema.parse(fichier.offres[0]);
const lot = (prefixe: string) => Array.from({ length: 12 }, (_, i) => ({ ...reference, id: prefixe + i }));
afterEach(() => vi.unstubAllGlobals());

it('réutilise une analyse identique et remarque un changement tardif de texte ou de pays', () => {
  const debut = 'Animation 2D et mise en scène. '.repeat(5);
  const a = { ...reference, id: 'memo', description: debut + 'abcde' };
  const b = { ...a, description: debut + 'Maya ' };
  expect(analyseMemo(a)).toBe(analyseMemo({ ...a }));
  expect(analyseMemo(b)).not.toBe(analyseMemo(a));
  const c = { ...b, lieu: { ...b.lieu, codePays: 'JP', pays: 'Japon' } };
  expect(analyseMemo(c)).not.toBe(analyseMemo(b));
  expect(analyseMemo(c)).toEqual(analyserOffre(c, profil));
});

it('conserve les scores du moteur et leur ordre quand le lot revient du calcul local', async () => {
  const offres = lot('lot');
  const resultats = offres.map((o) => analyserOffre(o, profil));
  const fin = vi.fn();
  vi.stubGlobal(
    'Worker',
    class {
      onmessage?: (e: { data: typeof resultats }) => void;
      postMessage(data: { offres: Offre[] }) {
        expect(data.offres[0]).not.toHaveProperty('contacts');
        this.onmessage?.({ data: resultats });
      }
      terminate = fin;
    },
  );
  await preparerScores(offres, new AbortController().signal);
  offres.forEach((o, i) => expect(analyseMemo(o)).toBe(resultats[i]));
  expect(fin).toHaveBeenCalledOnce();
});

it('annule une préparation dépassée et sait calculer hors ligne sans Worker', async () => {
  const c = new AbortController();
  const fin = vi.fn();
  vi.stubGlobal(
    'Worker',
    class {
      postMessage() {
        c.abort();
      }
      terminate = fin;
    },
  );
  await preparerScores(lot('abandon'), c.signal);
  expect(fin).toHaveBeenCalledOnce();
  vi.stubGlobal(
    'Worker',
    class {
      constructor() {
        throw new Error('indisponible');
      }
    },
  );
  const offres = lot('secours');
  await preparerScores(offres, new AbortController().signal);
  expect(analyseMemo(offres[0]!)).toEqual(analyserOffre(offres[0]!, profil));
});
