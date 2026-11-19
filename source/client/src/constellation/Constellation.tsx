/**
 * Kami Studio — la table lumineuse.
 *
 * La salle de travail des annonces, pensée comme l'atelier d'une animatrice : un disque lumineux où l'on pose
 * les meilleures feuilles (on le fait tourner pour passer de l'une à l'autre), la pile de toutes les feuilles
 * en panneaux de layout, des calques façon Harmony pour les spécialités, et pour chaque annonce sa feuille
 * d'exposition (le score expliqué critère par critère) et de quoi préparer sa candidature à la main.
 *
 * Kami n'envoie jamais rien : les statuts restent dans le navigateur (les mêmes que sur le site).
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ClavierReact, type PointerEvent as PointeurReact } from 'react';
import { CosmosCanvas } from '../components/CosmosCanvas';
import { NexusCanvas } from '../components/NexusCanvas';
import {
  LIBELLE_CONTRAT, LIBELLE_SPECIALITE, LIBELLE_STATUT, LIBELLE_TELETRAVAIL, SPECIALITES,
  type OffreAnalysee, type Specialite, type Statut,
} from '../../../shared/types';
import { casseTitre, typo } from '../../../shared/texte-fr';
import { SEUIL, chargerFluxOffres } from './donnees';
import { avecStatut, ecrireEtat, etatVide, lireEtat, type EtatLocal } from '../state';
import { playFreezeShockwaveSound, playNexusActivationSound } from '../utils/sound';
import { appliquerFusion, appliquerTeinte, ecouterNexus, ecouterTeinteVisiteur, ecrireNexus, ecrireTeinteVisiteur, lireFusion, lireNexus, lireTeinteVisiteur, teinteMemorisee, type TeinteNexus } from '../nexus';
import { BoutonTeinte } from '../components/BoutonTeinte';

type Calque = Specialite | 'hors';
const CALQUES: Calque[] = [...SPECIALITES, 'hors'];
const NOM_CALQUE: Record<Calque, string> = { ...LIBELLE_SPECIALITE, hors: 'Autres postes' };
const calqueDe = (o: OffreAnalysee): Calque => o.analyse.specialitePrincipale ?? 'hors';
const propre = (s: string) => s.replace(/^\[EXEMPLE\]\s*/i, '').replace(/\s*\(fictif\)/gi, '').trim();
const titreDe = (o: OffreAnalysee) => casseTitre(propre(o.titre));
const lieuDe = (o: OffreAnalysee) => [o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ') || (o.teletravail === 'total' ? 'À distance' : 'Lieu non précisé');
const DEUX_JOURS = 2 * 24 * 3600 * 1000;
const estNouvelle = (o: OffreAnalysee) => Date.now() - Date.parse(o.dateCollecte) < DEUX_JOURS;
const dateCourte = (s: string | null) => (s ? new Date(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '');
const MAX_DISQUE = 12;

// ─── Le score : grand chiffre, 24 images, cercle rouge des poses clés ─────────
function Score({ offre, grand = false }: { offre: OffreAnalysee; grand?: boolean }) {
  const a = offre.analyse;
  const cle = a.score >= SEUIL;
  return (
    <div className={`score${cle ? ' est-cle' : ''}${grand ? ' est-grand' : ''}`}>
      <p className="score-valeur" aria-label={`Score ${a.score} %${cle ? ', pose clé' : ''}`}>
        <span aria-hidden="true">{a.score}<small>{' %'}</small></span>
        {cle ? (
          <svg className="cercle-rouge" viewBox="0 0 120 76" aria-hidden="true">
            <path d="M18 44C10 22 44 7 72 9c27 2 42 17 37 36-5 20-42 28-70 22C19 62 9 50 15 37" />
          </svg>
        ) : null}
      </p>
      <span className="images" title={`${a.framesSur24} images sur 24`} aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => <i key={i} className={i < a.framesSur24 ? 'pleine' : ''} />)}
      </span>
    </div>
  );
}

/** Repères de cadrage aux quatre coins, au crayon bleu. */
const Reperes = () => <span className="reperes" aria-hidden="true"><i /><i /><i /><i /></span>;
/** Trous de la barre à tenons (perforations de la feuille d'animation). */
const Perforations = () => <span className="perfs" aria-hidden="true"><i /><b /><i /></span>;

