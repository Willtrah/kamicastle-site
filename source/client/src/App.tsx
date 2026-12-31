import {SuiteOffres} from './components/SuiteOffres';
import {etatDiscoursInitial} from '../../shared/renaissance/cerveau-kami';
import {Pupitre} from './renaissance/Pupitre';
import type {Monde,Seuil} from './renaissance/dimensions';
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Boussole, SCENES, Signe, type Scene } from './renaissance/Boussole';
import { VeilleDePoche } from './renaissance/VeilleDePoche';
import { IglooApercu } from './components/IglooApercu';
import { lirePresentation, type Presentation } from './components/PresentationSite';
import { SignatureKami } from './components/SignatureKami';
import { GlypheAtelier } from './components/GlypheAtelier';
import { ambianceEnPause, reglerPauseAmbiance, EVENEMENT_AMBIANCE } from './components/FondCinema';
import { profil } from '../../shared/profil-joanna';
import { champsARemplir } from '../../shared/profil';
import { analyserOffre } from '../../collector/scoring/score';
import { normaliser } from '../../collector/scoring/normaliser';
import { analyseMemo, preparerScores } from './scores';
import { preparerImport, type ImportSaisie } from '../../shared/import-manuel';
import { estOffreEnFrance, filtrer, filtresInitiaux, memeOffre, repartitionVillesFrance, villeOffreEnFrance, VILLES_PRIORITAIRES, type Filtres } from '../../shared/offres';
import { regrouperOffresAffichees } from '../../shared/offres-affichage';
import { offresFichierSchema, sourcesFichierSchema, SPECIALITES, LIBELLE_SPECIALITE, LIBELLE_STATUT, LIBELLE_CONTRAT, LIBELLE_TELETRAVAIL, type Offre, type OffreAnalysee, type SourcesFichier, type OffresFichier, type Statut } from '../../shared/types';
import { etatVide, lireEtat, ecrireEtat, avecImport, avecStatut } from './state';
import { Kami, KamiStatique } from './components/Kami';
import { Planete } from './components/Planete';
import { Hologramme999 } from './components/Hologramme999';
import { ActionsCandidature } from './components/Candidature';
import { OffreCarte, Score, dateLisible } from './components/Offre';
import { Pellicule } from './components/Pellicule';
import { ordrePublication } from './ordre-publication';
// L'igloo (three.js) ne se charge que dans la Dimension de Glace.
const Igloo = lazy(() => import('./components/Igloo'));
// La Planète Kami (dessin 2D) et le Sanctuaire Sakura.
const Planetes = lazy(()=>import('./renaissance/DialoguePlanetes'));
import { AccesChambre } from './renaissance/AccesChambre';
import { Prospecteur } from './prospecteur/Prospecteur';
import { lotSchema, offresDuLot } from '../../collector/prospecteur/lot';
import { selectionnerCompagnon } from './renaissance/nexus/compagnon';
const SanctuaireKami = lazy(() => import('./components/SanctuaireKami'));
import { playFreezeShockwaveSound, playIceCrackClickSound, playIceCrackHoverSound, playNexusActivationSound, prepareIceSound, stopIceSound, isStudioSoundEnabled, setStudioSoundEnabled } from './utils/sound';
import { arreterVoixKamiSi, jouerCarillonKawaii, lirePreferenceVoixLocale, parlerVoixDarkKami, parlerVoixKami } from './utils/voix-kami';
import { niveauGraphique } from './utils/sobriete';
import { FondPhoto } from './decors';
import { DecorPeint, type AmbianceDecor } from './v2/decor/DecorPeint';
import { MotKami } from './v2/decor/MotKami';
import { CouchesVivantes } from './v2/vivant/CouchesVivantes';
import './v2/decor/raccord-lecture.css';
import { RaccourcisDimensions } from './v2/ambiance/RaccourcisDimensions';
import { TiroirAmbiance } from './v2/ambiance/TiroirAmbiance';
import { FicheOffre } from './v2/fiche/FicheOffre';
import './v2/fiche/typographie.css';
import './v2/ambiance/premier-ecran.css';
import { IndicateursBureau } from './v2/bureau/IndicateursBureau';
import { urlMedia } from './studio/api';
import { appliquerFusion, appliquerTeinte, ecouterNexus, ecouterTeinteVisiteur, ecrireTeinteVisiteur, lireFusion, lireNexus, lireTeinteVisiteur, teinteAffichee } from './nexus';
import { KamiBaladeuse } from './components/KamiBaladeuse';
import { appliquerPalettePerso } from './palette';
import { BoutonTeinte } from './components/BoutonTeinte';
import { Ed, useStudio } from './studio/Studio';
const Atelier = lazy(() => import('./studio/Atelier').then(m=>({default:m.Atelier})));
import type { EtatTableVivante } from './studio/TableLumineuse';
import { EchoStudioPanneau } from './renaissance/EchoStudioPanneau';
import { RevoirSiPanneau } from './renaissance/RevoirSiPanneau';
import { RechercheKamiBarre } from './renaissance/RechercheKamiBarre';
import { AtelierLumiereCanvas } from './renaissance/AtelierLumiereCanvas';
import type { PorteChateauId } from './renaissance/PortailChateauNeon';
const PortailChateauNeon = lazy(() => import('./renaissance/PortailChateauNeon').then(m=>({default:m.PortailChateauNeon})));
import { PassageChateauOverlay, type RequetePassageChateau } from './renaissance/PassageChateauOverlay';
import {
  estPorteChateauId,
  prechargerPassageChateau,
  resoudrePlanPassage,
} from '../../shared/renaissance/passages-chateau';
import type { NavigationChateauSuggeree } from '../../shared/renaissance/cerveau-kami';
import { RailLiquideIndicateur } from './renaissance/RailLiquideIndicateur';
import { TroneChateauVivant } from './renaissance/TroneChateauVivant';
import { PrismeNeonSignature } from './renaissance/PrismeNeonSignature';
import { useMasse } from './renaissance/nexus/naissance';
const OrbitwellGlassDeck=lazy(()=>import('./renaissance/OrbitwellGlassDeck').then(m=>({default:m.OrbitwellGlassDeck})));
const SelectionNexus=lazy(()=>import('./renaissance/nexus/Selection'));
const Bureau=lazy(()=>import('./v2/bureau/Bureau'));
import {
  aNouvelleObservation,
  creerQuestionRevoirSi,
  ecrireQuestionsRevoirSi,
  lireQuestionsRevoirSi,
  synchroniserObservation,
  type EtatQuestionRevoirSi,
  type RegistreRevoirSi,
} from '../../shared/renaissance/revoir-si';
import { chercher, comprendre, lexiqueOffres, type Demande } from '../../shared/dialogue-planete';
import { Chambre, Dock, EtatSauvegarde, ouvrirPostulerPartout, ouvrirTiroirChambre } from './studio/Chambre';
import { useVeille } from './useVeille';
import { catalogueHorsArchives, conserverParId, fichesHorsCatalogue, type FicheConservee } from './historique';
import { lireHistorique, type BilanNinja } from './veille';
const HistoriqueOffres = lazy(() => import('./components/HistoriqueOffres').then(m=>({default:m.HistoriqueOffres})));
import { VeilleLigne } from './components/VeilleLigne';
import { VillesFrance } from './components/VillesFrance';
import { noterConsultee } from './utils/consultees';
import { RepereOffre, Salaires } from './components/Salaires';
import { comparerSalaires, formaterEquivalent, formaterEuros, formaterSalaire, noteSalaireDeOffre, rangsSalaires, salaireDeOffre, SEUILS_SALAIRE, trierParSalaire } from '../../shared/salaires';

function Icon({ nom }: { nom:string }) {
  const paths:Record<string,string>={atelier:'M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-1.2-1-1.5-1-2.6 0-1 .8-1.6 1.9-1.6H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8ZM7.5 11.2h.01M10 7.4h.01M14.5 7.4h.01',today:'M3 18h18M7 18a5 5 0 0 1 10 0M12 4v3M4 8l2 2M20 8l-2 2',offres:'M4 7h13v14H4zM8 3h13v14',ajouter:'M12 5v14M5 12h14',contacts:'M3 5h18v14H3zM3 6l9 7 9-7',profil:'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M5 21a7 7 0 0 1 14 0',salaires:'M3 6.5h18v11H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M6.5 9.5v5M17.5 9.5v5',theme:'M3 8h11v8H3zM14 10l7-3v10l-7-3M7 12h1'};
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[nom]??paths.offres}/></svg>;
}
/** Icône Nexus — hexagone quantique */
function NexusIcon() {
  return (
    <svg className="nexus-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="12 2 20.66 7 20.66 17 12 22 3.34 17 3.34 7"/>
      <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.22"/>
      <line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/>
      <line x1="20.66" y1="7" x2="17.93" y2="8.5"/><line x1="6.07" y1="15.5" x2="3.34" y2="17"/>
      <line x1="20.66" y1="17" x2="17.93" y2="15.5"/><line x1="6.07" y1="8.5" x2="3.34" y2="7"/>
    </svg>
  );
}
/** Icône Cristal de Glace / Flocon Hexagonal (Dimension de Glace Kaguya) */
function IceIcon() {
  return (
    <svg className="ice-crystal-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7"/>
      <path d="m10 4 2 2 2-2M10 20l2-2 2 2M4.6 9.8l2.7-.5-.7-2.7M19.4 14.2l-2.7.5.7 2.7M4.6 14.2l2.7.5-.7 2.7M19.4 9.8l-2.7-.5.7-2.7"/>
      <polygon points="12 9 14.6 10.5 14.6 13.5 12 15 9.4 13.5 9.4 10.5" fill="currentColor" fillOpacity="0.22"/>
    </svg>
  );
}
/** Icône Fleur de Cerisier Sakura (4e Dimension : Sanctuaire Sakura · Éden de Kami) */
function SakuraIcon() {
  return (
    <svg className="sakura-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="2.4" fill="currentColor" fillOpacity="0.35"/>
      <path d="M12 2.5c2 2.2 2.4 5 0 7-2.4-2-2-4.8 0-7Z"/>
      <path d="M21 9c-1.5 2.5-4 3.7-6.6 2.1 1.2-2.8 3.8-3.3 6.6-2.1Z"/>
      <path d="M17.6 19.8c-2.8-.6-4.7-2.7-4-5.6 3 .3 4.3 2.6 4 5.6Z"/>
      <path d="M6.4 19.8c-.3-3 1-5.3 4-5.6.7 2.9-1.2 5-4 5.6Z"/>
      <path d="M3 9c2.8-1.2 5.4-.7 6.6 2.1C7 12.7 4.5 11.5 3 9Z"/>
    </svg>
  );
}
// « Salaires » et « Contacts » : colonne latérale sur ordinateur ; au téléphone, on y entre depuis la liste des offres.
const navigation=[['today','Aujourd’hui'],['offres','Offres'],['salaires','Salaires'],['ajouter','Annonce'],['atelier','Atelier'],['contacts','Contacts'],['profil','Profil']] as const;
/** « Selon profil ou expérience » → « selon profil ou expérience », pour une parenthèse. */
const minuscule=(s:string)=>s.charAt(0).toLocaleLowerCase('fr-FR')+s.slice(1);
function ContactsPublies({offre,copier}:{offre:Offre;copier:(s:string)=>void}) {
  if(offre.origine==='exemple') return <p>Aucun contact réel : offre EXEMPLE.</p>;
  return <><p className="muted">{offre.contactsNote||'Uniquement les coordonnées présentes dans l’annonce.'}</p>{!offre.contacts.length?<p>Aucune coordonnée publiée dans le texte disponible. Consultez l’annonce.</p>:<ul className="contacts-list">{offre.contacts.map((c,i)=><li key={i}><span>{c.type==='email'?'E-mail publié':c.type==='telephone'?'Téléphone publié':c.type==='nom'?'Nom publié':'Lien publié'}<strong>{c.valeur}</strong></span>{c.type==='lien_candidature'?<a className="btn" href={c.valeur} target="_blank" rel="noopener noreferrer">Ouvrir le lien</a>:<button className="btn" onClick={()=>copier(c.valeur)}>Copier<span className="sr-only"> {c.valeur}</span></button>}</li>)}</ul>}</>;
}
/** Accord simple « 1 offre » / « 2 offres ». */
const pluriel=(n:number,un:string,plusieurs:string)=>`${n}\u00a0${n>1?plusieurs:un}`;
/** Œil de calque façon Harmony : ouvert si le calque est visible dans la sélection. */
function Oeil({ouvert}:{ouvert:boolean}){return <svg className="eye" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/>{ouvert?<circle cx="12" cy="12" r="3" fill="currentColor"/>:<path d="M4 20 20 4"/>}</svg>;}
/** Perforations de feuille d’animation (trous de barre à tenons) : décor discret, masqué aux lecteurs d’écran. */
function Perforations(){return <span className="perfs" aria-hidden="true"><i/><b/><i/></span>;}

