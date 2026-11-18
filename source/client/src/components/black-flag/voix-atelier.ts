import { useEffect, useRef, useState } from 'react';
import { parlerReponseKami, parlerTexteLocal, voixFrancaisesLocales, type EvenementParoleKami, type InterpretationLocale } from '../../utils/voix-kami';
import { isStudioSoundEnabled } from '../../utils/sound';
import type { Personnage, Pose } from './personnages';

const DIRECTION_DARK: InterpretationLocale = {
  choisir: (catalogue, uri) => catalogue.find(v => v.voiceURI === uri),
  prosodie: () => ({ pitch: 1, rate: 0.94 }),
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
    const options = { voixURI:uri || undefined, onEtat };
    arret.current = qui==='dark' ? parlerTexteLocal(texte,options,DIRECTION_DARK) :
      parlerReponseKami(texte,{...options,emotion:pose==='reconfort'?'rassurante':pose==='sourit'?'joyeuse':pose==='vexe'?'timide':'douce'});
  }
  return {voix,uri,choisir,parle,enCours,statut,interrompre,lire,actualiser:()=>setVoix(voixFrancaisesLocales())};
}
