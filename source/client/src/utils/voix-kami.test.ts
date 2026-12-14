// @vitest-environment jsdom
import { readdirSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  arreterVoixKami,
  jouerJouteKamiDark,
  choisirCleVoixDarkKami,
  voixLocalesDark,
  arreterVoixKamiSi,
  fichierVoixKami,
  FICHIERS_VOIX_DARK,
  FICHIERS_VOIX_KAMI,
  parlerReponseDarkKami,
  parlerVoixKami,
} from './voix-kami';
import { avecDetailsDark, texteDark } from '../../../shared/renaissance/repliques-dark';
import { setStudioSoundEnabled } from './sound';

class Lecteur {
  static instances: Lecteur[] = [];
  currentTime = 0;
  preload = '';
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onplaying: (() => void) | null = null;
  pause = vi.fn();
  resolve!: () => void;
  reject!: (reason: Error) => void;
  play = vi.fn(() => new Promise<void>((resolve, reject) => { this.resolve = resolve; this.reject = reject; }));
  constructor(public src: string) { Lecteur.instances.push(this); }
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  vi.stubGlobal('Audio', Lecteur);
  Lecteur.instances = [];
  setStudioSoundEnabled(true);
});
afterEach(() => {
  arreterVoixKami();
  vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals();
});

it('remplace la petite voix par la grande, même si play se résout en retard', async () => {
  const finPetite = vi.fn(), debutPetite = vi.fn(), finGrande = vi.fn(), debutGrande = vi.fn();
  const stopPetite = parlerVoixKami('bienvenue', { onFin: finPetite, onDebut: debutPetite });
  const petite = Lecteur.instances[0]!;
  parlerVoixKami('planete-bonjour', { onFin: finGrande, onDebut: debutGrande });
  const grande = Lecteur.instances[1]!;
  expect(petite.pause).toHaveBeenCalledOnce();
  expect(finPetite).toHaveBeenCalledOnce();
  petite.resolve(); grande.resolve(); await Promise.resolve();
  expect(debutPetite).not.toHaveBeenCalled();
  expect(debutGrande).toHaveBeenCalledOnce();
  stopPetite(); // Un ancien composant démonté ne coupe pas le nouveau locuteur.
  expect(grande.pause).not.toHaveBeenCalled();
  grande.onended?.();
  expect(finGrande).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(31000);
  expect(finPetite).toHaveBeenCalledOnce(); expect(finGrande).toHaveBeenCalledOnce();
});
it('coupe immédiatement la voix au bouton Son coupé, même avec forcer', () => {
  const fin = vi.fn();
  parlerVoixKami('bienvenue', { onFin: fin });
  setStudioSoundEnabled(false);
  expect(Lecteur.instances[0]!.pause).toHaveBeenCalledOnce();
  expect(fin).toHaveBeenCalledOnce();
  parlerVoixKami('planete-bonjour', { forcer: true });
  expect(Lecteur.instances).toHaveLength(1);
});
it('arrête la parole quand la page est masquée', () => {
  const fin = vi.fn();
  parlerVoixKami('aide', { onFin: fin });
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(Lecteur.instances[0]!.pause).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(31000);
  expect(fin).toHaveBeenCalledOnce();
});
it('termine une seule fois lors du refus autoplay, sans synthèse système de secours', async () => {
  const fin = vi.fn(), debut = vi.fn();
  parlerVoixKami('aide', { onFin: fin, onDebut: debut });
  Lecteur.instances[0]!.reject(new Error('NotAllowedError')); await Promise.resolve();
  arreterVoixKami();
  expect(fin).toHaveBeenCalledOnce(); expect(debut).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});
it('résout les anciens noms vers les vrais fichiers sans inventer de réplique', () => {
  expect(fichierVoixKami('zero-hz')).toBe('zero_hz');
  expect(fichierVoixKami('glace')).toBe('mode_glace');
  expect(fichierVoixKami('palette-sakura')).toBe('palette_sakura');
  parlerVoixKami('inconnu');
  expect(Lecteur.instances).toHaveLength(0);
});
it('chaque réplique annoncée existe dans les médias publiés', () => {
  const fichiers = readdirSync('client/public/audio/kami-voix').filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort();
  expect([...FICHIERS_VOIX_KAMI].sort()).toEqual(fichiers);
});

it('quitter Sakura coupe sa présentation, mais pas la voix de la dimension suivante', () => {
  const finSakura = vi.fn();
  parlerVoixKami('eden-bienvenue', { onFin: finSakura });
  const sakura = Lecteur.instances[0]!;
  arreterVoixKamiSi('eden-bienvenue');
  expect(finSakura).toHaveBeenCalledOnce();
  expect(sakura.pause).toHaveBeenCalled();

  const finGlace = vi.fn();
  parlerVoixKami('glace', { onFin: finGlace });
  arreterVoixKamiSi('eden-bienvenue');
  expect(finGlace).not.toHaveBeenCalled();
});


