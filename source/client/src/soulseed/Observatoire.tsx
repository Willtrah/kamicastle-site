import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { activite, lectureDuFiltre, Coeur, coeurReel, FRAICHEUR, FRAICHEUR_FICHIER, lienDate, type Motif, type Operation, type Phase, type Trace } from './coeur';
import { Carte } from './Carte';
import { Parcours, type Dessin } from './Parcours';
import { ENTITES, LIENS, NOMS, ROUTES, verifierFragment, verifierRegistre, type Entite, type Famille } from './registre';
import { lireCatalogue } from './lectures';
import { continuite } from './continuite';
import './soulseed.css';

const ETATS={repos:'Repos',eveil:'Éveil',circulation:'Circulation',resolution:'Résolution',incertitude:'Incertitude',rupture:'Rupture'};
const PHRASES:Record<Phase,string>={debut:'Opération commencée',circulation:'Transmission observée',resolution:'Opération achevée',rupture:'Échec observé',inconnu:'Information insuffisante',interrompu:'Opération interrompue'};
const PRECISIONS:Record<Motif,string>={http:'Réponse HTTP en erreur',format:'Format invalide',acces:'Ressource inaccessible',exemple:'Fichier d’exemples',absent:'Aucune preuve disponible',sortie:'Lecture annulée',reprise:'Interruption constatée à la réouverture',partiel:'Bulletin partiellement lisible'};
const CATALOGUE={veille:'Dernier bulletin reçu de la veille emploi',fichier:'Fichier du site · data/offres.json',imports:'Imports locaux',veilleImports:'Bulletin de veille et imports locaux',fichierImports:'Fichier du site et imports locaux'};
const horloge=new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
type Props={rejoindre?:(n:Entite)=>void;};
function issue(t:Trace, fictif=false) {
  if(t.motif)return PRECISIONS[t.motif];
  if(t.nombre!==undefined) {
    if(fictif)return t.nombre+' résultats fictifs';
    if(t.lien==='chemin')return t.nombre+(t.nombre===1?' liaison sur le chemin':' liaisons sur le chemin');
    const unite=t.lien==='transmission'?'entrées contrôlées':t.lien==='index'?'relations vérifiées':t.lien==='bulletin'?'sources décrites':t.lien==='veille'?'offres marquées réelles dans le bulletin':t.lien==='fragment'?'relation confirmée':t.lien==='filtre'?'résultats du filtre':'offres marquées réelles';
    return t.nombre+' '+unite;
  }
  return PHRASES[t.phase];
}
export default function Observatoire({rejoindre}:Props) {
  const carteCible=useRef<HTMLDivElement>(null);
  const controlesChemin=useRef<HTMLDivElement>(null);
  function rejoindreZone(zone:HTMLElement|null) {
    if(!zone) return;
    zone.focus({preventScroll:true});
    zone.scrollIntoView({block:'start',behavior:'instant'});
  }
  const [dessin,setDessin]=useState<Dessin|null>(null);
  const [simulation]=useState(()=>new Coeur('demo'));
  const [demo,setDemo]=useState(false),[selection,setSelection]=useState<Entite|null>(null);
  const [famille,setFamille]=useState<Famille|''>(''),[zoom,setZoom]=useState(false);
  const [fragment,setFragment]=useState('{"de":"nexus","vers":"dark"}');
  const [temps,setTemps]=useState(Date.now),[calme,setCalme]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden);
  const reel=coeurReel, coeur=demo?simulation:reel, vue=useSyncExternalStore(coeur.ecouter,coeur.lire,coeur.lire);
  const [retourFiltre,setRetourFiltre]=useState<string|null>(null);
  const [inspecter,setInspecter]=useState<string|null>(null);
  const scenario=useRef<Operation|null>(null), chargement=useRef<AbortController|null>(null);
  const [charge,setCharge]=useState(false);
  const conservation=useSyncExternalStore(continuite.ecouter,continuite.lire,continuite.lire);
  const recent=vue.traces.at(-1);
  const maintenant=Math.max(temps,recent?.date??0);
  const etat=activite(vue,maintenant);
  useEffect(()=>{
    const maintenant=Date.now();
    const echeances=vue.traces.flatMap(t=>[t.date+2200,t.date+FRAICHEUR,t.publication===undefined?0:t.publication>maintenant?t.publication:t.publication+FRAICHEUR_FICHIER]).filter(t=>t>maintenant);
    if(!echeances.length)return;
    const id=setTimeout(()=>setTemps(Date.now()),Math.min(2147483647,Math.min(...echeances)-maintenant+8));
    return ()=>clearTimeout(id);
  },[vue,temps]);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const ajuster=()=>{setCalme(media.matches||document.hidden);setTemps(Date.now());};
    media.addEventListener('change',ajuster);document.addEventListener('visibilitychange',ajuster);
    return ()=>{media.removeEventListener('change',ajuster);document.removeEventListener('visibilitychange',ajuster);const c=chargement.current;chargement.current=null;c?.abort();};
  },[]);
  function changerMode(b:boolean) {
    if(b===demo)return;
    setRetourFiltre(null);setDessin(null);scenario.current=null;simulation.effacer();setInspecter(null);setDemo(b);setTemps(Date.now());
  }
  function choisir(id:Entite) {if(famille && ENTITES[id].famille!==famille)setFamille('');setSelection(id);setInspecter(null);}
  function verifier() {
    const op=reel.demarrer('index');op.passage();
    if(verifierRegistre())op.finir('resolution',ROUTES.length);else op.finir('rupture',undefined,'format');
    choisir('registre');
  }
  function lireFragment() {
    const op=reel.demarrer('fragment');op.passage();
    const resultat=verifierFragment(fragment);
    if(resultat==='confirme')op.finir('resolution',1);
    else if(resultat==='absent')op.finir('inconnu',undefined,'absent');
    else op.finir('rupture',undefined,'format');
    choisir('registre');
  }
  async function relever() {
    if(chargement.current)return;
    const c=new AbortController();chargement.current=c;setCharge(true);choisir('catalogue');
    try {await lireCatalogue(c.signal,reel,true);} catch { /* le journal expose la cause vérifiée */ }
    finally {if(chargement.current===c){chargement.current=null;setCharge(false);}}
  }
  const preuve=useRef<HTMLElement>(null);
  const connexions=selection?ROUTES.filter(k=>LIENS[k].de===selection||LIENS[k].vers===selection):[];
  const derniereParOp=new Map<string,Trace>();vue.traces.forEach(t=>derniereParOp.set(t.op,t));
  const journal=[...derniereParOp.values()].reverse().sort((a,b)=>b.date-a.date);
  const dernieresParCible=new Map<Entite,Trace>();vue.traces.forEach(t=>dernieresParCible.set(LIENS[t.lien].vers,t));
  const aVerifier=[...dernieresParCible.values()].filter(t=>t.phase==='rupture' && maintenant-t.date<FRAICHEUR);
  const examinee=inspecter?derniereParOp.get(inspecter):recent;
  const lectureParent=examinee && lectureDuFiltre(vue,examinee);
  const filtreEnfant=retourFiltre && derniereParOp.get(retourFiltre);
  const focus=selection?ENTITES[selection]:null;
  return <article className="ss" data-mode={demo?'demo':'reel'} data-etat={etat} aria-label="Observatoire SoulSeed">
    <header className="ss-titre"><div><span className="ss-pilote">Kami Castle / Observatoire</span><h1>Le Nexus vivant<span>.</span></h1></div>
      <div className="ss-modes" role="group" aria-label="Origine des signaux"><button aria-pressed={!demo} onClick={()=>changerMode(false)}>Mode réel</button><button aria-pressed={demo} onClick={()=>changerMode(true)}>Démonstration</button></div></header>
    <p className="ss-scope">{demo?'Démonstration · Les signaux sont fictifs et effacés en quittant ce mode.':rejoindre?'Mode réel · Observations de ce navigateur. La santé du serveur reste inconnue.':'Mode réel · Ce fichier observe son registre. Les dimensions et les personnages sont référencés depuis le site.'}</p>
    <div className="ss-atlas"><section className="ss-plateau" aria-label="Cartographie">
      <div className="ss-barre"><div className="ss-souffle" role="status"><i/>{ETATS[etat]}</div><span>{NOMS.length} entités · {ROUTES.length} relations</span></div>
      {!demo&&<div ref={controlesChemin} tabIndex={-1}><Parcours voirCarte={()=>rejoindreZone(carteCible.current)} ouvertAuDepart={!rejoindre} dessiner={d=>{setDessin(d);if(d){setFamille('');setSelection(null);setZoom(false);}}} observer={setInspecter}/></div>}
      <div className="ss-cible-carte" ref={carteCible} tabIndex={-1} role="region" aria-label="Tracé sur la carte"><Carte dessin={dessin} vue={vue} maintenant={maintenant} selection={selection} choisir={choisir} famille={famille} zoom={zoom} calme={calme}/></div>
      {dessin&&<button className="ss-revenir" onClick={()=>rejoindreZone(controlesChemin.current?.querySelector('summary')??null)}>Revenir aux étapes</button>}
      <small className="ss-gravures">Une encoche par trace récente, jusqu’à 16. Les courbes centrales dessinent le relief du cœur.</small>
      {recent&&<button className="ss-dernier" onClick={()=>{setInspecter(recent.op);preuve.current?.focus();}}><span>Dernier signal {demo?'fictif':''}</span><strong>{LIENS[recent.lien].nom}</strong><span>{issue(recent,demo)} ↗</span></button>}
      <div className="ss-navigation"><label>Afficher<select value={famille} onChange={e=>{setFamille(e.target.value as Famille|'');setSelection(null);setZoom(false);}}><option value="">Toutes les familles</option>{['Système','Métier','Dimension','Personnage'].map(v=><option key={v}>{v}</option>)}</select></label>
      <button disabled={!selection} onClick={()=>setZoom(v=>!v)}>{zoom?'Vue globale':'Rapprocher'}</button></div>
    </section><aside className="ss-feuillet">
      <span className="ss-pilote">Carnet des relations</span>
      <label className="ss-explorer">Explorer une entité<select value={selection??''} onChange={e=>{setSelection(e.target.value as Entite||null);setZoom(false);}}><option value="">Vue d’ensemble</option>{NOMS.filter(n=>!famille||ENTITES[n].famille===famille).map(n=><option key={n} value={n}>{ENTITES[n].nom}</option>)}</select></label>
      <h2>{focus?.nom??'Au cœur du Nexus'}</h2>
      <p>{focus?.fonction??'Touche un astre pour retrouver son rôle, ses voisins et le code qui les relie.'}</p>
      {selection&&focus&&<><small>État observé · {focus.manquante?'Définition absente':ETATS[activite(vue,maintenant,selection)]}</small><code>{focus.source}</code>
        <ul className="ss-voisins">{connexions.map(k=>{const l=LIENS[k];const voisin=l.de===selection?l.vers:l.de;return <li key={k}><button onClick={()=>{setFamille('');choisir(voisin);}}>{ENTITES[voisin].nom} ↗</button><details><summary>{l.nom}</summary><code>{l.source}</code></details></li>;})}</ul>
        {rejoindre&&(focus.famille==='Dimension'||focus.famille==='Personnage'||selection==='recherche')&&<button className="ss-bouton" onClick={()=>rejoindre(selection)}>Rejoindre {focus.nom}</button>}
      </>}
      {!focus&&aVerifier.length>0&&<section className="ss-incidents"><h3>À examiner</h3>{aVerifier.map(t=><button key={t.op} onClick={()=>{choisir(LIENS[t.lien].vers);setInspecter(t.op);preuve.current?.focus();}}>{ENTITES[LIENS[t.lien].vers].nom} · {issue(t,demo)}</button>)}</section>}
      {!focus&&<div className="ss-legende">{(['Système','Métier','Dimension','Personnage'] as const).map((v,i)=><span key={v}><b aria-hidden="true">{['✣','▭','◇','◉'][i]}</b>{v}</span>)}</div>}
    </aside></div>
    <section className="ss-actions"><h2>{demo?'Répétition du signal':'Agir sur le système'}</h2>
      {demo?<div className="ss-commandes"><button disabled={Boolean(scenario.current)} onClick={()=>{scenario.current=simulation.demarrer('offres');choisir('catalogue');}}>Commencer une lecture fictive</button><button disabled={!scenario.current||recent?.phase==='circulation'} onClick={()=>scenario.current?.passage()}>Transmettre</button><button disabled={!scenario.current} onClick={()=>{const op=scenario.current;scenario.current=null;op?.finir('resolution',3);}}>Simuler une résolution</button><button disabled={!scenario.current} onClick={()=>{const op=scenario.current;scenario.current=null;op?.finir('rupture',undefined,'http');}}>Simuler une rupture</button></div>:
      <><div className="ss-commandes"><button onClick={verifier}>Vérifier le registre</button>{rejoindre&&<button disabled={charge} onClick={()=>void relever()}>{charge?'Lecture en cours…':'Relire le catalogue du site'}</button>}{charge&&<button onClick={()=>chargement.current?.abort()}>Interrompre</button>}</div>
      <details className="ss-fragment"><summary>Vérifier un fragment de relation</summary><label>Relation au format JSON<textarea value={fragment} maxLength={320} spellCheck={false} onChange={e=>setFragment(e.target.value)}/></label><button onClick={lireFragment}>Vérifier le fragment</button><small>Seul le verdict entre dans le journal.</small></details></>}
    </section>
    <div className="ss-traces"><section><h2>Journal {demo?'fictif':'local'}</h2>
      {!journal.length?<p>Aucune opération enregistrée dans ce mode.</p>:<ol>{journal.map(t=><li key={t.op}><button aria-pressed={examinee?.op===t.op} onClick={()=>setInspecter(t.op)}><time>{horloge.format(t.date)}</time><strong>{LIENS[t.lien].nom}</strong><span>{issue(t,demo)}</span></button></li>)}</ol>}
    </section><section className="ss-preuve" ref={preuve} tabIndex={-1}><h2>Origine du signal</h2>
      {examinee?<><p><strong>{ENTITES[LIENS[examinee.lien].de].nom} → {ENTITES[LIENS[examinee.lien].vers].nom}</strong></p><code>{LIENS[examinee.lien].source}</code><p>{demo?'Scénario fictif':examinee.relue?'Journal restauré':examinee.motif==='reprise'?'Reprise du journal':'Observation locale'} · {issue(examinee,demo)}</p>
        {examinee.extremites&&<p>Parcours demandé · {ENTITES[examinee.extremites[0]].nom} → {ENTITES[examinee.extremites[1]].nom}</p>}
        {!demo&&examinee.lien==='filtre'&&<p>{examinee.catalogue?`Catalogue filtré · ${CATALOGUE[examinee.catalogue]}.`:'Provenance détaillée du catalogue inconnue pour cette trace.'}</p>}
        {!demo&&examinee.lien==='filtre'&&examinee.catalogue&&examinee.catalogue!=='imports'&&(
          lectureParent ? <button className="ss-remonter" onClick={()=>{setRetourFiltre(examinee.op);setInspecter(lectureParent.op);}}>Voir la lecture d’origine</button>
            : <small>Lecture d’origine absente du journal conservé.</small>)}
        {filtreEnfant && filtreEnfant.lecture===examinee.op && <button className="ss-remonter" onClick={()=>{setInspecter(filtreEnfant.op);setRetourFiltre(null);}}>Revenir au filtre</button>}
        {!demo&&lienDate(examinee.lien)&&examinee.phase==='resolution'&&examinee.publication===undefined&&<p>Date de publication inconnue.</p>}
        {examinee.publication!==undefined&&<p>Fichier daté du {new Date(examinee.publication).toLocaleDateString('fr-FR')}. {maintenant-examinee.publication>=FRAICHEUR_FICHIER?'Fraîcheur incertaine au-delà de 24 h.':examinee.publication>maintenant?'Date de publication future. Fraîcheur inconnue.':''}</p>}
        {examinee.precedente&&<small>Nouvel essai après l’opération {examinee.precedente.slice(0,8)}</small>}
        <ol>{vue.traces.filter(t=>t.op===examinee.op).map(t=><li key={t.phase}><time>{horloge.format(t.date)}</time> {PHRASES[t.phase]}</li>)}</ol><small>Opération {examinee.op.slice(0,8)}</small></>:<p>Une opération apparaîtra ici avec sa provenance.</p>}
    </section></div>
    {!demo&&<section className="ss-memoire"><label><input type="checkbox" checked={conservation.conserve} onChange={e=>continuite.autoriser(e.target.checked)}/>Retrouver le journal après actualisation de cet onglet</label>
      <small>48 traces au plus, pendant 30 minutes. Les recherches saisies, les phrases de CV et les conversations restent en dehors du journal.</small>
      <button disabled={!vue.traces.length} onClick={()=>{continuite.effacer();setInspecter(null);}}>Effacer le journal local</button>
      <small role="status">{conservation.avis}</small></section>}
  </article>;
}
