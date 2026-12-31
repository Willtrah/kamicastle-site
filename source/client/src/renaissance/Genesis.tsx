import {equipement,equiper} from './genesis-equipement';
import {AtelierStudio} from './AtelierStudio';
import {entreeStudio,estAnkama,type EntreeAtelier} from './atelier-studios';
import {Orbite} from './Orbite';
import {saisons,type Saison} from './genesis-saisons';
import {Glissade} from './Glissade';
import {createPortal} from 'react-dom';
import {escales as choisirEscales} from './genesis-atlas';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LIBELLE_CONTRAT,
  type Offre,
  type OffreAnalysee,
  type Specialite,
} from '../../../shared/types';
import { lieux } from './genesis-decor';
import {Rayonnage,DoublePage} from './Rayonnage';
import { livresSources, type GrandLivre } from './genesis-concepts';
import { mondeGenesis, type EtatExploration } from './genesis-monde';
import { batimentsGenesis } from './genesis-exploration';
import { derniereTrouvaille } from './genesis-interaction';
import { comparer, lotSchema } from '../../../collector/prospecteur/lot';
import { analyseMemo } from '../scores';
import {
  demarrerMusiqueChambre, sonChoisi,
  memoriserMusique,
  lireVolumes,
  type MusiqueChambre,
} from './genesis-musique';
import './genesis.css';
import './genesis-jardins.css';
import './genesis-musique.css';
import { PISTES_RADIO, couperRadio, formatTempsRadio, pistePrecedente, pisteSuivante } from './genesis-radio';
import { bouleKi, CLE_ENNEMIS, LIBELLE_TYPE, ennemisActifs, fabriquerEnnemis, lirePosition, sauverPosition, type EnnemiOffre } from './genesis-ennemis-offres';
import './genesis-ennemis-offres.css';
import {CadranChambre,Insigne,OndeRadio} from './CadranChambre';
import './cadran-chambre.css';