function Oeil({ ouvert }: { ouvert: boolean }) {
  return (
    <svg className="oeil" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      {ouvert ? <circle cx="12" cy="12" r="3" /> : <path d="M4 20 20 4" />}
    </svg>
  );
}

// ─── Une feuille : le panneau de layout d'une annonce ────────────────────────
interface FeuilleProps {
  offre: OffreAnalysee;
  statut: Statut;
  onFiche: (onglet: 'exposition' | 'preparer') => void;
  onStatut?: (s: Statut) => void;
  surDisque?: boolean;
}
function Feuille({ offre: o, statut, onFiche, onStatut, surDisque = false }: FeuilleProps) {
  const a = o.analyse;
  const calque = calqueDe(o);
  const fort = a.pointsForts[0];
  const manque = a.manques[0];
  return (
    <article className={`feuille calque-${calque}${a.score >= SEUIL ? ' est-cle' : ''}${surDisque ? ' sur-disque' : ''}`}>
      <Reperes />
      <Perforations />
      <header className="feuille-tete">
        <p className="feuille-calque"><i aria-hidden="true" />{NOM_CALQUE[calque]}{estNouvelle(o) ? <span className="neuve">Nouvelle</span> : null}</p>
        <h3>{propre(o.entreprise)}</h3>
        <p className="poste">{titreDe(o)}</p>
      </header>
      <Score offre={o} grand={surDisque} />
      <ul className="faits" aria-label="Lieu et contrat">
        <li>{lieuDe(o)}</li>
        {o.contrat !== 'Inconnu' ? <li>{LIBELLE_CONTRAT[o.contrat]}</li> : null}
        {o.teletravail !== 'inconnu' ? <li>{LIBELLE_TELETRAVAIL[o.teletravail]}</li> : null}
      </ul>
      {!surDisque && fort ? <p className="fort"><span aria-hidden="true">✓</span> {fort}</p> : null}
      {!surDisque && manque ? <p className="note-bleue">{manque.message}</p> : null}
      <div className="feuille-actions">
        <button type="button" className="bouton-papier" onClick={() => onFiche('exposition')}>Feuille d’exposition</button>
        {o.origine !== 'exemple' ? <a className="bouton-papier est-lien" href={o.urlOrigine} target="_blank" rel="noopener noreferrer">Voir l’annonce<span className="sr-only"> (nouvel onglet)</span></a> : null}
      </div>
      {onStatut ? (
        <label className="statut">
          <span>Suivi</span>
          <select value={statut} onChange={e => onStatut(e.target.value as Statut)}>
            {Object.entries(LIBELLE_STATUT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      ) : null}
    </article>
  );
}

// ─── La table lumineuse : le disque qu'on fait tourner ───────────────────────
function TableLumineuse({ feuilles, statuts, onFiche }: { feuilles: OffreAnalysee[]; statuts: Record<string, Statut>; onFiche: (o: OffreAnalysee, onglet: 'exposition' | 'preparer') => void }) {
  const [i, setI] = useState(0);
  const [pas, setPas] = useState(0);
  const depart = useRef<{ x: number; y: number } | null>(null);
  const n = feuilles.length;
  useEffect(() => { setI(0); }, [feuilles]);
  const aller = (d: number) => { if (n < 2) return; setI(k => (k + d + n) % n); setPas(p => p + d); };
  const o = feuilles[Math.min(i, n - 1)];
  const clavier = (e: ClavierReact<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); aller(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); aller(-1); }
  };
  const bas = (e: PointeurReact<HTMLDivElement>) => { depart.current = { x: e.clientX, y: e.clientY }; };
  const haut = (e: PointeurReact<HTMLDivElement>) => {
    const d = depart.current; depart.current = null;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) aller(dx < 0 ? 1 : -1);
  };
  if (!o) {
    return (
      <div className="disque est-vide">
        <div className="disque-graduations" aria-hidden="true" />
        <p className="disque-vide">Aucune feuille sur la table pour ces calques.</p>
      </div>
    );
  }
  return (
    <>
      <div className="disque" style={{ '--tour': `${pas * -15}deg` } as CSSProperties} tabIndex={0} role="group"
        aria-roledescription="disque lumineux" aria-label={`Feuille ${i + 1} sur ${n} : ${propre(o.entreprise)}. Flèches gauche et droite pour tourner le disque.`}
        onKeyDown={clavier} onPointerDown={bas} onPointerUp={haut} onPointerCancel={() => { depart.current = null; }}>
        <div className="disque-graduations" aria-hidden="true" />
        <div className="disque-lumiere" aria-hidden="true" />
        <div className="barre-tenons" aria-hidden="true"><i /><b /><i /></div>
        <div className="disque-feuille" key={o.id}>
          <Feuille offre={o} statut={statuts[o.id] ?? 'nouvelle'} onFiche={onglet => onFiche(o, onglet)} surDisque />
        </div>
      </div>
      <div className="disque-commandes">
        <button type="button" className="rond" onClick={() => aller(-1)} disabled={n < 2} aria-label="Feuille précédente">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
        </button>
        <p aria-live="polite"><strong>{i + 1}</strong> sur {n}</p>
        <button type="button" className="rond" onClick={() => aller(1)} disabled={n < 2} aria-label="Feuille suivante">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg>
        </button>
      </div>
    </>
  );
}

