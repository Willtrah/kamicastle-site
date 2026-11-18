import { useEffect, useRef, useState, type FormEvent } from 'react';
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
  const minuteries = useRef<ReturnType<typeof setTimeout>[]>([]);
  const arreter = () => { minuteries.current.forEach(clearTimeout); minuteries.current=[]; };
  useEffect(()=>()=>arreter(),[]);
  function jouer(r: Reaction) {
    arreter(); setTexte(r.texte);
    let delai=0;
    for (const etape of r.poses) {
      if (!delai) setPose(etape.pose);
      else minuteries.current.push(setTimeout(()=>setPose(etape.pose),delai));
      delai+=etape.ms??0;
    }
  }
  function envoyer(e: FormEvent) { e.preventDefault(); if (!message.trim()) return; jouer(reactionScene(qui,intentionScene(message))); setMessage(''); }
  const nom=qui==='dark'?'Dark Kami':'Planète Kami';
  return <section className="bf-atelier" data-palette={palette} data-mouvement={mouvement} data-personnage={qui} aria-label={'Atelier de '+nom}>
    <header className="bf-entete"><div><span className="bf-marque">✧ Kami Castle</span><h1>{nom}<span aria-hidden="true">.</span></h1></div><a href="https://kamicastle.art/#offres" target="_blank" rel="noreferrer">Les offres ↗</a></header>
    <div className="bf-grille"><div className="bf-scene">
      <div className="bf-ciel" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      <Visage qui={qui} pose={pose}/>
      <div className="bf-sol" aria-hidden="true"/>
      <button type="button" className="bf-pause" aria-pressed={!mouvement} onClick={()=>setMouvement(v=>!v)}>{mouvement?'Ⅱ Suspendre le mouvement':'▷ Reprendre le mouvement'}</button>
    </div>
    <div className="bf-dialogue">
      <h2>Au creux de l’orbite</h2>
      <div className="bf-reponse" aria-live="polite"><span aria-hidden="true">“</span><p>{texte}</p></div>
      <div className="bf-raccourcis" aria-label="Réactions à essayer">{GESTES.map(([action,label])=><button key={action} onClick={()=>jouer(reactionScene(qui,action))}>{label}</button>)}</div>
      <form onSubmit={envoyer}><label htmlFor="bf-message">Parler à {nom}</label><div className="bf-saisie"><input id="bf-message" maxLength={240} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Écris-lui quelque chose…"/><button aria-label="Envoyer le message" disabled={!message.trim()}>↑</button></div></form>
    </div></div>
    {qui==='dark' && <div className="bf-themes" role="group" aria-label="Palette de Dark Kami"><span>Palette</span>{PALETTES.map((label,i)=><button key={label} data-couleur={i} aria-pressed={palette===i} onClick={()=>setPalette(i)}><i aria-hidden="true"/>{label}</button>)}</div>}
  </section>;
}
