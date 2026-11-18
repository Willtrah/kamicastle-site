import { useCallback, useEffect, useRef, useState } from 'react';
import { normaliserRythmeKami, type EmotionKami, type ExpressionParoleKami, type RythmeKami } from '../../../../shared/parole-kami';
import { isStudioSoundEnabled } from '../../utils/sound';
import { parlerReponseKami, voixFrancaisesLocales, type EtatParoleKami, type RepliParoleKami } from '../../utils/voix-kami';

const CLE = 'kami-planete-voix-v1';
interface Preference { automatique: boolean; voixURI: string; rythme: RythmeKami }
function preference(): Preference {
  try {
    const p = JSON.parse(localStorage.getItem(CLE) ?? '{}') as Partial<Preference> | null;
    return { automatique: p?.automatique === true, voixURI: typeof p?.voixURI === 'string' ? p.voixURI : '', rythme: normaliserRythmeKami(p?.rythme) };
  } catch { return { automatique: false, voixURI: '', rythme: 'naturel' }; }
}

/** Les événements de mots mettent à jour une ref lue par le Canvas, sans rendu React par mot. */
export function useParoleKami(silence?: { readonly current: boolean }) {
  const debutPhrase = useRef(-Infinity);
  const [preferences, setPreferences] = useState(preference);
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;
  const [voix, setVoix] = useState(voixFrancaisesLocales);
  const actualiserVoix = useCallback(() => setVoix(voixFrancaisesLocales()), []);
  const [son, setSon] = useState(isStudioSoundEnabled);
  const [etat, setEtat] = useState<EtatParoleKami>('termine');
  const [raison, setRaison] = useState<RepliParoleKami>();
  const [emotionAffichee, setEmotionAffichee] = useState<EmotionKami>('douce');
  const expression = useRef<ExpressionParoleKami>({ active: false, emotion: 'douce', impulsion: -Infinity });
  const arret = useRef<(() => void) | null>(null);
  const emotion = useRef<EmotionKami>('douce');
  const arreter = useCallback(() => { arret.current?.(); arret.current = null; }, []);
  const dire = useCallback((texte: string, humeur: EmotionKami = emotion.current, automatique = false) => {
    arreter();
    debutPhrase.current = performance.now();
    emotion.current = humeur;
    setEmotionAffichee(humeur);
    expression.current = { active: false, emotion: humeur, impulsion: performance.now() };
    setRaison(undefined);
    setEtat('termine');
    if (automatique && (silence?.current || !preferencesRef.current.automatique)) return;
    arret.current = parlerReponseKami(texte, {
      emotion: humeur, voixURI: preferencesRef.current.voixURI, rythme: preferencesRef.current.rythme,
      onEtat: e => {
        const expressionPrecedente = expression.current.emotion;
        expression.current = { active: e.etat === 'parle', emotion: e.emotion, impulsion: performance.now() };
        if (e.emotion !== expressionPrecedente) setEmotionAffichee(e.emotion);
        setEtat(e.etat); // React ignore la même valeur pour les mots suivants.
        setRaison(e.raison);
      },
    });
  }, [arreter, silence]);
  const regler = (p: Partial<Preference>) => {
    arreter();
    const valeur = { ...preferencesRef.current, ...p };
    preferencesRef.current = valeur;
    setPreferences(valeur);
    try { localStorage.setItem(CLE, JSON.stringify(valeur)); } catch { /* mémoire seule */ }
  };
  useEffect(() => {
    const surSon = () => setSon(isStudioSoundEnabled());
    const synth = window.speechSynthesis;
    synth?.addEventListener('voiceschanged', actualiserVoix);
    window.addEventListener('focus', actualiserVoix);
    window.addEventListener('kami-studio-sound-change', surSon);
    return () => {
      synth?.removeEventListener('voiceschanged', actualiserVoix);
      window.removeEventListener('focus', actualiserVoix);
      window.removeEventListener('kami-studio-sound-change', surSon);
      arreter();
    };
  }, [arreter, actualiserVoix]);
  const statut = !son ? 'Le son du site est coupé.'
    : etat === 'attente' ? 'Je prépare ma voix…'
    : etat === 'parle' ? 'Je te lis ma réponse.'
    : etat === 'pause' ? 'La lecture est en pause.'
    : etat === 'texte' ? raison === 'bloquee' ? 'Touche « Écouter » pour relancer la lecture. Ma réponse reste écrite.'
      : raison === 'sans-voix' || raison === 'indisponible' ? 'Pas de voix française locale disponible. On continue à l’écrit.'
      : 'La lecture s’est interrompue. Ma réponse reste écrite, tu peux réessayer.'
    : '';
  return { dire, arreter, expression, debutPhrase, emotionAffichee, etat, statut, son, voix, preferences, regler, actualiserVoix };
}