// ─── La fiche : feuille d'exposition et préparation à la main ────────────────
function Fiche({ offre: o, onglet, setOnglet, statut, onStatut, onFermer, copier }: {
  offre: OffreAnalysee; onglet: 'exposition' | 'preparer'; setOnglet: (o: 'exposition' | 'preparer') => void;
  statut: Statut; onStatut: (s: Statut) => void; onFermer: () => void; copier: (t: string) => void;
}) {
  const boite = useRef<HTMLDivElement>(null);
  // La fermeture la plus récente, sans relancer l'effet (le focus ne doit pas sauter à chaque rendu).
  const fermer = useRef(onFermer);
  fermer.current = onFermer;
  useEffect(() => {
    const retour = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    boite.current?.querySelector<HTMLElement>('.fiche-fermer')?.focus();
    const clavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); fermer.current(); return; }
      if (e.key !== 'Tab' || !boite.current) return;
      const cibles = [...boite.current.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],select,input,[tabindex="0"]')];
      const premier = cibles[0], dernier = cibles[cibles.length - 1];
      if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier?.focus(); }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier?.focus(); }
    };
    document.addEventListener('keydown', clavier);
    const defilement = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', clavier); document.body.style.overflow = defilement; retour?.focus(); };
  }, []);
  const a = o.analyse;
  const calque = calqueDe(o);
  const specialite = a.specialitePrincipale ? LIBELLE_SPECIALITE[a.specialitePrincipale].toLowerCase().replace('2d', '2D') : null;
  return (
    <div className="voile" onClick={e => { if (e.target === e.currentTarget) onFermer(); }}>
      <div ref={boite} className={`fiche calque-${calque}`} role="dialog" aria-modal="true" aria-labelledby="fiche-titre">
        <Reperes />
        <header className="fiche-tete">
          <div>
            <p className="feuille-calque"><i aria-hidden="true" />{NOM_CALQUE[calque]}</p>
            <h2 id="fiche-titre">{propre(o.entreprise)}</h2>
            <p className="poste">{titreDe(o)}</p>
          </div>
          <button type="button" className="fiche-fermer rond" onClick={onFermer} aria-label="Fermer la fiche">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </header>
        <div className="fiche-resume">
          <Score offre={o} grand />
          <dl>
            <div><dt>Lieu</dt><dd>{lieuDe(o)}</dd></div>
            <div><dt>Contrat</dt><dd>{LIBELLE_CONTRAT[o.contrat]}</dd></div>
            <div><dt>Télétravail</dt><dd>{LIBELLE_TELETRAVAIL[o.teletravail]}</dd></div>
            <div><dt>Collectée</dt><dd>{dateCourte(o.dateCollecte)}</dd></div>
          </dl>
        </div>
        <div className="onglets" role="tablist" aria-label="Fiche de l’annonce">
          <button type="button" role="tab" aria-selected={onglet === 'exposition'} onClick={() => setOnglet('exposition')}>Feuille d’exposition</button>
          <button type="button" role="tab" aria-selected={onglet === 'preparer'} onClick={() => setOnglet('preparer')}>Préparer ma candidature</button>
        </div>
        {onglet === 'exposition' ? (
          <section className="exposition" aria-label="Le score, critère par critère">
            <p className="exposition-intro">Chaque ligne compare ce que l’annonce demande à ce que le CV indique.</p>
            <ol>
              {a.criteres.map(c => (
                <li key={c.cle}>
                  <div className="exposition-ligne">
                    <h3>{c.nom}</h3>
                    <strong>{c.points}<span> / {c.max}</span></strong>
                    <span className="cases" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} className={k < Math.round((c.points / Math.max(c.max, 1)) * 12) ? 'pleine' : ''} />)}</span>
                  </div>
                  <dl>
                    <div><dt>L’annonce demande</dt><dd>{c.demande}</dd></div>
                    <div><dt>Le CV indique</dt><dd>{c.possede}</dd></div>
                  </dl>
                </li>
              ))}
            </ol>
            {a.manques.length ? (
              <aside className="marge" aria-label="Corrections dans la marge">
                <h3>Dans la marge</h3>
                <ul>{a.manques.slice(0, 6).map((m, k) => <li key={k}>{m.message}</li>)}</ul>
              </aside>
            ) : null}
            {a.plafond ? <p className="plafond">{a.plafond}</p> : null}
          </section>
        ) : (
          <section className="preparer" aria-label="Préparer ma candidature">
            <p className="preparer-intro">{typo('Kami n’envoie rien : tu postules toi-même, depuis ta messagerie ou le formulaire du studio.')}</p>
            <ol className="liste-preparer">
              <li>Relire l’annonce d’origine{o.origine !== 'exemple' ? <>{'\u202f: '}<a href={o.urlOrigine} target="_blank" rel="noopener noreferrer">ouvrir l’annonce<span className="sr-only"> (nouvel onglet)</span></a></> : null}.</li>
              {a.pointsForts.length ? <li>{typo(`Mettre en avant ce que le CV atteste : ${a.pointsForts.slice(0, 4).join(', ')}.`)}</li> : null}
              {a.manques.slice(0, 3).map((m, k) => (
                <li key={k}>{typo(m.categorie === 'competence' || m.categorie === 'logiciel'
                  ? `L’annonce demande « ${m.terme} », absent du CV : n’en parle que si tu le pratiques vraiment.`
                  : `À vérifier : ${m.message}`)}</li>
              ))}
              {specialite ? <li>{typo(`Bande démo : commencer par tes plans de ${specialite}.`)}</li> : null}
            </ol>
            <h3>Coordonnées publiées dans l’annonce</h3>
            {o.contacts.length ? (
              <ul className="contacts">
                {o.contacts.map((c, k) => (
                  <li key={k}>
                    <span>{c.type === 'email' ? 'E-mail' : c.type === 'telephone' ? 'Téléphone' : c.type === 'nom' ? 'Nom' : 'Lien'}<strong>{c.valeur}</strong></span>
                    {c.type === 'lien_candidature'
                      ? <a className="bouton-papier est-lien" href={c.valeur} target="_blank" rel="noopener noreferrer">Ouvrir le lien</a>
                      : <button type="button" className="bouton-papier" onClick={() => copier(c.valeur)}>Copier<span className="sr-only"> {c.valeur}</span></button>}
                  </li>
                ))}
              </ul>
            ) : <p className="muet">{o.contactsNote || 'Aucune coordonnée publiée : passe par le lien de l’annonce.'}</p>}
          </section>
        )}
        <footer className="fiche-suivi">
          <button type="button" className={`bouton-cle${statut === 'postule' ? ' est-fait' : ''}`} aria-pressed={statut === 'postule'} onClick={() => onStatut(statut === 'postule' ? 'a_regarder' : 'postule')}>
            {statut === 'postule' ? 'Postulé à la main' : 'Marquer comme postulé'}
          </button>
          <label className="statut">
            <span>Suivi</span>
            <select value={statut} onChange={e => onStatut(e.target.value as Statut)}>
              {Object.entries(LIBELLE_STATUT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </footer>
      </div>
    </div>
  );
}

