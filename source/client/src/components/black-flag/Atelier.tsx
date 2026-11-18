import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { comprendre, lexiqueOffres, resume, type Demande } from '../../../../shared/dialogue-planete';
import { jouerTourLocal, DIALOGUE_PLANETE, type PersonnageDialogue } from '../../../../shared/kami-soul/tour-local';
import type { OffreAnalysee } from '../../../../shared/types';
import { CoachCV, type Crayon } from './CoachCV';
import { Decor } from './Decor';
import { useVoixAtelier } from './voix-atelier';
import { ARRIVEE, complimentDark, porteDark, type GestePorte } from './scenes-dark';
import { Visage } from './Visage';
import { intentionScene, reactionScene, type Geste, type Personnage, type Pose, type Reaction, type Scene } from './personnages';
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
  const [nbFiches,setNbFiches]=useState(3);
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
  const [chapitre, setChapitre] = useState<Scene>('conversation');
  const [enScene, setEnScene] = useState(false);
  const sequence = useRef<Reaction | null>(null);
  const poseReplique = useRef<Pose>('repos');
  const coups = useRef(0);
  const crayon = useRef<Crayon>(null);
  const minuteries = useRef<ReturnType<typeof setTimeout>[]>([]);
  function arreter() { minuteries.current.forEach(clearTimeout); minuteries.current=[]; }
  function conclure() {
    arreter();
    const r = sequence.current;
    if (r) { setTexte(r.texte); setPose(r.immobile ?? r.poses.at(-1)?.pose ?? 'repos'); }
    sequence.current=null; setEnScene(false);
  }
  useEffect(()=>()=>arreter(),[]);
  useEffect(()=>{ if ((!anime || !visible) && sequence.current) conclure(); },[anime,visible]);
  function jouer(r: Reaction) {
    arreter(); voix.interrompre(); sequence.current=r;
    poseReplique.current=r.immobile ?? r.poses[0]?.pose ?? 'repos';
    setChapitre(r.scene ?? 'conversation');
    if (!anime || !visible) {
      const forte = r.poses.find(e=>e.pose==='rose'||e.pose==='ecoute'||e.pose==='clin') ?? r.poses[0];
      setPose(r.immobile ?? forte?.pose ?? 'repos'); setTexte(r.texte);
      setEnScene(false); sequence.current=null; return;
    }
    setEnScene(r.poses.length>1);
    setTexte(r.poses[0]?.replique ?? r.texte);
    let delai=0;
    r.poses.forEach((etape,index)=>{
      const appliquer=()=>{
        setPose(etape.pose);
        if (etape.conclusion) setTexte(r.texte);
        else if (etape.replique) setTexte(etape.replique);
        if (index===r.poses.length-1) {setEnScene(false);sequence.current=null;}
      };
      if (delai===0) appliquer();
      else minuteries.current.push(setTimeout(appliquer,delai));
      delai+=etape.ms ?? 0;
    });
  }
  function lireReplique() {
    if (voix.enCours) { voix.interrompre(); return; }
    const ligne = sequence.current?.texte ?? texte;
    if (sequence.current) conclure();
    voix.lire(ligne,poseReplique.current);
  }
  function porte(geste:GestePorte) {
    const deja = coups.current>0;
    if (geste==='frapper') coups.current++;
    jouer(porteDark(geste,deja));
  }
  function reagir(geste:Geste) {
    setDernierGeste(geste);
    if (qui==='dark' && geste==='compliment') { jouer(complimentDark(dernierGeste==='compliment')); return; }
    if (qui==='dark' && geste==='porte') { porte('frapper'); return; }
    const recherche = demande.current;
    if (qui==='dark' && geste==='sommeil' && recherche) {
      const criteres = recherche.criteres.filter(c=>c.type!=='mot');
      if (criteres.length) {
        const sujet = resume({...recherche, criteres});
        jouer({scene:'sommeil',immobile:'ecoute',texte:'« '+sujet+' ». J’avais les yeux fermés, pas les oreilles.', poses:reactionScene('dark','sommeil').poses});
        return;
      }
    }
    const r = reactionScene(qui,geste);
    jouer(geste==='sommeil' && qui==='dark' ? {...r,scene:'sommeil',immobile:'ecoute'} : r);
    if(geste==='cv' && qui==='dark') crayon.current?.ouvrir();
  }
  function envoyer(e:FormEvent) {
    e.preventDefault();
    const t=message.trim();
    if(!t) return;
    setMessage('');
    const geste=intentionScene(t);
    if (qui==='dark' && geste==='cv') {
      const extrait=t.match(/[:：]\s*([\s\S]+)$/u)?.[1]?.trim();
      if (extrait) crayon.current?.ouvrir(extrait);
      else reagir('cv');
      return;
    }
    const d=comprendre(t,demande.current,lexique);
    if (d.intention==='entretien-obtenu' && !d.criteres.length) { reagir('nouvelle'); return; }
    const ordreEmploi=/\b(?:cherche|trouve|montre|corrige (?:le métier|la recherche))\b/iu.test(t);
    const cherche=(ordreEmploi && d.criteres.some(c=>c.type!=='mot')) || geste==='serieux' || (geste==='libre' && (d.suite || d.fiche || d.precision || d.tout || d.criteres.some(c=>c.type!=='mot')));
    if (!cherche) { reagir(geste);return; }
    setDernierGeste('serieux');
    if(d.tout) demande.current=null; else if(d.criteres.length && !d.fiche && !d.precision) demande.current=d;
    if(!offres) {
      const sujet = resume(d);
      const rappel = sujet ? 'Ta recherche : « '+sujet+' ». ' : '';
      jouer({texte:rappel+(qui==='dark'?'Le catalogue est sur le site. Ouvre « Les offres » quand tu seras en ligne.':'Cette copie fonctionne hors ligne. Tu peux retrouver les annonces à jour avec « Les offres ».'),poses:[{pose:'ecoute'}]});return;
    }
    const tour=qui==='dark'?jouerTourLocal(DARK_DIALOGUE,d,catalogue,selection[0]):jouerTourLocal(DIALOGUE_PLANETE,d,catalogue,selection[0]);
    if(!d.fiche && !d.precision && (d.criteres.length || d.tout)) { setIds(d.tout?catalogue.map(o=>o.id):tour.references); setNbFiches(3); }
    const amorce = qui !== 'dark' || d.precision ? '' : geste==='peine' || geste==='refus' ? 'On prend une piste à la fois. ' : d.fiche ? 'On regarde la fiche. '
      : d.suite ? 'Voyons ce que ça change. ' : 'Bon. J’ouvre les deux yeux. ';
    jouer({texte:amorce+tour.texte,poses:[{pose:d.precision?'ecoute':'concentre',ms:1000},{pose:tour.references.length?'clin':'ecoute',ms:650},{pose:'repos'}]});
  }
  const nom=qui==='dark'?'Dark Kami':'Planète Kami';
  return <section className="bf-atelier" data-palette={palette} data-mouvement={anime && visible} data-personnage={qui} aria-label={'Atelier de '+nom}>
    <header className="bf-entete"><div><span className="bf-marque">✧ Kami Castle</span><h1>{nom}<span aria-hidden="true">.</span></h1></div><a href={offres?'#offres':'https://kamicastle.art/#offres'} target={offres?undefined:'_blank'} rel="noreferrer">Les offres</a></header>
    <div className="bf-grille"><div ref={scene} className="bf-scene" data-chapitre={chapitre} data-pose={pose}>
      <Decor personnage={qui}/>
      <div className="bf-ciel" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      {qui==='dark' && <svg className="bf-trace" viewBox="0 0 300 245" aria-hidden="true"><path pathLength="1" d="M30 161C7 136 84 49 184 41S291 64 250 111"/><circle cx="30" cy="161" r="2.3"/></svg>}
      <Visage qui={qui} pose={pose} parle={voix.parle} mobile={anime && visible}/>
      {qui==='dark' && <button type="button" className="bf-porte" aria-label="Frapper à la porte interdite" title="Frapper à la porte" onClick={()=>reagir('porte')}><i aria-hidden="true"><b/></i></button>}
      {qui==='dark' && <button type="button" className="bf-claquette" onClick={()=>{if(enScene) conclure();else jouer(ARRIVEE);}}><span aria-hidden="true">▷ </span>{enScene?'Passer la scène':'Jouer l’arrivée'}</button>}
      <button type="button" className="bf-pause" disabled={reduit} aria-pressed={!anime} onClick={()=>setMouvement(v=>!v)}>{reduit?'Mouvement réduit':mouvement?'Pause du décor':'Animer le décor'}</button>
    </div>
    <div className="bf-dialogue">
      <h2>{{conversation:'En conversation',contact:'Premier contact',compliment:'Pris sur le fait',porte:'La porte interdite',sommeil:'Un œil ouvert',crayon:'Le crayon de Dark Kami',calme:'Une petite pause'}[chapitre]}</h2>
      <div className="bf-reponse" aria-live="polite">{!visible && <span className="bf-visage-proche" aria-hidden="true"><Visage qui={qui} pose={pose} parle={voix.parle} mobile={false}/></span>}<span aria-hidden="true">“</span><p>{texte}</p></div>
      {chapitre==='porte' && qui==='dark' && <div className="bf-choix-porte" role="group" aria-label="Que faire devant la porte ?"><button onClick={()=>porte('poignee')}>Essayer la poignée</button><button onClick={()=>porte('marche')}>Proposer un marché</button><button onClick={()=>porte('partir')}>Le laisser tranquille</button></div>}
      <div className="bf-raccourcis" aria-label="Réactions à essayer">{qui==='planete' && <button onClick={()=>chapitre==='calme' ? reagir('bonjour') : jouer({scene:'calme',texte:'On se pose un petit moment. Je te laisse respirer.',immobile:'recueillie',poses:[{pose:'recueillie'}]})}>{chapitre==='calme'?'Reprendre avec Kami':'Petite pause'}</button>}{(qui==='dark'?GESTES_DARK:GESTES_PLANETE).map(([action,label])=><button key={action} onClick={()=>reagir(action)}>{label}</button>)}</div>
      <form onSubmit={envoyer}><label htmlFor="bf-message">Parler à {nom}</label><div className="bf-saisie"><input id="bf-message" maxLength={240} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Écris-lui quelque chose…"/><button aria-label="Envoyer le message" disabled={!message.trim()}>↑</button></div></form>
      {selection.length>0 && <div className="bf-fiches" aria-label="Fiches de la sélection">{selection.slice(0,nbFiches).map(o=><a key={o.id} href={'#offre/'+o.id}>{o.titre} · {o.entreprise}</a>)}{selection.length>nbFiches&&<button type="button" onClick={()=>setNbFiches(n=>n+3)}>Afficher {Math.min(3,selection.length-nbFiches)} fiche{selection.length-nbFiches>1?'s':''} de plus</button>}</div>}
      <details className="bf-voix"  onToggle={e=>{if(e.currentTarget.open) voix.actualiser();}}><summary>Voix du personnage</summary>
        {voix.voix.length ? <label>Voix française locale<select value={voix.uri} onChange={e=>{voix.interrompre();voix.choisir(e.target.value);}}>
          <option value="">{qui==='dark'?'Choisir son timbre':'Voix de l’appareil'}</option>{voix.voix.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select></label> : <p>Aucune voix française locale disponible. Le dialogue reste écrit.</p>}
        {voix.voix.length>0 && <button type="button" disabled={chapitre==='calme' || (qui==='dark'&&!voix.uri)} onClick={lireReplique}>{voix.enCours?'Arrêter la voix':'Lire la réponse'}</button>}
        <small role="status">{voix.statut}</small>
      </details>
    </div></div>
    {qui==='dark' && <div className="bf-themes" role="group" aria-label="Palette de Dark Kami"><span>Palette</span>{PALETTES.map((label,i)=><button key={label} data-couleur={i} aria-pressed={palette===i} onClick={()=>setPalette(i)}><i aria-hidden="true"/>{label}</button>)}</div>}
    {qui==='dark' && <CoachCV ref={crayon} reagir={jouer}/>}
  </section>;
}
