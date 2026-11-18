import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Decor } from './Decor';
import { useVoixAtelier } from './voix-atelier';
import { Visage } from './Visage';
import { intentionScene, reactionScene, type Geste, type Personnage, type Pose, type Reaction } from './personnages';
import './black-flag.css';

const PALETTES = ['Prune de lune', 'Bleu brume', 'Sauge dorée'];
const GESTES: [Geste,string][] = [['sommeil','Tu dors ?'],['compliment','T’es adorable'],['blague','Te taquiner'],['porte','La porte…']];
export function Atelier({ qui = 'dark' }: {qui?: Personnage}) {
  const [pose, setPose] = useState<Pose>('repos');
  const [texte, setTexte] = useState(reactionScene(qui,'bonjour').texte);
  const [message, setMessage] = useState('');
  const [palette, setPalette] = useState(0);
  const [mouvement, setMouvement] = useState(true);
  const [reduit, setReduit] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible,setVisible] = useState(true);
  const scene = useRef<HTMLDivElement>(null);
  const voix = useVoixAtelier(qui);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const synchroniser=()=>setReduit(media.matches);
    media.addEventListener('change',synchroniser);
    let dansEcran=true;
    const afficher=()=>setVisible(dansEcran && !document.hidden);
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([e])=>{dansEcran=Boolean(e?.isIntersecting);afficher();});
    if (scene.current) observer?.observe(scene.current);
    document.addEventListener('visibilitychange',afficher); afficher();
    return ()=>{media.removeEventListener('change',synchroniser);observer?.disconnect();document.removeEventListener('visibilitychange',afficher);};
  },[]);
  const anime=mouvement && !reduit;
  const minuteries = useRef<ReturnType<typeof setTimeout>[]>([]);
  const arreter = () => { minuteries.current.forEach(clearTimeout); minuteries.current=[]; };
  useEffect(()=>()=>arreter(),[]);
  useEffect(()=>{
    if (!anime || !visible) arreter();
  },[anime,visible]);
  function jouer(r: Reaction) {
    arreter(); voix.interrompre(); setTexte(r.texte);
    if (!anime || !visible) {
      const forte = r.poses.find(e=>e.pose==='rose'||e.pose==='ecoute'||e.pose==='clin') ?? r.poses[0];
      setPose(forte?.pose ?? 'repos'); return;
    }
    let delai=0;
    for (const etape of r.poses) {
      if (!delai) setPose(etape.pose);
      else minuteries.current.push(setTimeout(()=>setPose(etape.pose),delai));
      delai+=etape.ms??0;
    }
  }
  function envoyer(e: FormEvent) { e.preventDefault(); if (!message.trim()) return; jouer(reactionScene(qui,intentionScene(message))); setMessage(''); }
  const nom=qui==='dark'?'Dark Kami':'Planète Kami';
  return <section className="bf-atelier" data-palette={palette} data-mouvement={anime && visible} data-personnage={qui} aria-label={'Atelier de '+nom}>
    <header className="bf-entete"><div><span className="bf-marque">✧ Kami Castle</span><h1>{nom}<span aria-hidden="true">.</span></h1></div><a href="https://kamicastle.art/#offres" target="_blank" rel="noreferrer">Les offres ↗</a></header>
    <div className="bf-grille"><div ref={scene} className="bf-scene" data-pose={pose}>
      <Decor/>
      <div className="bf-ciel" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      <Visage qui={qui} pose={pose} parle={voix.parle} mobile={anime && visible}/>
      {qui==='dark' && <button type="button" className="bf-porte" aria-label="Frapper à la porte interdite" title="Frapper à la porte" onClick={()=>jouer(reactionScene(qui,'porte'))}><i aria-hidden="true"/></button>}
      <button type="button" className="bf-pause" disabled={reduit} aria-pressed={!anime} onClick={()=>setMouvement(v=>!v)}>{reduit?'Mouvement réduit':mouvement?'Pause du décor':'Animer le décor'}</button>
    </div>
    <div className="bf-dialogue">
      <h2>En conversation</h2>
      <div className="bf-reponse" aria-live="polite"><span aria-hidden="true">“</span><p>{texte}</p></div>
      <div className="bf-raccourcis" aria-label="Réactions à essayer">{GESTES.map(([action,label])=><button key={action} onClick={()=>jouer(reactionScene(qui,action))}>{label}</button>)}</div>
      <form onSubmit={envoyer}><label htmlFor="bf-message">Parler à {nom}</label><div className="bf-saisie"><input id="bf-message" maxLength={240} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Écris-lui quelque chose…"/><button aria-label="Envoyer le message" disabled={!message.trim()}>↑</button></div></form>
      <details className="bf-voix" onToggle={e=>{if(e.currentTarget.open) voix.actualiser();}}><summary>Voix du personnage</summary>
        {voix.voix.length ? <label>Voix française locale<select value={voix.uri} onChange={e=>{voix.interrompre();voix.choisir(e.target.value);}}>
          <option value="">{qui==='dark'?'Choisir son timbre':'Voix de l’appareil'}</option>{voix.voix.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select></label> : <p>Aucune voix française locale disponible. Le dialogue reste écrit.</p>}
        {voix.voix.length>0 && <button type="button" disabled={qui==='dark'&&!voix.uri} onClick={()=>{if(voix.enCours) voix.interrompre();else {arreter();voix.lire(texte,pose);}}}>{voix.enCours?'Arrêter la voix':'Lire la réponse'}</button>}
        <small role="status">{voix.statut}</small>
      </details>
    </div></div>
    {qui==='dark' && <div className="bf-themes" role="group" aria-label="Palette de Dark Kami"><span>Palette</span>{PALETTES.map((label,i)=><button key={label} data-couleur={i} aria-pressed={palette===i} onClick={()=>setPalette(i)}><i aria-hidden="true"/>{label}</button>)}</div>}
  </section>;
}
