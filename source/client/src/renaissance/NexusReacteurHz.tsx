import { useEffect, useRef, useState } from 'react';
import { ecrireFusion, ecrireTeinteVisiteur, lireTeinteVisiteur, teinteSuivante } from '../nexus';
import { isStudioSoundEnabled } from '../utils/sound';
import './nexus-reacteur.css';

export const BORNE_HZ = 4000;
const cle = 'kami-nexus-frequence';
export function frequenceLocale(): number {
  try {
    const brut = localStorage.getItem(cle);
    if (brut !== null && /^\d+$/.test(brut) && Number(brut) <= BORNE_HZ) return Number(brut);
  } catch { /* Hors stockage */ }
  return 250;
}

// Les fréquences pilotent un synthétiseur et les ondes du décor.
// Elles n'augmentent ni les collisions mesurées ni la masse des planètes.
export function NexusReacteurHz({ pause }: { pause: boolean }) {
  const [hz, afficher] = useState(frequenceLocale);
  const courant = useRef(hz);
  const timer = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const [charge, marquer] = useState(false);
  const [son, entendre] = useState(isStudioSoundEnabled);
  const [teinte, choisir] = useState(() => lireTeinteVisiteur() ?? 'rouge');
  function arreter() {
    if (timer.current !== null) clearInterval(timer.current);
    timer.current = null;
    marquer(false);
  }
  useEffect(() => {
    const couper = () => {
      arreter();
      entendre(isStudioSoundEnabled());
      if (audio.current) {
        void audio.current.close().catch(() => {});
        audio.current = null;
      }
    };
    addEventListener('blur', couper);
    addEventListener('kami-studio-sound-change', couper);
    document.addEventListener('visibilitychange', couper);
    return () => {
      couper();
      removeEventListener('blur', couper);
      removeEventListener('kami-studio-sound-change', couper);
      document.removeEventListener('visibilitychange', couper);
    };
  }, []);
  const pousser = (val: number) => {
    const h = Math.min(BORNE_HZ, Math.max(0, Math.round(val)));
    courant.current = h;
    afficher(h);
    try { localStorage.setItem(cle, String(h)); } catch { /* session */ }
    window.dispatchEvent(new CustomEvent('kami:frequence', { detail: h }));
    ecrireFusion(100 * Math.sqrt(h / BORNE_HZ));
    if (h === BORNE_HZ) arreter();
  };
  const demarrer = () => {
    if (timer.current !== null || courant.current >= BORNE_HZ) return;
    marquer(true);
    timer.current = window.setInterval(() => pousser(courant.current + 50), 90);
    pousser(courant.current + 25);
  };
  function ecouter() {
    if (!isStudioSoundEnabled() || !hz || !window.AudioContext) return;
    const c = audio.current ??= new AudioContext();
    if (c.state === 'suspended') void c.resume();
    const t = c.currentTime;
    const note = c.createOscillator();
    const gain = c.createGain();
    note.frequency.value = hz;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.025, t + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    note.connect(gain).connect(c.destination);
    note.start();
    note.stop(t + 0.72);
  }
  return (
    <section className="nx-hz" data-teinte={teinte} data-charge={charge && !pause} aria-label="Fusion Nexus">
      <div className="nx-hz-titre">
        <b>Fusion Nexus</b>
        <span>{hz === 0 ? 'Repos' : hz >= BORNE_HZ ? 'Singularité' : hz >= 2000 ? 'Supernova' : hz >= 1000 ? 'Surcharge' : 'Calme'}</span>
        <output>{hz.toLocaleString('fr-FR')} Hz</output>
      </div>
      <input type="range" min="0" max={BORNE_HZ} step="1" value={hz} aria-label="Fréquence du Nexus en hertz"
        onChange={e => pousser(Number(e.currentTarget.value))} />
      <div className="nx-hz-jeu">
        <button type="button" className="nx-hz-charge" onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          demarrer();
        }} onPointerUp={arreter} onLostPointerCapture={arreter} onPointerCancel={arreter}
          onBlur={arreter}
          onKeyDown={e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) demarrer(); } }}
          onKeyUp={e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); arreter(); } }}
          onClick={e => { if (!e.detail) pousser(hz + 25); }}
        >Maintenir · Charger</button>
        <button type="button" onClick={() => pousser(hz + 1000)}>+1 000 Hz</button>
        <button type="button" onClick={() => pousser(BORNE_HZ)}>Singularité</button>
        <button type="button" disabled={!son || !hz} onClick={ecouter}>Écouter</button>
        <button type="button" onClick={() => {
          const t = teinteSuivante(teinte);
          choisir(t);
          ecrireTeinteVisiteur(t);
        }}>{teinte === 'rouge' ? 'Cyan' : 'Écarlate'}</button>
        <button type="button" onClick={() => { arreter(); pousser(0); }}>0 Hz</button>
      </div>
      <small>La fréquence règle le son et les ondes du château. Les planètes restent séparées.</small>
    </section>
  );
}
