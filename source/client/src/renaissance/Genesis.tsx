import {Orbite} from './Orbite';
import {saisons,type Saison} from './genesis-saisons';
import {Glissade} from './Glissade';
import {createPortal} from 'react-dom';
import {escales as choisirEscales} from './genesis-atlas';
import { useEffect, useMemo, useRef, useState } from 'react';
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
  demarrerMusiqueChambre,
  memoriserMusique,
  lireVolumes,
  type MusiqueChambre,
} from './genesis-musique';
import './genesis.css';
import './genesis-jardins.css';
import './genesis-musique.css';
import { PISTES_RADIO, couperRadio, pisteSuivante } from './genesis-radio';
import { bouleKi, CLE_ENNEMIS, LIBELLE_TYPE, ennemisActifs, fabriquerEnnemis, lirePosition, sauverPosition, type EnnemiOffre } from './genesis-ennemis-offres';
import './genesis-ennemis-offres.css';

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

export default function Genesis({ offres }: { offres: readonly OffreAnalysee[] }) {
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
    [solaires, changerSolaires] = useState(()=>localStorage.getItem('kami-solaires')!=='0'),
    [son, reglerSon] = useState(false),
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
  const [sphere,marcherSphere]=useState(dimension==='Nexus');
  const [glisse,courir]=useState(false),[igloo,abriter]=useState(false);
  useEffect(()=>{
    if(pret)moteur.current?.saison(dimension);
    try{sessionStorage.setItem('genesis-saison',dimension);}catch{/* Navigation privée */}
  },[dimension,pret]);
  const musique = useRef<MusiqueChambre | null>(null);
  const radio = useRef<HTMLAudioElement | null>(null);
  const [pisteRadio, reglerPisteRadio] = useState(-1);
  const [ennemisOn, reglerEnnemisOn] = useState(()=>{try{return ennemisActifs(localStorage);}catch{return false;}});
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
  const escale=pays.find(e=>e.id===exploration.escale);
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
  const lecture = visite!==-1 || batiment!==-1 || messagerOuvert || !!fiche || igloo;
  const volPlanete = !!exploration.compagnonVol;
  const action = exploration.alerteKami || exploration.pouvoirsZ || glisse;
  useEffect(() => {
    musique.current?.adapter({dimension, lecture, vol:volPlanete, action, sphere, volume:volumes.ambiance/100});
  }, [son, dimension, lecture, volPlanete, action, sphere, volumes.ambiance]);
  useEffect(() => {
    musique.current?.appeler(exploration.alerteKami, volumes.voix/100);
  }, [son, exploration.alerteKami, volumes.voix]);
  useEffect(() => {
    musique.current?.moteur(exploration.voiture && !lecture ? exploration.vitesseVoiture : null, volumes.effets/100);
    if (radio.current) radio.current.volume = exploration.voiture ? .3 : .38;
  }, [son, exploration.voiture, exploration.vitesseVoiture, lecture, volumes.effets]);
  useEffect(
    () => () => {
      musique.current?.arreter();
      musique.current = null;
      couperRadio(radio.current);
      radio.current = null;
    },
    [],
  );
  useEffect(() => {
    // Son activé par défaut à l'arrivée dans la Chambre (ordre Nova5 2026-12-24) :
    // le navigateur exige un geste, le premier appui démarre le son sauf coupure explicite mémorisée.
    const demarrer = () => {
      if (musique.current) return;
      try { if (localStorage.getItem('kami.chambre.etoiles') === 'coupee') return; } catch {}
      musique.current = demarrerMusiqueChambre();
      signalerIndisponible(!musique.current);
      reglerSon(!!musique.current);
    };
    window.addEventListener('pointerdown', demarrer, { once: true });
    window.addEventListener('keydown', demarrer, { once: true });
    return () => { window.removeEventListener('pointerdown', demarrer); window.removeEventListener('keydown', demarrer); };
  }, []);
  function basculerSon() {
    if (musique.current) {
      musique.current.arreter();
      musique.current = null;
      signalerIndisponible(false);
    } else {
      musique.current = demarrerMusiqueChambre();
      signalerIndisponible(!musique.current);
    }
    const actif = !!musique.current;
    reglerSon(actif);
    try { memoriserMusique(localStorage, actif); } catch { /* Navigation privée. */ }
  }
  useEffect(() => {
    const dialog = fenetre.current;
    if (igloo || visite !== -1 || batiment !== -1 || messagerOuvert || fiche) dialog?.showModal();
    else dialog?.close();
  }, [visite, batiment, messagerOuvert,fiche,igloo]);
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
    <main data-jardin={dimension} data-portrait={portrait||undefined} className={cinema&&!erreur?"genesis gen-cinema":"genesis"} aria-label="La Chambre d’Émeraude">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Joanna commence à pied dans la grande Chambre d’Émeraude. Clique sur le sol pour marcher, touche le nuage ou la voiture, ou active les pouvoirs Z pour voler avec une aura. Glisse pour tourner la caméra."
      />
      <div className="gen-vignette" />
      {pret && !erreur && !menu && visite===-1 && !portrait && <div className="gen-saisons">
        <div role="group" aria-label="Dimensions de la Chambre">
          {saisons.map((n,i)=><button type="button" key={n} aria-pressed={dimension===n} onClick={()=>{changer(n);marcherSphere(n==='Nexus')}}><span aria-hidden="true">{['◇','✿','❄','✦'][i]}</span>{n}</button>)}
        </div>
        {dimension==='Glace'&&<div><button type="button" onClick={()=>abriter(true)}>Igloo des offres</button>
          {exploration.roiProche?<button type="button" className="defi-roi" onClick={()=>courir(true)}>♛ Défier le Roi des Pingouins</button>
          :<button type="button" onClick={()=>moteur.current?.allerAuRoi()}>Rejoindre le Roi</button>}</div>}
        {dimension==='Nexus'&&<div><button type="button" onClick={()=>marcherSphere(true)}>Marcher sur Planète Kami</button></div>}
      </div>}
      {sphere&&createPortal(<Orbite offres={classement} son={son} fermer={()=>marcherSphere(false)}/>,document.body)}
      {glisse&&createPortal(<Glissade offres={classement.filter(o=>o.origine==='reelle')} ouvrir={id=>{courir(false);ouvrirFiche(id);}} fermer={()=>courir(false)}/>,document.body)}
      {cinema && !erreur && (
        <div className="gen-objectifs" role="group" aria-label="Vue cinéma">
          <button type="button" aria-pressed={orbite} onClick={()=>{
            moteur.current?.orbite(!orbite); tournerPhoto(!orbite);
          }}>{orbite?'Pause':'Orbite'}</button>
          <button type="button" onClick={()=>moteur.current?.photo()}>Photo</button>
          <button type="button" onClick={()=>objectif(false)}>Reprendre</button>
        </div>
      )}
      {!pret && !erreur && (
        <div className="gen-poster" role="status">
          <strong>Ouverture de la Chambre d’Émeraude…</strong>
          <span>Le château se dessine. La bibliothèque t’attend sous l’anneau d’or.</span>
        </div>
      )}
      <header>
        <a href="#today" aria-label="Retour au château">
          ‹ <span>Château</span>
        </a>
        <div>
          <small>La chambre</small>
          <h1>d’Émeraude</h1>
        </div>
        <div className="gen-actions">
          <button
            type="button"
            className="gen-son"
            aria-label={son ? 'Couper tous les sons' : 'Activer le son des étoiles'}
            aria-pressed={son}
            title={son ? 'Couper tous les sons' : 'Activer le son des étoiles'}
            onClick={basculerSon}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
            </svg>
          </button>
          <button type="button" aria-expanded={menu} onClick={() => montrer(!menu)}>
            {menu ? 'Fermer' : 'Plan'}
          </button>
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
            <p>Choisis ta destination. Les pouvoirs Z te déposent devant le studio, avec ta voiture si tu conduis.</p>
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
          {batimentsGenesis.map((info, i) => (
            <button key={info.id} type="button" onClick={() => allerBatiment(i)}>
              <span>{info.nom}<em>{info.detail}</em></span>
            </button>
          ))}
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
          <a href="#kami" onClick={() => moteur.current?.sauverRetour()}>
            <span>
              Planète Kami
              <em>Approche-la, puis choisis Interagir pour ouvrir son chat</em>
            </span>
          </a>
          <a href="#dark-kami" onClick={() => moteur.current?.sauverRetour()}>
            <span>
              Dark Kami
              <em>Approche-le, puis choisis Interagir pour ouvrir son chat</em>
            </span>
          </a>
          <p>Map immense en districts : bibliothèque et pavillons loin du centre, routes en anneaux, voiture, nuage et pouvoirs Z pour traverser. Les tours d’entraînement destructibles sont loin des bâtiments utiles.</p>
          <a href="#offres">Toutes les offres</a>
        </nav>
      )}
      {!erreur && trouvaille && !exploration.alerteKami && (
        <button
          type="button"
          className="gen-messager"
          onClick={() => ouvrirMessager(true)}
          aria-label={`Corbeau messager : ${trouvaille.entreprise} recrute, ${trouvaille.titre}. Ouvrir le détail`}
        >
          <strong>🐦 {trouvaille.entreprise} recrute</strong>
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
        <div className="gen-quete" data-mode={exploration.mode} role="status" aria-live="polite">
          <span>{exploration.secteur}</span>
          {exploration.pouvoirsZ && <meter aria-label="Ki" min={0} max={100} value={exploration.ki}/>}
          <span>{exploration.voiture
            ? `En voiture · ${Math.abs(Math.round(exploration.vitesseVoiture * 3.6))} km/h${exploration.annonceArret ? ' · arrêt devant l’annonce' : ''}`
            : exploration.pouvoirsZ
              ? `Pouvoirs Z${exploration.compagnonVol ? ` · sur ${exploration.compagnonVol === 'dark' ? 'Dark Kami' : 'Planète Kami'}` : ''} · Ki ${exploration.ki}% · ${exploration.detruits} tour(s) · ${exploration.etoiles} étoile(s)`
              : exploration.vol
                ? `Sur le nuage${exploration.boost ? ` · Boost ${exploration.boost}` : ''}`
                : 'À pied · nuage, voiture ou pouvoirs Z au choix'}</span>
          {exploration.message && <em>{exploration.message}</em>}
        </div>
      )}
      {!erreur && (
        <div className="gen-outils">
          {exploration.voiture && <>
            <button type="button" className="gen-turbo" aria-pressed={!!exploration.nitro} onClick={()=>moteur.current?.nitro()}>Nitro</button>
            {!!exploration.degats && Math.abs(exploration.vitesseVoiture)<.18 && <>
              <button type="button" onClick={()=>moteur.current?.reparer('garage')}>🔧 {exploration.degats} % · Garage</button>
              <button type="button" onClick={()=>moteur.current?.reparer('autre')}>Autre voiture</button>
            </>}
            {Math.abs(exploration.vitesseVoiture)>18 && <i aria-hidden="true" className="gen-vitesse"/>}
          </>}
          {!exploration.voiture && !exploration.pouvoirsZ && (
            <button type="button" className={exploration.vol ? '' : 'gen-invite-nuage'} onClick={() => moteur.current?.nuage()}>
              {exploration.vol ? 'Atterrir' : 'Nuage'}
            </button>
          )}
          {!exploration.vol && !exploration.pouvoirsZ && (
            <button type="button" className={exploration.voitureProche ? 'gen-invite-nuage' : ''} onClick={() => moteur.current?.voiture()}>
              {exploration.voiture ? 'Descendre' : exploration.voitureProche ? 'Voiture':'Appeler la voiture'}
            </button>
          )}
          {!exploration.vol && (
            <button type="button" aria-pressed={!!exploration.pouvoirsZ} className={exploration.pouvoirsZ ? 'gen-invite-nuage' : ''} onClick={() => moteur.current?.pouvoirsZ()}>
              {exploration.pouvoirsZ ? (exploration.transporte?'Poser la voiture':'Z · Atterrir') : exploration.voiture?'Z · Porter la voiture':'Pouvoirs Z'}
            </button>
          )}
          {exploration.pouvoirsZ && (
            <button type="button" aria-pressed={!!exploration.propulsion} onClick={()=>moteur.current?.boostZ()}>Boost Z{exploration.propulsion?' · actif':''}</button>
          )}
          {(exploration.vol || exploration.pouvoirsZ) && (
            <>
              <button type="button" aria-label="Monter dans les airs"
                onPointerDown={() => moteur.current?.vertical(1)}
                onPointerUp={() => moteur.current?.vertical(0)}
                onPointerLeave={() => moteur.current?.vertical(0)} aria-pressed={false}>↑ Monter</button>
              <button type="button" aria-label="Descendre dans les airs"
                onPointerDown={() => moteur.current?.vertical(-1)}
                onPointerUp={() => moteur.current?.vertical(0)}
                onPointerLeave={() => moteur.current?.vertical(0)} aria-pressed={false}>↓ Descendre</button>
            </>
          )}
          <button type="button" aria-label={solaires?'Retirer les lunettes de soleil':'Mettre les lunettes de soleil'} aria-pressed={solaires} onClick={()=>{
            localStorage.setItem('kami-solaires',solaires?'0':'1');
            changerSolaires(!solaires);
          }}><svg width="26" height="18" viewBox="0 0 32 18" fill={solaires?'#ba9776':'none'} stroke="currentColor" strokeWidth="2"><path d="M1 4h12v5a5 5 0 0 1-11 0ZM19 4h12l-1 5a5 5 0 0 1-11 0ZM13 7q3-3 6 0"/></svg></button>
          <button type="button" aria-label="Jouer avec manette" aria-pressed={manettePrete} onClick={() => {
            attendreManette(true);
            canvas.current?.focus({preventScroll:true});
          }}>{manettePrete ? '🎮 ✓' : manetteAttente ? '🎮 …' : '🎮'}</button>
          <button type="button" aria-pressed={pisteRadio>=0} onClick={() => {
            const suivante = pisteSuivante(pisteRadio);
            reglerPisteRadio(suivante);
            if (!radio.current) { radio.current = new Audio(); radio.current.volume = .38; }
            radio.current.src = import.meta.env.BASE_URL + PISTES_RADIO[suivante]!.fichier;
            radio.current.onended = () => { const n = pisteSuivante(suivante); reglerPisteRadio(n); if (radio.current) { radio.current.src = import.meta.env.BASE_URL + PISTES_RADIO[n]!.fichier; void radio.current.play(); } };
            void radio.current.play();
          }}>{pisteRadio>=0 ? '📻 ' + PISTES_RADIO[pisteRadio]!.titre : '📻 Radio'}</button>
          {pisteRadio>=0 && (
            <button type="button" aria-label="Couper la radio" onClick={() => {
              couperRadio(radio.current);
              reglerPisteRadio(-1);
            }}>⏹ Couper la radio</button>
          )}
          <button type="button" aria-label="Pivoter la caméra"  onClick={() => moteur.current?.tourner()}>
            ↻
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
            {portrait ? '↩ Retour' : '📷 Joanna'}
          </button>
        </div>
      )}
      {!erreur && (
        <div className="gen-aide" role="status">
          {escale ? <button className="gen-action gen-interagir" type="button" onClick={()=>{ouvrirFiche(escale.id)}}>△ Interagir · {escale.studio} · {escale.score} %</button> : exploration.annonceArret && trouvaille ? (
            <button className="gen-action gen-interagir" type="button" onClick={() => moteur.current?.interagirAnnonce()}>
              △ Interagir · {trouvaille.entreprise} recrute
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
                : exploration.pouvoirsZ ? 'Fonce en Boost Z dans les tours d’entraînement' : exploration.vol ? 'Traverse le centre des anneaux dorés' : 'Touche le sol pour marcher, le nuage, la voiture ou les pouvoirs Z'}</strong>
              <span>{exploration.voiture
                ? 'Joystick : haut accélère, bas freine/recule, côtés tournent · Clic au sol : destination'
                : exploration.pouvoirsZ ? 'Touche Boost Z · ↑ ↓ altitude · Kami radar doux, Dark destruction renforcée' : exploration.vol ? 'Chaque anneau ajoute un boost, puis il décroît · ↑ ↓ pour l’altitude' : 'Glisse pour tourner · Pince pour zoomer · Près d’une planète, Interagir ou monter sur la planète'}</span>
              <em>Manette : stick gauche déplacer · stick droit caméra · A interagir · Y pouvoirs Z · RB sprint · Flèches ou ZQSD · V voiture · N nuage · X pouvoirs Z · E interagir</em>
            </>
          ) : (
            <button className="gen-action" type="button" onClick={() => aller(pres)}>
              Entrer · {nom(pres)}
            </button>
          )}
        </div>
      )}
      {!erreur && <div className="gen-ennemis-zone">
        <button type="button" aria-pressed={ennemisOn} className="gen-ennemis-bascule" onClick={()=>{
          const suivant=!ennemisOn; reglerEnnemisOn(suivant);
          try{localStorage.setItem(CLE_ENNEMIS, suivant?'1':'0');}catch{}
        }}>{ennemisOn?'✦ Ennemis-offres · activés':'✦ Faire apparaître les ennemis'}</button>
        {ennemisOn && ennemis.filter(e=>e.energie>0).map(e=>(
          <button type="button" key={e.offreId} className={`gen-ennemi gen-ennemi-${e.type}`} style={{left:`${e.x*100}%`,top:`${e.y*100}%`}}
            aria-label={`Ennemi : poste à pourvoir, ${e.titreMystere}. Ouvrir l'annonce`}
            onClick={()=>{ if(moteur.current) sauverPosition(localStorage, moteur.current.positionJoanna()); ouvrirEnnemi(e.offreId); }}>
            <span className="gen-ennemi-planete" aria-hidden="true">{e.type==='kami'?'🌸':'🌑'}{e.type==='dark-kami'&&<i className="gen-roue-mahoraga" style={{transform:`rotate(${e.adaptations*45}deg)`}}>✦</i>}</span>
            <small>{LIBELLE_TYPE[e.type]}{e.type==='dark-kami'&&e.adaptations>0?` · adapté ×${e.adaptations}`:''}</small>
            <strong>Poste à pourvoir{e.exemple?' · exemple':''}</strong>
            <em>{e.titreMystere}</em>
            <meter aria-label="Énergie de l'ennemi" min={0} max={100} value={e.energie}/>
          </button>
        ))}
        {ennemisOn && <button type="button" className="gen-boule-ki" onClick={()=>lancerKiRef.current()}>△ Boule de ki</button>}
        {retourPropose && <div className="gen-retour-position" role="alertdialog" aria-label="Récupérer ta dernière position ?">
          <strong>Récupérer ta dernière position ?</strong>
          <button type="button" onClick={()=>{ const p=lirePosition(localStorage); if(p) moteur.current?.teleporterJoanna(p); proposerRetour(false); }}>Oui, me téléporter</button>
          <button type="button" onClick={()=>proposerRetour(false)}>Non, rester ici</button>
        </div>}
      </div>}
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
      <dialog className={visite===0?"gen-bibliotheque":""} onClickCapture={e=>{if((e.target as Element).closest('a[href^="#offre/"]'))moteur.current?.sauverRetour()}}
        ref={fenetre}
        aria-labelledby="gen-titre"
        onCancel={(e) => {
          e.preventDefault();
          fermer();
        }}
      >
        <button className="gen-retour" type="button" aria-label={igloo&&fiche?'Retour dans l’igloo':'Retour dans la cour'} onClick={()=>igloo&&fiche?ouvrirFiche(null):fermer()}>
          {igloo&&fiche?"‹ Igloo":"‹ Cour"}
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
                onClick={() => moteur.current?.sauverRetour()}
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
              <p>Quête des éclats : {exploration.eclats} sur 3{exploration.queteFinie ? ' · couronne obtenue' : ''}.</p>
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
