import type { Monde, Seuil } from './dimensions';
import { isStudioSoundEnabled } from '../utils/sound';

const notes = {
  nuit: [392, 587, 784],
  glace: [880, 1320, 1760],
  sakura: [659, 587, 880],
  nexus: [196, 294, 494],
  bureau: [],
  vigie: [523, 784],
  atelier: [440, 554, 659],
  observatoire: [349, 523, 698],
  mur: [294, 370, 440],
  chambre: [330, 247, 165],
  pont: [784, 523],
};
let audio: AudioContext | undefined;
export function carillon(id: Monde | Seuil, calme: boolean) {
  if (calme || id === 'bureau') return;
  navigator.vibrate?.(18);
  if (!isStudioSoundEnabled() || typeof AudioContext === 'undefined') return;
  try {
    const contexte = (audio ??= new AudioContext());
    void contexte.resume().catch(() => {});
    notes[id].forEach((freq, i) => {
      const onde = contexte.createOscillator(),
        gain = contexte.createGain(),
        t = contexte.currentTime + i * 0.088;
      onde.type = id === 'nexus' ? 'triangle' : 'sine';
      onde.frequency.value = freq;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.043, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      onde.connect(gain);
      gain.connect(contexte.destination);
      onde.start(t);
      onde.stop(t + 0.5);
      onde.onended = () => {
        onde.disconnect();
        gain.disconnect();
      };
    });
  } catch {
    /* La traversée reste utilisable sans son. */
  }
}
export function Embleme({ monde }: { monde: Monde }) {
  return (
    <svg
      className="pc-embleme"
      viewBox="0 0 70 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden
    >
      {monde === 'glace' ? (
        <>
          <path d="M5 38C4 3 55 0 56 34M8 26h34M14 17h33M29 10v7m-9 0v9m18-9v9M13 26v11m14-11v11M4 38h30V35Q34 16 52 24L61 29M36 39h26v-4a9 9 0 0 0-18 0v4M3 42h62" />
          <path fill="currentColor" d="M51 39v-5q3-5 5 0v5M57 5v10M53 10h8" />
        </>
      ) : monde === 'nuit' ? (
        <>
          <path d="M34 4c-24 13-7 43 15 31C24 57 3 14 34 4Z" fill="currentColor" />
          <path d="m43 5 3 10 10 3-10 3-3 10-3-10-10-3 10-3zM58 25v8m-4-4h8" />
        </>
      ) : monde === 'sakura' ? (
        <>
          {Array.from({ length: 5 }, (_, i) => (
            <path
              key={i}
              transform={'rotate(' + 72 * i + ' 35 25)'}
              d="M35 25Q20 11 31 4L35 8L39 4Q50 11 35 25Z"
            />
          ))}
          <circle cx="35" cy="25" r="4" fill="currentColor" />
        </>
      ) : monde === 'nexus' ? (
        <>
          <circle cx="23" cy="25" r="14" />
          <circle cx="48" cy="22" r="14" />
          <path d="M6 22q-9 18 23 5t5-10M38 5q24 36 27 16" />
          <path fill="currentColor" d="m34 15 3 7 6 2-6 2-3 7-2-7-7-2 7-2z" />
        </>
      ) : (
        <path d="M11 40h48M18 39h16M26 39l-9-16 13-12 5 4-11 10 7 14m2-27q15-9 21 3l-14 8zM47 21l8 13m-13-8-4 9m12-11 7 3" />
      )}
    </svg>
  );
}
