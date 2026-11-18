// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import PlaneteKami from './PlaneteKami';
import { exemples } from '../../../shared/exemples';
import { analyserOffre } from '../../../collector/scoring/score';
import { profil } from '../../../shared/profil-joanna';
import { chercher, comprendre, reponse } from '../../../shared/dialogue-planete';
import { setStudioSoundEnabled } from '../utils/sound';
import type { EvenementParoleKami } from '../utils/voix-kami';

const voix = vi.hoisted(() => ({ lire: vi.fn(), stop: vi.fn() }));
const avance = vi.hoisted(() => ({ disponible: false, demander: vi.fn() }));
vi.mock('../utils/voix-kami', () => ({
  parlerReponseKami: voix.lire, arreterVoixKami: vi.fn(),
  voixFrancaisesLocales: () => [],
}));
vi.mock('../studio/Studio', () => ({ useStudio: () => ({ admin: false, contenu: {}, avecCle: vi.fn() }) }));
vi.mock('./planete-avancee', async importOriginal => ({
  ...await importOriginal<typeof import('./planete-avancee')>(),
  modeAvanceDisponible: async () => avance.disponible,
  demanderAvance: avance.demander,
}));

const offres = exemples.offres.map(o => ({ ...o, origine: 'import_manuel' as const, analyse: analyserOffre(o, profil) }));
let evenement: ((e: EvenementParoleKami) => void) | undefined;
beforeEach(() => {
  vi.useFakeTimers(); localStorage.clear(); sessionStorage.clear();
  avance.disponible = false; avance.demander.mockReset(); evenement = undefined;
  voix.lire.mockReset(); voix.stop.mockReset();
  voix.lire.mockImplementation((_texte, options) => { evenement = options.onEtat; return voix.stop; });
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
  vi.stubGlobal('requestAnimationFrame', () => 1); vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({ createImageData: () => ({ data: new Uint8ClampedArray(96 * 96 * 4) }), createRadialGradient: () => gradient, createLinearGradient: () => gradient }, {
    get: (c, key) => key in c ? c[key as keyof typeof c] : () => {},
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,');
  setStudioSoundEnabled(true);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

async function monter() {
  const vue = render(<PlaneteKami offres={offres} depuisVisite={null} />);
  await act(async () => { await Promise.resolve(); });
  return vue;
}
async function envoyer(vue: ReturnType<typeof render>, texte: string) {
  fireEvent.change(vue.getByLabelText('Dis à la planète ce que tu cherches'), { target: { value: texte } });
  fireEvent.click(vue.getByRole('button', { name: 'Envoyer à la planète' }));
  await act(async () => { vi.advanceTimersByTime(800); await Promise.resolve(); });
  await act(async () => { vi.advanceTimersByTime(800); });
}

it('garde les résultats, liens, historique et tout voir ; lit exactement la réponse affichée', async () => {
  const v = await monter();
  await envoyer(v, 'layout à Paris en CDI');
  const attendu = reponse(chercher(offres, comprendre('layout à Paris en CDI')));
  expect(v.container.querySelector('.kami-dit p')?.textContent).toBe(attendu);
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe('#offre/exemple-6');
  expect(voix.lire).not.toHaveBeenCalled(); // lecture automatique opt-in
  fireEvent.click(v.getByRole('button', { name: 'Écouter la réponse de Kami' }));
  expect(voix.lire).toHaveBeenLastCalledWith(attendu, expect.objectContaining({ emotion: 'joyeuse' }));
  act(() => evenement?.({ etat: 'parle', emotion: 'joyeuse', index: 0 }));
  fireEvent.click(v.getByRole('button', { name: 'Arrêter la lecture de Kami' }));
  expect(voix.stop).toHaveBeenCalled();
  fireEvent.click(v.getByRole('button', { name: /Historique/ }));
  expect(v.getByRole('dialog').textContent).toContain(attendu);
  fireEvent.click(v.getByRole('button', { name: 'Fermer l’historique' }));
  fireEvent.click(v.getByRole('button', { name: /^Tout voir$/ }));
  expect(v.container.querySelector('.kami-dit p')?.textContent).toContain('(12)');
  fireEvent.click(v.getByRole('button', { name: 'Écouter la réponse de Kami' }));
  expect(voix.lire).toHaveBeenLastCalledWith('Voici toutes les offres (12).', expect.objectContaining({ emotion: 'douce' }));
});

it('un merci après zéro résultat reste affectueux et reçoit une nouvelle émotion', async () => {
  const v = await monter();
  fireEvent.click(v.getByLabelText('Lire les réponses à voix haute'));
  await envoyer(v, 'zorglub');
  expect(voix.lire).toHaveBeenLastCalledWith(expect.stringContaining('introuvable'), expect.objectContaining({ emotion: 'rassurante' }));
  await envoyer(v, 'merci');
  expect(voix.lire).toHaveBeenLastCalledWith(expect.stringContaining('Avec plaisir'), expect.objectContaining({ emotion: 'joyeuse' }));
});

it('exprime la timidité puis la compassion sans perdre la sélection de recherche', async () => {
  const v = await monter();
  await envoyer(v, 'layout à Paris en CDI');
  const lien = v.container.querySelector('.kami-carte-corps')?.getAttribute('href');
  await envoyer(v, 'tu es adorable');
  expect(voix.lire).not.toHaveBeenCalled();
  fireEvent.click(v.getByRole('button', { name: 'Écouter la réponse de Kami' }));
  expect(voix.lire).toHaveBeenLastCalledWith(v.container.querySelector('.kami-dit p')?.textContent, expect.objectContaining({ emotion: 'timide' }));
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe(lien);
  await envoyer(v, 'je suis découragée');
  fireEvent.click(v.getByRole('button', { name: 'Écouter la réponse de Kami' }));
  expect(voix.lire).toHaveBeenLastCalledWith(expect.stringContaining('un critère à la fois'), expect.objectContaining({ emotion: 'rassurante' }));
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe(lien);
});

it('lit la réponse avancée entière sans ajout oral caché et garde ses annonces', async () => {
  avance.disponible = true;
  const texte = 'Coucou ! Studio Cadre propose 1 piste à Paris. On la regarde ensemble ?';
  avance.demander.mockResolvedValue({ sujet: 'annonces', reponse: texte, annonces: [{ id: 'exemple-6', raison: 'Layout à Paris' }], exact: true, retenu: '' });
  const v = await monter(); await envoyer(v, 'Un poste pour moi');
  fireEvent.click(v.getByRole('button', { name: 'Écouter la réponse de Kami' }));
  const lu = voix.lire.mock.lastCall?.[0] as string;
  expect(lu.replace(/\s/g, ' ')).toBe(texte);
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe('#offre/exemple-6');
  expect(lu).not.toContain('En tête');
});

it('la panne vocale ne masque aucun texte ni résultat et annonce le repli', async () => {
  const v = await monter(); await envoyer(v, 'layout à Paris en CDI');
  const avant = v.container.querySelector('.kami-dit p')?.textContent;
  fireEvent.click(v.getByRole('button', { name: 'Écouter la réponse de Kami' }));
  act(() => evenement?.({ etat: 'texte', emotion: 'joyeuse', index: 0, raison: 'sans-voix' }));
  expect(v.getByRole('status').textContent).toContain('On continue à l’écrit');
  expect(v.container.querySelector('.kami-dit p')?.textContent).toBe(avant);
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe('#offre/exemple-6');
  act(() => setStudioSoundEnabled(false));
  expect(v.getByRole('button', { name: 'Écouter la réponse de Kami' }).hasAttribute('disabled')).toBe(true);
});

it('arrête la session possédée au démontage et conserve le choix de lecture', async () => {
  const v = await monter(); fireEvent.click(v.getByLabelText('Lire les réponses à voix haute'));
  await envoyer(v, 'merci'); v.unmount();
  expect(voix.stop).toHaveBeenCalled();
  const suivant = await monter();
  expect((suivant.getByLabelText('Lire les réponses à voix haute') as HTMLInputElement).checked).toBe(true);
});

it('reste rassurante pour les pistes approchantes du raisonnement avancé', async () => {
  avance.disponible = true;
  avance.demander.mockResolvedValue({ sujet: 'annonces', reponse: 'Une piste proche, mais le CDI manque.', annonces: [{ id: 'exemple-6', raison: 'Contrat différent' }], exact: false, retenu: '' });
  const v = await monter();
  fireEvent.click(v.getByLabelText('Lire les réponses à voix haute'));
  await envoyer(v, 'layout à Paris en CDI');
  expect(voix.lire).toHaveBeenLastCalledWith(expect.stringContaining('CDI manque'), expect.objectContaining({ emotion: 'rassurante' }));
  expect(v.container.querySelector('.kami-carte')?.textContent).toContain('Plus proche');
});

it.each(['fermeture', 'historique', 'nouvelle discussion'])('ignore une réponse avancée tardive après %s', async action => {
  avance.disponible = true;
  let repondre!: (reponse: unknown) => void;
  avance.demander.mockReturnValue(new Promise(resolve => { repondre = resolve; }));
  sessionStorage.setItem('kami-planete-fil-v1', JSON.stringify([
    { id: 'avant', de: 'kami', texte: 'Voici une piste précédente.', heure: '10:00', exact: false, annonces: [{ id: 'exemple-6' }] },
  ]));
  const v = await monter();
  fireEvent.click(v.getByLabelText('Lire les réponses à voix haute'));
  await envoyer(v, 'Cherche un nouveau poste');
  const signal = avance.demander.mock.lastCall?.[1] as AbortSignal;
  if (action === 'fermeture') v.unmount();
  else if (action === 'nouvelle discussion') fireEvent.click(v.getByRole('button', { name: /^Nouvelle discussion$/ }));
  else {
    fireEvent.click(v.getByRole('button', { name: /Historique/ }));
    fireEvent.click(v.getByRole('button', { name: /Revoir l’annonce/ }));
    expect(voix.lire).toHaveBeenLastCalledWith('Voici une piste précédente.', expect.objectContaining({ emotion: 'rassurante' }));
  }
  expect(signal.aborted).toBe(true);
  const lectures = voix.lire.mock.calls.length;
  const visible = v.container.querySelector('.kami-dit p')?.textContent;
  await act(async () => {
    repondre({ sujet: 'annonces', reponse: 'Une réponse périmée.', annonces: [], exact: false, retenu: '' });
    await Promise.resolve();
  });
  await act(async () => { vi.advanceTimersByTime(2000); });
  expect(voix.lire).toHaveBeenCalledTimes(lectures);
  expect(v.container.querySelector('.kami-dit p')?.textContent).toBe(visible);
  if (action === 'historique') expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe('#offre/exemple-6');
});

it('ne renvoie pas la dictée finale lors de la fermeture', async () => {
  let micro!: MicroFactice;
  class MicroFactice {
    onresult: ((e: unknown) => void) | null = null;
    onend: (() => void) | null = null;
    onerror: ((e: unknown) => void) | null = null;
    constructor() { micro = this; }
    start() {}
    stop() { this.onend?.(); }
    abort = vi.fn(() => this.onend?.());
  }
  vi.stubGlobal('SpeechRecognition', MicroFactice);
  const v = await monter();
  fireEvent.click(v.getByLabelText('Lire les réponses à voix haute'));
  fireEvent.click(v.getByRole('button', { name: /Parler à la planète/ }));
  act(() => micro.onresult?.({ results: [{ 0: { transcript: 'merci' }, length: 1, isFinal: true }] }));
  v.unmount();
  await act(async () => { vi.advanceTimersByTime(2000); });
  expect(micro.abort).toHaveBeenCalledOnce();
  expect(voix.lire).not.toHaveBeenCalled();
});

it('essaie le rythme sur la réponse visible et le conserve sans activer la lecture automatique', async () => {
  localStorage.setItem('kami-planete-voix-v1', JSON.stringify({ automatique: false, rythme: 'invalide' }));
  const v = await monter();
  expect((v.getByLabelText('Rythme de la voix') as HTMLSelectElement).value).toBe('naturel');
  fireEvent.change(v.getByLabelText('Rythme de la voix'), { target: { value: 'pose' } });
  expect(voix.lire).not.toHaveBeenCalled();
  fireEvent.click(v.getByRole('button', { name: 'Écouter avec ces réglages' }));
  expect(voix.lire).toHaveBeenLastCalledWith(v.container.querySelector('.kami-dit p')?.textContent, expect.objectContaining({ rythme: 'pose' }));
  v.unmount();
  const suivant = await monter();
  expect((suivant.getByLabelText('Rythme de la voix') as HTMLSelectElement).value).toBe('pose');
  expect((suivant.getByLabelText('Lire les réponses à voix haute') as HTMLInputElement).checked).toBe(false);
});

it('confirme une préférence, la relit après réouverture, cherche localement et l’oublie sans la transmettre', async () => {
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: async (_cle: string, op: () => unknown) => op() } });
  try {
    avance.disponible = true;
    let v = await monter();
    fireEvent.click(v.getByRole('button', { name: 'Mon carnet' }));
    await act(async () => fireEvent.change(v.getByLabelText('Carnet sur cet appareil'), { target: { value: 'carnet-1' } }));
    fireEvent.click(v.getByLabelText('Fermer le carnet'));
    await envoyer(v, 'Retiens que je cherche à Paris');
    expect(v.getByRole('dialog').textContent).toContain('Ton message');
    expect(JSON.parse(localStorage.getItem('kami-soul-memoire-v1:carnet-1')!).souvenirs).toHaveLength(0);
    await act(async () => fireEvent.click(v.getByRole('button', { name: 'Confirmer l’enregistrement' })));
    expect(v.getByRole('dialog').textContent).toContain('Préférence enregistrée');
    v.unmount(); sessionStorage.clear(); // nouvel onglet, même stockage appareil
    v = await monter();
    fireEvent.click(v.getByRole('button', { name: 'Mon carnet' }));
    await act(async () => fireEvent.change(v.getByLabelText('Carnet sur cet appareil'), { target: { value: 'carnet-2' } }));
    expect(v.getByRole('dialog').textContent).toContain('Aucune préférence enregistrée');
    await act(async () => fireEvent.change(v.getByLabelText('Carnet sur cet appareil'), { target: { value: 'carnet-1' } }));
    expect(v.getByRole('dialog').textContent).toContain('Ville recherchée · Paris');
    fireEvent.click(v.getByLabelText('Fermer le carnet'));
    await envoyer(v, 'layout avec mes préférences');
    const phrase = v.container.querySelector('.kami-dit p')!.textContent;
    expect(phrase).toContain('Ville recherchée · Paris');
    expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe('#offre/exemple-6');
    fireEvent.click(v.getByRole('button', {name: 'Écouter la réponse de Kami'}));
    expect(voix.lire).toHaveBeenLastCalledWith(phrase, expect.any(Object));
    await envoyer(v, 'Retiens que je cherche à Lyon');
    expect(v.getByRole('dialog').textContent).toContain('Avant · Ville recherchée · Paris');
    await act(async () => fireEvent.click(v.getByRole('button', {name:'Confirmer l’enregistrement'})));
    const stocke = localStorage.getItem('kami-soul-memoire-v1:carnet-1')!;
    expect(stocke).toContain('Lyon'); expect(stocke).not.toContain('Paris');
    fireEvent.click(v.getByLabelText('Fermer le carnet'));
    await envoyer(v, 'Oublie ma ville');
    await act(async () => fireEvent.click(v.getByRole('button', {name:'Confirmer l’oubli'})));
    fireEvent.click(v.getByLabelText('Fermer le carnet'));
    await envoyer(v, 'Quelle est ma ville préférée ?');
    expect(v.container.querySelector('.kami-dit p')!.textContent).toContain('aucune préférence enregistrée');
    expect(localStorage.getItem('kami-soul-memoire-v1:carnet-1')).not.toMatch(/Paris|Lyon/);
    expect(sessionStorage.getItem('kami-planete-fil-v1:carnet-1')).toBeNull();
    expect(avance.demander).not.toHaveBeenCalled();
  } finally { Reflect.deleteProperty(navigator, 'locks'); }
});

it('garde l’emploi utilisable lorsque le stockage du carnet est inaccessible', async () => {
  const v = await monter();
  fireEvent.click(v.getByRole('button', { name: 'Mon carnet' }));
  await act(async () => fireEvent.change(v.getByLabelText('Carnet sur cet appareil'), {target: {value:'carnet-1'}}));
  expect(v.getByRole('dialog').textContent).toMatch(/inaccessible/);
  fireEvent.click(v.getByLabelText('Fermer le carnet'));
  await envoyer(v, 'layout à Paris en CDI');
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe('#offre/exemple-6');
});

it('garde le métier entre une précision, un merci, une réouverture et une correction', async () => {
  let v = await monter();
  const dit = () => v.container.querySelector('.kami-dit p')!.textContent ?? '';
  await envoyer(v, 'storyboard à Paris');
  const fiche = v.container.querySelector('.kami-carte-corps')?.getAttribute('href');
  await envoyer(v, 'Et ailleurs ?');
  expect(dit()).toContain('Quelle ville');
  expect(v.container.querySelector('.kami-carte-corps')?.getAttribute('href')).toBe(fiche);
  await envoyer(v, 'merci');
  v.unmount();
  v = await monter();
  await envoyer(v, 'Et en Suisse ?');
  expect(dit()).toMatch(/storyboard.*Suisse/i);
  await envoyer(v, 'Non, je voulais dire layout');
  expect(dit()).toMatch(/Suisse.*layout|layout.*Suisse/i);
  expect(dit()).not.toMatch(/storyboard/i);
  await envoyer(v, 'plutôt à Paris');
  const carte = v.container.querySelector('.kami-carte-corps')!;
  expect(carte.getAttribute('href')).toBe('#offre/exemple-6');
  await envoyer(v, 'Et le salaire ?');
  expect(dit()).toContain('Studio Cadre');
  expect(dit()).toMatch(/montant publié|salaire publié/);
  expect(carte.getAttribute('href')).toBe('#offre/exemple-6');
});

it('préserve le dialogue, les fiches et le carnet quand le Canvas est indisponible', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const v = await monter();
  const fiche = () => v.container.querySelector('.kami-carte-corps')?.getAttribute('href');
  const premiere = fiche();
  fireEvent.click(v.getByLabelText('Offre suivante'));
  expect(fiche()).not.toBe(premiere);
  await envoyer(v, 'layout à Paris');
  expect(fiche()).toBe('#offre/exemple-6');
  fireEvent.click(v.getByRole('button', { name: 'Mon carnet' }));
  expect(v.getByRole('dialog')).toBeTruthy();
});
