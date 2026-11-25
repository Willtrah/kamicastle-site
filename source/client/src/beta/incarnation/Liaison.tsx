import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { BUTS, DIMENSIONS, NOMS, type But, type Dimension } from './decisions';
import { CLE_LIAISON } from './memoire';
import { modeleDuNavigateur } from './modele';
import { detail, presence, TITRES, type Monde } from './monde';
import { Nexus } from './nexus';
import { pontOffres } from './pont';
import { Corps } from './Corps';
import { EpreuveDarkKami } from './EpreuveDarkKami';
import './liaison.css';

export type LiaisonProps = {cible:RefObject<HTMLAnchorElement|null>; dimension:Dimension; pause?:boolean; autonome?:boolean; surPresencePK?:(presente:boolean)=>void};
function replique(m:Monde):[string,string] {
  if(!m.connecte)return ['SoulSeed','La liaison est fermée.'];
  if(m.motif)return ['SoulSeed',m.motif];
  switch(m.phase){
    case 'creation':return ['Planète Kami','Et si le chemin vers les offres était un peu plus doux ? Je prends sa mesure.'];
    case 'appel':return ['Planète Kami','J’ai trouvé ma couleur ! Dark, tu regardes si on peut lire par-dessus ?'];
    case 'expertise':return ['Dark Kami','Passe-moi le nuancier. Je préfère mesurer avant de donner mon avis.'];
    case 'accord':return ['Dark Kami',m.plan?.corrige?'J’ai changé l’encre. À toi de décider si on garde sa couleur.':'La couleur tient la route. Je te laisse le dernier mot.'];
    case 'approche':return ['Planète Kami','Je tiens le bord du lien. Tu peux passer de ton côté !'];
    case 'prise':return ['Dark Kami','De mon côté ? Tu occupes les deux. Une petite seconde…'];
    case 'expulsion':return ['Dark Kami',m.applique?"Bah, c'est fini. T'avais pas besoin de cette grosse tête.":'Hop. Maintenant, le lien.'];
    case 'transit':return ['Planète Kami','Je vois le château ! Garde-moi juste un petit coin…'];
    case 'retour':return ['Planète Kami','Me revoilà ! Alors, il se lit bien, notre repère ?'];
    case 'fini':return ['Dark Kami','Je viens de le revérifier. Tu peux garder le repère ou le retirer.'];
    case 'refus':return ['Planète Kami','D’accord. Le lien garde son apparence.'];
    default:return ['Planète Kami','On fait ressortir le lien Offres ensemble ?'];
  }
}
export default function Liaison({cible,dimension,pause=false,autonome=false,surPresencePK}:LiaisonProps){
  const [modele]=useState(modeleDuNavigateur);
  const [moteur]=useState(()=>{let stock:Storage|null=null;try{stock=window.localStorage;}catch{}return new Nexus(pontOffres(()=>cible.current),stock,modele);});
  const monde=useSyncExternalStore(moteur.ecouter,moteur.lire,moteur.lire);
  const [ouvert,ouvrir]=useState(autonome),[but,choisirBut]=useState<But>('douceur');
  const [ia,choisirIA]=useState(false),[dispo,disponibilite]=useState<string>(''),[notice,noter]=useState('');
  const [numero,revoir]=useState<number|null>(null);
  const plateau=useRef<HTMLDivElement>(null), bouton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{moteur.monter();const stock=(e:StorageEvent)=>{if(e.key===CLE_LIAISON||e.key===null)moteur.connecter(e.newValue==='1',false);};
    window.addEventListener('storage',stock);return()=>{window.removeEventListener('storage',stock);moteur.quitter();};},[moteur]);
  useLayoutEffect(()=>{moteur.voyager(dimension);},[moteur,dimension]);
  useEffect(()=>{surPresencePK?.(monde.connecte&&!['expulsion','transit'].includes(monde.phase));return()=>surPresencePK?.(false);},[monde.connecte,monde.phase,surPresencePK]);
  const dialogue=replique(monde), libre=['repos','fini','refus','incident'].includes(monde.phase)&&!monde.applique;
  const p=monde.plan, trace=numero===null?null:moteur.historique(numero);
  return <div className={'gi '+(autonome?'gi-autonome':'gi-chateau')} data-phase={monde.phase}>
    <button type="button" ref={bouton} className="gi-lanceur" aria-expanded={ouvert} aria-controls="gi-panneau" onClick={()=>ouvrir(!ouvert)}>
      <b>Liaison Nexus</b>{(['pk','dk'] as const).map(q=><span key={q}><i className={'gi-voyant '+presence(monde,q).couleur}/>{q.toUpperCase()}<span className="gi-lecteur"> {presence(monde,q).corps}</span></span>)}
    </button>
    {ouvert&&<section className="gi-panneau" id="gi-panneau" aria-label="Atelier de la liaison Nexus" data-dimension={dimension}>
      <header><div><p>SoulSeed · {DIMENSIONS[dimension]}</p><h2>La grosse tête.</h2></div>
        <button type="button" aria-label="Réduire la liaison" onClick={()=>{ouvrir(false);bouton.current?.focus();}}>−</button></header>
      <div className="gi-plateau" ref={plateau} data-actif={monde.connecte} aria-hidden="true"><i/><i/><i/>{!monde.connecte&&<span>✧</span>}</div>
      <div className="gi-parole" role="status"><strong>{dialogue[0]}</strong><p>{dialogue[1]}</p></div>
      <div className="gi-commandes">
        {!autonome&&<a href={import.meta.env.BASE_URL+'genesis-v/index.html'}>Entrer dans l’Observatoire des marées</a>}
        {monde.connecte?<><div className="gi-etats">{(['pk','dk'] as const).map(q=><span key={q} data-agent={q} data-couleur={presence(monde,q).couleur}><i className={'gi-voyant '+presence(monde,q).couleur}/>{q.toUpperCase()} · {presence(monde,q).corps}</span>)}</div>
          {libre&&<form onSubmit={e=>{e.preventDefault();noter('');revoir(null);moteur.demander(but,ia);}}><label htmlFor="gi-but">Intervention</label><select id="gi-but" value={but} onChange={e=>choisirBut(e.target.value as But)}>{Object.entries(BUTS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><button className="gi-principal">Demander aux Kami</button></form>}
          {monde.phase==='accord'&&p&&monde.id&&<div className="gi-accord">
            {monde.esquisse&&<EpreuveDarkKami key={monde.id} esquisse={monde.esquisse} plan={p} pause={pause}/>}
            <p><strong>Papier {NOMS[p.pigment]}</strong>{p.minHauteur?' · cible tactile de '+p.minHauteur+' px minimum':''}</p>
            <button className="gi-principal" onClick={()=>moteur.autoriser(monde.id!)}>Autoriser le repère</button><button onClick={()=>moteur.refuser(monde.id!)}>Refuser</button></div>}
          {monde.applique&&monde.phase==='expulsion'&&<button onClick={()=>moteur.rappeler()}>Rappeler PK</button>}
          {monde.id&&!['refus','incident'].includes(monde.phase)&&<button onClick={()=>moteur.annuler()}>{monde.applique?'Retirer le repère':'Annuler l’intervention'}</button>}
        </>:<button className="gi-principal" onClick={()=>moteur.connecter(true)}>Connecter le Nexus</button>}
        <details><summary>Activité et journal</summary>
          {(['pk','dk'] as const).map(q=><p key={q}><strong>{q.toUpperCase()} · {presence(monde,q).corps}</strong><br/>{presence(monde,q).processus}{monde.connecte?' · '+(q==='pk'&&monde.phase==='expulsion'?'Hors du plateau':DIMENSIONS[dimension]):''}</p>)}
          <ol>{moteur.traces().slice(-14).reverse().map(t=><li key={t.numero}><button onClick={()=>revoir(t.numero)}>#{t.numero} {TITRES[t.fait.type]}</button> {detail(t.fait)}</li>)}</ol>
          {trace&&<p>État au point {numero} · PK {presence(trace,'pk').corps} · DK {presence(trace,'dk').corps}</p>}
        </details>
        {monde.connecte&&<details><summary>Mémoires et modèle local</summary>
          <p>Scène guidée. Les choix de couleur et le contrôle du lien sont exécutés sur cet appareil.</p>
          <button onClick={async()=>{const ok=await modele.disponible().catch(()=>false);disponibilite(ok?'disponible':'indisponible');}}>Vérifier le modèle installé</button>
          {dispo&&<p role="status">Modèle local {dispo}.</p>}{dispo==='disponible'&&<label><input type="checkbox" checked={ia} onChange={e=>choisirIA(e.target.checked)}/> Lui confier les prochains choix</label>}
          {(['pk','dk'] as const).map(q=>{const s=moteur.memoir(q);return <div key={q}><p><strong>{q.toUpperCase()}</strong> · {s?NOMS[s.pigment]+' · intervention '+s.operation.slice(0,8):'Aucun souvenir'}</p>
            {monde.applique&&<button onClick={()=>{try{moteur.memoriser(q);noter('Préférence enregistrée pour '+q.toUpperCase()+' sur cet appareil.');}catch{noter('Enregistrement indisponible.');}}}>Retenir pour {q.toUpperCase()}</button>}
            {s&&<button onClick={()=>{try{moteur.effacer(q);noter('Préférence effacée.');}catch{noter('Effacement indisponible.');}}}>Effacer pour {q.toUpperCase()}</button>}</div>;})}
          {notice&&<p role="status">{notice}</p>}
        </details>}
        {monde.connecte&&<button className="gi-couper" onClick={()=>{moteur.connecter(false);revoir(null);noter('');}}>Déconnecter le Nexus</button>}
      </div>
    </section>}
    {monde.connecte&&<Corps key={ouvert?'panneau':'compact'} monde={monde} moteur={moteur} plateau={plateau} compact={bouton} cible={cible} pause={pause}/>}
  </div>;
}
