import { useEffect, useRef, useState } from 'react';
import { ecrireFusion, ecrireTeinteVisiteur, lireTeinteVisiteur, teinteSuivante } from '../nexus';
import { ecrireFrequence, frequenceLocale, intensiteOnde, pasCurseur, singularite, suivreFrequence, vitessePluie } from '../frequence-nexus';
import { isStudioSoundEnabled } from '../utils/sound';
import './nexus-reacteur.css';

const chiffres = new Intl.NumberFormat('fr-FR');
const court = new Intl.NumberFormat('fr-FR', { notation: 'scientific', maximumSignificantDigits: 6 });

export function NexusReacteurHz({ pause }: { pause: boolean }) {
  const [hz, afficher] = useState(frequenceLocale);
  const courant = useRef(hz);
  const timer = useRef<number | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const [charge, marquer] = useState(false);
  const [son, entendre] = useState(isStudioSoundEnabled);
  const [teinte, choisir] = useState(() => lireTeinteVisiteur() ?? 'rouge');
  // Une graduation stable pendant le glissement, puis une nouvelle plage si nécessaire.
  const [pasFixe, fixer] = useState<bigint | null>(null);
  const pas = pasFixe && hz <= pasFixe * singularite ? pasFixe : pasCurseur(hz);
  const exact = chiffres.format(hz) + ' Hz';
  function arreter() {
    if (timer.current !== null) clearInterval(timer.current);
    timer.current = null;
    marquer(false);
  }
  useEffect(() => {
    const quitter = suivreFrequence(valeur => {
      courant.current = valeur;
      afficher(valeur);
      if (!valeur) arreter();
    });
    const couper = () => {
      arreter();
      entendre(isStudioSoundEnabled());
      if (audio.current) {
        void audio.current.close().catch(() => {});
        audio.current = null;
      }
    };
    addEventListener('blur', arreter);
    addEventListener('kami-studio-sound-change', couper);
    document.addEventListener('visibilitychange', arreter);
    return () => {
      quitter();
      couper();
      removeEventListener('blur', arreter);
      removeEventListener('kami-studio-sound-change', couper);
      document.removeEventListener('visibilitychange', arreter);
    };
  }, []);
  const pousser = (val: bigint) => {
    const avant = intensiteOnde(courant.current);
    ecrireFrequence(val);
    const apres = intensiteOnde(val);
    if (!val || avant !== apres) ecrireFusion(100 * apres);
  };
  const demarrer = () => {
    if (timer.current !== null) return;
    marquer(true);
    fixer(null);
    pousser(courant.current + 25n);
    let pasCharge = 50n, t = 0;
    timer.current = window.setInterval(() => {
      pousser(courant.current + pasCharge);
      if (++t % 8 === 0) pasCharge *= 2n;
    }, 100);
  };
  function zero() {
    arreter();
    fixer(null);
    pousser(0n);
  }
  function ecouter() {
    if (!isStudioSoundEnabled() || !hz || !window.AudioContext) return;
    const c = audio.current ??= new AudioContext();
    if (c.state === 'suspended') void c.resume();
    const t = c.currentTime;
    const note = c.createOscillator();
    const gain = c.createGain();
    // L'aperçu suit la vitesse ressentie du décor, dans un registre confortable.
    note.frequency.value = 100 + 90 * vitessePluie(hz);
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
        <span>{hz === 0n ? 'Repos' : hz >= singularite ? 'Singularité' : hz >= 2000n ? 'Supernova' : hz >= 1000n ? 'Surcharge' : 'Calme'}</span>
        <output aria-live={charge ? 'off' : 'polite'} title={exact}>{hz.toString().length > 12 ? court.format(hz) + ' Hz' : exact}</output>
      </div>
      <input type="range" min="0" max={Number(singularite)} step="1" value={Number(hz / pas)}
        aria-label="Fréquence du Nexus en hertz" aria-valuetext={exact}
        onKeyDown={() => fixer(pas)} onKeyUp={() => fixer(null)} onBlur={() => fixer(null)}
        onPointerDown={() => fixer(pas)} onPointerUp={() => fixer(null)} onPointerCancel={() => fixer(null)}
        onChange={e => pousser(BigInt(e.currentTarget.value) * pas)} />
      <div className="nx-hz-jeu">
        <button type="button" className="nx-hz-charge" onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          demarrer();
        }} onPointerUp={arreter} onLostPointerCapture={arreter} onPointerCancel={arreter}
          onBlur={arreter}
          onKeyDown={e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) demarrer(); } }}
          onKeyUp={e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); arreter(); } }}
          onClick={e => { if (!e.detail) pousser(courant.current + 25n); }}
        >Maintenir pour charger</button>
        <button type="button" onClick={() => pousser(courant.current + 1000n)}>+1 000 Hz</button>
        <button type="button" className="nx-hz-zero" onPointerDown={e => { if (e.button === 0) zero(); }} onClick={() => { if (courant.current) zero(); }}>↺ Remettre à zéro</button>
        <button type="button" onClick={() => pousser(hz < singularite ? singularite : hz * 10n)}>{hz < singularite ? 'Singularité' : 'Multiplier par 10'}</button>
        <button type="button" disabled={!son || !hz} onClick={ecouter}>Écouter</button>
        <button type="button" onClick={() => {
          const t = teinteSuivante(teinte);
          choisir(t);
          ecrireTeinteVisiteur(t);
        }}>{teinte === 'rouge' ? 'Cyan' : 'Écarlate'}</button>
      </div>
      <small>Plus tu charges, plus les signes défilent vite. Les planètes restent séparées.</small>
    </section>
  );
}
