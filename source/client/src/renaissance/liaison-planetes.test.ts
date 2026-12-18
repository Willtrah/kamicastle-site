import { it, expect, vi, afterEach } from 'vitest';
import { creerFil } from '../../../shared/renaissance/dialogue-planetes';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});
it('Paris reÃ§oit uniquement les tours libres du salon actif', async () => {
  vi.stubGlobal('location', { origin: 'https://kamicastle.art' });
  const fetcher = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ texte: 'Une petite lune danse.' }),
  );
  vi.stubGlobal('fetch', fetcher);
  const { genererParis } = await import('./liaison-planetes');
  const fil = creerFil('kami');
  for (const q of [
    'Retiens que je prÃ©fÃ¨re les plans fixes.',
    'Reste en silence.',
    'Je cherche une gomme.',
    'Tu peux reparler.',
    'Postule pour moi.',
    'Mon mot de passe est EXEMPLE-1234',
  ])
    await fil(q, genererParis, new AbortController().signal);
  expect(fetcher).not.toHaveBeenCalled();
  await fil('DÃ©cris une lune.', genererParis, new AbortController().signal);
  const [url, init] = fetcher.mock.calls[0]!;
  expect(url).toBe('/planete/paris.php');
  expect(init.referrerPolicy).toBe('same-origin');
  expect(JSON.parse(String(init.body))).toEqual({
    planete: 'kami',
    sobre: false,
    tours: [{ role: 'user', content: 'DÃ©cris une lune.' }],
  });
});
it('Paris indisponible rend la main aux rÃ©flexes locaux', async () => {
  vi.stubGlobal('location', { origin: 'https://kamicastle.art' });
  vi.stubGlobal('fetch', async () => new Response('', { status: 429 }));
  const { genererParis } = await import('./liaison-planetes');
  expect((await creerFil('dark')('Bonjour', genererParis, new AbortController().signal)).source).toBe(
    'secours',
  );
});
