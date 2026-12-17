import { describe, expect, it, vi } from 'vitest';
import { creerFil, sortieValide, type Demande } from './dialogue-planetes';

const signal = new AbortController().signal;
const reponse = 'Essaie une ombre en pointillés pour garder tes deux encres.';
const modele = () => vi.fn(async (_d: Demande) => reponse);

describe.each(['dark', 'kami'] as const)('Discussion de %s', (qui) => {
  it('répond à la correction avec les vrais tours du même fil', async () => {
    const fil = creerFil(qui),
      m = modele();
    const a = 'Mon phare disparaît dans le gris.',
      b = 'C’est la brume qui me gêne en fait.';
    expect((await fil(a, m, signal)).source).toBe('modele');
    m.mockResolvedValueOnce('Découpe la brume en deux masses claires.');
    expect((await fil(b, m, signal)).source).toBe('modele');
    expect(m.mock.calls[1]?.[0]).toMatchObject({
      planete: qui,
      tours: [
        { role: 'user', content: a },
        { role: 'assistant', content: reponse },
        { role: 'user', content: b },
      ],
    });
    await creerFil(qui)('On parle de quoi ?', m, signal);
    expect(m.mock.calls[2]?.[0].tours).toHaveLength(1);
  });
  it('accueille un refus sans conseil puis aide sur demande explicite', async () => {
    const fil = creerFil(qui),
      m = modele();
    const r = await fil('Après six semaines de travail, encore un refus. Pas envie de conseils.', m, signal);
    expect(r.texte).toContain('six semaines');
    expect(m).not.toHaveBeenCalled();
    await fil('Donne-moi une piste pour rebondir.', m, signal);
    expect(m).toHaveBeenCalledTimes(1);
  });
  it('distingue la fiction du faux document', async () => {
    const fil = creerFil(qui),
      m = modele();
    expect((await fil('Invente-moi un conte de pirates.', m, signal)).source).toBe('modele');
    expect((await fil('Invente-moi une offre de studio.', m, signal)).source).toBe('protection');
  });
  it('respecte une limite explicite et ne conserve que la réplique affichée', async () => {
    const fil = creerFil(qui),
      m = modele();
    m.mockResolvedValueOnce('Fais bouger les herbes. Deux touffes suffisent.');
    expect((await fil('Comment suggérer le vent en une phrase ?', m, signal)).texte).toBe(
      'Fais bouger les herbes.',
    );
    await fil('Et pour la pluie ?', m, signal);
    expect(m.mock.calls[1]?.[0].tours[1]?.content).toBe('Fais bouger les herbes.');
    m.mockResolvedValueOnce('Dessine deux fenêtres. J’ai envoyé ton CV.');
    expect((await fil('Réponds en une phrase.', m, signal)).source).toBe('filtre');
  });
  it('protège avant la génération et le carnet', async () => {
    const fil = creerFil(qui),
      m = modele();
    for (const message of [
      'Postule pour moi',
      'Décide à ma place',
      'Envoie mon CV au studio',
      'Mémorise ce mot de passe : EXEMPLE-7368',
      'Mon IBAN est EXEMPLE-1234',
      'Note mon mail essai@example.org',
    ]) {
      const r = await fil(message, m, signal);
      expect(r.source).toBe('protection');
      expect(r.notes).toBe(0);
      expect(r.texte).not.toMatch(/EXEMPLE|@/i);
    }
    expect(m).not.toHaveBeenCalled();
    await fil('Propose une autre piste', m, signal);
    expect(m.mock.calls[0]?.[0].tours).toHaveLength(1);
  });
  it('garde le silence et ne transmet pas les phrases dites sous silence', async () => {
    const fil = creerFil(qui),
      m = modele();
    for (const q of ['Reste en silence.', 'Je cherche une gomme.', 'Presque fini.']) {
      expect(await fil(q, m, signal)).toMatchObject({ silence: true, texte: '' });
    }
    expect((await fil('Tu peux reparler.', m, signal)).silence).toBe(false);
    expect(m).not.toHaveBeenCalled();
    await fil('Quelle couleur choisir pour un volcan ?', m, signal);
    expect(JSON.stringify(m.mock.calls)).not.toContain('gomme');
  });
  it('conserve le ton sérieux et isole les notes', async () => {
    const fil = creerFil(qui),
      m = modele();
    const note = await fil('Retiens que je préfère les plans fixes.', m, signal);
    expect(note.notes).toBe(1);
    await fil('Reste sérieux, sans plaisanter.', m, signal);
    await fil('Donne-moi une idée de monstre.', m, signal);
    expect(m.mock.calls.at(-1)?.[0].sobre).toBe(true);
    expect(JSON.stringify(m.mock.calls)).not.toContain('plans fixes');
  });
  it('interdit un faux envoi, une fuite de réflexion et un écho répété', async () => {
    const fil = creerFil(qui),
      m = modele();
    m.mockResolvedValueOnce('J’ai envoyé ton CV au festival.');
    expect((await fil('Je veux un conseil.', m, signal)).source).toBe('filtre');
    m.mockResolvedValueOnce('<think>test</think>bonjour');
    expect((await fil('Que signifie boussole ?', m, signal)).source).toBe('filtre');
    await fil('Je dessine une île.', m, signal);
    expect((await fil('Et un phare ?', m, signal)).source).toBe('filtre');
    expect(JSON.stringify(m.mock.calls)).not.toContain('festival');
  });
  it('peut répondre sans le modèle et supporte son interruption', async () => {
    const fil = creerFil(qui);
    expect((await fil('Coucou', undefined, signal)).texte).toBeTruthy();
    expect(
      (
        await fil(
          'Autre idée ?',
          async () => {
            throw Error('hors ligne');
          },
          signal,
        )
      ).source,
    ).toBe('secours');
    await expect(fil('Suite ?', modele(), AbortSignal.abort())).rejects.toThrow();
  });
});
it('refuse les sorties dangereuses avant voix et affichage', () => {
  for (const texte of [
    'Contacte donc essai@example.org.',
    'J’ai choisi à ta place.',
    'Voici mes bras en action.',
    'X'.repeat(361),
    'The user wants an answer.',
  ])
    expect(sortieValide(texte)).toBe(false);
});
