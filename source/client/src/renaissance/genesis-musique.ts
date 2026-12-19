// Musique médiévale originale de la Chambre d'Émeraude, générée en WebAudio.
// Aucun échantillon externe : luth pincé, harpe douce et flûte lointaine
// sont synthétisés sur l'appareil, en boucle discrète.
export const CLE_MUSIQUE_CHAMBRE = 'kami-chambre-musique-medievale';
export const VOLUME_MUSIQUE_CHAMBRE = 0.045;

// Mélodie dorienne originale (fréquences en Hz), une note par pas de 0,62 s.
// 0 = silence respiré, pour laisser la pièce vivre.
export const MELODIE_MEDIEVALE: readonly number[] = [
  293.66, 0, 349.23, 440, 392, 349.23, 329.63, 0,
  293.66, 0, 440, 523.25, 493.88, 440, 392, 0,
  349.23, 0, 392, 440, 349.23, 329.63, 293.66, 0,
  246.94, 0, 293.66, 329.63, 349.23, 0, 293.66, 0,
];
// Basse de harpe, une note tenue au début de chaque mesure de 8 pas.
export const BASSE_MEDIEVALE: readonly number[] = [146.83, 174.61, 196, 146.83];
export const PAS_SECONDES = 0.62;

export function musiqueActivee(stockage: Pick<Storage, 'getItem'> | null): boolean {
  try {
    return stockage?.getItem(CLE_MUSIQUE_CHAMBRE) !== 'coupee';
  } catch {
    return true;
  }
}

export function memoriserMusique(stockage: Pick<Storage, 'setItem'> | null, active: boolean): void {
  try {
    stockage?.setItem(CLE_MUSIQUE_CHAMBRE, active ? 'active' : 'coupee');
  } catch {
    // Stockage refusé : le choix vaut pour la visite en cours.
  }
}

type Voix = { contexte: AudioContext; sortie: GainNode; minuteur: number; pas: number; prochain: number };

function pincer(voix: Voix, frequence: number, quand: number, force: number, duree: number) {
  const { contexte, sortie } = voix;
  const oscillateur = contexte.createOscillator();
  const harmonique = contexte.createOscillator();
  const gain = contexte.createGain();
  const gainHarmonique = contexte.createGain();
  oscillateur.type = 'triangle';
  oscillateur.frequency.value = frequence;
  harmonique.type = 'sine';
  harmonique.frequency.value = frequence * 2;
  gain.gain.setValueAtTime(0, quand);
  gain.gain.linearRampToValueAtTime(force, quand + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, quand + duree);
  gainHarmonique.gain.setValueAtTime(force * 0.22, quand);
  gainHarmonique.gain.exponentialRampToValueAtTime(0.0001, quand + duree * 0.55);
  oscillateur.connect(gain).connect(sortie);
  harmonique.connect(gainHarmonique).connect(sortie);
  oscillateur.start(quand);
  harmonique.start(quand);
  oscillateur.stop(quand + duree + 0.05);
  harmonique.stop(quand + duree + 0.05);
}

function fluter(voix: Voix, frequence: number, quand: number) {
  const { contexte, sortie } = voix;
  const oscillateur = contexte.createOscillator();
  const gain = contexte.createGain();
  const vibrato = contexte.createOscillator();
  const profondeur = contexte.createGain();
  oscillateur.type = 'sine';
  oscillateur.frequency.value = frequence * 2;
  vibrato.frequency.value = 4.6;
  profondeur.gain.value = frequence * 0.006;
  vibrato.connect(profondeur).connect(oscillateur.frequency);
  gain.gain.setValueAtTime(0, quand);
  gain.gain.linearRampToValueAtTime(0.16, quand + 0.18);
  gain.gain.setValueAtTime(0.16, quand + 0.75);
  gain.gain.linearRampToValueAtTime(0, quand + 1.15);
  oscillateur.connect(gain).connect(sortie);
  oscillateur.start(quand);
  vibrato.start(quand);
  oscillateur.stop(quand + 1.2);
  vibrato.stop(quand + 1.2);
}

function programmer(voix: Voix) {
  while (voix.prochain < voix.contexte.currentTime + 1.4) {
    const pas = voix.pas % MELODIE_MEDIEVALE.length;
    const note = MELODIE_MEDIEVALE[pas]!;
    if (note > 0) {
      pincer(voix, note, voix.prochain, 0.5, 1.35);
      if (pas % 8 === 4) fluter(voix, note, voix.prochain);
    }
    if (pas % 8 === 0) {
      const basse = BASSE_MEDIEVALE[Math.floor(pas / 8)]!;
      pincer(voix, basse, voix.prochain, 0.34, 3.4);
      pincer(voix, basse * 1.5, voix.prochain + PAS_SECONDES * 2, 0.16, 2.2);
    }
    voix.pas += 1;
    voix.prochain += PAS_SECONDES;
  }
}

export type MusiqueChambre = { arreter: () => void };

export function demarrerMusiqueChambre(): MusiqueChambre | null {
  const Constructeur =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Constructeur) return null;
  const contexte = new Constructeur();
  const sortie = contexte.createGain();
  sortie.gain.value = VOLUME_MUSIQUE_CHAMBRE;
  const filtre = contexte.createBiquadFilter();
  filtre.type = 'lowpass';
  filtre.frequency.value = 2600;
  sortie.connect(filtre).connect(contexte.destination);
  const voix: Voix = {
    contexte,
    sortie,
    minuteur: 0,
    pas: 0,
    prochain: contexte.currentTime + 0.08,
  };
  void contexte.resume().catch(() => undefined);
  programmer(voix);
  voix.minuteur = window.setInterval(() => programmer(voix), 300);
  let arretee = false;
  return {
    arreter() {
      if (arretee) return;
      arretee = true;
      window.clearInterval(voix.minuteur);
      const maintenant = contexte.currentTime;
      sortie.gain.cancelScheduledValues(maintenant);
      sortie.gain.setValueAtTime(sortie.gain.value, maintenant);
      sortie.gain.linearRampToValueAtTime(0, maintenant + 0.35);
      window.setTimeout(() => void contexte.close().catch(() => undefined), 450);
    },
  };
}