export default function App() {
  const [presentation,setPresentation]=useState<Presentation>(lirePresentation);
  const immersif=presentation==='immersif';
  useEffect(()=>{document.documentElement.dataset.presentation=presentation;try{localStorage.setItem('kami-presentation-v2',presentation);}catch{/* mémoire seule */}},[presentation]);
  const [route,setRoute]=useState(()=>location.hash.slice(1)||'today');
  // Route partageable : #offres/france ou #offres/france/<ville encodée>, pas un filtre texte.
  const villeParam=route.startsWith('offres/france/')?route.slice('offres/france/'.length):null;
  const villeDemandee=(()=>{try{return villeParam?decodeURIComponent(villeParam):null;}catch{return null;}})();
  const villeSelection=villeDemandee==='sans-ville'?'__sans_ville__':villeDemandee?normaliser(villeDemandee):null;
  const seulementFrance=route==='offres/france'||villeParam!==null;
  const seulementProspecteur=route==='offres/prospecteur';
  const [lotProspecteur,setLotProspecteur]=useState<Offre[]|null>(null);
  const [lotQuotidien,setLotQuotidien]=useState<Offre[]>([]);
  const [chambreAmenagee,setChambreAmenagee]=useState(()=>{try{return localStorage.getItem('kami-chambre-amenagee-v1')!=='false';}catch{return true;}});
  useEffect(()=>{document.documentElement.dataset.chambreAmenagee=chambreAmenagee?'true':'false';try{localStorage.setItem('kami-chambre-amenagee-v1',chambreAmenagee?'true':'false');}catch{/* mémoire seule */}},[chambreAmenagee]);
  const [tiroirEtagere,setTiroirEtagere]=useState<'univers'|'pellicule'|'prisme'|null> (null);
  // Lot Prospecteur du Nexus validé par Nova 5 (08/12/2026) : chargé dès l’ouverture et fusionné au catalogue actif,
  // car la publication FTPS préserve le data/offres.json du serveur et la veille live remplace le fichier statique.
  useEffect(()=>{
    if(lotProspecteur!==null)return;
    const c=new AbortController();
    void fetch(`${import.meta.env.BASE_URL}data/prospecteur_lot_revue.json`,{signal:c.signal,cache:'no-store'})
      .then(r=>{if(!r.ok)throw Error('prospecteur');return r.json();})
      .then(j=>{const p=offresFichierSchema.safeParse(j);if(p.success&&!c.signal.aborted)setLotProspecteur(p.data.offres);})
      .catch(()=>{if(!c.signal.aborted)setLotProspecteur([]);});
    return()=>c.abort();
  },[lotProspecteur]);
  const [lectureNinja, relireNinja] = useState(0);
  useEffect(() => {
    const retour = () => relireNinja(n => n + 1);
    window.addEventListener('kami:ninja-retour', retour);
    return () => window.removeEventListener('kami:ninja-retour', retour);
  }, []);
  // Agent Ninja : le lot quotidien et le lot précédent conservés sur le serveur sont
  // publiés directement dans les annonces générales. La fusion ci-dessous dédoublonne
  // avec la veille, le catalogue, les imports et l'ancien lot de revue.
  useEffect(()=>{
    const c=new AbortController();
    const timer=setTimeout(()=>c.abort(),15000);
    void fetch(`${import.meta.env.BASE_URL}veille/prospecteur.php`,{signal:c.signal,cache:'no-store',credentials:'same-origin',headers:{'X-Kami-Prospecteur':'1'},redirect:'error'})
      .then(async r=>{if(!r.ok)throw Error('prospecteur-quotidien');return lotSchema.parse(await r.json());})
      .then(lot=>{if(!c.signal.aborted)setLotQuotidien(offresDuLot(lot));})
      .catch(()=>{})
      .finally(()=>clearTimeout(timer));
    return()=>{clearTimeout(timer);c.abort();};
  },[lectureNinja]);
  const [lecture]=useState(()=>{try{return lireEtat(localStorage);}catch{return {etat:etatVide(),erreur:'Stockage inaccessible.'};}});
  const [local,setLocal]=useState(lecture.etat), [storageError,setStorageError]=useState(lecture.erreur);
  const visitePrecedente=useRef(lecture.etat.derniereVisite);
  const [donnees,setDonnees]=useState<OffresFichier|null>(null), [sources,setSources]=useState<SourcesFichier|null>(null);
  const [dataError,setDataError]=useState(''), [authExpired,setAuthExpired]=useState(false), [demo,setDemo]=useState(false), [tri,setTri]=useState<'score'|'recent'|'salaire'>('recent');
  const [f,setF]=useState<Filtres>(filtresInitiaux), [notice,setNotice]=useState('');
  const [selection,setSelection]=useState(false);
  // Tri « Salaire » : du plus élevé au moins élevé par défaut, inversable.
  const [salaireCroissant,setSalaireCroissant]=useState(false);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [sceneMode,setSceneMode]=useState<Scene>('chateau-vivant');
  const [igloo3D,setIgloo3D]=useState(true);
  const [atelierCalme,setAtelierCalme]=useState(false);
  const [second,associer]=useState<Monde|null>(null);
  const [passageActif,setPassageActif]=useState<RequetePassageChateau|null>(null);
  const compteurPassageRef=useRef(0);
  const [dark,setDark]=useState(()=>{try{const t=localStorage.getItem('kami-cosmos-v5');return t?t==='dark':true;}catch{return true;}});
  const [ice,setIce]=useState(false);
  const [nexus,setNexus]=useState(false);
  const filDark=useRef(etatDiscoursInitial());
  useEffect(()=>{if(!nexus)filDark.current=etatDiscoursInitial()},[nexus]);
  const [eden,setEden]=useState(false);
  const [darkKami,setDarkKami]=useState(false);
  // Bureau, sixième ambiance : exclusive des cinq autres, mémorisée comme elles.
  const [bureau,setBureau]=useState(false);
  useEffect(()=>{if(!immersif){setNexus(false);setIce(false);setEden(false);setDarkKami(false);setBureau(false);setSceneMode('chateau-vivant');stopIceSound();}},[immersif]);
  const [soundOn,setSoundOn]=useState(isStudioSoundEnabled);
  const [decorPause,setDecorPause]=useState(ambianceEnPause);
  // Portail des dimensions ouvert : les couches vivantes sont suspendues derrière lui (la pause enregistrée n'est pas touchée).
  const [portailOuvert,setPortailOuvert]=useState(false);
  useEffect(()=>{
    const local=(e:Event)=>setDecorPause((e as CustomEvent<boolean>).detail);
    const externe=()=>setDecorPause(ambianceEnPause());
    window.addEventListener(EVENEMENT_AMBIANCE,local);window.addEventListener('storage',externe);
    return()=>{window.removeEventListener(EVENEMENT_AMBIANCE,local);window.removeEventListener('storage',externe);};
  },[]);
  useEffect(()=>{
    void prepareIceSound();
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const quiet=()=>{if(reduced.matches)stopIceSound();};
    reduced.addEventListener('change',quiet);
    return()=>{stopIceSound();reduced.removeEventListener('change',quiet);};
  },[]);
  const [nexusActivating,setNexusActivating]=useState(false);
  const nexusTimer=useRef<number|undefined>(undefined);
  useEffect(()=>()=>window.clearTimeout(nexusTimer.current),[]);
  const [freezing,setFreezing]=useState(false);
  const freezeTimer=useRef<number|undefined>(undefined);
  useEffect(()=>()=>window.clearTimeout(freezeTimer.current),[]);
  const heading=useRef<HTMLHeadingElement>(null);
  const routePrecedente=useRef(route);
  const [saisie,setSaisie]=useState<ImportSaisie>({titre:'',entreprise:'',url:'',texte:''}), [importError,setImportError]=useState(''), [apercu,setApercu]=useState<Offre|null>(null);
  useEffect(()=>{const onHash=()=>{setRoute(location.hash.slice(1)||'today');window.scrollTo(0,0);};addEventListener('hashchange',onHash);return()=>removeEventListener('hashchange',onHash);},[]);
  // Ouvrir « France » ou « Lot Prospecteur » part sans cumuler un ancien filtre de ville/sélection.
  useEffect(()=>{if(seulementFrance||seulementProspecteur){setF(filtresInitiaux);setSelection(false);setTri('recent');}},[route,seulementFrance,seulementProspecteur]);
  useEffect(()=>{if(routePrecedente.current!==route)heading.current?.focus();routePrecedente.current=route;},[route]);
  useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';},[dark]);
  const {contenu,edition,admin,candidatures,setEdition,fermer}=useStudio();
  // Le thème n'est mémorisé que si la personne l'a vraiment choisi ; sinon « Salle noire » (tous les modes sur OFF).
  const choisirTheme=(sombre:boolean)=>{setDark(sombre);try{localStorage.setItem('kami-cosmos-v5',sombre?'dark':'light');}catch{/* thème en mémoire */}};
  useEffect(()=>{let choisi=false;try{choisi=localStorage.getItem('kami-cosmos-v5')!==null;}catch{/* ignoré */}if(!choisi&&contenu.theme.mode)setDark(contenu.theme.mode==='dark');},[contenu.theme.mode]);
  // L'ambiance choisie par Joanna s'applique partout, sauf dans les modes Glace, Nexus et Dark Kami qui gardent leurs couleurs.
  const [teinteVisiteur,setTeinteVisiteur]=useState(lireTeinteVisiteur);
  useEffect(()=>ecouterTeinteVisiteur(setTeinteVisiteur),[]);
  const teinte=teinteAffichee(teinteVisiteur,contenu.theme.nexus);
  useEffect(()=>{document.documentElement.dataset.palette=eden?'sakura':ice||darkKami?'nuit':nexus?(teinte==='bleu'?'nuit':'braise'):contenu.theme.palette;},[eden,ice,darkKami,nexus,contenu.theme.palette,teinte]);
  useEffect(()=>{appliquerPalettePerso(!eden&&!ice&&!darkKami&&!nexus&&contenu.theme.palette==='perso'?contenu.theme.perso:null,!dark);},[eden,ice,darkKami,nexus,dark,contenu.theme.palette,contenu.theme.perso]);
  useEffect(()=>{appliquerTeinte(teinte);},[teinte]);
  useEffect(()=>{document.documentElement.dataset.fond=contenu.theme.fond;},[contenu.theme.fond]);
  // Entrée discrète vers la chambre : cinq clics rapides sur le sceau du menu.
  const clicsSceau=useRef({n:0,t:0});
  const sceauKami=(e:React.MouseEvent)=>{const now=Date.now(),c=clicsSceau.current;c.n=now-c.t<1500?c.n+1:1;c.t=now;if(c.n>=5){c.n=0;e.preventDefault();location.hash='chambre';}};
  useEffect(()=>{document.documentElement.dataset.ice=ice?'true':'false';try{localStorage.setItem('kami-ice-v1',ice?'true':'false');}catch{/* mode glace en mémoire */}},[ice]);
  useEffect(()=>{document.documentElement.dataset.nexus=nexus?'true':'false';try{localStorage.setItem('kami-nexus-v1',nexus?'true':'false');}catch{/* nexus en mémoire */}},[nexus]);
  useEffect(()=>{document.documentElement.dataset.eden=eden?'true':'false';try{localStorage.setItem('kami-eden-v1',eden?'true':'false');}catch{/* eden en mémoire */}},[eden]);
  useEffect(()=>{document.documentElement.dataset.darkKami=darkKami?'true':'false';try{localStorage.setItem('kami-dark-v1',darkKami?'true':'false');}catch{/* dark kami en mémoire */}},[darkKami]);
  useEffect(()=>{try{localStorage.setItem('kami-bureau-v1',bureau?'true':'false');}catch{/* bureau en mémoire */}},[bureau]);
  // Le Nexus est partagé par tout le site : un changement fait ailleurs (studio, autre onglet) s'applique ici.
  const masse=useMasse();
  const [signature,renommer]=useState(()=>{try{return localStorage.getItem('super-enseigne')?.slice(0,22)||'Kami Castle'}catch{return 'Kami Castle'}});
  const enseigne=masse?signature:'Kami Castle';
  const deuxPlanetes=nexus&&!masse;
  const [arene,ouvrirArene]=useState<null|'choix'|'joute'>(null);
  const passage=useRef<Monde>('nuit');
  useEffect(()=>{
    const appel=()=>ouvrirArene('choix');
    addEventListener('kami:confrontation',appel);
    return ()=>removeEventListener('kami:confrontation',appel);
  },[]);
  useEffect(()=>{
    if(route!=='today'||!nexus)ouvrirArene(null);
    if(masse&&nexus&&['kami','dark-kami','planete','hologramme'].includes(sceneMode)){
      setDarkKami(false);setSceneMode('chateau-vivant');
    }
  },[route,nexus,masse,sceneMode]);
  useEffect(()=>{
    const f0=lireFusion();appliquerFusion(f0);
    return ecouterNexus(()=>{
      const n=lireNexus(),fCur=lireFusion();appliquerFusion(fCur);
      setNexus(n);
      if(n){setIce(false);setEden(false);setBureau(false);setAtelierCalme(false);}
      else setDarkKami(false);
      setSceneMode(m=>n&&['igloo','sanctuaire'].includes(m)||!n&&['kami','dark-kami','planete','hologramme'].includes(m)?'chateau-vivant':m);
    });
  },[]);
  // Quitter Sakura (portail, autre dimension, Bureau, autre présentation) fait taire sa présentation tout de suite.
  const edenAvant=useRef(eden);
  useEffect(()=>{if(edenAvant.current&&!eden)arreterVoixKamiSi('eden-bienvenue');edenAvant.current=eden;},[eden]);
  const [offresVeille,setOffresVeille]=useState<Offre[]|null>(null);
  const veilleRecue=useRef(false);
  // Une collecte partielle peut arriver avant le catalogue complet du château.
  const [lectureCatalogueFinie,finLectureCatalogue]=useState(false);
  const [historique,setHistorique]=useState<FicheConservee[]>([]);
  const [idsArchives,setIdsArchives]=useState<Set<string>>(()=>new Set());
  const [aReverifier,setAReverifier]=useState<Set<string>>(()=>new Set());
  const [bilanNinja,setBilanNinja]=useState<BilanNinja>();
  const [rechercheArchive,chercherArchive]=useState('');
  const [initialLu,finInitial]=useState(false);
  // L'accueil immersif ne lit aucune archive. Attendre la première sortie de
  // cette vue pour ne pas analyser deux catalogues pendant le montage 3D.
  const vueDePoche=route==='today'&&immersif&&!bureau&&!edition&&sceneMode==='chateau-vivant';
  const [historiqueDemande,demanderHistorique]=useState(!vueDePoche);
  useEffect(()=>{ if(!vueDePoche)demanderHistorique(true); },[vueDePoche]);
  useEffect(()=>{
    if(!historiqueDemande)return;
    const c=new AbortController();
    void fetch(`${import.meta.env.BASE_URL}data/historique_initial.json`,{signal:c.signal}).then(r=>{if(!r.ok)throw Error('archive');return r.json();}).then(async j=>{
      const archive=lireHistorique(j,new Date().toISOString());
      if(archive)await preparerScores(archive.offres,c.signal);
      if(archive&&!c.signal.aborted)setHistorique(prev=>conserverParId(prev,archive.offres));
    }).catch(()=>{/* La veille fournit aussi son historique. */})
      .finally(()=>{if(!c.signal.aborted)finInitial(true);});
    return()=>c.abort();
  },[historiqueDemande]);
  useEffect(()=>{
    if(!lecture.erreur){try{const e={...lecture.etat,derniereVisite:new Date().toISOString()};ecrireEtat(localStorage,e);setLocal(e);}catch{setStorageError('Stockage indisponible : changements non conservés.');}}
    const c=new AbortController();
    void fetch(`${import.meta.env.BASE_URL}data/offres.json`,{signal:c.signal,cache:'no-store'}).then(async r=>{
      if(r.status===401)throw Error('auth');
      if(!r.ok)throw Error('offres');
      return offresFichierSchema.parse(await r.json());
    }).then(async v=>{
      await preparerScores(v.offres,c.signal);
      if(c.signal.aborted)return;
      setDonnees(v);setDemo(v.origine==='exemple');setAuthExpired(false);
    }).catch(err=>{
      if(c.signal.aborted||veilleRecue.current)return;
      if(err instanceof Error&&err.message==='auth'){
        setAuthExpired(true);
        setDataError('Session du château expirée : reconnectez-vous pour consulter les offres.');
      }else{
        setDataError('Fichier des offres absent ou invalide. Seuls les exemples et imports locaux restent consultables.');
      }
    }).finally(()=>{if(!c.signal.aborted)finLectureCatalogue(true);});
    void fetch(`${import.meta.env.BASE_URL}data/sources_status.json`,{signal:c.signal,cache:'no-store'}).then(async r=>{
      if(r.status===401)throw Error('auth');
      if(!r.ok)throw Error('sources');
      return sourcesFichierSchema.parse(await r.json());
    }).then(v=>{
      if(c.signal.aborted)return;
      setSources(v);
    }).catch(err=>{
      if(c.signal.aborted)return;
      if(err instanceof Error&&err.message==='auth'){
        setAuthExpired(true);
        setDataError(s=>s||'Session du château expirée : reconnectez-vous pour consulter les offres.');
      }else{
        setDataError(s=>s.includes('État des sources indisponible.')?s:`${s} État des sources indisponible.`.trim());
      }
    });
    return()=>c.abort();
  },[lecture]);
  // La collecte fait autorité pour les offres actuelles ; les absentes restent dans un historique distinct.
  const calculVeille=useRef<AbortController|null>(null);
  useEffect(()=>()=>calculVeille.current?.abort(),[]);
  const {vue:veille,actualiser:actualiserVeille}=useVeille(async e=>{
    calculVeille.current?.abort();
    const c=new AbortController();
    calculVeille.current=c;
    if(e.offres.offres.length>0 || e.historique?.offres.length){
      veilleRecue.current=true;
      await preparerScores(e.offres.offres,c.signal);
      if(c.signal.aborted)return;
      setOffresVeille(e.offres.offres);
      if(e.historique)setIdsArchives(new Set(e.historique.offres.map(o=>o.id)));
      setAReverifier(e.aReverifier ?? new Set());
      setBilanNinja(e.ninja);
      setDataError('');
      setAuthExpired(false);
    }
    setDonnees(prev=>prev??(e.offres.offres.length>0?e.offres:null));
    setDemo(false);
    if(e.sources)setSources(e.sources);
    const ancien=e.historique?.offres;
    if(ancien){
      await preparerScores(ancien,c.signal);
      if(!c.signal.aborted)setHistorique(prev=>conserverParId(ancien,prev));
    }
  });
  const enregistrer=(e:typeof local):boolean=>{if(storageError){setNotice('Enregistrement bloqué pour préserver les données locales.');return false;}try{ecrireEtat(localStorage,e);setLocal(e);return true;}catch{setNotice('Enregistrement impossible : stockage bloqué ou plein. Rien n’a été confirmé.');return false;}};
  const statut=(id:string,s:Statut)=>{if(ice)playIceCrackClickSound();if(enregistrer(avecStatut(local,id,s)))setNotice('Statut enregistré dans ce navigateur. Aucune candidature envoyée.');};
  // Synchronisation des candidatures envoyées (chambre + fiche) vers le suivi des offres.
  useEffect(()=>{
    const appliquerLots=(ids:readonly string[])=>{
      if(!ids.length||storageError)return;
      setLocal(prev=>{
        let modifie=false;
        const suivants={...prev.statuts};
        for(const id of ids){
          const actuel=suivants[id];
          if(!actuel||actuel==='nouvelle'||actuel==='a_regarder'){suivants[id]='postule';modifie=true;}
        }
        if(!modifie)return prev;
        const next={...prev,statuts:suivants};
        try{ecrireEtat(localStorage,next);}catch{/* stockage bloqué */}
        return next;
      });
    };
    const recevoir=(e:Event)=>{
      const d=(e as CustomEvent<{id?:unknown;ids?:unknown;statut?:unknown}>).detail;
      if(d?.statut!=='postule')return;
      if(Array.isArray(d.ids))appliquerLots(d.ids.filter((x):x is string=>typeof x==='string'));
      else if(typeof d.id==='string')appliquerLots([d.id]);
    };
    window.addEventListener('kami:statut',recevoir);
    return()=>window.removeEventListener('kami:statut',recevoir);
  },[storageError]);
  useEffect(()=>{
    if(!candidatures?.length||storageError)return;
    const envoyees=candidatures.filter(c=>c.etat==='accepte').map(c=>c.offre);
    if(!envoyees.length)return;
    setLocal(prev=>{
      let modifie=false;
      const suivants={...prev.statuts};
      for(const id of envoyees){
        const actuel=suivants[id];
        if(!actuel||actuel==='nouvelle'||actuel==='a_regarder'){suivants[id]='postule';modifie=true;}
      }
      if(!modifie)return prev;
      const next={...prev,statuts:suivants};
      try{ecrireEtat(localStorage,next);}catch{/* stockage bloqué */}
      return next;
    });
  },[candidatures,storageError]);
  const copier=async(s:string)=>{try{await navigator.clipboard.writeText(s);setNotice('Coordonnée copiée.');}catch{setNotice('Copie indisponible : sélectionnez le texte pour le copier.');}};
  // Prospecteur vient en dernier, après les imports. Fusion et dédoublonnage
  // partagent ainsi le même index et le même ordre de priorité.
  const offresOriginales=useMemo(()=>{
    return catalogueHorsArchives({
      veille:offresVeille, donnees, imports:local.imports, idsArchives,
      prospecteur:demo?null:lotProspecteur, quotidien:demo?[]:lotQuotidien,
    }).map(o=>({...o,analyse:analyseMemo(o)}));
  },[donnees,offresVeille,local.imports,demo,lotProspecteur,lotQuotidien,idsArchives]);
  const toutes=useMemo(()=>regrouperOffresAffichees(offresOriginales,local.statuts),[offresOriginales,local.statuts]);
  /** Offres auxquelles « Postuler partout » peut écrire : seulement celles qui publient un e-mail. */
  const nbPartout=useMemo(()=>offresOriginales.filter(o=>o.origine==='reelle'&&o.contacts.some(c=>c.type==='email')).length,[offresOriginales]);
  const nbFranceTotal=useMemo(()=>toutes.filter(estOffreEnFrance).length,[toutes]);
  const repartitionFrance=useMemo(()=>repartitionVillesFrance(seulementFrance?toutes:[]),[seulementFrance,toutes]);
  // Historique : index des offres actuelles (au lieu de comparer chaque fiche à chacune) et analyses gardées en mémoire.
  // L'historique n'est préparé qu'une fois la page affichée et le téléphone au repos (ou tout de suite pour une fiche ou les salaires).
  const [archivesPretes,setArchivesPretes]=useState(()=>/^(offre\/|offres\/historique|salaires)/.test(route));
  useEffect(()=>{if(archivesPretes)return;if(/^(offre\/|offres\/historique|salaires)/.test(route)){setArchivesPretes(true);return;}const viaRepos=typeof window.requestIdleCallback==='function';const id=viaRepos?window.requestIdleCallback(()=>setArchivesPretes(true),{timeout:4000}):window.setTimeout(()=>setArchivesPretes(true),2500);return()=>{if(viaRepos)window.cancelIdleCallback(id);else clearTimeout(id);};},[archivesPretes,route]);

  const archives=useMemo(()=>{
    if(!archivesPretes||vueDePoche)return [];
    const brutes=[...(offresVeille??[]),...(lotProspecteur??[]),...lotQuotidien];
    return fichesHorsCatalogue(offresOriginales,historique,brutes,donnees?.offres??[])
      .map(o=>({...o,analyse:analyseMemo(o)}));
  },[vueDePoche,historique,offresOriginales,archivesPretes,offresVeille,lotProspecteur,lotQuotidien,donnees]);
  // Les cartes regroupées pour l’affichage conservent aussi un accès par ID.
  const registre=useMemo(()=>{
    if(route!=='offres/historique')return [];
    const cartes=new Set(toutes.map(o=>o.id));
    return [...archives,...offresOriginales.filter(o=>o.origine==='reelle'&&!cartes.has(o.id))
      .map(o=>({...o,motifArchive:'Regroupée dans le catalogue'}))].sort(ordrePublication);
  },[archives,offresOriginales,toutes,route]);
  const [revoirSi,setRevoirSi]=useState<RegistreRevoirSi>(()=>lireQuestionsRevoirSi(localStorage).registre);
  const [seulementRevoirSi,setSeulementRevoirSi]=useState(false);
  const [kamiOuvert,setKamiOuvert]=useState(false);
  const [demandeKami,setDemandeKami]=useState<Demande|null>(null);
  const [atelierMonte,setAtelierMonte]=useState(()=>route==='atelier'||route.startsWith('atelier/'));
  const [dernierSousAtelier,setDernierSousAtelier]=useState(()=>route.startsWith('atelier/')?route.slice('atelier/'.length):'');
  const [derniereRouteOffres,setDerniereRouteOffres]=useState<{href:string;libelle:string}>({href:'#offres',libelle:'Offres'});
  const [etatTable,setEtatTable]=useState<EtatTableVivante|null>(null);

  const sauvegarderRevoirSi=(suivant:RegistreRevoirSi)=>{
    setRevoirSi(suivant);
    if(!ecrireQuestionsRevoirSi(localStorage,suivant))setNotice('Stockage local bloqué : question conservée en mémoire uniquement.');
  };
  const enregistrerRevoirSi=(offre:OffreAnalysee,question:string)=>{
    const entree=creerQuestionRevoirSi(offre,question);
    sauvegarderRevoirSi({...revoirSi,[offre.id]:entree});
    setNotice('Question « Revoir si… » enregistrée dans Offres. Aucune alerte pendant le dessin.');
  };
  const changerEtatRevoirSi=(offreId:string,etat:EtatQuestionRevoirSi)=>{
    const courante=revoirSi[offreId];
    if(!courante)return;
    sauvegarderRevoirSi({...revoirSi,[offreId]:{...courante,etat}});
    setNotice(etat==='relue'?'Question marquée comme relue.':'Question rouverte.');
  };
  const retirerRevoirSi=(offreId:string)=>{
    const copie={...revoirSi};
    delete copie[offreId];
    sauvegarderRevoirSi(copie);
    setNotice('Question « Revoir si… » retirée.');
  };

  const lexiqueKami=useMemo(()=>kamiOuvert?lexiqueOffres(toutes):null,[toutes,kamiOuvert]);
  const resultatKami=useMemo(()=>{
    if(!demandeKami||demandeKami.tout||!demandeKami.criteres.length)return null;
    return chercher(toutes,demandeKami);
  },[toutes,demandeKami]);
  const soumettreKami=(texte:string)=>{
    const d=comprendre(texte,demandeKami,lexiqueKami??lexiqueOffres(toutes));
    if(d.tout){setDemandeKami(null);return;}
    setDemandeKami(d);
    setKamiOuvert(true);
  };
  const retirerCritereKami=(cle:string)=>{
    if(!demandeKami)return;
    const reste=demandeKami.criteres.filter(c=>c.cle!==cle);
    setDemandeKami(reste.length?{...demandeKami,criteres:reste}:null);
  };
  const reinitialiserKami=()=>{setDemandeKami(null);};

  const nbRevoirSiOuvertes=useMemo(()=>Object.values(revoirSi).filter(q=>q.etat==='ouverte').length,[revoirSi]);
  const nbRevoirSiMaj=useMemo(()=>Object.values(revoirSi).filter(aNouvelleObservation).length,[revoirSi]);

  const notesKamiParOffre=useMemo(()=>{
    const map=new Map<string,string>();
    if(!resultatKami||resultatKami.complets.length>0)return map;
    for(const r of resultatKami.proches){
      if(r.manques.length>0){
        map.set(r.offre.id,`Piste approchante · manque : ${r.manques.map(m=>m.libelle).join(', ')}`);
      }
    }
    return map;
  },[resultatKami]);

  const offresProspecteurAnalysees=useMemo(()=>{
    const ids = new Set((lotProspecteur??[]).map(o=>o.id));
    return offresOriginales.filter(o=>ids.has(o.id));
  },[lotProspecteur,offresOriginales]);

  const visibles=useMemo(()=>{
    if(vueDePoche)return toutes;
    if(seulementProspecteur){
      const l=filtrer(offresProspecteurAnalysees,f,local.statuts);
      return tri==='recent'?l.slice().sort(ordrePublication):tri==='salaire'?trierParSalaire(l,ordrePublication,salaireCroissant):l;
    }
    if(resultatKami&&demandeKami&&!demandeKami.tout&&demandeKami.criteres.length>0){
      const source=resultatKami.complets.length?resultatKami.complets:resultatKami.proches;
      return source.map(r=>r.offre).filter(o=>
        (!selection||local.statuts[o.id]==='a_regarder')&&
        (!seulementRevoirSi||Boolean(revoirSi[o.id]))&&
        (!seulementFrance||estOffreEnFrance(o))&&
        (!villeSelection||(villeSelection==='__sans_ville__'?!villeOffreEnFrance(o):normaliser(villeOffreEnFrance(o)??'')===villeSelection))
      );
    }
    const l=regrouperOffresAffichees(filtrer(offresOriginales,f,local.statuts).filter(o=>
      (!selection||local.statuts[o.id]==='a_regarder')&&
      (!seulementRevoirSi||Boolean(revoirSi[o.id]))&&
      (!seulementFrance||estOffreEnFrance(o))&&
      (!villeSelection||(villeSelection==='__sans_ville__'?!villeOffreEnFrance(o):normaliser(villeOffreEnFrance(o)??'')===villeSelection))
    ),local.statuts);
    return tri==='recent'?l.slice().sort(ordrePublication):tri==='salaire'?trierParSalaire(l,ordrePublication,salaireCroissant):l;
  },[vueDePoche,toutes,seulementProspecteur,offresProspecteurAnalysees,offresOriginales,f,local.statuts,selection,seulementRevoirSi,revoirSi,tri,salaireCroissant,seulementFrance,villeSelection,resultatKami,demandeKami]);
  const nbFranceVisible=useMemo(()=>visibles===toutes?nbFranceTotal:visibles.filter(estOffreEnFrance).length,[visibles,toutes,nbFranceTotal]);
  const visiblesChiffrees=tri==='salaire'?visibles.filter(o=>salaireDeOffre(o)).length:0;
  // Rang de chaque salaire (du plus élevé au moins élevé, ex aequo compris), le même dans les deux sens d'affichage.
  const rangsSalaire=useMemo(()=>{if(tri!=='salaire')return new Map<string,number>();const l=visibles.flatMap(o=>{const s=salaireDeOffre(o);return s?[{id:o.id,s}]:[];}).sort((a,b)=>comparerSalaires(a.s,b.s));const r=rangsSalaires(l.map(x=>x.s));return new Map(l.map((x,i)=>[x.id,r[i]!]));},[visibles,tri]);
  // Accueil : les trois salaires publiés les plus élevés du moment.
  const montrerSalaires=route==='today'&&!vueDePoche;
  const salairesDuMoment=useMemo(()=>!montrerSalaires?[]:toutes.flatMap(o=>{const s=o.origine!=='exemple'?salaireDeOffre(o):null;return s?[{o,s}]:[];}).sort((a,b)=>comparerSalaires(a.s,b.s)||ordrePublication(a.o,b.o)).slice(0,3),[toutes,montrerSalaires]);
  const nbSalairesPublies=useMemo(()=>!montrerSalaires?0:toutes.filter(o=>o.origine!=='exemple'&&salaireDeOffre(o)).length,[toutes,montrerSalaires]);
  const nouvelles=toutes.filter(o=>o.origine!=='exemple'&&(!visitePrecedente.current||o.dateCollecte>visitePrecedente.current)).length, pertinentes=toutes.filter(o=>o.analyse.poseCle).length, sauvees=toutes.filter(o=>local.statuts[o.id]==='a_regarder').length;
  const filtre=<K extends keyof Filtres>(k:K,v:Filtres[K])=>setF(current=>({...current,[k]:v}));
  const detailIdBrut=route.startsWith('offre/')?route.slice(6):null, detailId=detailIdBrut?(()=>{try{return decodeURIComponent(detailIdBrut);}catch{return detailIdBrut;}})():null, detail=detailId?[...offresOriginales,...archives,...offresProspecteurAnalysees].find(o=>o.id===detailId):null;
  const depuisChambre=!!detailId && (()=>{
    try{return sessionStorage.getItem('genesis-offre')===location.hash && !!sessionStorage.getItem('genesis-position');}
    catch{return false;}
  })();
  const archiveOuverte=detailId?archives.find(o=>o.id===detailId):undefined;
  const estDetailProspecteur=Boolean(!archiveOuverte&&detail&&detail.id.startsWith('prospecteur-'));
  // Une offre ouverte rejoint « Vues récemment » (igloo de la Glace) : on la retrouve sans chercher parmi les cubes.
  useEffect(()=>{if(detail&&detail.origine!=='exemple')noterConsultee(detail.id);},[detail?.id]);
  // Si Joanna rouvre une fiche suivie par « Revoir si… », comparer localement la version observée.
  useEffect(()=>{
    if(!detail)return;
    const existante=revoirSi[detail.id];
    if(!existante)return;
    const {entree,modifiee}=synchroniserObservation(existante,detail);
    if(modifiee)sauvegarderRevoirSi({...revoirSi,[detail.id]:entree});
  },[detail?.id,detail?.description]);
  const sepRoute=route.indexOf('/'), routeBase=sepRoute>=0?route.slice(0,sepRoute):route, sousRoute=sepRoute>=0?route.slice(sepRoute+1):'';
  const page=route==='offres/historique'?'historique':detailId?'detail':routeBase==='atelier'||routeBase==='chambre'?routeBase:(seulementFrance||seulementProspecteur)?'offres':navigation.some(([id])=>id===route)||route==='sources'?route:'inconnue';
  useEffect(()=>{
    if(page==='atelier'){
      setAtelierMonte(true);
      setDernierSousAtelier(sousRoute);
    }else if(page==='detail'&&detail){
      setDerniereRouteOffres({href:`#offre/${encodeURIComponent(detail.id)}`,libelle:'Fiche en cours'});
    }else if(page==='offres'){
      setDerniereRouteOffres({href:`#${route}`,libelle:'Offres'});
    }else if(page==='today'){
      setDerniereRouteOffres({href:'#today',libelle:'Accueil'});
    }
  },[page,sousRoute,route,detail?.id]);
  const titres:Record<string,string>={historique:'Historique des offres',atelier:'L’atelier de Kami',chambre:'La chambre de Kami',today:'Opportunités du jour',offres:seulementProspecteur?'Prospecteur du Nexus':seulementFrance?(villeSelection==='__sans_ville__'?'Offres sans ville précisée':villeDemandee?`Offres à ${villeDemandee}`:'Offres en France'):'Toutes les offres',contacts:'Les contacts publiés',salaires:'Les salaires publiés',profil:'Le profil & le CV',ajouter:'Ajouter une annonce',sources:'État des sources',detail:detail?.titre.replace(/^\[EXEMPLE\] /,'')??'Offre introuvable',inconnue:'Page introuvable'};
  const analyser=(e:FormEvent)=>{e.preventDefault();setImportError('');try{setApercu(preparerImport(saisie,new Date().toISOString()));}catch(e){setApercu(null);setImportError(e instanceof Error&&!e.message.startsWith('[')?e.message:'Vérifiez le lien HTTP(S), le titre et le texte.');}};
  const importer=()=>{if(!apercu)return;if(offresOriginales.some(o=>memeOffre(o,apercu))){setImportError('Cette annonce est déjà présente. Aucun doublon ajouté.');return;}if(enregistrer(avecImport(local,apercu))){location.hash=`offre/${apercu.id}`;setApercu(null);setSaisie({titre:'',entreprise:'',url:'',texte:''});setNotice('Annonce enregistrée localement, non vérifiée. Aucun envoi.');}};
  const saisir=(k:keyof ImportSaisie,v:string)=>{setSaisie(s=>({...s,[k]:v}));setApercu(null);};
  const meilleur=toutes.reduce((m,o)=>Math.max(m,o.analyse.score),0);
  const parCalque=SPECIALITES.map(s=>({s,n:toutes.filter(o=>o.analyse.specialites.includes(s)).length}));
  const seuil=profil.score.seuil_pose_cle;
  const collecteReelle=(()=>{const ok=(sources?.sources??[]).filter(s=>s.statut==='ok'&&s.derniereVerification).map(s=>s.derniereVerification as string).sort();return ok.length?dateLisible(ok[ok.length-1]??null):null;})();
  const accueil=page==='today';
  // Chaque scène 3D appartient à sa dimension : en la quittant, on revient au Deck Orbital.
  const ambianceV2:AmbianceDecor=ice?'glace':eden?'sakura':nexus?(darkKami?'dark':'nexus'):bureau?'bureau':'nuit';
  const enBureau=immersif&&ambianceV2==='bureau';
  // La photo qui fournit les pixels du biseau remplace DecorPeint sur l’accueil.
  // Les autres routes gardent la même ambiance au retour de la fiche.
  useEffect(()=>{
    if(!enBureau||!accueil)return;
    document.documentElement.dataset.decor='bureau';
    return ()=>{delete document.documentElement.dataset.decor;};
  },[enBureau,accueil]);
  const nbAccueil=enBureau?4:5;
  const monde:Monde=atelierCalme?'bureau':ambianceV2==='dark'?'nexus':ambianceV2;
  const choisirAmbiance=(a:AmbianceDecor)=>{
    // Éclipse est un espace du Nexus. Couper le Nexus démonte ses deux interlocuteurs.
    if(a==='dark') { if(nexus&&!masse)location.hash='dark-kami'; return; }
    if(a==='nexus'&&monde!=='nexus')passage.current=monde;
    const porteNexus=a==='nexus';
    const anime=!decorPause&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setAtelierCalme(false);associer(null);
    window.clearTimeout(nexusTimer.current);window.clearTimeout(freezeTimer.current);
    setFreezing(false);setNexusActivating(false);
    if(ice&&a!=='glace')stopIceSound();
    setIce(a==='glace');setEden(a==='sakura');setNexus(porteNexus);setDarkKami(false);setBureau(a==='bureau');
    if(a==='glace'&&!ice){
      setIgloo3D(true);playFreezeShockwaveSound(true);setFreezing(anime);
      freezeTimer.current=window.setTimeout(()=>setFreezing(false),180);
    }
    if(a==='sakura'&&!eden)jouerCarillonKawaii(6);
    if(porteNexus&&!nexus){
      playNexusActivationSound(true);setNexusActivating(anime);
      nexusTimer.current=window.setTimeout(()=>setNexusActivating(false),180);
    }
    setSceneMode('chateau-vivant');
  };
  const basculerNexus=(garder=false)=>{choisirAmbiance(nexus?'nuit':'nexus');if(garder&&!nexus)setSceneMode('hologramme')};
  const basculerGlace=()=>choisirAmbiance(ice?'nuit':'glace');
  const basculerEden=()=>choisirAmbiance(eden?'nuit':'sakura');
  const isFloreActive=f.specialites.length===2&&f.specialites.includes('video_mapping')&&f.specialites.includes('layout_posing');
  /** Le son du givre au survol d'une fiche (Glace, souris seulement). */
  const sonGivre=(event:React.PointerEvent<HTMLDivElement>)=>{if(!ice||event.pointerType!=='mouse')return;const card=event.target instanceof Element?event.target.closest('.offer-panel, .fiche'):null;const from=event.relatedTarget instanceof Node?event.relatedTarget:null;if(card&&event.currentTarget.contains(card)&&(!from||!card.contains(from)))playIceCrackHoverSound();};
  const carteOffre=(o:typeof visibles[number],i:number)=>immersif?<FicheOffre key={o.id} offre={o} afficherScore={tri==='score'} salaireEnAvant={tri==='salaire'} rang={rangsSalaire.get(o.id)} statut={local.statuts[o.id]??'nouvelle'} aReverifier={aReverifier.has(o.id)} nouveau={o.origine!=='exemple'&&(!visitePrecedente.current||o.dateCollecte>visitePrecedente.current)} onStatut={s=>statut(o.id,s)} questionRevoirSi={revoirSi[o.id]??null} onEnregistrerRevoirSi={enregistrerRevoirSi} onEtatRevoirSi={changerEtatRevoirSi} onRetirerRevoirSi={retirerRevoirSi} noteKami={notesKamiParOffre.get(o.id)}/>:<OffreCarte key={o.id} offre={o} afficherScore={tri==='score'} salaireEnAvant={tri==='salaire'} rang={rangsSalaire.get(o.id)} vedette={accueil&&i===0} statut={local.statuts[o.id]??'nouvelle'} aReverifier={aReverifier.has(o.id)} nouveau={o.origine!=='exemple'&&(!visitePrecedente.current||o.dateCollecte>visitePrecedente.current)} onStatut={s=>statut(o.id,s)}/>;
  const hrefAtelierNav=dernierSousAtelier?`#atelier/${dernierSousAtelier}`:'#atelier';
  const executerDestinationPorte=(id:PorteChateauId)=>{
    if(id==='vigie')location.hash='#offres';
    else if(id==='atelier')location.hash='#atelier/table';
    else if(id==='mur')location.hash='#atelier';
    else if(id==='chambre')location.hash='#chambre';
    else if(id==='observatoire'){
      if(page!=='today')location.hash='#today';
      setTiroirEtagere('univers');
      window.setTimeout(()=>{document.querySelector('.kami-stories-bar')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});},60);
    }
  };
  const lancerPassageChateau=(id:PorteChateauId,options?:{forcerComplet?:boolean})=>{
    const plan=resoudrePlanPassage(id,options);
    executerDestinationPorte(id);
    if(!plan.jouerCinematique){
      setPassageActif(null);
      return;
    }
    compteurPassageRef.current+=1;
    setPassageActif({requeteId:compteurPassageRef.current,cible:id,plan});
  };
  const naviguerDepuisPlanete=(nav:NavigationChateauSuggeree)=>{
    if(estPorteChateauId(nav.cible)){
      lancerPassageChateau(nav.cible);
      return;
    }
    if(nav.cible==='chateau'){
      if(page!=='today')location.hash='#today';
      setSceneMode('chateau');
      return;
    }
    if(!deuxPlanetes&&(nav.cible==='dark-kami'||nav.cible==='planete-kami'))return;
    if(nav.cible==='dark-kami'){
      choisirAmbiance('dark');
      return;
    }
    if(nav.cible==='planete-kami'){
      location.hash='kami';
      return;
    }
    if(nav.href.startsWith('#'))location.hash=nav.href;
  };
  const poche=immersif&&!enBureau&&!edition;
  const palaisVisible=immersif&&!enBureau&&accueil&&sceneMode==='chateau-vivant';
  const panorama=poche&&palaisVisible;
  const allerScene=(scene:Scene)=>{
    if(!deuxPlanetes&&['kami','planete','dark-kami','hologramme'].includes(scene))return;
    if(scene==='igloo'){choisirAmbiance('glace');setIgloo3D(true);}
    else if(scene==='sanctuaire')choisirAmbiance('sakura');
    else if(scene==='dark-kami'||scene==='kami'){location.hash=scene;return;}
    else if(darkKami)choisirAmbiance('nexus');
    setSceneMode(scene);
    if(!accueil)location.hash='#today';
    window.scrollTo({top:0,behavior:'instant'});
  };
  const choisirDimension=(a:AmbianceDecor)=>{
    choisirAmbiance(a);
    if(!accueil)location.hash='#today';
  };
  const ouvrirPalais=(id:Seuil)=>{
    if(id==='pont'){
      const affiche=document.getElementById('affiche-du-jour');
      affiche?.focus({preventScroll:true});
      affiche?.scrollIntoView({block:'center'});
    }else executerDestinationPorte(id);
  };
  const habiter=()=>{
    if(monde==='glace')allerScene('igloo');
    else if(monde==='sakura')allerScene('sanctuaire');
    else if(monde==='nexus')ouvrirArene('choix');
    else if(monde==='bureau')choisirAmbiance('bureau');
    else ouvrirPalais('pont');
  };
  const ouvrirVeille=(vue:'tout'|'selection'|'score'|'france',q='')=>{
    setF({...filtresInitiaux,recherche:q,scoreMin:vue==='score'?seuil:0});
    setSelection(vue==='selection');setSeulementRevoirSi(false);reinitialiserKami();
    setTri(vue==='score'?'score':'recent');
    location.hash=vue==='france'?'#offres/france':'#offres';
  };
  const filtreAccueil=<K extends keyof Filtres>(k:K,v:Filtres[K])=>{
    if(!panorama){filtre(k,v);return;}
    ouvrirVeille('tout');filtre(k,v);
  };
  const liens=(
    <>
      {navigation.map(([id,label])=><a key={id}
        onClick={id==='today'&&poche?e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey)allerScene('chateau-vivant');}:undefined}
        aria-label={id==='ajouter'?'Ajouter une annonce':label} className={id==='ajouter'?(poche?'kc-ajouter':'add'):id==='contacts'||id==='salaires'?'nav-secondary':''} href={id==='atelier'?hrefAtelierNav:`#${id}`} aria-current={page===id||(id==='offres'&&page==='detail')||(id==='profil'&&page==='sources')?'page':undefined}><span className={id==='ajouter'&&!poche?'plus':''}><Icon nom={id}/></span><span>{label}</span></a>)}
    </>
  );
  const reglages=(
          <TiroirAmbiance immersif={immersif} ambiance={ambianceV2} onAmbiance={poche?choisirDimension:choisirAmbiance}
            onOuvert={setPortailOuvert}
            sombre={dark} onSombre={choisirTheme} pause={decorPause} onPause={reglerPauseAmbiance} pauseApplicable={!enBureau}
            son={soundOn} onSon={enabled=>{setStudioSoundEnabled(enabled);setSoundOn(enabled);}}
            presentation={presentation} onPresentation={setPresentation}
            teinte={<BoutonTeinte teinte={teinte} onTeinte={ecrireTeinteVisiteur} variante="barre"/>}/>
  );

  if(route==='emeraude')return <AccesChambre offres={toutes} />;
  if(['kami','dark-kami','dark-kami-e5'].includes(route))return (
    <Suspense fallback={<p role="status">Entrée en orbite…</p>}>
      <Planetes statuts={local.statuts} key={route} planete={route==='kami'?'kami':'dark'} offres={toutes} chargement={!lectureCatalogueFinie&&!offresVeille||veille.enCours} />
    </Suspense>
  );
  return <>
    {immersif&&<>
    {/* V2 : le plateau peint remplace les anciens fonds (pas d'empilement, pas de givre devant les fiches).
        Priorité de compatibilité des anciens modes : Glace > Sakura > Dark Kami > Nexus > Nuit.
        Seule exception gardée : la photo de fond choisie par Joanna, hors modes. */}
    {enBureau&&!accueil&&<DecorPeint ambiance="bureau" pause/>}
    {!panorama&&!enBureau&&<>
    {!ice&&!eden&&!nexus&&!darkKami&&contenu.theme.fond==='photo'&&contenu.theme.photo
      ?<FondPhoto src={urlMedia(contenu.theme.photo)} dark={dark}/>
      :<DecorPeint ambiance={ambianceV2} pause={decorPause}/>}
    {/* Ciel nocturne & table lumineuse procédurale Neon (parallaxe, halo ambre, astrolabe Chladni, ondes optiques) */}
    <AtelierLumiereCanvas ambiance={ambianceV2} dark={dark} pause={decorPause||portailOuvert}/>
    </>}
    {/* Ambiances suspendues sous la confrontation. */}
    {!enBureau&&!atelierCalme&&!arene&&<CouchesVivantes ambiance={ambianceV2} pause={decorPause} suspendu={portailOuvert} dark={dark} gel={freezing} ouvertureNexus={nexusActivating}
      etiquettes={[...toutes].sort((a,b)=>b.dateCollecte.localeCompare(a.dateCollecte)).slice(0,6).map(o=>o.entreprise.replace(/\s*\(fictif\)/gi,''))}/>}
    {/* Au téléphone, le bouton Pause vit dans les réglages du portail : quand le décor est en pause, on le dit
        et on propose de reprendre en un geste (sinon le site semble figé sans raison visible). */}
    {decorPause&&!enBureau&&!panorama&&<div className="pause-pastille" role="status"><span>Décor en pause</span><button type="button" onClick={()=>reglerPauseAmbiance(false)}>Reprendre</button></div>}
    </>}
    <a className="skip" href="#contenu" onClick={e=>{e.preventDefault();heading.current?.focus();}}>Aller au contenu</a>
    {enBureau&&accueil?null:poche?<header className="kc-bar" data-dimension={monde}>
      <a className="kc-marque" href="#today" onClick={e=>{sceauKami(e);if(!e.defaultPrevented)allerScene('chateau-vivant');}} aria-label={enseigne+", accueil"}>
        <Signe nom="chateau"/><span>{enseigne}</span>
      </a>
      <nav className="kc-nav" aria-label="Navigation principale">{liens}</nav>
      <div className="kc-menu">
        <Boussole scene={sceneMode} ambiance={ambianceV2} accueil={accueil} onScene={allerScene}
          onAmbiance={a=>{choisirDimension(a);if(!accueil)location.hash='#today';}}>
          <button type="button" aria-pressed={chambreAmenagee} onClick={()=>setChambreAmenagee(v=>!v)}>{chambreAmenagee?'Vue classique':'Vue compacte'}</button>
          <button type="button" onClick={()=>reglerPauseAmbiance(!decorPause)}>{decorPause?'Animer le décor':'Mettre en pause'}</button>
          {admin&&panorama&&<>
            <button type="button" onClick={()=>ouvrirTiroirChambre('assistante')}>{masse?'Super Kami':'Kami'}</button>
            <button type="button" onClick={()=>setEdition(true)}>Écrire sur le site</button>
            <button type="button" onClick={fermer}>Verrouiller la chambre</button>
          </>}
        </Boussole>
        {reglages}
      </div>
    </header>:<nav className="tabs" aria-label="Navigation principale">
      <RailLiquideIndicateur route={route}/>
      <a className="nav-brand" href="#today" aria-label="Kami, accueil" onClick={sceauKami}><SignatureKami poseCle={pertinentes>0} animation={false}/><span>Veille emploi</span></a>
      {liens}
      {etatTable?.modifie&&<a className="nav-table-vivante" href="#atelier/table" aria-label="Reprendre le dessin actif sur la Table lumineuse"><span className="nav-table-point" aria-hidden="true"/><span>Table · {String(etatTable.imageIndex+1).padStart(2,'0')}/{String(etatTable.totalImages).padStart(2,'0')}</span></a>}
      <ul className="nav-note" aria-label="Spécialités suivies">{SPECIALITES.map(s=><li key={s}><i className={`dot ${s}`}/>{LIBELLE_SPECIALITE[s]}</li>)}</ul>
    </nav>}
    <main id="contenu" data-poche={poche} data-repos={decorPause} data-ciel={panorama} data-dimension={monde} data-page={page} data-dock={admin&&!enBureau&&!palaisVisible&&page!=='chambre'&&!arene ? 'true' : 'false'} className={`shell${freezing&&!decorPause?' is-shaking':''}${edition?' est-edition':''}`}>
      {!enBureau&&<div key={route} className="changement-plan" aria-hidden="true"/>}
      {!poche&&!(enBureau&&accueil)&&<header className="topbar">
        <span className="topbar-identite"><SignatureKami poseCle={pertinentes>0} animation={immersif&&!enBureau}/><span><strong className={`nom-site-texte${contenu.site.nom.trim().toLowerCase()==='kami'?' est-nom-defaut':''}`}><Ed k="site.nom" def="Kami"/></strong><Ed k="topbar.titre" def="Observatoire Studio"/> · <strong>Joanna Albert</strong></span></span>
        <div className="topbar-actions">
          {admin&&edition&&(palaisVisible||enBureau)&&<>
            <button type="button" className="btn" onClick={()=>setEdition(false)}>Terminer l’édition</button>
            <EtatSauvegarde compact/>
            <button type="button" className="btn" onClick={fermer}>Verrouiller la chambre</button>
          </>}
          {immersif&&!enBureau&&<button type="button" className="cg-layout-toggle" aria-pressed={chambreAmenagee} onClick={()=>setChambreAmenagee(v=>!v)} title={chambreAmenagee?'Revenir à la colonne latérale classique':'Activer la Chambre réaménagée · Cockpit Liquid Glass'}>{chambreAmenagee?'⊞ Cockpit Glass':'▤ Vue classique'}</button>}
          {immersif&&<RaccourcisDimensions ambiance={ambianceV2} onAmbiance={choisirAmbiance}/>}
          {reglages}
          {immersif&&!enBureau&&<button type="button" className="studio-sound decor-pause" aria-pressed={decorPause} onClick={()=>reglerPauseAmbiance(!decorPause)} aria-label={decorPause?'Reprendre le mouvement du décor':'Mettre le décor en pause'}><span aria-hidden="true" className="decor-pause-icone">{decorPause?'▶':'❚❚'}</span><span className="decor-pause-texte">{decorPause?'Reprendre':'Pause'}</span></button>}
          <a className="chambre-entree" href="#chambre" onPointerEnter={()=>{if(immersif&&!enBureau)prechargerPassageChateau('chambre',import.meta.env.BASE_URL);}} onClick={e=>{if(immersif&&!enBureau&&page!=='chambre'){e.preventDefault();lancerPassageChateau('chambre');}}}><span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="8" cy="8" r="4"/><path d="m11 11 9 9m-5-5 3-3m0 6 3-3"/></svg></span> <span className="chambre-texte">Ma chambre</span></a>
        </div>
      </header>}
      {dataError&&<p className="error" role="alert">{dataError}{authExpired&&<> <a className="text-link" href="porte-kami.php">Se reconnecter</a></>}</p>}{storageError&&<p className="error" role="alert">{storageError}</p>}<div className="notice" role="status" aria-live="polite">{notice}</div>
      {enBureau&&accueil?<Suspense fallback={<p role="status">Ouverture du studio…</p>}>
        <Bureau offres={toutes} france={nbFranceTotal} nouvelles={nouvelles} selection={sauvees}
          premiere={!visitePrecedente.current} heading={heading} sortir={()=>choisirAmbiance('nuit')}/>
      </Suspense>:accueil?<>
      <div className={poche?'kc-plateau':'astral-deck-unified'}>
        {!poche&&<span className="deck-blue-signature-right" aria-hidden="true"/>}
        <section className={poche?'kc-principal':'hero hero-large'}>
          {!poche&&<div className="hero-text">
            {immersif&&!enBureau&&<MotKami court="auto" as="p"/>}
            <p className="page-context">{darkKami?'Dimension Dark Kami · Éclipse d’Obsidienne & Crayon Impitoyable':eden?'Sanctuaire Sakura · Éden de Kami & Carpes Koï':ice?'Dimension de Glace · Blizzard, Quartz & Aurores':nexus?'Dimension Nexus · Un univers de possibles':<Ed k="hero.kicker" def="Animation 2D · Layout Posing · Vidéo Mapping"/>}</p>
            <div className="hero-titre-ligne">
              <h1 tabIndex={-1} ref={heading}><Ed k="hero.titre" def={titres.today??'Opportunités du jour'}/></h1>
            </div>
            <p className="intro">{`${pluriel(toutes.length,'opportunité à explorer','opportunités à explorer')}, dont `}<strong>{pluriel(pertinentes,'belle correspondance','belles correspondances')}</strong>{nouvelles>0?` (${pluriel(nouvelles,'nouvelle','nouvelles')})`:''}. Un prochain chapitre à dessiner.</p>
            <div className="hero-paths"><a className="btn primary" href="#offres">Explorer les offres <span aria-hidden="true">↗</span></a><a className="hero-atelier hero-salaires" href="#salaires">Les salaires publiés</a><a className="hero-atelier" href="#atelier">Entrer dans l’atelier <span aria-hidden="true">✧</span></a><a className="hero-atelier" href="#atelier/table">Table lumineuse 24 ips <span aria-hidden="true">✎</span></a><a className="hero-atelier" href="#offres/prospecteur">🔭 Lot Prospecteur (3)</a></div>
            {enBureau?<IndicateursBureau total={toutes.length} enFrance={nbFranceTotal} nouvelles={nouvelles} selection={sauvees} premiereVisite={!visitePrecedente.current}/>:<dl className="day-sheet">
              <div><dt>Opportunités</dt><dd>{visibles.length}</dd></div>
              <div><dt>Correspondances ≥&nbsp;{seuil}&nbsp;%</dt><dd className={pertinentes?'key':''}>{pertinentes}</dd></div>
              <div><dt>Meilleur score</dt><dd>{meilleur}<small>&nbsp;%</small></dd></div>
              <div><dt>Dernière veille</dt><dd className="small">{collecteReelle??'À actualiser'}</dd></div>
              <div className="day-sheet-france-card">
                <dt>France</dt><dd>{nbFranceVisible.toLocaleString('fr-FR')}</dd>
                <a className="day-sheet-france-link" href="#offres/france" aria-label={`Voir les ${nbFranceVisible.toLocaleString('fr-FR')} offres en France`}>
                  Voir les offres françaises <span aria-hidden="true">↗</span>
                </a>
              </div>
            </dl>}
            <VeilleLigne vue={veille} actualiser={actualiserVeille} catalogue={demo ? undefined : offresOriginales}/>
            <div className="hero-search-hub" role="search" aria-label="Recherche rapide studio">
              <div className="hub-input-wrap">
                <span className="hub-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></span>
                <input type="search" value={f.recherche} onChange={e=>filtre('recherche',e.target.value)} placeholder="Rechercher un studio, poste, logiciel (Harmony, TVPaint, Wakfu…)" aria-label="Rechercher un studio, poste ou logiciel"/>
              </div>
              <div className="hub-location-wrap">
                <input type="text" value={f.lieu} onChange={e=>filtre('lieu',e.target.value)} placeholder="Ville ou pays (Paris, Angoulême, Lille…)" aria-label="Filtrer par ville ou pays"/>
              </div>
              {(f.recherche||f.lieu||f.specialites.length>0||f.scoreMin>0||f.salaire||selection)&&<button type="button" className="hub-reset-btn" onClick={()=>{setF(filtresInitiaux);setSelection(false);}}>Tout afficher</button>}
            </div>
            <div className="villes-rapides" role="group" aria-label="Villes prioritaires"><span>Villes</span>{VILLES_PRIORITAIRES.filter(v=>v!=='Roubaix').map(v=><button key={v} type="button" aria-pressed={f.lieu===v} className={f.lieu===v?'is-active':''} onClick={()=>filtre('lieu',f.lieu===v?'':v)}>{v}</button>)}</div>
          </div>}
          {immersif&&!enBureau&&<div className={sceneMode==='chateau-vivant'?'kc-ouverture':'kc-autre'}>
            {sceneMode!=='chateau-vivant'&&<div className="kc-retour">
              <button type="button" onClick={()=>allerScene('chateau-vivant')}><Signe nom="chateau"/>Château</button>
              <h1 tabIndex={-1} ref={poche?heading:undefined}>{SCENES[sceneMode]}</h1>
              {sceneMode==='igloo'&&igloo3D&&<button type="button" onClick={()=>setIgloo3D(false)}>Vue légère</button>}
            </div>}
            {sceneMode==='chateau-vivant'?(
              <TroneChateauVivant filDark={filDark}
                offres={toutes}
                pause={decorPause||portailOuvert||!!arene}
                onOuvrirPorte={ouvrirPalais}
                onOuvrirPlaneteKami={()=>allerScene('kami')}
                onOuvrirDarkKami={()=>allerScene('dark-kami')}
                monde={monde} changer={m=>{choisirDimension(m==='bureau'?'nuit':m);setAtelierCalme(m==='bureau');}}
                second={second} associer={associer} habiter={habiter}
                entrerDark={()=>allerScene('dark-kami')} entrerKami={()=>allerScene('kami')}
                onNaviguerChateau={naviguerDepuisPlanete}
              >
                <VeilleDePoche monde={monde} chargement={!donnees&&!offresVeille&&!dataError} offres={toutes} france={nbFranceTotal} pertinentes={pertinentes} seuil={seuil} collecte={veille.maj?dateLisible(veille.maj):collecteReelle}
                  sauvees={sauvees} heading={poche?heading:null} statuts={local.statuts} onStatut={statut} onVoir={ouvrirVeille}/>
              </TroneChateauVivant>
            ):sceneMode==='orbitwell'?(
              <Suspense fallback={<p>Ouverture…</p>}><OrbitwellGlassDeck
                offres={toutes}
                pause={decorPause||portailOuvert}
                onBasculerDarkKami={deuxPlanetes?()=>choisirAmbiance('dark'):undefined}
                onBasculerPlaneteKami={deuxPlanetes?()=>allerScene('kami'):undefined}
              /></Suspense>
            ):sceneMode==='chateau'?(
              <Suspense fallback={<p role="status">Ouverture…</p>}>
                <PortailChateauNeon
                  pause={decorPause||portailOuvert}
                  nbOffres={visibles.length}
                  nbPosesCles={pertinentes}
                  onOuvrirPorte={(id: PorteChateauId)=>lancerPassageChateau(id)}
                />
              </Suspense>
            ):sceneMode==='igloo'&&ice&&!igloo3D?(
              <IglooApercu ouvrir3D={()=>setIgloo3D(true)}/>
            ):(
              <div className="stage kc-scene">
                <svg className="field-guide" viewBox="0 0 600 340" preserveAspectRatio="none" aria-hidden="true">{Array.from({length:6},(_,i)=><rect key={i} x={24+i*26} y={18+i*15} width={552-i*52} height={268-i*30}/>)}<path d="M300 137v34M283 154h34"/></svg>
                <div className={`plane${sceneMode==='igloo'?' plane-igloo':sceneMode==='kami'||sceneMode==='sanctuaire'?' plane-kami':''}`}>
                  {sceneMode==='igloo'&&ice?<Suspense fallback={<div className="igloo igloo-repli"><p><strong>L’igloo des offres</strong>Le froid s’installe…</p></div>}><Igloo offres={toutes} depuisVisite={visitePrecedente.current??null}/></Suspense>:sceneMode==='sanctuaire'?<Suspense fallback={<div className="kami-planete kami-repli"><p><strong>Sanctuaire Sakura</strong>Les cerisiers fleurissent…</p></div>}><SanctuaireKami offres={toutes} depuisVisite={visitePrecedente.current??null}/></Suspense>:sceneMode==='astrolabe'||sceneMode==='igloo'?<Kami poseCle={pertinentes>0} offres={visibles}/>:sceneMode==='planete'&&deuxPlanetes?<Planete offres={toutes} ice={ice} selected={f.specialites.length===1?f.specialites[0]:undefined} onSelect={s=>filtre('specialites',f.specialites.length===1&&f.specialites[0]===s?[]:[s])}/>:!deuxPlanetes?null:<Hologramme999 offres={toutes} ice={ice} selected={f.specialites.length===1?f.specialites[0]:undefined} onSelect={s=>filtre('specialites',f.specialites.length===1&&f.specialites[0]===s?[]:[s])} nexus={nexus} onNexus={ouvert=>{if(ouvert!==nexus)basculerNexus(true);}} onPlaneteKami={()=>allerScene('kami')} onPosesCles={()=>filtre('scoreMin',seuil)} teinte={teinte} onTeinte={ecrireTeinteVisiteur}/>}
                </div>
                <svg className="peg-bar" viewBox="0 0 600 34" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect className="bar" x="0" y="10" width="600" height="16" rx="3"/><rect className="peg" x="186" y="4" width="54" height="12" rx="6"/><circle className="peg" cx="300" cy="10" r="9"/><rect className="peg" x="360" y="4" width="54" height="12" rx="6"/></svg>
              </div>
            )}
          </div>}
        </section>
        {!chambreAmenagee&&!enBureau&&<section className="kami-stories-bar" aria-label="Filtrage par univers créatifs et centres d’intérêt">
          <div className="stories-header">
            <span className="stories-kicker"><Ed k="stories.kicker" def="Les univers de l’atelier"/></span>
            <span className="stories-handle"><Ed k="stories.signature" def="Wakfu · Tyler Cross · Bestiale · La Quête d’Ewilan"/></span>
          </div>
          <div className="stories-grid">
            <button type="button" className={`story-medallion ${f.specialites.length===1&&f.specialites[0]==='cut_out_2d'?'is-active':''}`} onClick={()=>filtreAccueil('specialites',f.specialites.length===1&&f.specialites[0]==='cut_out_2d'?[]:['cut_out_2d'])}>
              <span className="story-ring sakura"><span className="story-core"><GlypheAtelier type="cutout"/></span></span>
              <strong className="story-title">Animation cut-out 2D</strong>
              <span className="story-sub">Wakfu · Acting &amp; Rythme 24f</span>
            </button>
            <button type="button" className={`story-medallion ${f.specialites.length===1&&f.specialites[0]==='layout_posing'?'is-active':''}`} onClick={()=>filtreAccueil('specialites',f.specialites.length===1&&f.specialites[0]==='layout_posing'?[]:['layout_posing'])}>
              <span className="story-ring medieval"><span className="story-core"><GlypheAtelier type="layout"/></span></span>
              <strong className="story-title">Layout &amp; action narrative</strong>
              <span className="story-sub">Bestiale · Tyler Cross</span>
            </button>
            <button type="button" className={`story-medallion ${f.specialites.length===1&&f.specialites[0]==='video_mapping'?'is-active':''}`} onClick={()=>filtreAccueil('specialites',f.specialites.length===1&&f.specialites[0]==='video_mapping'?[]:['video_mapping'])}>
              <span className="story-ring astral"><span className="story-core"><GlypheAtelier type="mapping"/></span></span>
              <strong className="story-title">Vidéo mapping &amp; scène</strong>
              <span className="story-sub">Tiny Cabaret · Krokis · Live</span>
            </button>
            <button type="button" className={`story-medallion ${isFloreActive?'is-active':''}`} onClick={()=>filtreAccueil('specialites',isFloreActive?[]:['video_mapping','layout_posing'])}>
              <span className="story-ring vegetal"><span className="story-core"><GlypheAtelier type="flore"/></span></span>
              <strong className="story-title">Atmosphères &amp; décors</strong>
              <span className="story-sub">Flore Nocturne · Scénographie</span>
            </button>
            <button type="button" className={`story-medallion ${f.recherche==='Harmony'?'is-active':''}`} onClick={()=>filtreAccueil('recherche',f.recherche==='Harmony'?'':'Harmony')}>
              <span className="story-ring cobalt"><span className="story-core"><GlypheAtelier type="pantin"/></span></span>
              <strong className="story-title">Silhouettes &amp; pantins 2D</strong>
              <span className="story-sub">Chara-Design · Rigs Harmony</span>
            </button>
            <button type="button" className={`story-medallion ${f.scoreMin===70?'is-active':''}`} onClick={()=>filtreAccueil('scoreMin',f.scoreMin===70?0:70)}>
              <span className="story-ring arcane"><span className="story-core"><GlypheAtelier type="pose"/></span></span>
              <strong className="story-title">Sélection poses clés</strong>
              <span className="story-sub">Concordance ≥ 70 %</span>
            </button>
          </div>
        </section>}
      </div>
      {chambreAmenagee&&!enBureau?(
        <section id="etagere-atelier" className="cg-etagere-atelier" aria-label="Étagère rangée de l’atelier">
          <div className="cg-etagere-barre">
            <h2 className="cg-etagere-label">Les outils du château</h2>
            <div className="cg-etagere-onglets" role="group" aria-label="Modules de l’étagère">

              <button type="button" aria-expanded={tiroirEtagere==='univers'} className={`cg-etagere-tab${tiroirEtagere==='univers'?' is-active':''}`} onClick={()=>setTiroirEtagere(t=>t==='univers'?null:'univers')}>Univers</button>
              {presentation!=='lecture'&&<button type="button" aria-expanded={tiroirEtagere==='pellicule'} className={`cg-etagere-tab${tiroirEtagere==='pellicule'?' is-active':''}`} onClick={()=>setTiroirEtagere(t=>t==='pellicule'?null:'pellicule')}>Pellicule</button>}
              <button type="button" aria-expanded={tiroirEtagere==='prisme'} className={`cg-etagere-tab${tiroirEtagere==='prisme'?' is-active':''}`} onClick={()=>setTiroirEtagere(t=>t==='prisme'?null:'prisme')}>Prisme</button>
              <a className="cg-etagere-tab" href="#offres/prospecteur" style={{textDecoration:'none'}}>Prospecteur</a>
            </div>
          </div>

          {tiroirEtagere==='univers'&&<div className="cg-etagere-contenu"><section className="kami-stories-bar" aria-label="Filtrage par univers créatifs et centres d’intérêt">
            <div className="stories-header">
              <span className="stories-kicker"><Ed k="stories.kicker" def="Les univers de l’atelier"/></span>
              <span className="stories-handle"><Ed k="stories.signature" def="Wakfu · Tyler Cross · Bestiale · La Quête d’Ewilan"/></span>
            </div>
            <div className="stories-grid">
              <button type="button" className={`story-medallion ${f.specialites.length===1&&f.specialites[0]==='cut_out_2d'?'is-active':''}`} onClick={()=>filtreAccueil('specialites',f.specialites.length===1&&f.specialites[0]==='cut_out_2d'?[]:['cut_out_2d'])}>
                <span className="story-ring sakura"><span className="story-core"><GlypheAtelier type="cutout"/></span></span>
                <strong className="story-title">Animation cut-out 2D</strong>
                <span className="story-sub">Wakfu · Acting &amp; Rythme 24f</span>
              </button>
              <button type="button" className={`story-medallion ${f.specialites.length===1&&f.specialites[0]==='layout_posing'?'is-active':''}`} onClick={()=>filtreAccueil('specialites',f.specialites.length===1&&f.specialites[0]==='layout_posing'?[]:['layout_posing'])}>
                <span className="story-ring medieval"><span className="story-core"><GlypheAtelier type="layout"/></span></span>
                <strong className="story-title">Layout &amp; action narrative</strong>
                <span className="story-sub">Bestiale · Tyler Cross</span>
              </button>
              <button type="button" className={`story-medallion ${f.specialites.length===1&&f.specialites[0]==='video_mapping'?'is-active':''}`} onClick={()=>filtreAccueil('specialites',f.specialites.length===1&&f.specialites[0]==='video_mapping'?[]:['video_mapping'])}>
                <span className="story-ring astral"><span className="story-core"><GlypheAtelier type="mapping"/></span></span>
                <strong className="story-title">Vidéo mapping &amp; scène</strong>
                <span className="story-sub">Tiny Cabaret · Krokis · Live</span>
              </button>
              <button type="button" className={`story-medallion ${isFloreActive?'is-active':''}`} onClick={()=>filtreAccueil('specialites',isFloreActive?[]:['video_mapping','layout_posing'])}>
                <span className="story-ring vegetal"><span className="story-core"><GlypheAtelier type="flore"/></span></span>
                <strong className="story-title">Atmosphères &amp; décors</strong>
                <span className="story-sub">Flore Nocturne · Scénographie</span>
              </button>
              <button type="button" className={`story-medallion ${f.recherche==='Harmony'?'is-active':''}`} onClick={()=>filtreAccueil('recherche',f.recherche==='Harmony'?'':'Harmony')}>
                <span className="story-ring cobalt"><span className="story-core"><GlypheAtelier type="pantin"/></span></span>
                <strong className="story-title">Silhouettes &amp; pantins 2D</strong>
                <span className="story-sub">Chara-Design · Rigs Harmony</span>
              </button>
              <button type="button" className={`story-medallion ${f.scoreMin===70?'is-active':''}`} onClick={()=>filtreAccueil('scoreMin',f.scoreMin===70?0:70)}>
                <span className="story-ring arcane"><span className="story-core"><GlypheAtelier type="pose"/></span></span>
                <strong className="story-title">Sélection poses clés</strong>
                <span className="story-sub">Concordance ≥ 70 %</span>
              </button>
            </div>
          </section></div>}
          {tiroirEtagere==='pellicule'&&presentation!=='lecture'&&<div className="cg-etagere-contenu"><Pellicule offres={toutes} depuisVisite={visitePrecedente.current??null} onToutVoir={()=>{setTri('recent');setF(filtresInitiaux);setSelection(false);location.hash='#offres';}}/></div>}
          {tiroirEtagere==='prisme'&&<div className="cg-etagere-contenu"><PrismeNeonSignature
            offres={toutes}
            onFiltrerSpecialite={s=>{filtreAccueil('specialites',[s]);document.querySelector('.results-heading')?.scrollIntoView({behavior:'smooth'});}}
            onVoirSalaires={()=>{location.hash='#salaires';}}
            onVoirFrance={()=>{location.hash='#offres/france';}}
            onVoirPosesCles={()=>{filtreAccueil('scoreMin',seuil);document.querySelector('.results-heading')?.scrollIntoView({behavior:'smooth'});}}
          /></div>}
        </section>
      ):(
        <>
          {presentation!=='lecture'&&!enBureau&&<Pellicule offres={toutes} depuisVisite={visitePrecedente.current??null} onToutVoir={()=>{setTri('recent');setF(filtresInitiaux);setSelection(false);location.hash='#offres';}}/>}
          {!enBureau&&(
            <PrismeNeonSignature
              offres={toutes}
              onFiltrerSpecialite={s=>{filtreAccueil('specialites',[s]);document.querySelector('.results-heading')?.scrollIntoView({behavior:'smooth'});}}
              onVoirSalaires={()=>{location.hash='#salaires';}}
              onVoirFrance={()=>{location.hash='#offres/france';}}
              onVoirPosesCles={()=>{filtreAccueil('scoreMin',seuil);document.querySelector('.results-heading')?.scrollIntoView({behavior:'smooth'});}}
            />
          )}
        </>
      )}
      {panorama&&<div className="kc-actualiser"><VeilleLigne vue={veille} actualiser={actualiserVeille} catalogue={demo ? undefined : offresOriginales}/></div>}
      </>:(page==='atelier'||page==='chambre')?null:<section className="page-heading"><p className="page-context">{page==='historique'?'Veille et archives':page==='offres'?(`${visibles.length} résultat(s)${seulementProspecteur?' dans le lot Prospecteur publié':seulementFrance?' en France':' dans la sélection'}`):page==='detail'?'Feuille d’exposition 24 ips':page==='salaires'?'Rémunérations publiées':'Atelier Studio'}</p><h1 tabIndex={-1} ref={heading}>{titres[page]}</h1>{(seulementFrance||seulementProspecteur)&&<a className="text-link offres-france-retour" href="#offres" onClick={()=>{setF(filtresInitiaux);setSelection(false);}}>Voir toutes les offres actives ({toutes.length})</a>}{page==='offres'&&<a className="lien-historique" href="#offres/historique">Historique des offres{bilanNinja?.baisse ? ' · −'+bilanNinja.baisse+' en veille active' : ''}</a>}{page==='offres'&&!seulementProspecteur&&<VeilleLigne vue={veille} actualiser={actualiserVeille} catalogue={demo ? undefined : offresOriginales}/>}</section>}
      {seulementProspecteur&&!demo&&(
        !lectureCatalogueFinie ? <p role="status">Comparaison des pistes avec le catalogue…</p> :
        !donnees&&!offresVeille ? <p role="alert">Catalogue indisponible. Recharge la page pour comparer les pistes avec les annonces générales.</p> :
        <Prospecteur catalogue={offresOriginales}/>
      )}
      {seulementProspecteur&&(
        <section className="cg-prospecteur-bandeau" role="status" aria-label="Statut du lot Prospecteur du Nexus">
          <div>
            <strong>Sélection du 8 décembre</strong>
            <span>Les offres encore actives figurent ici. Retrouve les anciennes fiches dans <a className="text-link" href="#offres/historique">l’historique des offres</a>.</span>
            <span>Une fois tes candidatures choisies et validées, <strong>Super Kami les envoie en lot, une par une</strong>.</span>
          </div>
          <a className="btn" href="#offres">Catalogue actif ({toutes.length})</a>
        </section>
      )}
      {!enBureau&&page!=='atelier'&&page!=='chambre'&&etatTable?.modifie&&(
        <div className="bandeau-continuite" role="status">
          <span className="bandeau-continuite-texte">
            <span className="bandeau-continuite-point" aria-hidden="true"/>
            <span>Dessin actif sur la Table · image {String(etatTable.imageIndex+1).padStart(2,'0')}/{String(etatTable.totalImages).padStart(2,'0')}</span>
          </span>
          <a className="bandeau-continuite-lien" href="#atelier/table">
            Reprendre le dessin
          </a>
        </div>
      )}
      {seulementFrance&&<VillesFrance villes={repartitionFrance.villes} sansVille={repartitionFrance.sansVille} selection={villeSelection}/>}
      {atelierMonte&&(
        <div
          className="surface-atelier-vivante"
          hidden={page!=='atelier'}
          inert={page!=='atelier'?true:undefined}
        >
          <Suspense fallback={<p role="status">Ouverture…</p>}>
            <Atelier
              sous={page==='atelier'?sousRoute:dernierSousAtelier}
              headingRef={heading}
              offresConnues={[...offresOriginales,...archives]}
              catalogueCharge={donnees!==null||dataError!==''||offresVeille!==null}
              surfaceActive={page==='atelier'}
              retourOffresHref={derniereRouteOffres.href}
              retourOffresLibelle={derniereRouteOffres.libelle}
              onEtatTable={setEtatTable}
            />
          </Suspense>
        </div>
      )}
      {page==='chambre'&&<Chambre headingRef={heading} offres={offresOriginales} archives={archives}/>}
      {page==='historique'&&<Suspense fallback={<p role="status">Ouverture de l’historique…</p>}>
        <HistoriqueOffres fiches={registre} ninja={bilanNinja} recherche={rechercheArchive}
          chercher={chercherArchive} chargement={!archivesPretes||!initialLu||!lectureCatalogueFinie}/>
      </Suspense>}
      {page==='offres'&&poche&&<Pupitre offres={visibles} statuts={local.statuts} garder={statut}/>}
      {((page==='today'&&!panorama&&!enBureau)||page==='offres')&&<div className="board">
        <section className={`filters${filtersOpen?' is-expanded':''}`} aria-label="Filtrer les offres">
          <div className="filtres-rapides"><input type="search" className="recherche-rapide" value={f.recherche} onChange={e=>filtre('recherche',e.target.value)} placeholder="Poste ou studio…" aria-label="Rechercher une offre"/>
          <button className="filter-toggle" type="button" aria-expanded={filtersOpen} aria-controls="filter-fields" onClick={()=>setFiltersOpen(v=>!v)}>{poche?'Filtres':'Affiner la sélection'} <span>{filtersOpen?'−':'+'}</span></button></div>
          <div id="filter-fields" className="filter-fields">
          <div className="filters-head"><h2>Spécialités <span>Calques</span></h2><button className="text-btn" onClick={()=>{setF(filtresInitiaux);setSelection(false);setSeulementRevoirSi(false);reinitialiserKami();}}>Réinitialiser</button></div>
          <div className="layer-list">{parCalque.map(({s,n})=>{const actif=f.specialites.includes(s),visible=!f.specialites.length||actif;return <button key={s} className="layer" aria-pressed={actif} onClick={()=>filtre('specialites',actif?f.specialites.filter(v=>v!==s):[...f.specialites,s])}><Oeil ouvert={visible}/><i className={`swatch ${s}`}/><span className="layer-name">{LIBELLE_SPECIALITE[s]}</span><span className="layer-count">{n}<span className="sr-only"> offre(s)</span></span></button>;})}</div>
          <div className="quick-filters"><label>Rechercher<input type="search" value={f.recherche} onChange={e=>filtre('recherche',e.target.value)} placeholder="Poste, studio, logiciel…"/></label><label>Score minimum<select value={f.scoreMin} onChange={e=>filtre('scoreMin',Number(e.target.value))}>{[0,40,60,70,80,90].map(n=><option key={n} value={n}>{n===0?'Tous les scores':`${n} % et plus`}</option>)}</select></label><label>Salaire<select value={f.salaire} onChange={e=>{const v=e.target.value;filtre('salaire',v);if(v)setTri('salaire');}}><option value="">Tous les salaires</option><option value="publie">Salaire publié seulement</option>{SEUILS_SALAIRE.map(n=><option key={n} value={n}>{formaterEuros(n)} par an et plus</option>)}</select></label></div>
          <details className="advanced"><summary>Autres filtres</summary><div className="advanced-grid"><label>Pays ou ville<input value={f.lieu} onChange={e=>filtre('lieu',e.target.value)} placeholder="France, Lille…"/></label>{([['contrat','Contrat',LIBELLE_CONTRAT],['teletravail','Télétravail',LIBELLE_TELETRAVAIL],['statut','Statut',LIBELLE_STATUT]] as const).map(([k,l,options])=><label key={k}>{l}<select value={f[k]} onChange={e=>filtre(k,e.target.value)}><option value="">Tous</option>{Object.entries(options).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>)}<label>Source<select value={f.source} onChange={e=>filtre('source',e.target.value)}><option value="">Toutes</option>{[...new Map(toutes.flatMap(o=>o.sources).map(s=>[s.sourceId,s.nom])).entries()].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Publiée depuis<input type="date" value={f.depuis} onChange={e=>filtre('depuis',e.target.value)}/></label></div></details>
          </div>
        </section>
        <div className="results">
          <div className="barre-actions-neon" role="group" aria-label="Aide à la recherche et questions en suspens">
            <button
              type="button"
              className="btn-kami-direct"
              aria-pressed={kamiOuvert||Boolean(demandeKami&&demandeKami.criteres.length)}
              onClick={()=>setKamiOuvert(v=>!v)}
            >
              {deuxPlanetes?'Demander à Kami':'Recherche en français'}
              {demandeKami&&demandeKami.criteres.length>0&&<span>({demandeKami.criteres.length})</span>}
            </button>
            {(nbRevoirSiOuvertes>0||seulementRevoirSi)&&(
              <button
                type="button"
                className="btn-revoir-filtre"
                aria-pressed={seulementRevoirSi}
                onClick={()=>setSeulementRevoirSi(v=>!v)}
              >
                En suspens ({nbRevoirSiOuvertes})
                {nbRevoirSiMaj>0&&<span> · {nbRevoirSiMaj} maj</span>}
              </button>
            )}
          </div>
          <RechercheKamiBarre key={masse?'super':String(deuxPlanetes)} nexus={deuxPlanetes}
            ouvert={kamiOuvert}
            onBasculer={setKamiOuvert}
            demande={demandeKami}
            resultat={resultatKami}
            offres={toutes}
            onSoumettre={soumettreKami}
            onRetirerCritere={retirerCritereKami}
            onReinitialiser={reinitialiserKami}
            onOuvrirDarkKami={deuxPlanetes?()=>allerScene('dark-kami'):undefined}
          />
          {accueil&&<a className="text-link historique-offres" href="#offres/historique">Historique des offres</a>}
          {accueil&&salairesDuMoment.length>0&&<section className="panel salaires-moment" aria-labelledby="salaires-moment-titre">
            <div className="salaires-moment-tete"><h2 id="salaires-moment-titre">Les salaires du moment</h2><a className="text-link" href="#salaires">Tous les salaires ({nbSalairesPublies})</a></div>
            <ol className="salaires-moment-liste">{salairesDuMoment.map(({o,s},i)=><li key={o.id}><span className="salaires-moment-rang" aria-hidden="true">{i+1}</span><span className="salaires-moment-annonce"><a href={`#offre/${encodeURIComponent(o.id)}`}>{o.titre.replace(/^\[EXEMPLE\]\s*/i,'')}</a><span>{o.entreprise.replace(/\s*\(fictif\)/gi,'')}</span></span><strong className="salaires-moment-montant">{formaterSalaire(s)}</strong></li>)}</ol>
            {tri!=='salaire'&&<button type="button" className="btn salaires-moment-trier" onClick={()=>{setTri('salaire');setSalaireCroissant(false);}}>Classer les offres par salaire</button>}
          </section>}
          <div className="results-heading">
            <h2>{seulementProspecteur?'Lot Prospecteur publié':seulementRevoirSi?'Questions en suspens':selection?'Ma sélection':accueil?'À l’affiche':'Les résultats'} <span>{visibles.length}</span></h2>
            <p className="results-ordre">{tri==='recent'?(accueil&&immersif&&visibles.length>nbAccueil?`Les ${nbAccueil} plus récentes sur ${visibles.length}`:'De la plus récente à la plus ancienne'):tri==='salaire'?(!visiblesChiffrees?'De la plus récente à la plus ancienne':salaireCroissant?'Du salaire le moins élevé au plus élevé':'Du salaire le plus élevé au moins élevé'):(accueil&&immersif&&visibles.length>nbAccueil?`Les ${nbAccueil} meilleurs scores sur ${visibles.length}`:'Score décroissant')}</p>
            <div className="results-heading-actions">
              <div className="tri-bascule" role="group" aria-label="Ordre des annonces">
                <button type="button" aria-pressed={tri==='score'} onClick={()=>setTri('score')}>Meilleur score</button>
                <button type="button" aria-pressed={tri==='recent'} onClick={()=>setTri('recent')}>Plus récentes</button>
                <button type="button" aria-pressed={tri==='salaire'} onClick={()=>setTri('salaire')}>Salaire</button>
              </div>
              <button type="button" className={`selection-filter-pill ${selection?'is-active':''}`} aria-pressed={selection} onClick={()=>setSelection(v=>!v)}>
                <span aria-hidden="true">★</span> <span className="selection-texte">Ma sélection</span> <strong>{sauvees}</strong>
              </button>
              {accueil&&<a className="text-link" href="#offres">Toutes les offres</a>}
              <a className="text-link" href="#salaires">Salaires publiés</a>
            </div>
          </div>
          {admin&&!seulementProspecteur&&nbPartout>0&&<div className="postuler-partout"><button type="button" className="postuler-bouton" onClick={ouvrirPostulerPartout}><span className="postuler-aura" aria-hidden="true"/><span className="postuler-texte">Postuler partout ({nbPartout})</span></button><p>Une lettre personnalisée par studio, un appui pour tout envoyer depuis ta chambre. Démo possible avant.</p></div>}
          {tri==='salaire'&&<p className="tri-salaire-legende">{visiblesChiffrees?<>{pluriel(visiblesChiffrees,'salaire publié','salaires publiés')} sur {visibles.length}{visiblesChiffrees<visibles.length?', puis les annonces sans salaire':''}. </>:<>Aucune de ces annonces ne publie de salaire. </>}{visiblesChiffrees>1&&<button type="button" className="text-btn" onClick={()=>setSalaireCroissant(v=>!v)}>{salaireCroissant?'Plus élevé d’abord':'Moins élevé d’abord'}</button>}</p>}
          {!visibles.length?<section className="empty panel"><KamiStatique poseCle={false} className="empty-kami"/><h2>{seulementProspecteur&&lotProspecteur===null?'Chargement du lot Prospecteur…':toutes.length===0?'Aucune annonce vérifiée pour le moment':'Aucune offre dans cette sélection'}</h2><p>{toutes.length===0?'La veille relit les sources toutes les six heures et n’affiche que des annonces dont le lien répond encore. Revenez bientôt, ou ajoutez une annonce à la main.':'Ajustez vos filtres ou élargissez la recherche pour explorer toutes les opportunités.'}</p><button className="btn" onClick={()=>{setF(filtresInitiaux);setSelection(false);setSeulementRevoirSi(false);reinitialiserKami();}}>Effacer les filtres</button><a className="btn primary" href="#ajouter">Ajouter une annonce</a></section>:(()=>{const affichees=accueil&&immersif?visibles.slice(0,nbAccueil):visibles;if(tri!=='salaire')return <div className="offers" onPointerOver={sonGivre}><SuiteOffres>{affichees.map((o,i)=>carteOffre(o,i))}</SuiteOffres></div>;const avec=affichees.filter(o=>rangsSalaire.has(o.id)),sans=affichees.filter(o=>!rangsSalaire.has(o.id));return <>{avec.length>0&&<div className="offers" onPointerOver={sonGivre}><SuiteOffres>{avec.map((o,i)=>carteOffre(o,i))}</SuiteOffres></div>}{sans.length>0&&<><h3 className="tri-salaire-separateur">Salaires non indiqués <span>{visibles.length-visiblesChiffrees}</span></h3><div className="offers" onPointerOver={sonGivre}><SuiteOffres>{sans.map((o,i)=>carteOffre(o,avec.length+i))}</SuiteOffres></div></>}</>;})()}
          {accueil&&enBureau&&visibles.length>0&&<a className="bureau-toutes" href="#offres">Toutes les offres <span>({visibles.length})</span></a>}
        </div>
      </div>}
      {page==='detail'&&depuisChambre&&<a className="btn primary" href="#emeraude">‹ Reprendre dans la Chambre</a>}
      {page==='detail'&&(detail?<>
        {estDetailProspecteur&&(
          <section className="cg-prospecteur-bandeau" role="status">
            <div>
              <strong>✓ Offre du Lot Prospecteur du Nexus · publiée dans le catalogue actif</strong>
              <span>Fiche vérifiée jusqu’à la publication d’origine · Revérifiez la date limite sur la source avant de candidater. Rien n’est envoyé sans vous.</span>
            </div>
            <a className="btn" href="#offres/prospecteur">← Retour au lot Prospecteur</a>
          </section>
        )}
        {archiveOuverte&&<section className="archive-avertissement panel" role="status">
          <strong>{archiveOuverte.motifArchive || 'Archive · disponibilité non confirmée'}</strong>
          <p>Cette fiche reste dans ton historique. Vérifie la disponibilité du poste à la source.</p>
          <div className="liens-archive">
            {archiveOuverte.fusionneeAvec&&<a href={'#offre/'+encodeURIComponent(archiveOuverte.fusionneeAvec)}>Voir la fiche regroupée</a>}
            <a href="#offres/historique">Retour à l’historique</a>
          </div>
        </section>}
        {!archiveOuverte&&aReverifier.has(detail.id)&&<p className="archive-avertissement panel" role="status">À revérifier · Cette offre reste dans le catalogue malgré l’absence de confirmation récente.</p>}
        {!depuisChambre&&<a className="text-link back" href={estDetailProspecteur?'#offres/prospecteur':'#offres'}>{estDetailProspecteur?'Retour au lot Prospecteur':'Retour aux offres'}</a>}
        <ActionsCandidature key={detail.id} offre={detail} />
        <div className="detail-grid">
          <div className="detail-main">
            <section className="panel detail-summary"><Perforations/><div><p className="badge">{detail.analyse.poseCle?'✦ Pose Clé':LIBELLE_CONTRAT[detail.contrat]}</p><h2>{detail.entreprise.replace(/\s*\(fictif\)/gi,'')}</h2><p>{[detail.lieu.ville,detail.lieu.pays].filter(Boolean).join(', ')} / {LIBELLE_CONTRAT[detail.contrat]} / {LIBELLE_TELETRAVAIL[detail.teletravail]}</p>{(()=>{const s=salaireDeOffre(detail),n=s?null:noteSalaireDeOffre(detail);return <p className="detail-salaire">{s?<><strong>Salaire publié</strong>{'\u202f'}: {formaterSalaire(s)}{(s.devise!=='EUR'||s.periode!=='an')&&<>, soit {formaterEquivalent(s)}</>}.</>:<>Salaire non indiqué dans l’annonce{n&&<> ({minuscule(n)})</>}.</>} <a className="text-link" href="#salaires">Comparer les salaires</a></p>;})()}<RepereOffre offre={detail}/><p className="muted">Publication : {dateLisible(detail.datePublication)}<br/>Analyse : {dateLisible(detail.dateCollecte)}</p></div><Score offre={detail}/></section>
            <RevoirSiPanneau
              offre={detail}
              questionActive={revoirSi[detail.id]??null}
              onEnregistrer={enregistrerRevoirSi}
              onChangerEtat={changerEtatRevoirSi}
              onRetirer={retirerRevoirSi}
            />
            <section className="panel" aria-label="Écho studio et exercice d’atelier"><h2>Écho studio &amp; exercice d’atelier</h2><EchoStudioPanneau offre={detail}/></section>
            <section className="panel sheet"><h2>Pourquoi ce score ?</h2><p className="muted">Cinq critères issus de l’annonce et du profil studio de Joanna Albert.</p>
              <div className="exposure"><div className="exposure-head" aria-hidden="true"><span>Critère</span><span>L’annonce demande</span><span>Le CV indique</span></div>
                {detail.analyse.criteres.map(c=><article key={c.cle}><div className="criterion-title"><h3>{c.nom}</h3><strong>{c.points} / {c.max}</strong><span className="cells" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} className={i<Math.round(c.points/Math.max(c.max,1)*12)?'on':''}/>)}</span></div><dl><div><dt>L’annonce demande</dt><dd>{c.demande}</dd></div><div><dt>Le CV indique</dt><dd>{c.possede}</dd></div></dl>{c.notes.length>0&&<div className="notes">{c.notes.map((n,i)=><p className="calculation" key={i}>{n}</p>)}</div>}</article>)}
              </div>{detail.analyse.plafond&&<p className="error">{detail.analyse.plafond}</p>}</section>
            <section className="panel"><h2>Contacts & annonce d’origine</h2><ContactsPublies offre={detail} copier={s=>void copier(s)}/>{detail.origine!=='exemple'&&<><a className="btn primary" href={detail.urlOrigine} target="_blank" rel="noopener noreferrer">Voir l’annonce</a><div className="sources-links">{detail.sources.map((s,i)=><p key={i}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.nom}</a> — lien vérifié le {dateLisible(s.vuLe)}</p>)}</div></>}</section>
            <details className="panel"><summary>Description intégrale disponible</summary><p className="raw-text">{detail.description}</p></details>
          </div>
          <aside className="detail-margin" aria-label="Notes et suivi">
            <section className="panel margin-notes"><h2>Points d’attention avant candidature</h2><p>Éléments relevés lors de la comparaison avec les productions et logiciels du CV.</p><ul className="gaps">{detail.analyse.manques.map((m,i)=><li key={i}>{m.message}</li>)}</ul>{!detail.analyse.manques.length&&<p>Concordance complète. Relisez l’annonce intégrale.</p>}</section>
            <section className="panel"><h2>Votre suivi local</h2><label>Statut de l’offre<select value={local.statuts[detail.id]??'nouvelle'} onChange={e=>statut(detail.id,e.target.value as Statut)}>{Object.entries(LIBELLE_STATUT).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><p className="muted">Suivi personnel conservé dans votre navigateur.</p></section>
          </aside>
        </div>
      </>:<section className="empty panel"><p>Offre introuvable dans la sélection actuelle.</p><a className="btn" href="#offres">Retour aux offres</a></section>)}
      {page==='salaires'&&<Salaires offres={toutes} archives={archives}/>}
      {page==='contacts'&&<><p className="intro">Coordonnées publiées dans les annonces.</p>{toutes.filter(o=>o.origine!=='exemple'&&o.contacts.length).map(o=><section className="panel" key={o.id}><h2>{o.entreprise.replace(/\s*\(fictif\)/gi,'')}</h2><a className="text-link" href={`#offre/${o.id}`}>{o.titre.replace(/^\[EXEMPLE\]\s*/i,'')}</a><ContactsPublies offre={o} copier={s=>void copier(s)}/></section>)}{!toutes.some(o=>o.origine!=='exemple'&&o.contacts.length)&&<section className="empty panel"><KamiStatique poseCle={false} className="empty-kami"/><h2>Aucun contact direct enregistré</h2><p>Ajoutez une annonce contenant les coordonnées d’un studio ou d’un recruteur pour les retrouver ici.</p><a className="btn primary" href="#ajouter">Ajouter une annonce</a></section>}</>}
      {page==='profil'&&<>
        <section className="panel profile-intro"><Perforations/><h2>{profil.identite.prenom_nom}</h2><p className="profile-title">{profil.identite.titre_cv}</p><p className="muted">Profil artistique &amp; technique — Animation 2D, Layout Posing &amp; Vidéo Mapping.</p><p>{profil.identite.disponibilite}</p><p>{profil.identite.modalites}</p><a className="btn" href="#sources">Voir l’état des sources</a></section>
        <section className="panel"><h2>Ce que le CV atteste</h2><div className="speciality-grid">{SPECIALITES.map(s=><article className={`profile-speciality ${s}`} key={s}><h3><i className={`swatch ${s}`}/>{LIBELLE_SPECIALITE[s]}</h3><p>{profil.specialites[s].competences.join(', ')}.</p><p className="muted">Logiciels cités : {profil.specialites[s].logiciels.join(', ')}.</p></article>)}</div><p>Autres logiciels cités : {profil.logiciels_generaux.join(', ')}.</p><p className="gap-note">Formation technicienne mapping et expériences d’animation pour mapping attestées.</p></section>
        <section className="credits-roll"><h2>Le générique</h2><p className="credits-sub">Productions citées dans le CV</p><div className="credits">{[...new Map(SPECIALITES.flatMap(s=>profil.specialites[s].productions).map(p=>[p.titre,p])).values()].map(p=><div key={p.titre}><h3>{p.titre}</h3><p>{p.studio} — {p.ville}</p><span>{p.periode}</span></div>)}</div></section>
        <section className="panel"><h2>Informations complémentaires</h2><ul className="gaps">{champsARemplir(profil).map(q=><li key={q.champ}><strong>{q.champ}</strong><p>{q.impact}.</p></li>)}</ul></section>
        <section className="panel"><h2>Compétences fréquemment demandées</h2><ul className="gaps">{[...toutes.reduce((m,o)=>{for(const t of new Set(o.analyse.manques.map(m=>m.terme)))m.set(t,(m.get(t)??0)+1);return m;},new Map<string,number>())].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([t,n])=><li key={t}>{t} — {n} annonce(s)</li>)}</ul></section><section className="panel"><h2>Formations</h2><ul>{profil.formations.map(l=><li key={l}>{l}</li>)}</ul></section>
      </>}
      {page==='ajouter'&&<><p className="intro">Collez le texte d’une annonce studio (LinkedIn, site de production, AFCA) pour calculer instantanément sa concordance 24 ips.</p><form className="panel import-form" onSubmit={analyser}><Perforations/><label>Lien de l’annonce<input type="url" required value={saisie.url} onChange={e=>saisir('url',e.target.value)} placeholder="https://…"/></label><label>Intitulé du poste<input required minLength={4} value={saisie.titre} onChange={e=>saisir('titre',e.target.value)}/></label><label>Studio ou entreprise<input value={saisie.entreprise} onChange={e=>saisir('entreprise',e.target.value)}/></label><label>Texte complet de l’annonce<textarea required minLength={30} rows={8} value={saisie.texte} onChange={e=>saisir('texte',e.target.value)} placeholder="Poste, exigences, lieu et contacts publiés…"/></label><button className="btn primary" type="submit">Analyser le texte</button>{importError&&<p className="error" role="alert">{importError}</p>}</form>{apercu&&<section className="panel"><h2>Vérifier avant d’enregistrer</h2><h3>{apercu.titre}</h3><p>{apercu.entreprise}, {apercu.lieu.ville??'Ville non détectée'}</p><Score offre={{...apercu,analyse:analyserOffre(apercu,profil)}}/><ContactsPublies offre={apercu} copier={s=>void copier(s)}/><button className="btn primary" onClick={importer}>Enregistrer l’annonce</button></section>}</>}
      {page==='sources'&&<><a className="text-link back" href="#profil">Retour au profil</a><p className="intro">État des connecteurs et flux de veille.</p>{sources?<div className="sources-grid">{sources.sources.map(s=><section className="panel source-panel" key={s.id}><div><h2>{s.nom}</h2><p className="badge">{s.statut==='ok'?'Actif':s.statut==='erreur'?'En pause':s.statut==='import_manuel'?'Manuel':'Pas encore branchée'}</p></div><p>{s.message}</p><p className="muted">{s.couverture} / {s.nbOffres} offre(s){s.derniereVerification?` / relue le ${new Date(s.derniereVerification).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}`:''}</p>{s.prerequis.length>0&&<ul>{s.prerequis.map(p=><li key={p}>{p}</li>)}</ul>}</section>)}</div>:<section className="empty panel"><p>État des sources.</p></section>}</>}
      {page==='inconnue'&&<a className="btn primary" href="#today">Revenir à l’accueil</a>}
      {!(enBureau&&accueil)&&<footer>{poche?<p>Score indicatif selon le profil · Super Kami envoie le lot après ta validation.</p>:<><p><strong><Ed k="site.nom" def="Kami"/></strong> · <Ed k="footer.ligne1" def="Observatoire Animation 2D, Layout Posing & Vidéo Mapping — Joanna Albert"/></p><p><Ed k="footer.ligne2" def="Cadence 24 ips · France & Europe"/></p></>}<a href="constellation.html">✦ Ouvrir Kami Studio</a><a className="etoile-secrete" href="#chambre" aria-label="Entrée privée" title="✦">✦</a></footer>}
    </main>
    {page!=='chambre'&&!enBureau&&!palaisVisible&&!arene&&<Dock/>}
    {arene&&nexus&&accueil&&<Suspense fallback={<p role="status">Entrée dans le Nexus…</p>}>
      <SelectionNexus fermer={()=>ouvrirArene(null)} entrer={q=>{selectionnerCompagnon(q);setSceneMode('chateau-vivant')}}
        offres={toutes} discuter={q=>{location.hash=q==='dark'?'dark-kami':'kami'}}
        enseigne={enseigne} renommer={nom=>{renommer(nom);try{localStorage.setItem('super-enseigne',nom)}catch{}ouvrirArene(null)}}
        editer={admin?()=>{ouvrirArene(null);setEdition(true)}:undefined}
        contexte={passage.current} pause={decorPause}
        son={soundOn} regler={v=>{setStudioSoundEnabled(v);setSoundOn(v)}}/>
    </Suspense>}
    {immersif&&nexus&&!masse&&!enBureau&&page!=='chambre'&&!darkKami&&!(accueil&&['kami','hologramme','chateau-vivant'].includes(sceneMode))&&<KamiBaladeuse pause={decorPause||portailOuvert} nexus={nexus} ice={ice} eden={eden} dark={dark} teinte={teinte} offres={toutes} onToggleNexus={a=>{if(a!==nexus)basculerNexus(true);}} onToggleIce={a=>{if(a!==ice)basculerGlace();}} onToggleEden={a=>{if(a!==eden)basculerEden();}} onToggleDark={choisirTheme} onChangeTeinte={ecrireTeinteVisiteur} onSelectSpecialite={s=>filtre('specialites',s?[s]:[])} onFilterMot={q=>filtre('lieu',q)}/>}
    {passageActif&&(
      <PassageChateauOverlay
        key={passageActif.requeteId}
        passage={passageActif}
        onTerminer={reqId=>{setPassageActif(courant=>courant?.requeteId===reqId?null:courant);}}
        onChangerDestination={nouvelle=>lancerPassageChateau(nouvelle)}
        onRejouerComplet={cible=>lancerPassageChateau(cible,{forcerComplet:true})}
      />
    )}
  </>;
}
