// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import { Atelier } from '../components/black-flag/Atelier';
import { parlerTexteLocal, arreterVoixKami, arreterVoixKamiSi, parlerReponseKami, parlerVoixKami, voixFrancaisesLocales } from './voix-kami';
import { setStudioSoundEnabled } from './sound';
import type { EvenementParoleKami } from './voix-kami';

class Enonce {
  voice: SpeechSynthesisVoice | null = null;
  lang = ''; rate = 1; pitch = 1; volume = 1;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onboundary: ((e: { charIndex: number }) => void) | null = null;
  onpause: (() => void) | null = null;
  onresume: (() => void) | null = null;
  constructor(public text: string) {}
}
const locale = { name: 'Camille', lang: 'fr-FR', localService: true, default: true, voiceURI: 'local-fr' } as SpeechSynthesisVoice;
const distante = { ...locale, name: 'Distante', localService: false, voiceURI: 'distant-fr' };
const anglais = { ...locale, lang: 'en-US', voiceURI: 'local-en' };
let voix: SpeechSynthesisVoice[];
let synth: EventTarget & { getVoices: () => SpeechSynthesisVoice[]; speak: ReturnType<typeof vi.fn>; cancel: ReturnType<typeof vi.fn>; paused: boolean; resume: ReturnType<typeof vi.fn> };
let enonces: Enonce[];
let etats: EvenementParoleKami[];
const etat = () => etats.at(-1);
const lire = (texte = 'Coucou ! Voici 3 offres à Paris.') => parlerReponseKami(texte, { emotion: 'joyeuse', onEtat: e => etats.push(e) });

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  voix = [distante, anglais, locale]; enonces = []; etats = [];
  synth = Object.assign(new EventTarget(), { getVoices: () => voix, speak: vi.fn((u: Enonce) => enonces.push(u)), cancel: vi.fn(), paused: false, resume: vi.fn(() => { synth.paused = false; }) });
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', Enonce);
  vi.stubGlobal('Audio', vi.fn(class { preload = ''; currentTime = 0; pause = vi.fn(); play = vi.fn(() => Promise.resolve()); }));
  setStudioSoundEnabled(true);
});
afterEach(() => { arreterVoixKami(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('lit la conclusion visible de Dark si la lecture interrompt le compliment', () => {
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches:false }));
  const atelier = render(createElement(Atelier));
  try {
    fireEvent.click(atelier.getByText('Voix du personnage'));
    fireEvent.change(atelier.getByLabelText(/Voix française locale/), { target:{value:locale.voiceURI} });
    fireEvent.click(atelier.getByRole('button',{name:'T’es adorable'}));
    expect(atelier.getByText('Adorable. Moi ?')).toBeTruthy();
    fireEvent.click(atelier.getByRole('button',{name:'Lire la réponse'}));
    const visible = atelier.getByText(/C’est la température de mon atmosphère/).textContent;
    expect(enonces[0]?.voice).toBe(locale);
    expect(enonces[0]?.rate).toBe(1.01);
    act(()=>{ for (let i=0;i<enonces.length;i++) { enonces[i]!.onstart?.(); enonces[i]!.onend?.(); vi.advanceTimersByTime(200); } });
    expect(enonces.map(u=>u.text).join('')).toBe(visible);
    expect(atelier.queryByText('Adorable. Moi ?')).toBeNull();
  } finally { atelier.unmount(); }
});

it('ne lit que le texte reçu, avec une voix locale française et une prosodie douce', () => {
  const texte = '3 annonces à Paris. Aucun CDI ; Studio Éclat, 72,5 %.';
  lire(texte);
  expect(etat()?.etat).toBe('attente');
  for (let i = 0; i < enonces.length; i++) {
    const u = enonces[i]!;
    expect(u.voice).toBe(locale); expect(u.lang).toBe('fr-FR');
    expect(u.rate).toBe(1.03); expect(u.pitch).toBe(1.12);
    u.onstart?.(); u.onend?.(); vi.advanceTimersByTime(220);
  }
  expect(enonces.map(u => u.text).join('')).toBe(texte);
  expect(etat()?.etat).toBe('termine');
  vi.advanceTimersByTime(0); expect(vi.getTimerCount()).toBe(0);
  expect(Audio).not.toHaveBeenCalled();
});

