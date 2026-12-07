import { lazy, Suspense, useEffect, useMemo, useState, type RefObject } from 'react';
import type { OffreAnalysee } from '../../../shared/types';
import { analyserSousRouteAtelier } from '../../../shared/renaissance/brief-offre';
import { BriefDock } from '../renaissance/BriefDock';
import { CATEGORIES, CONTENU_DEFAUT, lecteurDepuisLien, lienSur, type CatId } from './api';
import { Ed, useStudio } from './Studio';
import { FeuxDeFee, Polaroid, Sceau, Visionneuse } from './Decors';

const TableLumineuse = lazy(() => import('./TableLumineuse'));
const PoseCle = lazy(() => import('./PoseCle'));
const SablierNexus = lazy(() => import('../renaissance/SablierNexus').then(m => ({ default: m.SablierNexus })));

// La table lumineuse apparaît dès qu'elle est prête (mettre TABLE_PRETE à true).
const TABLE_PRETE = true;
const ONGLETS = ([
  ['', 'Le mur'],
  ['table', 'Table lumineuse'],
  ['pose-cle', 'Pose clé (jeu)'],
  ['commissions', 'Commissions'],
  ['apropos', 'À propos'],
] as const).filter(([id]) => id !== 'table' || TABLE_PRETE);

function Showreel({ url }: { url: string }) {
  const [actif, setActif] = useState(false);
  const lecteur = lecteurDepuisLien(url);
  if (!lecteur) {
    return <a className="showreel showreel-lien" href={lienSur(url)} target="_blank" rel="noopener noreferrer"><span className="showreel-play">▶</span><span><strong>Voir le showreel</strong><small>S’ouvre dans un nouvel onglet</small></span></a>;
  }
  return (
    <figure className="showreel">
      {actif
        ? <iframe src={lecteur.src} title="Showreel de Kami" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : <button type="button" className="showreel-bouton" onClick={() => setActif(true)}><span className="showreel-play">▶</span><span><strong>Showreel</strong><small>Lancer la vidéo ({lecteur.fournisseur === 'vimeo' ? 'Vimeo' : 'YouTube'})</small></span></button>}
    </figure>
  );
}

function Mur() {
  const { contenu, admin } = useStudio();
  const publics = useMemo(() => contenu.mur.filter(m => m.public), [contenu.mur]);
  const [filtre, setFiltre] = useState<CatId | 'tout'>('tout');
  const [ouvert, setOuvert] = useState<number | null>(null);
  const presentes = CATEGORIES.filter(c => publics.some(m => m.cat === c.id));
  const visibles = filtre === 'tout' ? publics : publics.filter(m => m.cat === filtre);
  const reel = lienSur(contenu.site.liens.reel);
  return (
    <section aria-label="Le mur d’œuvres">
      {reel && <Showreel url={reel} />}
      {publics.length > 0 && (
        <div className="atelier-filtres" role="group" aria-label="Filtrer par univers">
          <button type="button" className={filtre === 'tout' ? 'is-active' : ''} aria-pressed={filtre === 'tout'} onClick={() => setFiltre('tout')}>Tout <b>{publics.length}</b></button>
          {presentes.map(c => (
            <button key={c.id} type="button" className={filtre === c.id ? 'is-active' : ''} aria-pressed={filtre === c.id} onClick={() => setFiltre(c.id)}>
              <span aria-hidden="true">{c.signe}</span> {c.nom} <b>{publics.filter(m => m.cat === c.id).length}</b>
            </button>
          ))}
        </div>
      )}
      {visibles.length > 0 ? (
        <div className="mur">
          {visibles.map((m, i) => <Polaroid key={m.id} item={m} onOuvrir={() => setOuvert(i)} />)}
        </div>
      ) : (
        <div className="mur-vide">
          <Sceau className="mur-vide-sceau" />
          <h2><Ed k="atelier.vide.titre" def="Les premières pièces arrivent" /></h2>
          <p><Ed k="atelier.vide.texte" def="Dessins, cosplays, essais d’animation : ce mur se remplit au rythme de Kami." as="span" /></p>
          {admin && <a className="btn primary" href="#chambre">Épingler ma première œuvre</a>}
        </div>
      )}
      {ouvert !== null && <Visionneuse items={visibles} index={ouvert} onFermer={() => setOuvert(null)} onChanger={setOuvert} />}
    </section>
  );
}

