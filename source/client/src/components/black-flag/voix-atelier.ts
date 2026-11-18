import { useEffect, useRef, useState } from 'react';
import { parlerReponseKami, parlerTexteLocal, voixFrancaisesLocales, type EvenementParoleKami, type InterpretationLocale } from '../../utils/voix-kami';
import { isStudioSoundEnabled } from '../../utils/sound';
import type { EmotionKami } from '../../../../shared/parole-kami';
import type { Personnage, Pose } from './personnages';

const TON_DARK: Record<EmotionKami, { pitch:number; rate:number }> = {
  douce:{pitch:1,rate:.94}, curieuse:{pitch:1.02,rate:.96}, joyeuse:{pitch:1.02,rate:.99},
  rassurante:{pitch:.99,rate:.9}, timide:{pitch:1.01,rate:.92}, surprise:{pitch:1.04,rate:1.01},
};
const NUANCES: Partial<Record<Pose,EmotionKami>> = {
  ecoute:'rassurante', reconfort:'rassurante', concentre:'douce', curieuse:'curieuse', jauge:'curieuse',
  garde:'douce', rose:'surprise', vexe:'timide', pudique:'timide', baille:'rassurante',
  sourit:'joyeuse', clin:'joyeuse', 'demi-sourire':'joyeuse',
};
const DIRECTION_DARK: InterpretationLocale = {
  choisir: (catalogue, uri) => catalogue.find(v => v.voiceURI === uri),
  prosodie: emotion => TON_DARK[emotion],
};
export function useVoixAtelier(qui: Personnage) {
  const [voix,setVoix] = useState(voixFrancaisesLocales);
  const [uri, choisir] = useState('');
  const [parle, setParle] = useState(false);
  const [enCours,setEnCours] = useState(false);
  const [statut,setStatut] = useState('');
  const arret = useRef<(() => void) | null>(null);
  useEffect(()=>{
    const synth = window.speechSynthesis;
    const recharger = () => setVoix(voixFrancaisesLocales());
    synth?.addEventListener?.('voiceschanged',recharger);
    return ()=>{ synth?.removeEventListener?.('voiceschanged',recharger); arret.current?.(); };
  },[]);
  function interrompre() { arret.current?.(); arret.current=null; setEnCours(false); setParle(false); setStatut(''); }
  function lire(texte: string, pose: Pose) {
    interrompre();
    if (!isStudioSoundEnabled()) { setStatut('Le son du site est coupé. La réponse reste à l’écran.'); return; }
    if (qui==='dark' && !voix.some(v=>v.voiceURI===uri)) { setStatut('Choisis une voix française locale pour Dark Kami.'); return; }
    const onEtat = ({etat,raison}: EvenementParoleKami) => {
      setParle(etat==='parle'); setEnCours(etat!=='termine' && etat!=='texte');
      setStatut(etat==='texte' ? (raison==='sans-voix'?'Aucune voix française locale disponible.':'La lecture est indisponible. La réponse reste à l’écran.') : '');
    };
    const options = { voixURI:uri || undefined, onEtat, emotion:NUANCES[pose] ?? 'douce' };
    arret.current = qui==='dark' ? parlerTexteLocal(texte,options,DIRECTION_DARK) :
      parlerReponseKami(texte,options);
  }
  return {voix,uri,choisir,parle,enCours,statut,interrompre,lire,actualiser:()=>setVoix(voixFrancaisesLocales())};
}