/** La liste filtrée, à ouvrir dans un tableur (séparateur « ; », accents conservés). */
function telechargerListe(offres: OffreAnalysee[], statuts: Record<string, Statut>) {
  const cellule = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lignes = [
    ['Studio', 'Poste', 'Lieu', 'Contrat', 'Télétravail', 'Score (%)', 'Pose clé', 'Suivi', 'Collectée le', 'Lien'],
    ...offres.map(o => [propre(o.entreprise), titreDe(o), lieuDe(o), LIBELLE_CONTRAT[o.contrat], LIBELLE_TELETRAVAIL[o.teletravail], o.analyse.score,
      o.analyse.score >= SEUIL ? 'oui' : 'non', LIBELLE_STATUT[statuts[o.id] ?? 'nouvelle'], o.dateCollecte.slice(0, 10), o.urlOrigine]),
  ].map(l => l.map(cellule).join(';')).join('\r\n');
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob(['﻿', lignes], { type: 'text/csv;charset=utf-8' }));
  lien.download = `kami-annonces-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(lien);
  lien.click();
  lien.remove();
  window.setTimeout(() => URL.revokeObjectURL(lien.href), 4000);
}

// ─── La salle ────────────────────────────────────────────────────────────────
export default function Constellation() {
  const [offres, setOffres] = useState<OffreAnalysee[]>([]);
  const [charge, setCharge] = useState(false);
  const [lecture] = useState(() => { try { return lireEtat(localStorage); } catch { return { etat: etatVide(), erreur: 'Stockage inaccessible.' }; } });
  const [local, setLocal] = useState<EtatLocal>(lecture.etat);
  const [calques, setCalques] = useState<Record<Calque, boolean>>({ cut_out_2d: true, layout_posing: true, video_mapping: true, hors: true });
  const [vue, setVue] = useState<'toutes' | 'cles' | 'selection'>('toutes');
  const [recherche, setRecherche] = useState('');
  const [tri, setTri] = useState<'score' | 'recent'>('score');
  const [fiche, setFiche] = useState<{ id: string; onglet: 'exposition' | 'preparer' } | null>(null);
  const [annonce, setAnnonce] = useState('');
  const [ice, setIce] = useState(false);
  const [gel, setGel] = useState(false);
  const [nexus, setNexus] = useState(lireNexus);

  useEffect(() => {
    let actif = true;
    void chargerFluxOffres().then(r => { if (actif) { setOffres(r.offres); setCharge(true); } });
    return () => { actif = false; };
  }, []);
  // Glace et Nexus : les mêmes modes que sur le site, partagés entre les pages et les onglets.
  useEffect(() => {
    document.documentElement.dataset.ice = ice ? 'true' : 'false';
    try { localStorage.setItem('kami-ice-v1', ice ? 'true' : 'false'); } catch { /* en mémoire */ }
  }, [ice]);
  useEffect(() => {
    appliquerFusion(lireFusion());
    return ecouterNexus(() => { setNexus(lireNexus()); appliquerFusion(lireFusion()); });
  }, []);
  useEffect(() => { document.documentElement.dataset.nexus = nexus ? 'true' : 'false'; }, [nexus]);
  // La teinte du Nexus : le choix du visiteur (bouton-pastille), sinon le réglage du site connu sur cet appareil (rouge par défaut).
  const [teinte, setTeinte] = useState<TeinteNexus>(() => lireTeinteVisiteur() ?? teinteMemorisee());
  useEffect(() => { appliquerTeinte(teinte); }, [teinte]);
  useEffect(() => ecouterTeinteVisiteur(t => setTeinte(t ?? teinteMemorisee())), []);
  useEffect(() => { if (!annonce) return; const t = window.setTimeout(() => setAnnonce(''), 5000); return () => window.clearTimeout(t); }, [annonce]);

  const basculerGlace = () => {
    const suivant = !ice;
    playFreezeShockwaveSound(suivant);
    if (suivant) { setNexus(false); ecrireNexus(false); setGel(true); window.setTimeout(() => setGel(false), 1900); } else setGel(false);
    setIce(suivant);
  };
  const basculerNexus = () => {
    const suivant = !nexus;
    playNexusActivationSound(suivant);
    if (suivant) setIce(false);
    setNexus(suivant);
    ecrireNexus(suivant);
  };
  const changerStatut = (id: string, s: Statut) => {
    if (lecture.erreur) { setAnnonce('Suivi bloqué : les données de ce navigateur sont illisibles, rien n’a été remplacé.'); return; }
    const e = avecStatut(local, id, s);
    try { ecrireEtat(localStorage, e); setLocal(e); setAnnonce(`Suivi : ${LIBELLE_STATUT[s]}. Enregistré dans ce navigateur, aucune candidature envoyée.`); }
    catch { setAnnonce('Enregistrement impossible : stockage bloqué ou plein.'); }
  };
  const copier = async (t: string) => {
    try { await navigator.clipboard.writeText(t); setAnnonce('Coordonnée copiée.'); }
    catch { setAnnonce('Copie indisponible : sélectionne le texte pour le copier.'); }
  };

  const parCalque = useMemo(() => Object.fromEntries(CALQUES.map(c => [c, offres.filter(o => calqueDe(o) === c).length])) as Record<Calque, number>, [offres]);
  const cles = offres.filter(o => o.analyse.score >= SEUIL).length;
  const selection = offres.filter(o => local.statuts[o.id] === 'a_regarder').length;
  const nouvelles = offres.filter(estNouvelle).length;
  const filtrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    const l = offres.filter(o => {
      if (!calques[calqueDe(o)]) return false;
      if (vue === 'cles' && o.analyse.score < SEUIL) return false;
      if (vue === 'selection' && local.statuts[o.id] !== 'a_regarder') return false;
      if (q && !`${o.titre} ${o.entreprise} ${o.lieu.ville ?? ''} ${o.lieu.pays ?? ''} ${o.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return tri === 'recent' ? l.slice().sort((a, b) => b.dateCollecte.localeCompare(a.dateCollecte)) : l.slice().sort((a, b) => b.analyse.score - a.analyse.score);
  }, [offres, calques, vue, recherche, tri, local.statuts]);
  const surLaTable = useMemo(() => filtrees.slice(0, MAX_DISQUE), [filtrees]);
  const ouverte = fiche ? offres.find(o => o.id === fiche.id) : undefined;
  const derniere = offres.reduce<string | null>((m, o) => (!m || o.dateCollecte > m ? o.dateCollecte : m), null);
  const toutAfficher = () => { setCalques({ cut_out_2d: true, layout_posing: true, video_mapping: true, hors: true }); setVue('toutes'); setRecherche(''); };

  return (
    <>
      <CosmosCanvas dark ice={ice} />
      <NexusCanvas active={nexus} etiquettes={offres.slice(0, 6).map(o => propre(o.entreprise))} />
      <div className={`kaguya-frost-overlay ${ice ? 'is-frozen' : ''} ${gel ? 'is-freezing' : ''}`} aria-hidden="true">
        <div className="frost-shockwave-ring" />
        <div className="frost-icicles-top" />
      </div>
      <a className="evitement" href="#salle">Aller aux annonces</a>
      <header className="entete">
        <a className="sceau" href="./" aria-label="Kami, retour au site"><span aria-hidden="true">K</span></a>
        <p className="entete-titre"><strong>Kami Studio</strong><span>Veille emploi de Joanna Albert</span></p>
        <div className="entete-modes" role="group" aria-label="Modes du site">
          <button type="button" className="mode est-glace" aria-pressed={ice} onClick={basculerGlace}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" /></svg>Glace
          </button>
          <button type="button" className="mode est-nexus" aria-pressed={nexus} onClick={basculerNexus}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 20.2 7.2v9.6L12 21.5l-8.2-4.7V7.2Z" /><circle cx="12" cy="12" r="2.6" /></svg>Nexus
          </button>
          <BoutonTeinte teinte={teinte} onTeinte={ecrireTeinteVisiteur} variante="studio" />
          <a className="mode est-retour" href="./">Retour au site</a>
        </div>
      </header>

      <main id="salle" className="salle">
        <section className="table" aria-labelledby="titre-table">
          <h1 id="titre-table">La table lumineuse</h1>
          <p className="resume">
            {!charge ? 'Les feuilles arrivent…' : offres.length === 0 ? 'Aucune annonce vérifiée pour le moment : la veille repasse plusieurs fois par jour.'
              : <>{offres.length}{' '}annonce{offres.length > 1 ? 's' : ''} vérifiée{offres.length > 1 ? 's' : ''}, dont {cles}{' '}pose{cles > 1 ? 's' : ''} clé{cles > 1 ? 's' : ''}{nouvelles ? <> et {nouvelles}{' '}nouvelle{nouvelles > 1 ? 's' : ''}</> : null}.</>}
          </p>
          <TableLumineuse feuilles={surLaTable} statuts={local.statuts} onFiche={(o, onglet) => setFiche({ id: o.id, onglet })} />
          {surLaTable.length > 0 ? <p className="table-legende">Sur le disque : les {surLaTable.length} meilleures feuilles de la sélection{tri === 'recent' ? ', des plus récentes aux plus anciennes' : ''}.</p> : null}
        </section>

        <section className="pile" aria-labelledby="titre-pile">
          <div className="pile-outils">
            <h2 id="titre-pile">La pile <span>{filtrees.length}{' '}feuille{filtrees.length > 1 ? 's' : ''}</span></h2>
            <div className="calques" role="group" aria-label="Calques des spécialités">
              {CALQUES.map(c => (
                <button key={c} type="button" className={`calque calque-${c}`} aria-pressed={calques[c]} onClick={() => setCalques(v => ({ ...v, [c]: !v[c] }))}>
                  <Oeil ouvert={calques[c]} /><i className="pastille" aria-hidden="true" /><span>{NOM_CALQUE[c]}</span><b>{parCalque[c] ?? 0}</b>
                </button>
              ))}
            </div>
            <div className="vues" role="group" aria-label="Quelles feuilles">
              <button type="button" aria-pressed={vue === 'toutes'} onClick={() => setVue('toutes')}>Toutes</button>
              <button type="button" aria-pressed={vue === 'cles'} onClick={() => setVue('cles')}>Poses clés <b>{cles}</b></button>
              <button type="button" aria-pressed={vue === 'selection'} onClick={() => setVue('selection')}>À regarder <b>{selection}</b></button>
            </div>
            <div className="recherche-ligne">
              <label className="recherche">
                <span className="sr-only">Rechercher dans les annonces</span>
                <input type="search" value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Studio, ville, logiciel…" />
              </label>
              <div className="tri" role="group" aria-label="Ordre des feuilles">
                <button type="button" aria-pressed={tri === 'score'} onClick={() => setTri('score')}>Meilleur score</button>
                <button type="button" aria-pressed={tri === 'recent'} onClick={() => setTri('recent')}>Plus récentes</button>
              </div>
            </div>
          </div>
          {filtrees.length ? (
            <div className="feuilles">
              {filtrees.map(o => (
                <Feuille key={o.id} offre={o} statut={local.statuts[o.id] ?? 'nouvelle'} onFiche={onglet => setFiche({ id: o.id, onglet })} onStatut={s => changerStatut(o.id, s)} />
              ))}
            </div>
          ) : charge ? (
            <div className="pile-vide">
              <p>Aucune feuille dans ces calques. Rallume un calque ou efface la recherche.</p>
              <button type="button" className="bouton-cle" onClick={toutAfficher}>Tout afficher</button>
            </div>
          ) : null}
          {filtrees.length ? (
            <p className="pile-export">
              <button type="button" className="bouton-trait" onClick={() => { telechargerListe(filtrees, local.statuts); setAnnonce(`Liste téléchargée : ${filtrees.length} annonce${filtrees.length > 1 ? 's' : ''} au format tableur.`); }}>
                Télécharger la liste (tableur)
              </button>
            </p>
          ) : null}
        </section>
      </main>

      <p className="annonce" role="status" aria-live="polite">{annonce}</p>
      <footer className="pied">
        <p>Données mises à jour le {derniere ? new Date(derniere).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '…'} · Les scores sont indicatifs · Aucune candidature envoyée</p>
      </footer>

      {ouverte && fiche ? (
        <Fiche offre={ouverte} onglet={fiche.onglet} setOnglet={onglet => setFiche({ id: ouverte.id, onglet })}
          statut={local.statuts[ouverte.id] ?? 'nouvelle'} onStatut={s => changerStatut(ouverte.id, s)}
          onFermer={() => setFiche(null)} copier={t => void copier(t)} />
      ) : null}
    </>
  );
}