it('attend les voix tardives puis se désabonne après le démarrage', () => {
  voix = []; lire(); expect(enonces).toHaveLength(0);
  voix = [locale]; synth.dispatchEvent(new Event('voiceschanged'));
  expect(enonces).toHaveLength(1);
  synth.dispatchEvent(new Event('voiceschanged')); expect(enonces).toHaveLength(1);
});

it('retrouve une voix tardive sans événement, avec une attente bornée et nettoyée', () => {
  voix = []; const stop = lire();
  vi.advanceTimersByTime(500); expect(enonces).toHaveLength(0);
  voix = [locale]; vi.advanceTimersByTime(250);
  expect(enonces).toHaveLength(1);
  vi.advanceTimersByTime(250); expect(enonces).toHaveLength(1);
  stop(); vi.advanceTimersByTime(0); expect(vi.getTimerCount()).toBe(0);
});

it('relance un moteur resté en pause et applique le rythme sans changer la phrase', () => {
  synth.paused = true;
  parlerReponseKami('Je suis là. On regarde ensemble ?', { emotion: 'douce', rythme: 'pose' });
  expect(synth.resume).toHaveBeenCalledOnce();
  expect(enonces[0]?.text).toBe('Je suis là. ');
  expect(enonces[0]?.rate).toBeCloseTo(0.864);
  enonces[0]!.onstart?.(); enonces[0]!.onend?.(); vi.advanceTimersByTime(220);
  expect(enonces[1]?.rate).toBeCloseTo(0.882);
  expect(synth.resume).toHaveBeenCalledOnce();
});

it('refuse la voix distante, y compris si elle était sélectionnée, sans inventer un MP3', () => {
  voix = [distante, anglais];
  expect(voixFrancaisesLocales()).toEqual([]);
  parlerReponseKami('Merci !', { voixURI: distante.voiceURI, onEtat: e => etats.push(e) });
  vi.advanceTimersByTime(1500);
  expect(etat()).toMatchObject({ etat: 'texte', raison: 'sans-voix' });
  expect(synth.speak).not.toHaveBeenCalled(); expect(Audio).not.toHaveBeenCalled();
  vi.advanceTimersByTime(0); expect(vi.getTimerCount()).toBe(0);
});

it('honore le choix local ; une voix disparue revient à une autre voix locale seulement', () => {
  const seconde = { ...locale, name: 'Autre', voiceURI: 'local-2', default: false };
  voix.push(seconde);
  parlerReponseKami('Coucou', { voixURI: seconde.voiceURI }); expect(enonces[0]?.voice).toBe(seconde);
  parlerReponseKami('Bonjour', { voixURI: 'disparue' }); expect(enonces[1]?.voice).toBe(locale);
});

it('synchronise début, mots, pause, reprise et fin ; jamais une estimation de durée', () => {
  lire('Coucou ! Tout doux.'); const u = enonces[0]!;
  expect(etat()?.etat).toBe('attente');
  u.onstart?.(); expect(etat()?.etat).toBe('parle');
  u.onboundary?.({ charIndex: 3 }); expect(etat()?.index).toBe(3);
  u.onpause?.(); u.onboundary?.({ charIndex: 5 }); expect(etat()?.etat).toBe('pause');
  u.onresume?.(); expect(etat()?.etat).toBe('parle');
  u.onend?.(); expect(enonces).toHaveLength(1); expect(etat()?.etat).toBe('attente');
  vi.advanceTimersByTime(155); const v = enonces[1]!;
  v.onstart?.(); expect(etat()?.index).toBe(9);
  v.onend?.(); expect(etat()?.etat).toBe('termine');
});

it('annule les callbacks et nettoyages anciens sans couper le locuteur suivant', () => {
  const stop = lire(); const ancien = enonces[0]!;
  const debut = ancien.onstart, fin = ancien.onend, erreur = ancien.onerror;
  lire('Une autre réponse.'); const courant = enonces[1]!;
  const annulations = synth.cancel.mock.calls.length;
  stop(); debut?.(); fin?.(); erreur?.({ error: 'interrupted' });
  expect(synth.cancel).toHaveBeenCalledTimes(annulations);
  expect(enonces).toHaveLength(2);
  courant.onstart?.(); expect(etat()?.etat).toBe('parle');
});