function Commissions() {
  const { contenu } = useStudio();
  const c = contenu.commissions;
  const insta = lienSur(contenu.site.liens.instagram);
  const mail = contenu.site.liens.email;
  return (
    <section className="commissions" aria-label="Commissions">
      <div className={`commissions-etat ${c.ouvert ? 'est-ouvert' : 'est-ferme'}`}>
        <span className="commissions-voyant" aria-hidden="true" />
        <div>
          <strong>{c.ouvert ? 'Commissions ouvertes' : 'Commissions fermées pour le moment'}</strong>
          {c.places && <small>{c.places}</small>}
        </div>
      </div>
      {c.intro && <p className="commissions-intro">{c.intro}</p>}
      {c.tarifs.length > 0 && (
        <ul className="tarifs">
          {c.tarifs.map(t => (
            <li key={t.id}><div><h3>{t.titre}</h3>{t.note && <p>{t.note}</p>}</div><strong>{t.prix}</strong></li>
          ))}
        </ul>
      )}
      {c.conditions && <div className="panel commissions-conditions"><h3>Avant de commander</h3><p>{c.conditions}</p></div>}
      {!c.intro && c.tarifs.length === 0 && !c.conditions && (
        <p className="muted">Les tarifs seront affichés ici dès que Kami les aura posés.</p>
      )}
      <div className="commissions-actions">
        {insta && <a className="btn primary" href={insta} target="_blank" rel="noopener noreferrer">Écrire sur Instagram</a>}
        {mail && <a className="btn" href={`mailto:${mail}`}>{mail}</a>}
      </div>
    </section>
  );
}

function Apropos() {
  const { contenu } = useStudio();
  const s = contenu.site;
  return (
    <section className="apropos" aria-label="À propos">
      <div className="panel">
        <h2><Ed k="atelier.apropos.titre" def="À propos" /></h2>
        {s.bio
          ? s.bio.split(/\n{2,}/).map((p, i) => <p key={i} className="apropos-texte">{p}</p>)
          : <p className="muted"><Ed k="atelier.apropos.vide" def="Kami n’a pas encore écrit sa présentation." /></p>}
        {s.dispo && <p className="apropos-dispo"><span aria-hidden="true">✦</span> {s.dispo}</p>}
      </div>
      <div className="panel apropos-cv">
        <h2>Parcours</h2>
        <p>Ses productions, ses logiciels et ses spécialités sont réunis dans le profil.</p>
        <a className="btn" href="#profil">Voir le profil & le générique</a>
      </div>
    </section>
  );
}

const STOCKAGE_ATELIER_EPURE = 'kami-atelier-epure-v1';

