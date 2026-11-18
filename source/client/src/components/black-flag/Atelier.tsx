import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { comprendre, lexiqueOffres, resume, type Demande } from '../../../../shared/dialogue-planete';
import { jouerTourLocal, DIALOGUE_PLANETE, type PersonnageDialogue } from '../../../../shared/kami-soul/tour-local';
import type { OffreAnalysee } from '../../../../shared/types';
import { CoachCV } from './CoachCV';
import { Decor } from './Decor';
import { useVoixAtelier } from './voix-atelier';
import { Visage } from './Visage';
import { intentionScene, reactionScene, type Geste, type Personnage, type Pose, type Reaction } from './personnages';
import './black-flag.css';

const PALETTES = ['Prune de lune', 'Bleu brume', 'Sauge dorée'];
const GESTES_DARK: [Geste,string][] = [['sommeil','Tu dors ?'],['compliment','T’es adorable'],['blague','Te taquiner'],['porte','La porte…']];
const GESTES_PLANETE: [Geste,string][] = [['nouvelle','J’ai eu un entretien'],['peine','Besoin de courage'],['compliment','Tu es adorable'],['merci','Merci, Kami']];
const ORBITE_VIDE: OffreAnalysee[] = [];
const DARK_DIALOGUE: PersonnageDialogue<Pose> = {
  id:'dark-kami', emotion:e=>e.type==='recherche' && e.nombre>0?'concentre':'ecoute',
  social:()=>reactionScene('dark','libre').texte,
};
interface AtelierProps {
  qui?: Personnage; offres?: OffreAnalysee[];
}
export function Atelier({ qui = 'dark', offres }: AtelierProps) {
  const catalogue=useMemo(()=>offres?.filter(o=>o.origine!=='exemple') ?? ORBITE_VIDE,[offres]);
  const lexique=useMemo(()=>lexiqueOffres(catalogue),[catalogue]);
  const demande=useRef<Demande|null>(null);
  const [ids,setIds]=useState<string[]>([]);
  const selection=useMemo(()=>{const carte=new Map(catalogue.map(o=>[o.id,o]));return ids.map(id=>carte.get(id)).filter((o):o is OffreAnalysee=>Boolean(o));},[ids,catalogue]);
  const [dernierGeste,setDernierGeste]=useState<Geste|null>(null);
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
  function reagir(geste:Geste) {
    setDernierGeste(geste);
    const recherche = demande.current;
    if (qui==='dark' && geste==='sommeil' && recherche) {
      const criteres = recherche.criteres.filter(c=>c.type!=='mot');
      if (criteres.length) {
        const sujet = resume({...recherche, criteres});
        jouer({texte:'« '+sujet+' ». J’avais les yeux fermés, pas les oreilles.', poses:reactionScene('dark','sommeil').poses});
        return;
      }
    }
    if (qui==='dark' && dernierGeste==='compliment' && geste==='compliment') {
      jouer({texte:'Tu recommences ? Ma couleur est un phénomène astronomique parfaitement normal.',poses:reactionScene('dark','compliment').poses});
    } else if (qui==='dark' && dernierGeste==='sommeil' && geste==='porte') {
      jouer({texte:'J’avais un œil ouvert. Et oui, elle est toujours fermée.',poses:reactionScene('dark','porte').poses});
    } else jouer(reactionScene(qui,geste));
    if(geste==='cv' && qui==='dark') document.getElementById('bf-extrait')?.focus();
  }
  function envoyer(e:FormEvent) {
    e.preventDefault();
    const t=message.trim();
    if(!t) return;
    setMessage('');
    const geste=intentionScene(t);
    const d=comprendre(t,demande.current,lexique);
    if (d.intention==='entretien-obtenu' && !d.criteres.length) { reagir('nouvelle'); return; }
    const cherche=geste==='serieux' || (geste==='libre' && (d.suite || d.fiche || d.precision || d.tout || d.criteres.some(c=>c.type!=='mot')));
    if (!cherche) { reagir(geste);return; }
    setDernierGeste('serieux');
    if(!offres) {
      jouer({texte:qui==='dark'?'J’ai la phrase, mais pas le catalogue dans cette copie hors ligne. Les offres du site sont juste en haut.':'Cette copie fonctionne hors ligne. Tu peux retrouver les annonces à jour avec « Les offres ». ',poses:[{pose:'ecoute'}]});return;
    }
    const tour=qui==='dark'?jouerTourLocal(DARK_DIALOGUE,d,catalogue,selection[0]):jouerTourLocal(DIALOGUE_PLANETE,d,catalogue,selection[0]);
    if(d.tout) demande.current=null; else if(d.criteres.length) demande.current=d;
    if(!d.fiche && !d.precision && (d.criteres.length || d.tout)) setIds(d.tout?catalogue.map(o=>o.id):tour.references);
    const amorce = qui !== 'dark' || d.precision ? '' : d.fiche ? 'On regarde la fiche. '
      : d.suite ? 'Voyons ce que ça change. ' : 'Bon. J’ouvre les deux yeux. ';
    jouer({texte:amorce+tour.texte,poses:[{pose:d.precision?'ecoute':'concentre',ms:1000},{pose:tour.references.length?'clin':'ecoute',ms:650},{pose:'repos'}]});
  }
  const nom=qui==='dark'?'Dark Kami':'Planète Kami';
  return <section className="bf-atelier" data-palette={palette} data-mouvement={anime && visible} data-personnage={qui} aria-label={'Atelier de '+nom}>
    <header className="bf-entete"><div><span className="bf-marque">✧ Kami Castle</span><h1>{nom}<span aria-hidden="true">.</span></h1></div><a href={offres?'#offres':'https://kamicastle.art/#offres'} target={offres?undefined:'_blank'} rel="noreferrer">Les offres</a></header>
    <div className="bf-grille"><div ref={scene} className="bf-scene" data-pose={pose}>
      <Decor personnage={qui}/>
      <div className="bf-ciel" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      <Visage qui={qui} pose={pose} parle={voix.parle} mobile={anime && visible}/>
      {qui==='dark' && <button type="button" className="bf-porte" aria-label="Frapper à la porte interdite" title="Frapper à la porte" onClick={()=>reagir('porte')}><i aria-hidden="true"/></button>}
      <button type="button" className="bf-pause" disabled={reduit} aria-pressed={!anime} onClick={()=>setMouvement(v=>!v)}>{reduit?'Mouvement réduit':mouvement?'Pause du décor':'Animer le décor'}</button>
    </div>
    <div className="bf-dialogue">
      <h2>En conversation</h2>
      <div className="bf-reponse" aria-live="polite"><span aria-hidden="true">“</span><p>{texte}</p></div>
      <div className="bf-raccourcis" aria-label="Réactions à essayer">{(qui==='dark'?GESTES_DARK:GESTES_PLANETE).map(([action,label])=><button key={action} onClick={()=>reagir(action)}>{label}</button>)}</div>
      <form onSubmit={envoyer}><label htmlFor="bf-message">Parler à {nom}</label><div className="bf-saisie"><input id="bf-message" maxLength={240} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Écris-lui quelque chose…"/><button aria-label="Envoyer le message" disabled={!message.trim()}>↑</button></div></form>
      {selection.length>0 && <div className="bf-fiches" aria-label="Fiches de la sélection">{selection.slice(0,3).map(o=><a key={o.id} href={'#offre/'+o.id}>{o.titre} · {o.entreprise}</a>)}{selection.length>3&&<a href="#offres">Explorer le catalogue</a>}</div>}
      <details className="bf-voix"  onToggle={e=>{if(e.currentTarget.open) voix.actualiser();}}><summary>Voix du personnage</summary>
        {voix.voix.length ? <label>Voix française locale<select value={voix.uri} onChange={e=>{voix.interrompre();voix.choisir(e.target.value);}}>
          <option value="">{qui==='dark'?'Choisir son timbre':'Voix de l’appareil'}</option>{voix.voix.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select></label> : <p>Aucune voix française locale disponible. Le dialogue reste écrit.</p>}
        {voix.voix.length>0 && <button type="button" disabled={qui==='dark'&&!voix.uri} onClick={()=>{if(voix.enCours) voix.interrompre();else {arreter();voix.lire(texte,pose);}}}>{voix.enCours?'Arrêter la voix':'Lire la réponse'}</button>}
        <small role="status">{voix.statut}</small>
      </details>
    </div></div>
    {qui==='dark' && <div className="bf-themes" role="group" aria-label="Palette de Dark Kami"><span>Palette</span>{PALETTES.map((label,i)=><button key={label} data-couleur={i} aria-pressed={palette===i} onClick={()=>setPalette(i)}><i aria-hidden="true"/>{label}</button>)}</div>}
    {qui==='dark' && <CoachCV reagir={jouer}/>}
  </section>;
}