it.each(['son', 'onglet', 'arrêt'])('coupe immédiatement en cas de %s, même avant le début', action => {
  const stop = lire(); const debut = enonces[0]!.onstart;
  if (action === 'son') setStudioSoundEnabled(false);
  else if (action === 'onglet') { vi.spyOn(document, 'hidden', 'get').mockReturnValue(true); document.dispatchEvent(new Event('visibilitychange')); }
  else stop();
  debut?.();
  expect(etat()?.etat).toBe('termine'); expect(synth.cancel).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(0); expect(vi.getTimerCount()).toBe(0);
});

it('retire l’attente voiceschanged lors de la sortie et ne repart pas en arrière-plan', () => {
  voix = []; const stop = lire(); stop();
  voix = [locale]; synth.dispatchEvent(new Event('voiceschanged')); vi.advanceTimersByTime(8000);
  expect(synth.speak).not.toHaveBeenCalled(); vi.advanceTimersByTime(0); expect(vi.getTimerCount()).toBe(0);
});

it('garde le texte en cas de refus autoplay, de moteur bloqué ou de panne après une phrase', () => {
  lire(); enonces[0]!.onerror?.({ error: 'not-allowed' });
  expect(etat()).toMatchObject({ etat: 'texte', raison: 'bloquee' });
  lire(); vi.advanceTimersByTime(6000); expect(etat()?.raison).toBe('delai');
  lire(); enonces[2]!.onstart?.(); enonces[2]!.onend?.(); vi.advanceTimersByTime(220);
  enonces[3]!.onerror?.({ error: 'synthesis-failed' });
  expect(etat()).toMatchObject({ etat: 'texte', raison: 'erreur' });
  expect(Audio).not.toHaveBeenCalled(); vi.advanceTimersByTime(0); expect(vi.getTimerCount()).toBe(0);
});

it('ne reste pas en parole si le moteur ne signale jamais la fin', () => {
  lire(); enonces[0]!.onstart?.(); vi.advanceTimersByTime(12000);
  expect(etat()).toMatchObject({ etat: 'texte', raison: 'delai' });
});

it('préserve le canal unique MP3 / voix dynamique et la sortie de Sakura', async () => {
  lire(); parlerVoixKami('aide'); await Promise.resolve();
  expect(etat()?.etat).toBe('termine'); expect(synth.cancel).toHaveBeenCalledOnce();
  lire(); arreterVoixKamiSi('eden-bienvenue');
  expect(etat()?.etat).toBe('attente');
});

it('sans API, sans texte ou son coupé : aucun démarrage, sans exception', () => {
  vi.stubGlobal('SpeechSynthesisUtterance', undefined); lire();
  expect(etat()).toMatchObject({ etat: 'texte', raison: 'indisponible' });
  lire(''); expect(etat()?.etat).toBe('termine');
  setStudioSoundEnabled(false); lire(); expect(synth.speak).not.toHaveBeenCalled();
});

it('annule le silence entre phrases sans lancer un ancien énoncé après la nouvelle réponse', () => {
  lire('Tu veux regarder ? On y va.');
  enonces[0]!.onstart?.(); enonces[0]!.onend?.();
  vi.advanceTimersByTime(60);
  lire('Une autre piste.');
  vi.advanceTimersByTime(300);
  expect(enonces.map(e => e.text)).toEqual(['Tu veux regarder ? ', 'Une autre piste.']);
});

it('respecte une distribution de voix explicite sans emprunter la voix de la planète', () => {
  const direction = { choisir: (catalogue: readonly SpeechSynthesisVoice[], uri?: string) => catalogue.find(v => v.voiceURI === uri), prosodie: () => ({ pitch: 1, rate: 0.93 }) };
  parlerTexteLocal('Une piste.', {}, direction);
  vi.advanceTimersByTime(1500); expect(enonces).toHaveLength(0);
  parlerTexteLocal('La même piste.', { voixURI: locale.voiceURI }, direction);
  expect(enonces[0]).toMatchObject({ voice: locale, text: 'La même piste.', pitch: 1, rate: 0.93 });
});