type MiniLivre = {
  id: string;
  titre: string;
  resume: string;
  source: string;
  usage: string;
  statut: string;
  categorie: string;
  mots: string;
};
const CATEGORIES = ['Tout', 'Skills curatés', 'Animation & image', 'Web & interface', 'Skills & agents', 'IA & outils', 'Atelier Genesis', 'Agents & automatisation', 'Mémoire & transmission'];
const PAR_PAGE = 8;
function Livre({ offres }: { offres: readonly OffreAnalysee[] }) {
  const [catalogue, poserCatalogue] = useState<MiniLivre[] | null>(null);
  const [erreur, poserErreur] = useState(false);
  const [recherche, chercher] = useState('');
  const [categorie, filtrer] = useState('Tout');
  const [page, paginer] = useState(0);
  const [ouvert, ouvrirLivre] = useState<MiniLivre | null>(null);
  useEffect(()=>{document.querySelector('.gen-bibliotheque')?.scrollTo(0,0);},[ouvert]);
  const [feuillet,feuilleter]=useState(0);
  const [concept, ouvrirConcept] = useState<GrandLivre | null>(null);
  useEffect(()=>{document.querySelector('.gen-bibliotheque')?.scrollTo(0,0);},[concept]);
  useEffect(() => {
    const c = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/bibliotheque.json`, { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw new Error('bibliotheque');
        return r.json() as Promise<{ livres: MiniLivre[] }>;
      })
      .then((j) => poserCatalogue(j.livres))
      .catch(() => {
        if (!c.signal.aborted) poserErreur(true);
      });
    return () => c.abort();
  }, []);
  const resultats = useMemo(() => {
    if (!catalogue) return [];
    const q = recherche.trim().toLocaleLowerCase('fr');
    return catalogue.filter(
      (l) =>
        (categorie === 'Tout' || l.categorie === categorie) &&
        (!q || `${l.titre} ${l.resume} ${l.mots} ${l.usage}`.toLocaleLowerCase('fr').includes(q)),
    );
  }, [catalogue, recherche, categorie]);
  const pages = Math.max(1, Math.ceil(resultats.length / PAR_PAGE));
  const pageSure = Math.min(page, pages - 1);
  const visibles = resultats.slice(pageSure * PAR_PAGE, pageSure * PAR_PAGE + PAR_PAGE);
  const selection = offres[0];
  if (concept && !ouvert) {
    const sources = catalogue ? livresSources(concept, catalogue) : [];
    return (
      <>
        <DoublePage livre={concept} page={feuillet} tourner={feuilleter} poser={()=>ouvrirConcept(null)}/>
        <details className="dos"><summary>Dans les coulisses · {sources.length} sources</summary>
          <p>{concept.accroche}</p>
        <div className="gen-rayons">
          {sources.map((l) => (
            <button type="button" key={l.id} onClick={() => ouvrirLivre(l)}>
              <span>{l.titre}<em>{l.categorie} · {l.statut}</em></span>
            </button>
          ))}
          {catalogue && sources.length === 0 && <p>Aucun skill source relié pour le moment.</p>}
          {!catalogue && <p>Ouverture des rayons sources…</p>}
        </div>
        </details>
      </>
    );
  }
  if (ouvert)
    return (
      <>
        <small>Bibliothèque · {ouvert.categorie}</small>
        <h2 id="gen-titre">{ouvert.titre}</h2>
        <article className="gen-feuille">
          <p>{ouvert.resume}</p>
          <h3>Usage dans le château</h3>
          <p>{ouvert.usage}</p>
          <h3>Source</h3>
          <p>{/^https:\/\/www\.instagram\.com\/(reel|p)\/[\w-]+\/$/.test(ouvert.source) ? <a href={ouvert.source} target="_blank" rel="noopener noreferrer">Voir la publication d’origine ↗</a> : ouvert.source}</p>
          <p>{ouvert.statut}</p>
        </article>
        <button type="button" onClick={() => ouvrirLivre(null)}>
          ‹ Retour aux rayons
        </button>
      </>
    );
  return (
    <>
      <small>
        Bibliothèque · {catalogue ? `${catalogue.length} mini-livres sourcés` : 'ouverture des rayons…'}
      </small>
      <h2 id="gen-titre">Les livres de la Chambre</h2>
      <Rayonnage choisir={l=>{feuilleter(0);ouvrirConcept(l);}}/>
      <details className="dos"><summary>Réserve · rechercher parmi les {catalogue?.length??443} mini-livres</summary>
      <label className="gen-recherche">
        Rechercher un skill, un outil, un mot-clé
        <input
          type="search"
          value={recherche}
          onChange={(e) => {
            chercher(e.target.value);
            paginer(0);
          }}
          placeholder="three.js, rig, prompt…"
        />
      </label>
      <div className="gen-volumes" role="group" aria-label="Filtrer la bibliothèque">
        {CATEGORIES.map((c) => (
          <button
            type="button"
            key={c}
            aria-pressed={categorie === c}
            onClick={() => {
              filtrer(c);
              paginer(0);
            }}
          >
            {c}
          </button>
        ))}
      </div>
      {erreur && <p>Le catalogue n’a pas pu s’ouvrir. Reviens dans la cour puis réessaie.</p>}
      {!catalogue && !erreur && <p>Chargement léger du catalogue réel…</p>}
      {catalogue && (
        <>
          <p>
            {resultats.length} résultat{resultats.length > 1 ? 's' : ''} · page {pageSure + 1} / {pages}
          </p>
          <div className="gen-rayons">
            {visibles.map((l) => (
              <button type="button" key={l.id} onClick={() => ouvrirLivre(l)}>
                <span>
                  {l.titre}
                  <em>{l.categorie} · {l.statut}</em>
                </span>
              </button>
            ))}
            {visibles.length === 0 && <p>Aucun livre pour cette recherche. Essaie un mot plus court.</p>}
          </div>
          <div className="gen-pagination">
            <button type="button" disabled={pageSure === 0} onClick={() => paginer(pageSure - 1)}>
              ‹ Précédent
            </button>
            <button type="button" disabled={pageSure >= pages - 1} onClick={() => paginer(pageSure + 1)}>
              Suivant ›
            </button>
          </div>
        </>
      )}
      </details>
      {selection && (
        <a className="gen-action" href={'#offre/' + encodeURIComponent(selection.id)}>
          Offre du moment · {selection.titre} chez {selection.entreprise}
        </a>
      )}
      <a className="gen-action" href="#atelier/table">
        Ouvrir la table lumineuse
      </a>
    </>
  );
}
function Affiche({ offre }: { offre: OffreAnalysee | undefined }) {
  if (!offre)
    return (
      <>
        <h2 id="gen-titre">Le pupitre est libre</h2>
        <p>Une annonce apparaîtra ici quand le catalogue proposera un autre studio.</p>
        <a className="gen-action" href="#offres">
          Voir le catalogue
        </a>
      </>
    );
  const a = offre.analyse;
  return (
    <>
      <small>
        {offre.entreprise} · {a.score} %
      </small>
      <h2 id="gen-titre">{offre.titre}</h2>
      <p>{[offre.lieu.ville, offre.lieu.pays, LIBELLE_CONTRAT[offre.contrat]].filter(Boolean).join(' · ')}</p>
      <article className="gen-feuille">
        <h3>Sur la fiche</h3>
        <p>
          {offre.description.slice(0, 242).trim()}
          {offre.description.length > 242 ? '…' : ''}
        </p>
        {a.pointsForts.length > 0 && (
          <>
            <h3>Ce qui colle à ton profil</h3>
            <p>{a.pointsForts.slice(0, 2).join(' · ')}</p>
          </>
        )}
        {a.manques.length > 0 && (
          <>
            <h3>À vérifier</h3>
            <p>{a.manques[0]!.message}</p>
          </>
        )}
      </article>
      <a className="gen-action" href={'#offre/' + encodeURIComponent(offre.id)}>
        Consulter l’offre et le détail du score
      </a>
    </>
  );
}

export default function Genesis({ offres, surOuverture }: { offres: readonly OffreAnalysee[]; surOuverture: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    manche = useRef<HTMLSpanElement>(null),
    plan = useRef<HTMLDivElement>(null);
  const moteur = useRef<ReturnType<typeof mondeGenesis> | null>(null);
  const [visite, ouvrir] = useState(-1),
    [pres, approcher] = useState(-1),
    [erreur, echec] = useState(false),
    [menu, montrer] = useState(false),
    [cinema, cadrerPhoto] = useState(false),
    [orbite, tournerPhoto] = useState(false),
    [portrait, poser] = useState(false),
    [solaires, changerSolaires] = useState(()=>equipement('kami-solaires')!=='0'),
    [son, reglerSon] = useState(sonChoisi),
    [attenteSon, attendreSon] = useState(false),
    [volumes, reglerVolumes] = useState(lireVolumes),
    [sonIndisponible, signalerIndisponible] = useState(false),
    [batiment, ouvrirBatiment] = useState(-1),
    [pret, poserPret] = useState(false),
    [messagerOuvert, ouvrirMessager] = useState(false),
    [manettePrete, poserManette] = useState(false),
    [manetteAttente, attendreManette] = useState(false),
    [pistesNinja, poserPistesNinja] = useState<Offre[]>([]),
    [exploration, poserExploration] = useState<EtatExploration>({
      mode: 'pied', vol: false, voiture: false, voitureProche: false, annonceProche: false,
      annonceArret: false, vitesseVoiture: 0, boost: 0, eclats: 0, queteFinie: false,
      batimentProche: -1, nuageProche: false, planeteProche: null, pouvoirsZ: false, ki: 100,
      detruits: 0, etoiles: 0, alerteKami: false, compagnonVol: null, message: '',
    });
  const [dimension,changer]=useState<Saison>(()=>{try{return saisons.find(n=>n===sessionStorage.getItem('genesis-saison'))??'Jade';}catch{return 'Jade';}});
  const [sphere,marcherSphere]=useState(()=>{
    if(dimension!=='Nexus')return false;
    // Un retour d’offre doit rejoindre l’exploration, sans ouvrir l’orbite par-dessus.
    try{return !(sessionStorage.getItem('genesis-offre') && sessionStorage.getItem('genesis-position'));}
    catch{return true;}
  });
  const [tiare,porter]=useState(()=>equipement('kami-couronne-roi')==='1');
  const [cape,draper]=useState(()=>equipement('kami-cape-ancree')==='1');
  const [leger,alleger]=useState(()=>equipement('kami-definition-basse')==='1');
  const gagne=equipement('kami-roi-vaincu')==='1';
  useLayoutEffect(() => {
    if (pret || erreur) surOuverture();
  }, [pret, erreur, surOuverture]);

  useEffect(()=>{if(pret)moteur.current?.resolutionReduite(leger)},[pret,leger]);
  const [glisse,courir]=useState(false),[igloo,abriter]=useState(false);
  useEffect(()=>{
    if(pret)moteur.current?.saison(dimension);
    try{sessionStorage.setItem('genesis-saison',dimension);}catch{/* Navigation privée */}
  },[dimension,pret]);
  const musique = useRef<MusiqueChambre | null>(null);
  const radio = useRef<HTMLAudioElement | null>(null);
  const [pisteRadio, reglerPisteRadio] = useState(-1);
  // Une écoute locale est volontairement hors de la rotation des stations.
  const privee = PISTES_RADIO.length;
  const fichierPrive = useRef<HTMLInputElement>(null);
  const pisteLocale = useRef<string | null>(null);
  const titreRadio = pisteRadio === privee ? 'Lecture privée'
    : pisteRadio >= 0 ? PISTES_RADIO[pisteRadio]!.titre : 'Radio de Joanna';
  function libererLecteur() {
    const audio = radio.current;
    if(audio) {
      audio.onplaying=audio.onpause=audio.onerror=audio.ontimeupdate=audio.onloadedmetadata=null;
      couperRadio(audio);
      audio.removeAttribute('src');
      audio.load();
      radio.current=null;
    }
    oublierPisteLocale();
  }
  function oublierPisteLocale() {
    if(pisteLocale.current) URL.revokeObjectURL(pisteLocale.current);
    pisteLocale.current=null;
  }
  const [radioEnLecture, reglerRadioEnLecture] = useState(false);
  const [playerRadioOuvert, ouvrirPlayerRadio] = useState(false);
  const [progressionRadio, reglerProgressionRadio] = useState({ actuel: 0, duree: 0 });
  const boutonRadio = useRef<HTMLButtonElement>(null);
  const lecteur = useRef<HTMLDialogElement>(null);
  const [erreurRadio,signalRadio]=useState(false);
  function fermerRadio(){
    ouvrirPlayerRadio(false);
    boutonRadio.current?.focus({preventScroll:true});
  }
  useEffect(()=>{
    if(playerRadioOuvert) lecteur.current?.showModal();
  },[playerRadioOuvert]);
  const ennemisOn = false; // option ennemis-offres masquée tant que non fonctionnelle (ordre Nova5 2026-12-25)
  const [ennemis, poserEnnemis] = useState<EnnemiOffre[]>([]);
  const [ennemiOuvert, ouvrirEnnemi] = useState<string|null>(null);
  const [retourPropose, proposerRetour] = useState(false);
  const cibleKi = useRef(0);
  const lancerKiRef = useRef(()=>{});
  lancerKiRef.current = () => {
    poserEnnemis((liste)=>{
      const vivants = liste.filter(e=>e.energie>0);
      if(!vivants.length) return liste;
      const cible = vivants[cibleKi.current % vivants.length]!;
      return liste.map(e=>e.offreId===cible.offreId?bouleKi(e):e);
    });
  };
  function jouerPisteRadio(index: number, fichier?: File) {
    if(index!==privee || fichier) oublierPisteLocale();
    if(fichier) pisteLocale.current=URL.createObjectURL(fichier);
    const src=index===privee ? pisteLocale.current : import.meta.env.BASE_URL + PISTES_RADIO[index]!.fichier;
    if(!src) return;
    if(!musique.current)basculerSon();
    if (!radio.current) { radio.current = new Audio(); radio.current.volume = .38; }
    const audio = radio.current;
    reglerPisteRadio(index);
    reglerProgressionRadio({ actuel: 0, duree: 0 });
    signalRadio(false);
    audio.onplaying=()=>{reglerRadioEnLecture(true);signalRadio(false)};
    audio.onpause=()=>reglerRadioEnLecture(false);
    audio.onerror=()=>{reglerRadioEnLecture(false);signalRadio(true)};
    audio.src = src;
    audio.ontimeupdate = () => reglerProgressionRadio({ actuel: audio.currentTime, duree: Number.isFinite(audio.duration) ? audio.duration : 0 });
    audio.onloadedmetadata = () => reglerProgressionRadio({ actuel: audio.currentTime, duree: Number.isFinite(audio.duration) ? audio.duration : 0 });
    audio.onended = index===privee ? () => reglerRadioEnLecture(false) : () => jouerPisteRadio(pisteSuivante(index));
    void lireRadio(audio);
  }
  async function lireRadio(audio: HTMLAudioElement) {
    signalRadio(false);
    try { await audio.play(); }
    catch (e) {
      if(audio===radio.current && !(e instanceof DOMException && e.name==='AbortError')){
        reglerRadioEnLecture(false);
        signalRadio(true);
      }
    }
  }
  function basculerLectureRadio() {
    if (pisteRadio < 0) { jouerPisteRadio(0); return; }
    if (!radio.current) { jouerPisteRadio(pisteRadio); return; }
    if(!musique.current)basculerSon();
    if (!radio.current.paused) { radio.current.pause(); reglerRadioEnLecture(false); }
    else if(radio.current.error) jouerPisteRadio(pisteRadio);
    else void lireRadio(radio.current);
  }
  function couperLaRadio() {
    fermerRadio();
    libererLecteur();
    signalRadio(false);
    reglerPisteRadio(-1);
    reglerRadioEnLecture(false);
    reglerProgressionRadio({ actuel: 0, duree: 0 });
  }
  function objectif(actif:boolean) {
    montrer(false);
    cadrerPhoto(actif);
    tournerPhoto(false);
    moteur.current?.objectif(actif);
    canvas.current?.focus({preventScroll:true});
  }
  useEffect(()=>{
    if(!cinema)return;
    const quitter=(e:KeyboardEvent)=>{if(e.key==='Escape')objectif(false);};
    window.addEventListener('keydown',quitter);
    return ()=>window.removeEventListener('keydown',quitter);
  },[cinema]);
  const fenetre = useRef<HTMLDialogElement>(null);
  const classement = useMemo(
    () =>
      offres
        .slice()
        .sort(
          (a, b) =>
            b.analyse.score - a.analyse.score ||
            (b.datePublication ?? b.dateCollecte).localeCompare(a.datePublication ?? a.dateCollecte),
        ),
    [offres],
  );
  const trajets=useMemo(()=>choisirEscales(classement),[classement]);
  const [expedition,figer]=useState<typeof trajets|null>(null);
  const pays=expedition??trajets;
  const [fiche,ouvrirFiche]=useState<string|null>(null);
  useEffect(()=>{
    if(exploration.secteur==='Île céleste' && !exploration.pouvoirsZ)figer(null);
  },[exploration.secteur,exploration.pouvoirsZ]);
  const [atelier,visiterStudio]=useState<EntreeAtelier|null>(null);
  const ankama=pays.find(e=>estAnkama(e.studio));
  const escale=pays.find(e=>e.id===exploration.escale);
  const porteAtelier=escale && estAnkama(escale.studio);
  const retourVol=(fiche||messagerOuvert)&&!igloo&&(exploration.pouvoirsZ||exploration.vol);
  useEffect(()=>{if(pret)moteur.current?.installer(pays);},[pays,pret]);
  const choix = useMemo(() => {
    const noms = new Set<string>(),
      resultat: OffreAnalysee[] = [];
    for (const fiche of classement) {
      const studio = fiche.entreprise.trim().toLocaleLowerCase('fr');
      if (noms.has(studio)) continue;
      noms.add(studio);
      resultat.push(fiche);
      if (resultat.length === 3) break;
    }
    return resultat;
  }, [classement]);
  const trouvaille = useMemo(
    () => derniereTrouvaille(offres, pistesNinja),
    [offres, pistesNinja],
  );
  const trouvailleAnalysee = useMemo(() => {
    if (!trouvaille) return null;
    return offres.find((o) => o.id === trouvaille.id) ?? { ...trouvaille, analyse: analyseMemo(trouvaille) };
  }, [offres, trouvaille]);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    fetch(import.meta.env.BASE_URL + 'veille/prospecteur.php', {
      signal: ctrl.signal,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { 'X-Kami-Prospecteur': '1' },
      redirect: 'error',
    })
      .then(async (r) => {
        if (!r.ok) throw Error('prospecteur');
        return lotSchema.parse(await r.json());
      })
      .then((lot) => {
        const { aVoir } = comparer(lot.pistes, [...offres]);
        poserPistesNinja(aVoir.map((piste) => piste.offre));
      })
      .catch(() => poserPistesNinja([]))
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
    // Le relevé Ninja est lu une fois à l’entrée ; le catalogue sert de repli.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!canvas.current || !plan.current || !manche.current) return;
    const racine = canvas.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    try {
      moteur.current = mondeGenesis(
        racine,
        Array.from(plan.current.querySelectorAll('button')),
        manche.current,
        (i) => {
          ouvrir(i);
          montrer(false);
        },
        approcher,
        () => echec(true),
        (planete) => {
          location.hash = planete === 'dark' ? 'dark-kami' : 'kami';
        },
        (etat) => { poserExploration(etat); poserPret(true); },
        (i) => {
          ouvrirBatiment(i);
          montrer(false);
        },
        () => {
          ouvrirMessager(true);
          montrer(false);
        },
        () => {
          ouvrirMessager(true);
          montrer(false);
        },
        (nom)=>{if(nom==='igloo')abriter(true);else if(nom==='course')courir(true);},
        ouvrirFiche,
        (connectee) => { poserManette(connectee); if (connectee) attendreManette(false); },
        () => lancerKiRef.current(),
        () => montrer(visible => !visible),
        () => !!musique.current,
        (entreprise,id)=>{montrer(false);visiterStudio(entreeStudio(entreprise,id))},
      );
    } catch {
      echec(true);
    }
    return () => {
      document.body.style.overflow = overflow;
      moteur.current?.detruire();
      moteur.current = null;
    };
  }, []);
  useEffect(() => {
    if (pret) moteur.current?.definirAnnonce(trouvaille?.entreprise ?? '', trouvaille?.titre ?? '');
  }, [pret, trouvaille]);
  useEffect(()=>{
    moteur.current?.definirEnnemisOffres(ennemisOn);
    if(ennemisOn) poserEnnemis(fabriquerEnnemis(classement));
    else { poserEnnemis([]); ouvrirEnnemi(null); }
  },[ennemisOn, classement, pret]);
  const lecture = !!atelier || visite!==-1 || batiment!==-1 || messagerOuvert || !!fiche || igloo;
  const volPlanete = !!exploration.compagnonVol;
  const action = exploration.alerteKami || exploration.pouvoirsZ || glisse;
  useEffect(() => {
    if(sonChoisi()){
      musique.current = demarrerMusiqueChambre();
      signalerIndisponible(!musique.current);
      reglerSon(!!musique.current);
    }
    const verifier=()=>attendreSon(!!musique.current&&!musique.current.enLecture());
    let delai=window.setTimeout(verifier,700);
    function reprendre(e: Event){
      if(e.type !== 'click' && e.target instanceof Element && e.target.closest('.gen-son')) return;
      if(!musique.current || musique.current.enLecture()){attendreSon(false);return}
      musique.current.reveiller();
      clearTimeout(delai);
      delai=window.setTimeout(verifier,280);
    }
    window.addEventListener('pointerdown',reprendre);
    window.addEventListener('keydown',reprendre);
    window.addEventListener('click',reprendre);
    return ()=>{
      clearTimeout(delai);
      window.removeEventListener('pointerdown',reprendre);
      window.removeEventListener('keydown',reprendre);
      window.removeEventListener('click',reprendre);
      musique.current?.arreter();
      musique.current=null;
      libererLecteur();
    };
  },[]);
  const lancer = son && attenteSon;
  const libelleSon = lancer ? 'Toucher pour lancer le son' : son ? 'Couper tous les sons' : 'Activer le son des étoiles';
  function basculerSon() {
    attendreSon(false);
    const coupure=!!musique.current;
    if (musique.current || (radio.current && !radio.current.paused && !lancer)) {
      musique.current?.arreter();
      musique.current = null;
      radio.current?.pause();
      reglerRadioEnLecture(false);
      signalerIndisponible(false);
    } else {
      musique.current = demarrerMusiqueChambre();
      signalerIndisponible(!musique.current);
    }
    const actif = !!musique.current;
    reglerSon(actif);
    if(actif || coupure)try { memoriserMusique(localStorage, actif); } catch { /* Navigation privée. */ }
  }
  useEffect(() => {
    musique.current?.adapter({dimension, lecture: lecture || menu || playerRadioOuvert, vol:volPlanete, action, sphere,
      volume:volumes.ambiance/100*(radioEnLecture ? .21 : 1), vent: exploration.propulsion ? 2 : exploration.vol || exploration.pouvoirsZ || volPlanete ? 1 : 0});
  }, [son, dimension, lecture, volPlanete, action, sphere, volumes.ambiance, menu, playerRadioOuvert, radioEnLecture, exploration.propulsion, exploration.vol, exploration.pouvoirsZ]);
  useEffect(() => {
    musique.current?.appeler(!sphere && dimension!=='Nexus' && exploration.alerteKami, volumes.voix/100);
  }, [son, exploration.alerteKami, volumes.voix, dimension, sphere]);
  useEffect(() => {
    musique.current?.moteur(exploration.voiture && !lecture ? exploration.vitesseVoiture : null, volumes.effets/100);
    if (radio.current) radio.current.volume = exploration.voiture ? .3 : .38;
  }, [son, exploration.voiture, exploration.vitesseVoiture, lecture, volumes.effets]);
  useEffect(() => {
    if(atelier)return;
    const dialog = fenetre.current;
    if (messagerOuvert || fiche) moteur.current?.suspendreVol();
    if (igloo || visite !== -1 || batiment !== -1 || messagerOuvert || fiche) dialog?.showModal();
    else {dialog?.close(); moteur.current?.reprendreApresOffre();}
  }, [visite, batiment, messagerOuvert,fiche,igloo,atelier]);
  function fermer() {
    abriter(false);
    ouvrirFiche(null);
    ouvrir(-1);
    ouvrirBatiment(-1);
    ouvrirMessager(false);
    if(visite!==-1)moteur.current?.sortir();
  }
  function allerBatiment(i: number) {
    montrer(false);
    poser(false);
    if (erreur || !moteur.current) ouvrirBatiment(i);
    else moteur.current.visiterBatiment(i);
  }
  function actionBatiment() {
    const info = batimentsGenesis[batiment];
    if (!info) return;
    if (info.id === 'quai-nuage') {
      ouvrirBatiment(-1);
      moteur.current?.nuage();
    } else if (info.id === 'garde-robe') moteur.current?.changerAura();
    else if (info.id === 'maisons-livres') {
      ouvrirBatiment(-1);
      aller(0);
    } else if (info.href) location.hash = info.href;
    else fermer();
  }
  function aller(i: number) {
    montrer(false);
    poser(false);
    if (erreur || !moteur.current) ouvrir(i);
    else {
      moteur.current.recadrer();
      moteur.current.visiter(i);
    }
  }
  const nom = (i: number) => (i === 0 ? lieux[0]!.nom : (choix[i - 1]?.entreprise ?? lieux[i]!.nom));
  return (
    <main onClickCapture={e=>{
      const bouton=e.target instanceof Element && e.target.closest('button');
      if(bouton && !bouton.matches(':disabled,.gen-son')) musique.current?.toucher(volumes.effets/100);
    }} inert={!pret && !erreur} data-atelier={atelier?true:undefined} data-jardin={dimension} data-portrait={portrait||undefined} className={cinema&&!erreur?"genesis gen-cinema":"genesis"} aria-label="La Chambre d’Émeraude">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Joanna commence à pied dans la grande Chambre d’Émeraude. Clique sur le sol pour marcher, touche le nuage ou la voiture, ou active les pouvoirs Z pour voler avec une aura. Glisse pour tourner la caméra."
      />
      {atelier&&<AtelierStudio moteur={moteur.current?.rendererAtelier()} entree={atelier} offres={classement}
        sortir={()=>{visiterStudio(null);canvas.current?.focus({preventScroll:true})}}
        sauver={hash=>moteur.current?.sauverRetour(hash)}/>}
      <div className="gen-vignette" />
      {pret && !erreur && !menu && visite===-1 && !portrait && <div className="em-dimensions">
        <div role="group" aria-label="Dimensions de la Chambre">
          {saisons.map(n=><button type="button" key={n} aria-pressed={dimension===n} onClick={()=>{
            changer(n);marcherSphere(n==='Nexus');
          }}><Insigne nom={n}/>{n}</button>)}
        </div>
      </div>}
      {dimension==='Glace'&&exploration.roiProche&&!gagne&&!playerRadioOuvert&&!glisse&&!menu&&!portrait&&!lecture&&!cinema&&
        <aside className="invitation-roi" aria-label="Défi du Roi des Pingouins">
          <strong>♛ Le Roi te défie · Un tour</strong>
          <button type="button" onClick={()=>moteur.current?.defierRoi()}>Accepter</button>
          <button type="button" onClick={()=>moteur.current?.refuserRoi()}>Refuser</button>
        </aside>}
      {sphere&&createPortal(<Orbite offres={classement} son={son} fermer={()=>marcherSphere(false)}/>,document.body)}
      {glisse&&createPortal(<Glissade son={son} offres={classement.filter(o=>o.origine==='reelle')} ouvrir={id=>{courir(false);ouvrirFiche(id);}} fermer={()=>courir(false)}/>,document.body)}
      {cinema && !erreur && (
        <div className="gen-objectifs" role="group" aria-label="Vue cinéma">
          <button type="button" aria-pressed={orbite} onClick={()=>{
            moteur.current?.orbite(!orbite); tournerPhoto(!orbite);
          }}>{orbite?'Pause':'Orbite'}</button>
          <button type="button" onClick={()=>moteur.current?.photo()}>Photo</button>
          <button type="button" onClick={()=>objectif(false)}>Reprendre</button>
        </div>
      )}
      <header className="em-entete">
        <a href="#today" aria-label="Retour au château" title="Retour au château">
          <Insigne nom="chateau"/>
        </a>
        <div className="em-titre">
          <small>La chambre</small>
          <h1>d’Émeraude</h1>
        </div>
        <div className="gen-actions">
          {!erreur&&<div className="em-station" role="group" aria-label="Radio de la Chambre">
            <button type="button" className="em-radio" aria-pressed={radioEnLecture}
              aria-label={radioEnLecture?'Mettre la radio en pause':pisteRadio<0?'Écouter la radio':'Reprendre la radio'}
              onClick={basculerLectureRadio}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                <path d={radioEnLecture?'M3 2h3.5v12H3zm6.5 0H13v12H9.5z':'M3 1 15 8 3 15z'}/>
              </svg>Radio
            </button>
            <button type="button" ref={boutonRadio} className="em-pistes" aria-haspopup="dialog"
              aria-expanded={playerRadioOuvert} aria-label="Choisir une piste de radio"
              title={pisteRadio<0?'Choisir une piste':titreRadio}
              onClick={()=>ouvrirPlayerRadio(true)}>
              <OndeRadio joue={radioEnLecture}/><span>Pistes</span>
            </button>
          </div>}
          <button
            type="button"
            className="gen-son"
            aria-label={libelleSon}
            aria-pressed={son && !lancer}
            title={libelleSon}
            onClick={lancer ? () => musique.current?.reveiller() : basculerSon}
          >
            {lancer ? <span aria-hidden="true">▶<br/>Son</span> : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none" />
              {son ? (
                <>
                  <path d="M15 9.5a4 4 0 0 1 0 5" />
                  <path d="M17.5 7a7.5 7.5 0 0 1 0 10" />
                </>
              ) : (
                <>
                  <path d="m15 9 6 6" />
                  <path d="m21 9-6 6" />
                </>
              )}
            </svg>}
          </button>
          {!erreur && <button type="button" aria-expanded={menu} onClick={() => {montrer(!menu)}}>
            <Insigne nom="plan"/>
            {menu ? 'Fermer' : 'Plan'}
          </button>}
        </div>
      </header>
      {sonIndisponible && <p className="gen-audio-erreur" role="status">Audio indisponible sur ce navigateur.</p>}
      <div className="gen-portes" ref={plan} aria-hidden={erreur || visite !== -1 || menu}>
        {lieux.map((site, i) => (
          <button type="button" hidden key={site.nom} onClick={() => aller(i)} title={nom(i)}>
            <span>{nom(i)}</span>
            {choix[i - 1] && <b>{choix[i - 1]!.analyse.score}%</b>}
          </button>
        ))}
      </div>
      {(menu || erreur) && (
        <nav aria-label="Plan de la chambre" className="gen-plan">
          {pret && !erreur && <div className="gen-plan-vue">
            <button type="button" onClick={()=>objectif(true)}>
              <span>Vue cinéma<em>Pause, orbite et photo sans les commandes</em></span>
              <svg width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M3 5H8L10 2H16L18 5H23Q25 5 25 8V17Q25 20 22 20H4Q1 20 1 17V8Q1 5 3 5Z"/><circle cx="13" cy="12" r="5"/>
              </svg>
            </button>
          </div>}
          <button type="button" className="atelier-plan" onClick={()=>{
            montrer(false);moteur.current?.afficherAtelier();
            visiterStudio(entreeStudio('Ankama',ankama?.id??''));
          }}><span>Ankama<em>Visiter l’atelier 3D et ses offres</em></span><b>Entrer ›</b></button>
          {ankama&&!erreur&&<button type="button" onClick={()=>{
            montrer(false);figer(pays);moteur.current?.voyage(ankama);
          }}><span>Voler jusqu’à Ankama<em>Sur place, X pour entrer dans les locaux</em></span><b>↗</b></button>}
          <details className="gen-etoiles">
            <summary>Le son des étoiles · {son ? 'Actif' : 'Muet'}</summary>
            {([['ambiance','Ambiance'],['effets','Effets'],['voix','Voix']] as const).map(([id,titre])=>(
              <label key={id}>{titre}
                <input type="range" min="0" max="100" step="1" value={volumes[id]}
                  aria-label={titre} onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()}
                  onChange={e=>{
                    const suivant={...volumes,[id]:e.currentTarget.valueAsNumber};
                    reglerVolumes(suivant);
                    try { localStorage.setItem('kami.chambre.volumes',JSON.stringify(suivant)); } catch {}
                  }}/>
                <span>{volumes[id]} %</span>
              </label>
            ))}
            <button type="button" onClick={basculerSon}>{son?'Tout couper':'Écouter les étoiles'}</button>
            <p>Les données en rayons X de Chandra deviennent des sons.</p>
            <a href={import.meta.env.BASE_URL+'audio/etoiles/credits.html'} target="_blank" rel="noopener noreferrer">
              Observations et crédits NASA · Chandra ↗
            </a>
          </details>
          {!erreur && <details className="gen-escales">
            <summary>Atlas des studios · {new Set(pays.map(e=>e.pays)).size} pays</summary>
            <p>{exploration.pouvoirsZ ? 'Tu restes en vol devant le studio. X pour entrer, E pour lire directement l’offre.' : 'X pour entrer dans le studio, E pour lire directement l’offre. Les pouvoirs Z te déposent devant le studio.'}</p>
            <button type="button" onClick={()=>{montrer(false);moteur.current?.voyage(null);}}>Retour à l’île céleste</button>
            {pays.map(e=><button type="button" key={e.id} onClick={()=>{montrer(false);figer(pays);moteur.current?.voyage(e);}}>
              <span>{e.pays} · {e.studio} <em>{e.titre}</em></span><b>{e.score} %</b>
            </button>)}
          </details>}
          <a className="gen-parchemin" href="#offres/prospecteur">✧ &nbsp; Mission de l’Agent Ninja</a>
          <small>{erreur ? 'Vue 3D indisponible · Accès direct' : 'Choisis une destination'}</small>
          {lieux.map((site, i) => (
            <button key={site.nom} type="button" onClick={() => aller(i)}>
              <span>
                {nom(i)}
                <em>{i === 0 ? '443 mini-livres sourcés' : (choix[i - 1]?.titre ?? 'En attente d’offre')}</em>
              </span>
              {choix[i - 1] && <b>{choix[i - 1]!.analyse.score}%</b>}
            </button>
          ))}
          {batimentsGenesis.map((info, i) => erreur && !info.href && info.id !== 'maisons-livres' ? null : (
            <button key={info.id} type="button" onClick={() => allerBatiment(i)}>
              <span>{info.nom}<em>{info.detail}</em></span>
            </button>
          ))}
          {!erreur && <>
            <button type="button" onClick={() => { montrer(false); moteur.current?.pouvoirsZ(); }}>
              <span>Activer tes pouvoirs Z<em>Aura, envol et boost en un geste</em></span>
            </button>
            <button type="button" onClick={() => { montrer(false); moteur.current?.resetPosition(); }}>
              <span>⌂ Revenir au point de départ<em>Si Joanna est trop loin sur la map</em></span>
            </button>
            <button type="button" onClick={() => { montrer(false); moteur.current?.volerAvec('kami'); }}>
              <span>Voler sur Planète Kami<em>Radar doux offres/éclats, étoiles aimantées</em></span>
            </button>
            <button type="button" onClick={() => { montrer(false); moteur.current?.volerAvec('dark'); }}>
              <span>Voler sur Dark Kami<em>Boost de nuit, anneaux et destruction renforcés</em></span>
            </button>
            <button type="button" onClick={() => { montrer(false); moteur.current?.voiture(); }}>
              <span>Voiture de Joanna<em>Facultative : Joanna commence toujours à pied, touche la voiture pour conduire</em></span>
            </button>
            <button type="button" onClick={() => { montrer(false); moteur.current?.allerAnnonce(); }}>
              <span>Building de la nouvelle annonce<em>{trouvaille ? `${trouvaille.entreprise} recrute · ${trouvaille.titre}` : 'La dernière trouvaille réelle apparaîtra sur l’enseigne'}</em></span>
            </button>
          </>}
          <a href="#kami" onClick={() => moteur.current?.sauverRetour()}>
            <span>
              Planète Kami
              {!erreur && <em>Approche-la, puis choisis Interagir pour ouvrir son chat</em>}
            </span>
          </a>
          <a href="#dark-kami" onClick={() => moteur.current?.sauverRetour()}>
            <span>
              Dark Kami
              {!erreur && <em>Approche-le, puis choisis Interagir pour ouvrir son chat</em>}
            </span>
          </a>
          {!erreur && <>
            <p>Manette · Triangle / Y pour entrer ou sortir en roulant. Rond / B pour les pouvoirs Z. R1 ou L3 pour basculer le boost en vol. Options ouvre ou ferme le plan. Croix / A pour interagir. Devant un studio, X ou Croix ouvre l’atelier. Au clavier, E ouvre la fiche directement.</p>
            <p>Map immense en districts : bibliothèque et pavillons loin du centre, routes en anneaux, voiture, nuage et pouvoirs Z pour traverser. Les tours d’entraînement destructibles sont loin des bâtiments utiles.</p>
          </>}
          <a href="#offres">Toutes les offres</a>
        </nav>
      )}
      {!erreur && trouvaille && !exploration.alerteKami && !ennemisOn && (
        <button
          type="button"
          className="gen-messager"
          onClick={() => ouvrirMessager(true)}
          aria-label={`Corbeau messager : ${trouvaille.entreprise} recrute, ${trouvaille.titre}. Ouvrir le détail`}
        >
          <svg className="gen-messager-icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M9 8V6a3 3 0 0 1 6 0v2M3 13h18"/></svg><strong>{trouvaille.entreprise} recrute</strong><span className="em-offre-courte">Dernière offre</span><svg className="gen-messager-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
          <span>Dernière trouvaille · {trouvaille.titre}</span>
        </button>
      )}
      {exploration.alerteKami && (
        <div className="gen-messager" role="alert">
          <strong>🌸 Planète Kami : « Au secours ! »</strong>
          <span>{exploration.detruits} tours détruites, elle vole vers Joanna.</span>
        </div>
      )}
      <div className="gen-manette" aria-hidden="true">
        <span ref={manche} />
      </div>
      {!erreur && (
        <div className="em-infos" data-mode={exploration.mode} role="status" aria-live="polite">
          <span>{exploration.secteur}</span>
          {exploration.pouvoirsZ && <meter aria-label="Ki" min={0} max={100} value={exploration.ki}/>}
          <span>{exploration.voiture
            ? `En voiture · ${Math.abs(Math.round(exploration.vitesseVoiture * 3.6))} km/h${exploration.annonceArret ? ' · arrêt devant l’annonce' : ''}`
            : exploration.pouvoirsZ
              ? `Ki ${exploration.ki} %${exploration.compagnonVol ? ` · sur ${exploration.compagnonVol === 'dark' ? 'Dark Kami' : 'Planète Kami'}` : ''}${exploration.detruits?' · '+exploration.detruits+' ♜':''}${exploration.etoiles?' · '+exploration.etoiles+' ★':''}`
              : exploration.vol
                ? `Sur le nuage${exploration.boost ? ` · Boost ${exploration.boost}` : ''}`
                : 'À pied'}</span>
          {porteAtelier ? <em>X · Entrer dans l’atelier</em> : exploration.message && <em>{exploration.message}</em>}
        </div>
      )}
      {erreurRadio&&!playerRadioOuvert&&<button type="button" className="em-echec" onClick={()=>ouvrirPlayerRadio(true)}>Piste indisponible · Changer</button>}
      {!erreur && playerRadioOuvert && (
        <dialog className="gen-radio-player" ref={lecteur} aria-label="Radio de Joanna" onCancel={fermerRadio}>
          <button type="button" className="gen-radio-fermer" onClick={fermerRadio} aria-label="Fermer la radio sans arrêter la lecture">×</button>
          <div className="gen-radio-pochette" aria-hidden="true"><OndeRadio joue={radioEnLecture}/></div>
          <h2>{titreRadio}</h2>
          <p>{pisteRadio===privee ? 'Sur cet appareil · sans enchaînement' : pisteRadio>=0 ? `Piste ${pisteRadio+1} sur ${PISTES_RADIO.length}` : 'Choisis une musique'}</p>
          {erreurRadio&&<p role="alert">Lecture impossible. Essaie une autre piste.</p>}
          <div className="gen-radio-barre" aria-hidden="true"><i style={{width: progressionRadio.duree>0 ? `${Math.min(100, progressionRadio.actuel/progressionRadio.duree*100)}%` : '0%'}}/></div>
          <div className="gen-radio-temps"><span>{formatTempsRadio(progressionRadio.actuel)}</span><span>{formatTempsRadio(progressionRadio.duree)}</span></div>
          <div className="gen-radio-controles">
            <button type="button" disabled={pisteRadio===privee} onClick={() => jouerPisteRadio(pistePrecedente(pisteRadio))} aria-label="Piste précédente">⏮</button>
            <button type="button" className="gen-radio-play" onClick={basculerLectureRadio} aria-label={radioEnLecture?'Pause':pisteRadio>=0?'Lecture':'Lancer la radio'}>{radioEnLecture?'⏸':'▶'}</button>
            <button type="button" disabled={pisteRadio===privee} onClick={() => jouerPisteRadio(pisteSuivante(pisteRadio))} aria-label="Piste suivante">⏭</button>
          </div>
          <button type="button" className="gen-radio-couper" onClick={couperLaRadio} disabled={pisteRadio<0}>⏹ Couper la radio</button>
          <input type="file" accept="audio/*" aria-label="Fichier audio privé" hidden ref={fichierPrive}
            onChange={e=>{
              const fichier=e.currentTarget.files?.[0];
              e.currentTarget.value='';
              if(fichier) jouerPisteRadio(privee,fichier);
            }}/>
          <button type="button" className="em-prive" onClick={()=>fichierPrive.current?.click()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v4"/>
            </svg>Choisir un fichier privé
          </button>
          <div className="gen-radio-liste" role="group" aria-label="Pistes de la radio">
            {PISTES_RADIO.map((piste, index) => (
              <button key={piste.fichier} type="button" className={index===pisteRadio?'gen-radio-actif':''} aria-current={index===pisteRadio?'true':undefined} onClick={() => jouerPisteRadio(index)}>{index===pisteRadio?(radioEnLecture?'▶ ':'⏸ '):''}{piste.titre}</button>
            ))}
          </div>
        </dialog>
      )}
      {!erreur && !menu && <>
        <div className="em-etat">
          <CadranChambre/>
          <button type="button" className="em-definition" aria-pressed={leger}
            aria-label={leger?'Rétablir la qualité':'Baisser la qualité pour rendre le jeu plus rapide'} onClick={()=>{
            equiper('kami-definition-basse',leger?'0':'1');alleger(!leger);
          }}><Insigne nom="definition"/><span>{leger?'Rétablir la qualité':'Baisser la qualité'}
            <span>{leger?'Retrouver les détails':'Pour rendre le jeu plus rapide'}</span>
          </span></button>
        </div>
        <div className="em-pilotage" data-mode={exploration.mode}>
          <div className="em-accessoires" role="group" aria-label="Équipement et caméra">
              {gagne&&<button type="button" className={tiare?'gen-actif':''} aria-label={tiare?'Retirer la couronne':'Porter la couronne'} aria-pressed={tiare} onClick={()=>{equiper('kami-couronne-roi',tiare?'0':'1');porter(!tiare)}}><b aria-hidden="true">♛</b><span>Couronne</span></button>}
              <button type="button" aria-label={cape?'Retirer la cape':'Porter la cape'} aria-pressed={cape} className={cape?'gen-actif':''} onClick={()=>{equiper('kami-cape-ancree',cape?'0':'1');draper(!cape)}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M8 3Q12 6 16 3L22 20L14 18L12 21L10 18L2 20Z M8 3L10 18M16 3L14 18"/></svg><span>Cape</span></button>
              <button type="button" className={solaires?'gen-actif':''} aria-label={solaires?'Retirer les lunettes de soleil':'Mettre les lunettes de soleil'} aria-pressed={solaires} onClick={()=>{
                equiper('kami-solaires',solaires?'0':'1');
                changerSolaires(!solaires);
              }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 13h4M3 12l1-4M21 12l-1-4"/></svg><span>Lunettes</span>{solaires && <i className="gen-point" aria-hidden="true"/>}</button>
              <button type="button" className={manettePrete?'gen-actif':''} aria-label="Jouer avec manette" title="Triangle / Y · voiture. Rond / B · pouvoirs Z. R1 ou L3 · Boost Z. Options · plan." aria-pressed={manettePrete} onClick={() => {
                attendreManette(true);
                canvas.current?.focus({preventScroll:true});
              }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="7.5" width="19" height="10" rx="5"/><path d="M7.5 10.5v4M5.5 12.5h4M16 11h.01M18.5 14h.01"/></svg><span>{manettePrete?'Reliée':manetteAttente?'Appuie':'Manette'}</span>{manettePrete && <i className="gen-point" aria-hidden="true"/>}</button>
              <button type="button" aria-label="Pivoter la caméra" onClick={() => moteur.current?.tourner()}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2.5"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8.5 7l1.2-2h4.6L15.5 7"/></svg><span>Caméra</span>
              </button>
            <button
              type="button"
              aria-label={portrait ? 'Recentrer la vue' : 'Voir Joanna de face'}
              aria-pressed={portrait}
              onClick={() => {
                if (portrait) moteur.current?.recadrer();
                else moteur.current?.portrait();
                poser(!portrait);
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/></svg><span>{portrait ? 'Retour' : 'Joanna'}</span>
            </button>
          </div>
          <div className="em-trajet" role="group" aria-label="Déplacements">
          {exploration.voiture && (
            <div className="em-rangee em-contexte">
              <button type="button" className="gen-turbo" aria-pressed={!!exploration.nitro} onClick={()=>moteur.current?.nitro()}>Nitro</button>
              {!!exploration.degats && Math.abs(exploration.vitesseVoiture)<.18 && <>
                <button type="button" onClick={()=>moteur.current?.reparer('garage')}>{exploration.degats} % · Garage</button>
                <button type="button" onClick={()=>moteur.current?.reparer('autre')}>Autre voiture</button>
              </>}
              {Math.abs(exploration.vitesseVoiture)>18 && <i aria-hidden="true" className="gen-vitesse"/>}
            </div>
          )}
          {(!exploration.voiture || !exploration.vol) && !exploration.pouvoirsZ && (
            <div className="em-rangee">
              {!exploration.voiture && (
                <button type="button" className={exploration.vol ? '' : 'em-actif'} onClick={() => moteur.current?.nuage()}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 8.6 4.5 4.5 0 0 0 7 18z"/></svg>{exploration.vol ? 'Atterrir' : 'Nuage'}
                </button>
              )}
              {!exploration.vol && (
                <button type="button" aria-label={exploration.voiture?'Descendre de la voiture':exploration.voitureProche?'Monter dans la voiture':'Appeler la voiture'} className={exploration.voitureProche ? 'em-actif' : ''} onClick={() => moteur.current?.voiture()}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 16l1.6-5A2 2 0 0 1 7.5 9.5h9a2 2 0 0 1 1.9 1.5L20 16M4 16h16M4 16v3M20 16v3"/><circle cx="7.5" cy="16.5" r="1.6"/><circle cx="16.5" cy="16.5" r="1.6"/></svg>{exploration.voiture ? 'Descendre' : 'Voiture'}
                </button>
              )}
            </div>
          )}
          {!exploration.vol && (
            <button type="button" aria-pressed={!!exploration.pouvoirsZ} className={'em-envol'+(exploration.pouvoirsZ ? ' em-actif' : '')} onClick={() => moteur.current?.pouvoirsZ()}>
              <Insigne nom="eclair"/>{exploration.pouvoirsZ ? (exploration.transporte?'Poser la voiture':'Z · Atterrir') : exploration.voiture?'Z · Porter la voiture':'Pouvoirs Z'}
            </button>
          )}
          {exploration.pouvoirsZ && (
            <button type="button" className="em-boost" aria-pressed={!!exploration.propulsion} onClick={()=>moteur.current?.boostZ()}>Boost Z{exploration.propulsion?' · actif':''}</button>
          )}
          {(exploration.vol || exploration.pouvoirsZ) && (
            <div className="em-rangee em-contexte">
              <button type="button" aria-label="Monter dans les airs"
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); moteur.current?.vertical(1); }}
                onPointerUp={() => moteur.current?.vertical(0)}
                onPointerCancel={() => moteur.current?.vertical(0)} aria-pressed={false}>↑ Monter</button>
              <button type="button" aria-label="Descendre dans les airs"
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); moteur.current?.vertical(-1); }}
                onPointerUp={() => moteur.current?.vertical(0)}
                onPointerCancel={() => moteur.current?.vertical(0)} aria-pressed={false}>↓ Descendre</button>
            </div>
          )}
          </div>
        </div>
      </>}
      {!erreur && (
        <div className="gen-aide" role="status">
          {escale || (exploration.annonceArret && trouvaille && !ennemisOn) ? (
            <button className="gen-action gen-interagir gen-studio" type="button"
              aria-label={porteAtelier ? "X · Entrer chez Ankama" : escale ? `△ Interagir · ${ennemisOn ? 'Annonce mystérieuse' : escale.studio} · ${escale.score} %` : undefined}
              onClick={()=>escale ? porteAtelier ? moteur.current?.entrerStudio(escale.id) : moteur.current?.lireStudio(escale.id) : moteur.current?.interagirAnnonce()}>
              <span className="gen-sceau" aria-hidden="true">{porteAtelier?'X':'△'}</span>
              <span className="gen-studio-nom"><b>{porteAtelier?'Entrer':'Interagir'}</b>
                <span>{ennemisOn ? 'Annonce mystérieuse' : escale?.studio ?? trouvaille?.entreprise}</span>
              </span>
              {escale && <span className="gen-studio-score">{escale.score} %</span>}
            </button>
          ) : exploration.planeteProche && exploration.mode === 'pied' ? (
            <span className="gen-choix-planete">
              <button className="gen-action gen-interagir" type="button" onClick={() => moteur.current?.interagir()}>
                △ Interagir · {exploration.planeteProche === 'dark' ? 'Dark Kami' : 'Planète Kami'}
              </button>
              <button className="gen-action" type="button" onClick={() => moteur.current?.volerAvec(exploration.planeteProche!)}>
                Voler sur {exploration.planeteProche === 'dark' ? 'Dark Kami' : 'Planète Kami'}
              </button>
            </span>
          ) : exploration.batimentProche !== -1 && !exploration.vol && !exploration.pouvoirsZ && (!exploration.voiture || Math.abs(exploration.vitesseVoiture) < 0.18) ? (
            <button className="gen-action" type="button" onClick={() => ouvrirBatiment(exploration.batimentProche)}>
              Entrer · {batimentsGenesis[exploration.batimentProche]!.nom}
            </button>
          ) : pres === -1 ? (
            <>
              <strong>{exploration.voiture
                ? exploration.annonceProche ? 'Freine devant le building de la nouvelle annonce' : 'Conduis dans le quartier d’Émeraude'
                : exploration.pouvoirsZ ? 'Fonce en Boost Z dans les tours d’entraînement' : exploration.vol ? 'Traverse le centre des anneaux dorés' : 'Touche le sol pour marcher'}</strong>
              <span>{exploration.voiture
                ? 'Joystick : haut accélère, bas freine/recule, côtés tournent · Clic au sol : destination'
                : exploration.pouvoirsZ ? 'Boost Z · R1, L3 ou Maj · ↑ ↓ altitude' : exploration.vol ? 'Chaque anneau ajoute un boost, puis il décroît · ↑ ↓ pour l’altitude' : 'Glisse pour tourner · Pince pour zoomer · Près d’une planète, Interagir ou monter sur la planète'}</span>
              <em>Manette : stick gauche déplacer · stick droit caméra · Croix / A interagir · Triangle / Y voiture · Rond / B pouvoirs Z · R1 ou L3 sprint et Boost Z · L1 ki · Options plan · Flèches ou ZQSD · V voiture · N nuage · X entrer au studio ou pouvoirs Z · E interagir</em>
            </>
          ) : (
            <button className="gen-action" type="button" onClick={() => aller(pres)}>
              Entrer · {nom(pres)}
            </button>
          )}
        </div>
      )}
      {ennemiOuvert && (()=>{ const o=offres.find(x=>x.id===ennemiOuvert); if(!o) return null; return (
        <dialog open className="gen-ennemi-popup" aria-modal="true" aria-label="Annonce en pause">
          <small>Partie en pause · les planètes conseillent avant de postuler</small>
          <h2>{o.titre}</h2>
          <p>{o.description.slice(0,420).trim()}{o.description.length>420?'…':''}</p>
          <p>Correspondance {o.analyse.score} % · {o.analyse.pointsForts.slice(0,2).join(' · ')}</p>
          <a className="gen-action" href={'#offre/'+encodeURIComponent(o.id)} onClick={()=>moteur.current?.sauverRetour()}>Voir l'annonce dans le château</a>
          <a className="gen-action" href={o.urlOrigine} target="_blank" rel="noreferrer">Voir / postuler sur le site d'origine ↗</a>
          <button type="button" onClick={()=>{ouvrirEnnemi(null); proposerRetour(!!lirePosition(localStorage));}}>Reprendre la partie</button>
        </dialog>); })()}
      <dialog className={visite===0?"gen-bibliotheque":""} onClickCapture={e=>{
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
        const lien=(e.target as Element).closest<HTMLAnchorElement>('a[href^="#offre/"]');
        if(lien)moteur.current?.sauverRetour(lien.hash);
      }}
        ref={fenetre}
        aria-labelledby="gen-titre"
        onCancel={(e) => {
          e.preventDefault();
          fermer();
        }}
      >
        <button className="gen-retour" type="button" aria-label={igloo&&fiche?'Retour dans l’igloo':retourVol?'Reprendre le vol':fiche?'Revenir au même endroit':'Retour dans la cour'} onClick={()=>igloo&&fiche?ouvrirFiche(null):fermer()}>
          {igloo&&fiche?"‹ Igloo":retourVol?"‹ Reprendre le vol":fiche?"‹ Retour":"‹ Cour"}
        </button>
        {fiche ? <Affiche offre={offres.find(o=>o.id===fiche)}/> : igloo ? <>
          <small>Glace · La sélection du jour</small>
          <h2 id="gen-titre">Igloo des offres</h2>
          <div className="gen-rayons">{choix.map(f=><button type="button" key={f.id} onClick={()=>ouvrirFiche(f.id)}><span>{f.titre}<em>{f.entreprise} · {f.analyse.score} %</em></span></button>)}</div>
          {!choix.length && <p>Aucune annonce disponible pour le moment.</p>}
        </> : messagerOuvert && trouvailleAnalysee ? (
          <>
            <small>Corbeau messager · dernière trouvaille · {trouvailleAnalysee.analyse.score} %</small>
            <h2 id="gen-titre">{trouvailleAnalysee.entreprise} recrute</h2>
            <article className="gen-feuille">
              <h3>{trouvailleAnalysee.titre}</h3>
              <p>{[trouvailleAnalysee.lieu.ville, trouvailleAnalysee.lieu.pays, LIBELLE_CONTRAT[trouvailleAnalysee.contrat]].filter(Boolean).join(' · ')}</p>
              <p>{trouvailleAnalysee.description.slice(0, 420).trim()}{trouvailleAnalysee.description.length > 420 ? '…' : ''}</p>
              <p>Source : {trouvailleAnalysee.sources[0]?.nom ?? 'Catalogue'} · repérée le {new Date(trouvailleAnalysee.dateCollecte).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}</p>
            </article>
            {offres.some((o) => o.id === trouvailleAnalysee.id) && (
              <a
                className="gen-action"
                href={'#offre/' + encodeURIComponent(trouvailleAnalysee.id)}
              >
                Consulter l’offre et le détail du score
              </a>
            )}
            <a className="gen-action" href={trouvailleAnalysee.urlOrigine} target="_blank" rel="noreferrer">
              Voir l’annonce d’origine ↗
            </a>
          </>
        ) : batiment !== -1 && batimentsGenesis[batiment] ? (
          <>
            <small>Quartier d’Émeraude</small>
            <h2 id="gen-titre">{batimentsGenesis[batiment]!.nom}</h2>
            <article className="gen-feuille">
              <p>{batimentsGenesis[batiment]!.detail}</p>
              <p>Éclats recueillis · {exploration.eclats} sur 3{exploration.queteFinie ? ' · constellation complète' : ''}.</p>
            </article>
            <button className="gen-action" type="button" onClick={actionBatiment}>
              {batimentsGenesis[batiment]!.action}
            </button>
          </>
        ) : visite === 0 ? (
          <Livre offres={classement} />
        ) : visite > 0 ? (
          <Affiche offre={choix[visite - 1]} />
        ) : null}
      </dialog>
    </main>
  );
}
