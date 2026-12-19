import { useEffect, useMemo, useRef, useState } from 'react';
import {
  LIBELLE_CONTRAT,
  LIBELLE_SPECIALITE,
  type OffreAnalysee,
  type Specialite,
} from '../../../shared/types';
import { lieux } from './genesis-decor';
import { mondeGenesis } from './genesis-monde';
import './genesis.css';

const livres: { titre: string; specialite: Specialite; extrait: string; exercice: string }[] = [
  {
    titre: 'Le geste suspendu',
    specialite: 'cut_out_2d',
    extrait:
      'Quand le bras s’arrête, la manche finit son trajet. Ce petit décalage donne du poids à une marionnette de papier.',
    exercice:
      'Dans ton plan, arrête la main en premier. Décale la manche de deux images, puis le ruban de quatre. Compare les silhouettes.',
  },
  {
    titre: 'L’ombre du personnage',
    specialite: 'layout_posing',
    extrait:
      'Même vue de très loin, une pose peut raconter une décision. L’espace entre deux bras ou entre les genoux dessine une seconde forme.',
    exercice:
      'Remplis ta pose de noir. Si la main disparaît contre la poitrine, change son angle et regarde la silhouette à la taille d’un timbre.',
  },
  {
    titre: 'La lumière a du relief',
    specialite: 'video_mapping',
    extrait:
      'Un angle de façade peut devenir la charnière d’un livre. Le décor semble bouger lorsque le trait projeté épouse exactement ses arêtes.',
    exercice:
      'Dessine la façade en filaire, depuis le point de vue du public. Commence par un seul trait qui suit une corniche puis bascule au coin du mur.',
  },
];
function Livre({ offres }: { offres: readonly OffreAnalysee[] }) {
  const [page, lire] = useState(0);
  const livre = livres[page]!;
  const selection = offres.find((o) => o.analyse.specialites.includes(livre.specialite));
  return (
    <>
      <small>
        Bibliothèque · {page + 1} / {livres.length}
      </small>
      <h2 id="gen-titre">{livre.titre}</h2>
      <div className="gen-volumes" role="group" aria-label="Choisir un livre">
        {livres.map((c, i) => (
          <button type="button" key={c.titre} aria-pressed={i === page} onClick={() => lire(i)}>
            {LIBELLE_SPECIALITE[c.specialite]}
          </button>
        ))}
      </div>
      <article className="gen-feuille" key={page}>
        <p>{livre.extrait}</p>
        <h3>À essayer dans l’atelier</h3>
        <p>{livre.exercice}</p>
        {selection && (
          <a href={'#offre/' + encodeURIComponent(selection.id)}>
            Dans ce métier · {selection.titre} chez {selection.entreprise}
          </a>
        )}
      </article>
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
    [portrait, poser] = useState(false);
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
    const dialog = fenetre.current;
    if (visite !== -1) dialog?.showModal();
    else dialog?.close();
  }, [visite]);
  function fermer() {
    ouvrir(-1);
    moteur.current?.sortir();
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
    <main className="genesis" aria-label="La Chambre d’Émeraude">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Joanna dans la cour. Clique sur le sol ou utilise les flèches pour marcher. Glisse pour tourner la caméra."
      />
      <div className="gen-vignette" />
      <header>
        <a href="#today" aria-label="Retour au château">
          ‹ <span>Château</span>
        </a>
        <div>
          <small>La chambre</small>
          <h1>d’Émeraude</h1>
        </div>
        <button type="button" aria-expanded={menu} onClick={() => montrer(!menu)}>
          {menu ? 'Fermer' : 'Plan'}
        </button>
      </header>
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
          <small>{erreur ? 'Vue 3D indisponible · Accès direct' : 'Choisis une destination'}</small>
          {lieux.map((site, i) => (
            <button key={site.nom} type="button" onClick={() => aller(i)}>
              <span>
                {nom(i)}
                <em>{i === 0 ? 'Trois livres d’atelier' : (choix[i - 1]?.titre ?? 'En attente d’offre')}</em>
              </span>
              {choix[i - 1] && <b>{choix[i - 1]!.analyse.score}%</b>}
            </button>
          ))}
          <a href="#kami">
            <span>
              Planète Kami
              <em>Marcher jusqu’à elle ou la toucher ouvre son chat</em>
            </span>
          </a>
          <a href="#dark-kami">
            <span>
              Dark Kami
              <em>Marcher jusqu’à lui ou le toucher ouvre son chat</em>
            </span>
          </a>
          <p>Les trois studios les mieux classés du catalogue actuel occupent les pavillons.</p>
          <a href="#offres">Toutes les offres</a>
        </nav>
      )}
      <div className="gen-manette" aria-hidden="true">
        <span ref={manche} />
      </div>
      {!erreur && (
        <div className="gen-outils">
          <button type="button" aria-label="Pivoter la caméra" onClick={() => moteur.current?.tourner()}>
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
            {portrait ? 'Cour' : 'Joanna'}
          </button>
        </div>
      )}
      {!erreur && (
        <div className="gen-aide" role="status">
          {pres === -1 ? (
            <>
              <strong>Touche le sol pour marcher</strong>
              <span>Glisse pour tourner · Pince pour zoomer · Approche une planète pour lui parler</span>
              <em>Flèches ou ZQSD · Maj pour courir · Molette pour zoomer</em>
            </>
          ) : (
            <button className="gen-action" type="button" onClick={() => aller(pres)}>
              Entrer · {nom(pres)}
            </button>
          )}
        </div>
      )}
      <dialog
        ref={fenetre}
        aria-labelledby="gen-titre"
        onCancel={(e) => {
          e.preventDefault();
          fermer();
        }}
      >
        <button className="gen-retour" type="button" aria-label="Retour dans la cour" onClick={fermer}>
          ‹ Cour
        </button>
        {visite === 0 ? (
          <Livre offres={classement} />
        ) : visite > 0 ? (
          <Affiche offre={choix[visite - 1]} />
        ) : null}
      </dialog>
    </main>
  );
}