export function Atelier({
  sous,
  headingRef,
  offresConnues = [],
  catalogueCharge = true,
  surfaceActive = true,
  retourOffresHref = '#offres',
  retourOffresLibelle = 'Offres',
  onEtatTable,
}: {
  sous: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  offresConnues?: readonly OffreAnalysee[];
  catalogueCharge?: boolean;
  surfaceActive?: boolean;
  retourOffresHref?: string;
  retourOffresLibelle?: string;
  onEtatTable?: (etat: { imageIndex: number; totalImages: number; modifie: boolean; titre: string }) => void;
}) {
  const { contenu, indisponible, charge } = useStudio();
  const s = contenu.site;
  const liens = [
    s.liens.instagram && { href: lienSur(s.liens.instagram), nom: 'Instagram', signe: '◎' },
    s.liens.portfolio && { href: lienSur(s.liens.portfolio), nom: 'Portfolio', signe: '❖' },
    s.liens.linkedin && { href: lienSur(s.liens.linkedin), nom: 'LinkedIn', signe: 'in' },
    s.liens.email && { href: `mailto:${s.liens.email}`, nom: 'Écrire', signe: '✉' },
  ].filter(Boolean) as { href: string; nom: string; signe: string }[];
  // L'ancienne adresse du jeu (#atelier/pantin) mène à Pose clé, qui l'a remplacé.
  const { onglet, sessionId, offreId } = analyserSousRouteAtelier(sous);
  const demande = onglet === 'pantin' ? 'pose-cle' : onglet;
  const actif = ONGLETS.some(([id]) => id === demande) ? demande : '';

  // Maintenir la Table lumineuse montée dès sa première ouverture (zéro perte de trait ou d'Annuler).
  const [tableMontee, setTableMontee] = useState(actif === 'table');
  useEffect(() => {
    if (actif === 'table') setTableMontee(true);
  }, [actif]);

  // Personnalisation réversible de l'Atelier (« Alléger l'atelier » avec aperçu avant application).
  const [epureApplique, setEpureApplique] = useState(() => {
    try {
      return localStorage.getItem(STOCKAGE_ATELIER_EPURE) === '1';
    } catch {
      return false;
    }
  });
  const [apercuEpure, setApercuEpure] = useState<boolean | null>(null);
  const [sablierOuvert, setSablierOuvert] = useState(false);
  const estEpure = apercuEpure !== null ? apercuEpure : epureApplique;

  const appliquerEpure = () => {
    const cible = apercuEpure ?? !epureApplique;
    setEpureApplique(cible);
    setApercuEpure(null);
    try {
      if (cible) localStorage.setItem(STOCKAGE_ATELIER_EPURE, '1');
      else localStorage.removeItem(STOCKAGE_ATELIER_EPURE);
    } catch {
      /* stockage indisponible : appliqué en mémoire */
    }
  };

  return (
    <div className={`atelier${estEpure ? ' est-epure' : ''}`}>
      <header className="atelier-hero">
        <FeuxDeFee />
        <div className="atelier-id">
          <p className="atelier-kicker"><Ed k="atelier.kicker" def="L’atelier de" /></p>
          <h1 tabIndex={-1} ref={headingRef}><Ed k="site.nom" def={CONTENU_DEFAUT.site.nom} /></h1>
          <p className="atelier-accroche"><Ed k="site.accroche" def={CONTENU_DEFAUT.site.accroche} /></p>
          {liens.length > 0 && (
            <div className="atelier-liens">
              {liens.map(l => <a key={l.nom} href={l.href} target={l.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer"><span aria-hidden="true">{l.signe}</span>{l.nom}</a>)}
            </div>
          )}
        </div>
        <Sceau className="atelier-sceau" />
      </header>
      <div className="atelier-barre-nav">
        <nav className="atelier-onglets" aria-label="Sections de l’atelier">
          {ONGLETS.map(([id, nom]) => (
            <a key={id} href={id ? `#atelier/${id}` : '#atelier'} aria-current={actif === id ? 'page' : undefined}>
              {nom}
              {id === 'commissions' && contenu.commissions.ouvert && <i className="atelier-pastille" title="Ouvertes" />}
            </a>
          ))}
        </nav>
        <div className="atelier-actions-rapides">
          <a className="atelier-btn-retour-offres" href={retourOffresHref}>
            ← {retourOffresLibelle}
          </a>
          {(actif === 'table' || actif === 'pose-cle') && (
            <>
              <button
                type="button"
                className={`atelier-btn-alleger${sablierOuvert ? ' est-actif' : ''}`}
                aria-pressed={sablierOuvert}
                onClick={() => setSablierOuvert(v => !v)}
              >
                ⏳ Sablier 3D
              </button>
              <button
                type="button"
                className="atelier-btn-alleger"
                aria-pressed={estEpure}
                onClick={() => setApercuEpure(estEpure ? false : true)}
              >
                {estEpure ? 'Afficher l’en-tête' : 'Alléger l’atelier'}
              </button>
            </>
          )}
        </div>
      </div>
      {sablierOuvert && (actif === 'table' || actif === 'pose-cle') && (
        <div className="atelier-sablier-tiroir">
          <Suspense fallback={<p className="muted">Allumage du sablier ASCII…</p>}>
            <SablierNexus initialMinutes={25} />
          </Suspense>
        </div>
      )}
      {apercuEpure !== null && (
        <div className="atelier-apercu-bandeau" role="status" aria-live="polite">
          <span>
            {apercuEpure
              ? 'Aperçu vue épurée : l’en-tête est replié sans toucher à ton dessin.'
              : 'Aperçu vue complète : l’en-tête de l’atelier revient au-dessus de la feuille.'}
          </span>
          <div className="atelier-apercu-actions">
            <button type="button" className="revoir-si-btn revoir-si-btn-primaire" onClick={appliquerEpure}>
              Appliquer
            </button>
            <button type="button" className="revoir-si-btn" onClick={() => setApercuEpure(null)}>
              Annuler l’aperçu
            </button>
          </div>
        </div>
      )}
      {indisponible && charge && <p className="notice-inline">Le mur de Kami n’est pas joignable depuis ici pour l’instant.</p>}
      {actif === '' && <Mur />}
      {actif === 'table' && (
        <BriefDock
          outil="table"
          sessionIdParam={sessionId}
          offreIdParam={offreId}
          offresConnues={offresConnues}
          catalogueCharge={catalogueCharge}
        />
      )}
      {tableMontee && (
        <div
          className="surface-atelier-vivante"
          hidden={actif !== 'table'}
          inert={actif !== 'table' ? true : undefined}
        >
          <Suspense fallback={<p className="muted atelier-chargement">Allumage de la table lumineuse…</p>}>
            <TableLumineuse actif={surfaceActive && actif === 'table'} onEtatTable={onEtatTable} />
          </Suspense>
        </div>
      )}
      {actif === 'pose-cle' && (
        <>
          <BriefDock
            outil="pose-cle"
            sessionIdParam={sessionId}
            offreIdParam={offreId}
            offresConnues={offresConnues}
            catalogueCharge={catalogueCharge}
          />
          <Suspense fallback={<p className="muted atelier-chargement">Le pantin se met en place…</p>}>
            <PoseCle />
          </Suspense>
        </>
      )}
      {actif === 'commissions' && <Commissions />}
      {actif === 'apropos' && <Apropos />}
    </div>
  );
}