it('chaque réplique neurale de Dark Kami existe physiquement et parlerReponseDarkKami joue le vrai MP3 studio sans robot SAPI5', async () => {
  const fichiersDark = readdirSync('client/public/audio/dark-voix')
    .filter(f => f.endsWith('.mp3'))
    .map(f => f.slice(0, -4))
    .sort();
  expect([...FICHIERS_VOIX_DARK].sort()).toEqual(fichiersDark);

  const etats: string[] = [];
  parlerReponseDarkKami('Direction ta Chambre. Tant que ce n’est pas ma Porte Interdite !', {
    onEtat: ev => etats.push(ev.etat),
  });
  expect(Lecteur.instances).toHaveLength(1);
  expect(Lecteur.instances[0]!.src).toContain('audio/dark-voix/passage-chambre.mp3');
  Lecteur.instances[0]!.resolve();
  await Promise.resolve();
  expect(etats).toContain('parle');
});

it('reconnaît la partition entière avec les espaces françaises et les apostrophes du clavier', () => {
  for (const cle of FICHIERS_VOIX_DARK) {
    const texte = texteDark(cle).replaceAll('’', "'").replace(/\s/g, ' ');
    expect(choisirCleVoixDarkKami(texte)).toBe(cle);
  }
});

it('ne remplace ni une confidence ni une absence de résultat par un succès préenregistré', () => {
  const etats: string[] = [];
  for (const texte of ['Je suis triste.', 'Aucune offre de layout en France.', 'Je n’ai rien gardé dans le carnet.', 'trouve-exact']) {
    parlerReponseDarkKami(texte, { onEtat: ev => etats.push(ev.etat) });
  }
  expect(Lecteur.instances).toHaveLength(0);
  expect(etats).toEqual(['texte', 'texte', 'texte', 'texte']);
});

it('lit le début réel, signale les détails à l’écran et modifie le débit sans changer la hauteur', () => {
  const onExtrait = vi.fn();
  parlerReponseDarkKami(avecDetailsDark('trouve-proche', 'Une piste à Lille.'), { rythme: 'pose', onExtrait });
  const a = Lecteur.instances[0]!;
  expect(a.src).toContain('trouve-proche.mp3?v=');
  expect(a).toMatchObject({ playbackRate: 0.92, preservesPitch: true });
  a.onplaying?.();
  expect(onExtrait).toHaveBeenCalledOnce();
  parlerReponseDarkKami(texteDark('reveil'), { rythme: 'vivant' });
  expect(Lecteur.instances[1]).toMatchObject({ playbackRate: 1.07, preservesPitch: true });
  expect(a.pause).toHaveBeenCalledOnce();
});

it('ne confie jamais une réponse libre de Dark à une voix distante, même mémorisée', () => {
  const moteur = Object.assign(new EventTarget(), {
    getVoices: () => [{ voiceURI: 'externe', name: 'Remy Natural', lang: 'fr-FR', localService: false }],
    speak: vi.fn(), cancel: vi.fn(),
  });
  vi.stubGlobal('speechSynthesis', moteur);
  vi.stubGlobal('SpeechSynthesisUtterance', class {});
  expect(voixLocalesDark()).toEqual([]);
  const onEtat = vi.fn();
  parlerReponseDarkKami('Une note dans le carnet.', { voixURI: 'externe', onEtat });
  vi.advanceTimersByTime(1300);
  expect(moteur.speak).not.toHaveBeenCalled();
  expect(onEtat).toHaveBeenLastCalledWith(expect.objectContaining({ etat: 'texte', raison: 'sans-voix' }));
});

it('respecte la voix locale choisie et conserve le chiffre exact dans une réponse libre', () => {
  const voix = { voiceURI: 'ici', name: 'Thomas', lang: 'fr-FR', localService: true };
  const moteur = Object.assign(new EventTarget(), {
    getVoices: () => [voix], speak: vi.fn(), cancel: vi.fn(),
  });
  vi.stubGlobal('speechSynthesis', moteur);
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  parlerReponseDarkKami('Il reste 7 fiches.', { voixURI: 'ici' });
  expect(moteur.speak).toHaveBeenCalledWith(expect.objectContaining({ text: 'Il reste 7 fiches.', voice: voix }));
  expect(Lecteur.instances).toHaveLength(0);
});

it('annule une joute pendant le silence entre deux tours si le son est coupé', () => {
  const onFin = vi.fn();
  const stop = jouerJouteKamiDark({ onFin });
  Lecteur.instances[0]!.onended?.();
  setStudioSoundEnabled(false);
  setStudioSoundEnabled(true);
  vi.advanceTimersByTime(1000);
  expect(Lecteur.instances).toHaveLength(1);
  stop();
  expect(onFin).toHaveBeenCalledOnce();
});

it('lit les détails variables avec une voix française locale même après un changement d’appareil', () => {
  const voix = { voiceURI: 'locale', name: 'Français', lang: 'fr-FR', localService: true };
  const moteur = Object.assign(new EventTarget(), {
    getVoices: () => [voix], speak: vi.fn(), cancel: vi.fn(),
  });
  vi.stubGlobal('speechSynthesis', moteur);
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} });
  parlerReponseDarkKami(avecDetailsDark('trouve-proche', 'Une piste à Lille.'), { voixURI: 'ancienne' });
  expect(moteur.speak).toHaveBeenCalledWith(expect.objectContaining({ voice: voix }));
  expect(Lecteur.instances).toHaveLength(0);
});
