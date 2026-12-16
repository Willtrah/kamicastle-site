import {texteCompagnon, useMasse} from '../renaissance/nexus/naissance';
/**
 * Kami dans la chambre (tiroir « Kami », et panneau flottant sur toutes les pages quand la chambre est ouverte) :
 * l'expérience compagnon « Nintendo DS » où Kami accueille Joanna avec le bilan vivant de son courrier
 * et de ses offres, dialogue naturellement avec elle, prépare toutes ses candidatures sans limite et façonne son site.
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  TIROIRS_ASSISTANTE, comprendreChambre, contexteAssistante, decrire, estDirect, inverse, nettoyerOperations, pageDuChangement,
  resumeOperations, sansEffet, suggestions, versPatch,
  type Champ, type Comprehension, type Description, type Operation, type PatchSite, type TiroirCible,
} from '../../../shared/assistant-chambre';
import type { OffreAnalysee } from '../../../shared/types';
import { lireBilanCompagnon, resumeBilanCompagnon, type BilanCompagnon } from '../../../shared/compagnon';
import { profil } from '../../../shared/profil-joanna';
import { typo } from '../../../shared/texte-fr';
import { modeAvanceDisponible, resumeProfil } from '../components/planete-avancee';
import { MESSAGES_DICTEE, ajouterSegment, useDictee } from './BoiteIdees';
import { IconeEnvoyer, MicroIrise, SceneEcoute, styleVoix, useEnergieVoix } from '../components/voix/VoixIrisee';
import { PALETTES, normaliserCle, type Contenu, type ReponseAssistante } from './api';
import { emailsCandidature, estimerDureeFile } from './CandidaturesGroupe';
import { CarteImage, type BulleImage, PropositionEvolution, SuiviEvolution, messageErreur, useEvolutions } from './Pouvoirs';
import { paletteDepuisTexte } from '../../../shared/palette-perso';
import { TEINTES_NEXUS } from '../nexus';
import { appliquerPalettePerso } from '../palette';
import { useStudio, type Patch } from './Studio';
import { repondreCerveauKami, type PersonaKami } from '../../../shared/renaissance/cerveau-kami';
import './assistante.css';
import SuperKamiAvatar from './SuperKamiAvatar';

type Humeur = 'ecoute' | 'reflechit' | 'contente' | 'surprise';
type EtatCarte = 'propose' | 'applique' | 'annule' | 'ecarte';

interface Bulle {
  id: string;
  de: 'toi' | 'kami';
  texte: string;
  heure: string;
  avance?: boolean;
  ops?: Operation[];
  etat?: EtatCarte;
  /** Ce qui remet tout comme avant (pris au moment d'appliquer). */
  avant?: PatchSite;
  /** L'avant et l'après tels qu'ils étaient au moment d'appliquer. */
  vues?: Description[];
  quand?: string;
  edition?: boolean;
  tiroir?: TiroirCible;
  preparerTout?: boolean;
  privee?: boolean;
  lien?: string;
  ecrire?: boolean;
  idee?: string;
  ideeEnvoyee?: boolean;
  choix?: string[];
  /** Une évolution du code proposée (consigne pour Claude Code), puis lancée (ref) ou écartée. */
  evo?: { consigne: string; ref?: string; ecartee?: boolean; erreur?: string };
  img?: BulleImage;
  /** Ce que Kami vient de retenir, ou d'oublier. */
  retenu?: string;
  oublie?: boolean;
}

const FIL = 'kami-chambre-assistante-v1';
const MAX_BULLES = 60;
function lireFil(): Bulle[] {
  try {
    const j: unknown = JSON.parse(sessionStorage.getItem(FIL) ?? '[]');
    return Array.isArray(j) ? j.filter((b): b is Bulle => Boolean(b) && typeof b.id === 'string' && typeof b.texte === 'string' && (b.de === 'toi' || b.de === 'kami')) : [];
  } catch { return []; }
}
function ecrireFil(fil: Bulle[]) {
  const f = fil.filter(b => !b.privee);
  try { if (f.length) sessionStorage.setItem(FIL, JSON.stringify(f.slice(-MAX_BULLES))); else sessionStorage.removeItem(FIL); } catch { /* le fil reste en mémoire */ }
}
const heureCourte = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
/** Le nom du site dans le bonjour, sauf quand c'est « Kami » : Kami ne se salue pas elle-même. */
const nomSalut = (nom: string) => (nom.trim() && nom.trim().toLowerCase() !== 'kami' ? ` ${nom.trim()}` : ' Joanna');
const nouvelId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const enPatch = (p: PatchSite) => p as unknown as Patch;

const OUVRIR: Record<TiroirCible, string> = {
  courrier: '✉ Ouvrir mon courrier', candidatures: '🚀 Ouvrir mes candidatures',
  mur: 'Aller au mur', idees: 'Ouvrir la boîte à idées', mots: 'Ouvrir Mes mots', dessin: 'Ouvrir la table à dessin',
  ambiance: 'Ouvrir L’ambiance', commissions: 'Ouvrir Commissions', carnet: 'Ouvrir le carnet', cle: 'Ouvrir La clé', comptes: 'Ouvrir Mes comptes emploi',
};
/** Champs dont Joanna peut retoucher le texte proposé avant de l'appliquer, avec leur longueur maximale. */
const RETOUCHABLES: Partial<Record<Champ, number>> = {
  'site.nom': 60, 'site.accroche': 160, 'site.bio': 3000, 'site.dispo': 200, texte: 400,
  'commissions.places': 60, 'commissions.intro': 800, 'commissions.conditions': 1500,
};

function nomCourtExpediteur(de: string): string {
  const propre = de.replace(/<[^>]*>/g, '').replace(/["']/g, '').trim();
  return propre || de.trim() || 'un expéditeur';
}

function Puces({ couleurs }: { couleurs: readonly string[] }) {
  return <span className="retouche-puces" aria-hidden="true">{couleurs.map((c, i) => <i key={`${c}-${i}`} style={{ background: c }} />)}</span>;
}
/** Les pastilles d'une palette : une des six lumières, ou la palette sur mesure du contenu. */
const pucesPalette = (id: string, c: Contenu): readonly string[] =>
  id === 'perso' && c.theme.perso ? [c.theme.perso.cool, c.theme.perso.hot, c.theme.perso.warm, c.theme.perso.violet] : PALETTES.find(x => x.id === id)?.puces ?? [];
/** Avant / après en pastilles, pour les changements de couleur (palette, palette sur mesure, teinte du Nexus). */
function pucesChangement(o: Operation, idAvant: string, nexusAvant: string, c: Contenu): [readonly string[], readonly string[]] | null {
  if (o.champ === 'theme.palette') return [pucesPalette(idAvant, c), pucesPalette(o.valeur, c)];
  if (o.champ === 'theme.couleurs') { const p = paletteDepuisTexte(o.valeur, o.note); return p ? [pucesPalette(idAvant, c), [p.cool, p.hot, p.warm, p.violet]] : null; }
  if (o.champ === 'theme.nexus') return [TEINTES_NEXUS.find(t => t.id === nexusAvant)?.puces ?? [], TEINTES_NEXUS.find(t => t.id === o.valeur)?.puces ?? []];
  return null;
}
const CHAMPS_APERCU: readonly Champ[] = ['theme.palette', 'theme.couleurs'];

// ─── La carte de changement : un calque posé sur le texte d'origine ─────────
function Retouche({ b, contenu, apercu, onAppliquer, onAnnuler, onEcarter, onApercu, onEdition, onValeur }: {
  b: Bulle; contenu: Contenu; apercu: boolean;
  onAppliquer: () => void; onAnnuler: () => void; onEcarter: () => void; onApercu: () => void; onEdition: () => void; onValeur: (i: number, v: string) => void;
}) {
  const ops = b.ops ?? [];
  const vues = b.etat !== 'propose' && b.vues?.length === ops.length ? b.vues : ops.map(o => decrire(o, contenu));
  const retouchable = ops.some(o => RETOUCHABLES[o.champ] !== undefined);
  const palette = ops.some(o => CHAMPS_APERCU.includes(o.champ));
  const idAvant = b.etat === 'propose' ? contenu.theme.palette : (b.avant?.theme?.palette ?? contenu.theme.palette);
  const nexusAvant = b.etat === 'propose' ? contenu.theme.nexus : (b.avant?.theme?.nexus ?? contenu.theme.nexus);
  const invalide = ops.some(o => o.champ === 'site.nom' && !o.valeur.trim());
  return (
    <div className={`retouche est-${b.etat}`}>
      <ul className="retouche-liste">
        {ops.map((o, i) => {
          const v = vues[i]!;
          const max = RETOUCHABLES[o.champ];
          const puces = pucesChangement(o, idAvant, nexusAvant, contenu);
          return (
            <li key={`${o.champ}-${o.cle}`} className="retouche-ligne">
              <span className="retouche-champ">{v.libelle}</span>
              {puces ? (
                <span className="retouche-palette">
                  <span><Puces couleurs={puces[0]} /><del><span className="sr-only">Avant : </span>{v.avant}</del></span>
                  <span className="retouche-fleche" aria-hidden="true">→</span>
                  <span><Puces couleurs={puces[1]} /><ins><span className="sr-only">Après : </span>{v.apres}</ins></span>
                </span>
              ) : (
                <span className={`retouche-calque${v.long ? ' est-long' : ''}`}>
                  <del className={v.avantVide ? 'est-vide' : undefined}><span className="sr-only">Avant : </span>{v.avantVide ? 'vide' : v.avant}</del>
                  {b.edition && b.etat === 'propose' && max !== undefined ? (
                    <textarea
                      aria-label={`Nouveau texte : ${v.libelle}`} value={o.valeur} maxLength={max}
                      rows={Math.min(10, Math.max(2, Math.ceil(o.valeur.length / 52) + o.valeur.split('\n').length - 1))}
                      onChange={e => onValeur(i, e.target.value)}
                    />
                  ) : (
                    <ins className={v.apresVide ? 'est-vide' : undefined}><span className="sr-only">Après : </span>{v.apresVide ? (o.champ.startsWith('lien.') ? 'lien retiré' : o.champ === 'tarif.retirer' ? 'formule retirée' : 'vide') : v.apres}</ins>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {b.etat === 'propose' && (
        <div className="retouche-actions">
          <button type="button" className="btn primary" onClick={onAppliquer} disabled={invalide}>Appliquer</button>
          {retouchable && <button type="button" className="btn" aria-pressed={Boolean(b.edition)} onClick={onEdition}>{b.edition ? 'Fini de retoucher' : 'Retoucher'}</button>}
          {palette && <button type="button" className="btn" aria-pressed={apercu} onClick={onApercu}>{apercu ? 'Arrêter l’aperçu' : 'Aperçu sur la page'}</button>}
          <button type="button" className="btn discret" onClick={onEcarter}>Pas ça</button>
        </div>
      )}
      {b.etat === 'applique' && (
        <p className="retouche-statut">
          <span>Appliqué à {b.quand}. Le site public a changé.</span>
          <button type="button" className="lien-bouton" onClick={onAnnuler}>Annuler ce changement</button>
          <a href={pageDuChangement(ops)}>Voir sur le site</a>
        </p>
      )}
      {b.etat === 'annule' && <p className="retouche-statut">Annulé : tout est revenu comme avant.</p>}
      {b.etat === 'ecarte' && <p className="retouche-statut">Écarté : rien n’a changé.</p>}
    </div>
  );
}

// ─── Le tiroir ───────────────────────────────────────────────────────────────
/** Le titre d'une évolution : la première phrase de la consigne (90 caractères au plus). */
const titreEvolution = (consigne: string) => { const p = consigne.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s/)[0] ?? ''; return p.length > 90 ? `${p.slice(0, 89)}…` : p; };

export default function TiroirAssistante({
  ouvrirTiroir,
  onPreparerToutesCandidatures,
  offres = [],
  demandeInitiale,
  flottante = false,
}: {
  ouvrirTiroir: (t: TiroirCible) => void;
  onPreparerToutesCandidatures?: () => void;
  offres?: readonly OffreAnalysee[];
  /** Une demande à envoyer tout de suite (venue de la planète de l'accueil, par exemple). */
  demandeInitiale?: { texte: string; n: number } | null;
  /** Dans le panneau flottant : plus compact, sans le grand en-tête. */
  flottante?: boolean;
}) {
  const { contenu, patcher, envoyerIdee, setEdition, assistante, avecCle } = useStudio();
  const evos = useEvolutions();
  const [lancement, setLancement] = useState<string | null>(null);
  const [fil, setFil] = useState<Bulle[]>(lireFil);
  const [brouillon, setBrouillon] = useState('');
  const [pense, setPense] = useState(false);
  const [avance, setAvance] = useState<boolean | null>(null);
  const masse=useMasse();
  const [choixPersona, setPersona] = useState<PersonaKami>('kami');
  const persona = masse ? 'kami' : choixPersona;
  useEffect(()=>{if(masse)setPersona('kami')},[masse]);
  const tourCerveauRef = useRef(0);
  const [, setHumeur] = useState<Humeur>('ecoute');
  const [apercu, setApercu] = useState<string | null>(null);
  const [bilanCourrier, setBilanCourrier] = useState<BilanCompagnon | null>(null);

  const eligibles = useMemo(
    () => [...new Map(offres.filter(o => o.origine === 'reelle' && emailsCandidature(o).length > 0).map(o => [o.id, o])).values()],
    [offres],
  );
  const nbEligibles = eligibles.length;
  const dureeEstimee = estimerDureeFile(nbEligibles);

  const contenuRef = useRef(contenu);
  contenuRef.current = contenu;
  const filRef = useRef(fil);
  filRef.current = fil;
  const champ = useRef<HTMLTextAreaElement>(null);
  const liste = useRef<HTMLOListElement>(null);
  const controleur = useRef<AbortController | null>(null);
  const paletteAvant = useRef<string | null>(null);
  const minuteurHumeur = useRef<number | undefined>(undefined);
  const idChamp = useId();
  const dictee = useDictee(seg => setBrouillon(t => ajouterSegment(t, seg)));
  const entendu = `${dictee.ecoute ? brouillon.split(/\n/).pop() ?? '' : ''} ${dictee.provisoire}`.trim();
  const energieVoix = useEnergieVoix(dictee.ecoute ? `${brouillon}${dictee.provisoire}` : '', dictee.ecoute);

  useEffect(() => { ecrireFil(fil); }, [fil]);
  useEffect(() => {
    const ctrl = new AbortController();
    void modeAvanceDisponible(ctrl.signal).then(ok => { if (!ctrl.signal.aborted) setAvance(ok); });
    return () => ctrl.abort();
  }, []);

  // Lecture silencieuse du bilan de la boîte mail pour que Kami annonce les nouvelles dès l'entrée dans la chambre
  useEffect(() => {
    let actif = true;
    const ctrl = new AbortController();
    void avecCle(async cle => {
      try {
        const r = await fetch('/chambre/api.php?a=boite_bilan', {
          method: 'POST',
          headers: { 'X-Kami-Cle': normaliserCle(cle) },
          signal: ctrl.signal,
          cache: 'no-store',
        });
        if (!r.ok) return null;
        const j: unknown = await r.json();
        return lireBilanCompagnon(j);
      } catch {
        return null;
      }
    }).then(res => {
      if (actif && res && 'aujourdHui' in res) setBilanCourrier(res);
    });
    return () => { actif = false; ctrl.abort(); };
  }, [avecCle]);

  // Nouvelle bulle : la conversation défile jusqu'à elle (dans sa propre zone sur grand écran, avec la page sur téléphone).
  const monte = useRef(false);
  useEffect(() => {
    const l = liste.current;
    if (!l) return;
    const doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const zone = getComputedStyle(l).overflowY;
    if (zone === 'auto' || zone === 'scroll') l.scrollTo({ top: l.scrollHeight, behavior: monte.current && doux ? 'smooth' : 'auto' });
    else if (monte.current) {
      const dernier = l.lastElementChild as HTMLElement | null;
      if (dernier) dernier.scrollIntoView({ block: dernier.getBoundingClientRect().height > window.innerHeight - 300 ? 'start' : 'end', behavior: doux ? 'smooth' : 'auto' });
    }
    monte.current = true;
  }, [fil.length, pense]);
  // En quittant le tiroir : la question en cours s'arrête et l'aperçu de palette rend la vraie palette.
  useEffect(() => () => {
    controleur.current?.abort();
    controleur.current = null;
    window.clearTimeout(minuteurHumeur.current);
    if (paletteAvant.current !== null) rendrePalette();
  }, []);
  useEffect(() => {
    const t = champ.current;
    if (!t) return;
    t.style.height = 'auto';
    t.style.height = `${Math.min(t.scrollHeight, 168)}px`;
  }, [brouillon]);

  const humer = (h: Humeur) => {
    window.clearTimeout(minuteurHumeur.current);
    setHumeur(h);
    if (h === 'contente' || h === 'surprise') minuteurHumeur.current = window.setTimeout(() => setHumeur('ecoute'), 2600);
  };
  const ajouter = (b: Omit<Bulle, 'id' | 'heure'>) => setFil(f => [...f, { ...b, id: nouvelId(), heure: heureCourte() }].slice(-MAX_BULLES));
  const maj = (id: string, p: Partial<Bulle>) => setFil(f => f.map(b => (b.id === id ? { ...b, ...p } : b)));

  /** Rend la vraie palette après un aperçu (lumière prête à l'emploi, ou couleurs sur mesure). */
  function rendrePalette() {
    const c = contenuRef.current;
    if (paletteAvant.current !== null) document.documentElement.dataset.palette = paletteAvant.current;
    appliquerPalettePerso(paletteAvant.current === 'perso' && c.theme.perso ? c.theme.perso : null, document.documentElement.dataset.theme === 'light');
  }
  const arreterApercu = () => {
    if (paletteAvant.current !== null) rendrePalette();
    paletteAvant.current = null;
    setApercu(null);
  };
  const basculerApercu = (b: Bulle) => {
    const op = b.ops?.find(o => CHAMPS_APERCU.includes(o.champ));
    if (!op) return;
    if (apercu === b.id) { arreterApercu(); return; }
    if (paletteAvant.current === null) paletteAvant.current = document.documentElement.dataset.palette ?? contenuRef.current.theme.palette;
    const perso = op.champ === 'theme.couleurs' ? paletteDepuisTexte(op.valeur, op.note) : null;
    document.documentElement.dataset.palette = perso ? 'perso' : op.valeur;
    appliquerPalettePerso(perso, document.documentElement.dataset.theme === 'light');
    setApercu(b.id);
  };

  /** Pose les changements qui changent encore quelque chose, et garde de quoi les annuler. */
  const poser = (ops: Operation[]) => {
    const c = contenuRef.current;
    const propres = ops.map(o => (RETOUCHABLES[o.champ] !== undefined ? { ...o, valeur: o.champ === 'site.bio' || o.champ.startsWith('commissions.') ? o.valeur.trim() : o.valeur.replace(/\s+/g, ' ').trim() } : o));
    const utiles = propres.filter(o => !sansEffet(o, c));
    const vues = propres.map(o => decrire(o, c));
    const avant = inverse(utiles, c);
    if (utiles.length) patcher(enPatch(versPatch(utiles, c)), true);
    if (paletteAvant.current !== null && utiles.some(o => CHAMPS_APERCU.includes(o.champ))) { paletteAvant.current = null; setApercu(null); }
    return { ops: propres, etat: 'applique' as const, avant, vues, quand: heureCourte(), edition: false };
  };

  const appliquer = (b: Bulle) => {
    if (!b.ops?.length) return;
    if (apercu === b.id) arreterApercu();
    maj(b.id, poser(b.ops));
    humer('contente');
  };
  const annuler = (b: Bulle) => {
    if (b.etat !== 'applique' || !b.avant) return;
    if (Object.keys(b.avant).length) patcher(enPatch(b.avant), true);
    maj(b.id, { etat: 'annule' });
  };
  const ecarter = (b: Bulle) => {
    if (apercu === b.id) arreterApercu();
    maj(b.id, { etat: 'ecarte', edition: false });
  };
  const annulerDernier = () => {
    const dernier = [...filRef.current].reverse().find(b => b.etat === 'applique' && b.avant);
    if (!dernier) { ajouter({ de: 'kami', texte: 'Rien à annuler pour l’instant.' }); return; }
    annuler(dernier);
    ajouter({ de: 'kami', texte: typo(`C’est annulé (${resumeOperations(dernier.ops ?? [])}) : tout est revenu comme avant.`) });
    humer('contente');
  };

  const deposer = async (b: Bulle, texte = b.idee) => {
    if (!texte) return;
    if (await envoyerIdee(texte, 'clavier')) { maj(b.id, { ideeEnvoyee: true, ...(b.evo ? { evo: { ...b.evo, ecartee: true } } : {}) }); humer('contente'); }
    else ajouter({ de: 'kami', texte: 'L’idée n’est pas partie (connexion ?). Réessaie dans un instant.' });
  };

  // ─── Les évolutions du code ───
  const enProfondeur = (b: Bulle) => { if (b.idee) maj(b.id, { evo: { consigne: b.idee } }); };
  const lancerEvo = async (b: Bulle) => {
    if (!b.evo || lancement) return;
    setLancement(b.id);
    const r = await evos.lancer(b.evo.consigne.trim(), titreEvolution(b.evo.consigne));
    setLancement(null);
    if (r.ok) { maj(b.id, { evo: { ...b.evo, ref: r.evolution.ref } }); humer('contente'); }
    else maj(b.id, { evo: { ...b.evo, erreur: messageErreur(r as { err: string }) } });
  };
  const annulerEvo = async (ref: string) => {
    const r = await evos.annuler(ref);
    if (!r.ok) ajouter({ de: 'kami', texte: messageErreur(r as { err: string }) });
    else humer('contente');
  };

  const historique = () => {
    const f = filRef.current;
    const r: Array<{ demande: string; reponse: string; changements: string }> = [];
    for (let i = 0; i + 1 < f.length; i++) {
      const a = f[i]!, b = f[i + 1]!;
      if (a.de !== 'toi' || b.de !== 'kami' || a.privee || b.privee) continue;
      const etat = b.etat === 'applique' ? 'appliqué' : b.etat === 'annule' ? 'annulé' : b.etat === 'ecarte' ? 'écarté' : 'proposé';
      r.push({ demande: a.texte, reponse: b.texte, changements: b.ops?.length ? `${resumeOperations(b.ops)} (${etat})` : '' });
    }
    return r.slice(-16);
  };

  const repondreLocal = (c: Comprehension, prefixe = '', texteOriginal = '') => {
    const doitDeleguerCerveau =
      Boolean(texteOriginal) &&
      (c.genre === 'inconnu' ||
        c.genre === 'question' ||
        (persona === 'dark' && c.genre !== 'modification' && c.genre !== 'tiroir' && c.genre !== 'edition'));

    if (doitDeleguerCerveau) {
      const historiqueReponses = filRef.current.filter(b => b.de === 'kami').map(b => b.texte);
      const rep = repondreCerveauKami(texteOriginal, {
        offres,
        persona,
        tour: tourCerveauRef.current++,
        historiqueReponses,
      });
      ajouter({
        de: 'kami',
        texte: typo(prefixe + texteCompagnon(rep, masse)),
        ...(rep.offresIds[0] ? { lien: `#offre/${encodeURIComponent(rep.offresIds[0])}` } : {}),
        ...(c.idee ? { idee: c.idee } : {}),
      });
      if (!masse && rep.cameo) {
        ajouter({
          de: 'kami',
          texte: typo(`${rep.cameo.de === 'dark' ? '◈ Dark Kami' : '✿ Planète Kami'} (caméo) : ${rep.cameo.texte}`),
        });
      }
      humer(rep.humeur === 'desolee' ? 'surprise' : 'contente');
      return;
    }

    const base: Omit<Bulle, 'id' | 'heure'> = {
      de: 'kami', texte: typo(prefixe + c.texte),
      ...(c.choix ? { choix: c.choix } : {}), ...(c.tiroir ? { tiroir: c.tiroir } : {}), ...(c.idee ? { idee: c.idee } : {}),
      ...(c.lien ? { lien: c.lien } : {}), ...(c.genre === 'edition' ? { ecrire: true } : {}),
    };
    if (c.genre === 'modification' && c.operations.length) {
      ajouter(estDirect(c.operations) ? { ...base, ...poser(c.operations) } : { ...base, ops: c.operations, etat: 'propose' });
      humer('contente');
      return;
    }
    ajouter(base);
    humer(c.genre === 'inconnu' || c.genre === 'idee' ? 'surprise' : c.genre === 'merci' || c.genre === 'salut' ? 'contente' : 'ecoute');
  };

  const repondreAvance = (r: ReponseAssistante) => {
    const c = contenuRef.current;
    const ops = nettoyerOperations(r.operations, c).filter(o => !sansEffet(o, c));
    const tiroir = TIROIRS_ASSISTANTE.find(t => t === r.tiroir);
    const base: Omit<Bulle, 'id' | 'heure'> = {
      de: 'kami', texte: typo(r.reponse), avance: true,
      ...(tiroir ? { tiroir } : {}), ...(r.sujet === 'idee' && r.idee ? { idee: r.idee } : {}),
      ...(r.retenu ? { retenu: r.retenu } : {}), ...(r.oublie ? { oublie: true } : {}),
    };
    if (r.image && r.image.trim().length >= 8) {
      ajouter({ ...base, img: { description: r.image.trim(), format: '16:9' } });
      humer('surprise');
      return;
    }
    if (r.sujet === 'evolution' && r.evolution) {
      ajouter({ ...base, evo: { consigne: r.evolution } });
      humer('surprise');
      return;
    }
    if (ops.length) {
      ajouter(estDirect(ops) ? { ...base, ...poser(ops) } : { ...base, ops, etat: 'propose' });
      humer('contente');
    } else {
      ajouter(base);
      humer(r.sujet === 'idee' ? 'surprise' : 'ecoute');
    }
  };

  const lancerPreparationTotale = () => {
    if (onPreparerToutesCandidatures) {
      onPreparerToutesCandidatures();
    } else {
      ouvrirTiroir('candidatures');
    }
  };

  const envoyer = async (brut: string) => {
    const texte = brut.trim();
    if (!texte || pense) return;
    dictee.arreter();
    setBrouillon('');

    // 1. Demande explicite d'envoi / préparation groupée de candidatures (ne capture plus les questions de conseil CV/postuler)
    const demandeCandidatures = /\b(envoyer\s+un\s+(?:e-?)?mail\s+[àa]\s+(?:chaque|tout)|postuler\s+(?:partout|[àa]\s+tout)|chaque\s+(?:nouvelle\s+)?offre|toutes?\s+les\s+offres|pr[eé]parer\s+(?:mes|toutes\s+les)\s+candidatures)\b/i.test(texte);
    if (demandeCandidatures) {
      ajouter({ de: 'toi', texte });
      const total = nbEligibles;
      const duree = estimerDureeFile(total);
      ajouter({
        de: 'kami',
        texte: typo(
          total ? `Oui, on peut préparer les ${total} candidatures avec email publié, chacune adaptée à l’offre. Tu relis, tu confirmes, puis je les envoie progressivement. Délai estimé : ${duree}. Les formulaires externes restent accessibles séparément.` : 'Aucune offre avec un email de recrutement publié pour le moment. Je te montre les offres à candidature par formulaire et je peux t’aider à préparer leurs lettres.',
        ),
        tiroir: 'candidatures',
        preparerTout: true,
      });
      humer('contente');
      return;
    }

    // 2. Demande explicite sur la boîte mail / le courrier (ne capture plus les mots courants comme « dit » ou « refus »)
    if (/\b(mes\s+mails?|nouveaux?\s+mails?|mon\s+courrier|ma\s+bo[iî]te(?:\s+mail)?|lire\s+(?:mes|les)\s+(?:e-?)?mails?|m['’]a\s+dit|m['’]ont\s+dit|r[eé]ponses?\s+de\s+studios?|check(?:er)?\s+(?:mes|les)\s+mails?)\b/i.test(texte)) {
      ajouter({ de: 'toi', texte, privee: true });
      const msgRecent = bilanCourrier?.messages.find(m => !m.technique);
      const resumeCourrier = `${resumeBilanCompagnon(bilanCourrier)} ${msgRecent
        ? `Le dernier message non technique est « ${msgRecent.sujet} », de ${nomCourtExpediteur(msgRecent.expediteur)}. Lisons l’original ensemble.`
        : 'Je peux t’aider à comprendre les messages que tu choisis.'}`;
      ajouter({ de: 'kami', texte: typo(resumeCourrier), tiroir: 'courrier', privee: true });
      humer('contente');
      return;
    }

    const passe = historique();
    ajouter({ de: 'toi', texte });
    const c = contenuRef.current;
    const local = comprendreChambre(texte, c);
    if (local.genre === 'annuler') { annulerDernier(); return; }
    const conversation = ['salut', 'merci', 'aide', 'question', 'inconnu', 'idee', 'composer'].includes(local.genre);
    if ((local.confiance === 'basse' || conversation) && avance) {
      setPense(true);
      humer('reflechit');
      const ctrl = new AbortController();
      controleur.current = ctrl;
      const delai = window.setTimeout(() => ctrl.abort(), 95_000);
      const r = await assistante({
        message: texte, historique: passe, profil: resumeProfil(profil),
        contenu: contexteAssistante(c, { oeuvres: c.mur.length, publiques: c.mur.filter(m => m.public).length }),
      }, ctrl.signal);
      window.clearTimeout(delai);
      if (controleur.current !== ctrl) return;
      controleur.current = null;
      setPense(false);
      if (r.ok) { repondreAvance(r); return; }
      if (r.err === 'cle') {
        ajouter({ de: 'kami', texte: 'La porte s’est refermée sur le serveur : verrouille la chambre, puis rouvre-la avec ta clé.' });
        humer('surprise');
        return;
      }
      repondreLocal(local, '', texte);
      return;
    }
    repondreLocal(local, '', texte);
  };

  const dejaDemande = useRef(-1);
  useEffect(() => {
    if (!demandeInitiale || demandeInitiale.n === dejaDemande.current || avance === null || pense) return;
    dejaDemande.current = demandeInitiale.n;
    void envoyer(demandeInitiale.texte);
  }, [demandeInitiale, avance, pense]);

  const nouvelleDiscussion = () => {
    controleur.current?.abort();
    controleur.current = null;
    setPense(false);
    arreterApercu();
    dictee.arreter();
    setFil([]);
    setBrouillon('');
    humer('ecoute');
    champ.current?.focus();
  };

  const touche = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void envoyer(brouillon); }
    if (e.key === 'Escape' && dictee.ecoute) dictee.arreter();
  };

  const heure = new Date().getHours();
  const salutation = heure >= 18 || heure < 5 ? 'Bonsoir' : 'Salut';
  const msgPhare = bilanCourrier?.messages.find(m => !m.technique);
  const texteAccueilCompagnon = `${salutation}${nomSalut(contenu.site.nom)}. On s’occupe de la suite ensemble ? ${resumeBilanCompagnon(bilanCourrier)} Je peux t’aider à lire les réponses, écrire tes lettres et préparer tes candidatures.`;

  const repliquesCompagnon = [
    'Est-ce que tu peux envoyer un mail à chaque nouvelle offre ?',
    msgPhare ? `Montre-moi ce que ${nomCourtExpediteur(msgPhare.expediteur)} m’a dit !` : 'Est-ce que j’ai reçu de nouveaux mails aujourd’hui ?',
    ...suggestions(contenu).slice(0, 2),
    ...(avance ? ['Invente-moi une palette rien qu’à moi'] : []),
  ];
  const dernierKami = [...fil].reverse().find(b => b.de === 'kami')?.id;

  return (
    <div className={`tiroir assistante${fil.length ? ' est-commencee' : ''}${flottante ? ' est-flottante' : ''}`}>
      {!flottante && (
        <section className="ds-compagnon" aria-label="Dialogue compagnon avec Kami">
          <div className="ds-ecran-haut">
            <div className="ds-avatar-cadre">
              <SuperKamiAvatar evolue={!!masse} parle={pense} />
              <span className="ds-statut-pilule">{persona === 'dark' ? '◈ Dark Kami actif' : '● En ligne avec toi'}</span>
            </div>
            <div className="ds-dialogue">
              <div className="ds-dialogue-entete">
                <span className="ds-badge">{masse?'Super Kami':persona === 'dark' ? '◈ Dark Kami · Alter ego lucide' : 'Kami · Ta planète compagnon'}</span>
                <div className="ds-compteurs">
                  {!masse && <button
                    type="button"
                    className="ds-replique"
                    onClick={() => setPersona(p => (p === 'kami' ? 'dark' : 'kami'))}
                    aria-pressed={persona === 'dark'}
                  >
                    {persona === 'dark' ? '✿ Revenir à Kami' : '◈ Passer à Dark Kami'}
                  </button>}
                  <span>✉ {bilanCourrier ? `${bilanCourrier.aujourdHui} mail${bilanCourrier.aujourdHui > 1 ? 's' : ''} aujourd’hui` : 'Ouvrir mon courrier'}</span>
                  <span>🚀 {nbEligibles} offres éligibles</span>
                </div>
              </div>
              <p className="ds-parole">{typo(texteAccueilCompagnon)}</p>
              <div className="ds-repliques" role="group" aria-label="Réponses rapides à Kami">
                <button
                  type="button"
                  className="ds-replique principale"
                  onClick={() => void envoyer('Est-ce que tu peux envoyer un mail à chaque nouvelle offre ?')}
                >
                  💬 « Est-ce que tu peux envoyer un mail à chaque nouvelle offre ? »
                </button>
                <button
                  type="button"
                  className="ds-replique"
                  onClick={() => void envoyer(msgPhare ? `Montre-moi ce que ${nomCourtExpediteur(msgPhare.expediteur)} m’a dit !` : 'Montre-moi mon courrier du jour !')}
                >
                  ✉ « {msgPhare ? 'Oui, je veux savoir ce qu’ils m’ont dit !' : 'Montre-moi mes mails du jour !'} »
                </button>
              </div>
            </div>
          </div>

          <div className="super-kami-missions" aria-label="Missions principales de Kami">
            <button type="button" onClick={lancerPreparationTotale}>
              <span>01 · Candidatures sans limite</span>
              <strong>Postuler partout ({nbEligibles}) ↗</strong>
              <small>{nbEligibles > 0 ? `Une lettre personnalisée par studio, un seul appui pour tout envoyer (${dureeEstimee}). Démo et relecture possibles.` : 'Aucun email de recrutement publié pour le moment. Les candidatures par formulaire restent accessibles.'}</small>
            </button>
            <button type="button" onClick={() => ouvrirTiroir('courrier')}>
              <span>02 · Boîte mail & studios</span>
              <strong>Lire mon courrier du jour ↗</strong>
              <small>{msgPhare ? `Dernier : ${nomCourtExpediteur(msgPhare.expediteur)}` : 'Bilan de tes mails et réponses de studios.'}</small>
            </button>
            <button type="button" onClick={() => ouvrirTiroir('ambiance')}>
              <span>03 · Atelier & ambiance</span>
              <strong>Personnaliser mon site ↗</strong>
              <small>Couleurs, décors, œuvres du mur et textes en direct.</small>
            </button>
          </div>
        </section>
      )}

      <header className="assistante-tete">
        {flottante && <SuperKamiAvatar evolue={!!masse} parle={pense} />}
        <div className="assistante-titre">
          <h2>{flottante ? (masse?'Super Kami':'Kami') : 'Discuter avec la planète'}</h2>
          <p className={`assistante-moteur${avance ? ' est-avance' : ''}`}>
            {avance === null ? 'Je me prépare…' : avance
              ? (evos.github?.actif ? 'Je suis prête. Dis-moi ce que tu veux faire.' : 'Je suis prête. Parle-moi librement.')
              : <>Moteur local actif. <button type="button" className="lien-bouton" onClick={() => ouvrirTiroir('cle')}>Activer le raisonnement avancé</button></>}
          </p>
        </div>
        <button type="button" className="assistante-nouvelle" onClick={nouvelleDiscussion}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="nouvelle-texte">Nouvelle discussion</span>
        </button>
      </header>

      <ol className="assistante-fil" ref={liste} aria-live="polite" aria-label="Conversation avec Kami">
        <li className={`bulle de-kami est-accueil${!flottante ? ' compagnon-doublon' : ''}`}>
          <span className="sr-only">Kami : </span>
          <p className="bulle-texte">{typo(texteAccueilCompagnon)}</p>
          {!fil.length && (
            <div className="bulle-choix">
              {repliquesCompagnon.map(c => <button key={c} type="button" onClick={() => void envoyer(c)} disabled={pense}>{c}</button>)}
            </div>
          )}
        </li>
        {fil.map(b => (
          <li key={b.id} className={`bulle de-${b.de}`}>
            <span className="sr-only">{b.de === 'toi' ? 'Toi : ' : 'Kami : '}</span>
            <p className="bulle-texte">{b.texte}</p>
            {b.ops && b.etat && (
              <Retouche
                b={b} contenu={contenu} apercu={apercu === b.id}
                onAppliquer={() => appliquer(b)} onAnnuler={() => annuler(b)} onEcarter={() => ecarter(b)}
                onApercu={() => basculerApercu(b)} onEdition={() => maj(b.id, { edition: !b.edition })}
                onValeur={(i, v) => maj(b.id, { ops: b.ops!.map((o, j) => (j === i ? { ...o, valeur: v } : o)) })}
              />
            )}
            {b.evo && (b.evo.ref ? (() => {
              const e = evos.liste.find(x => x.ref === b.evo!.ref);
              return e ? <SuiviEvolution e={e} onAnnuler={ref => void annulerEvo(ref)} /> : <p className="bulle-note">Évolution envoyée à GitHub…</p>;
            })() : b.evo.ecartee ? (
              <p className="bulle-note">{b.ideeEnvoyee ? 'C’est dans la boîte à idées.' : 'Écartée : rien n’a été lancé.'}</p>
            ) : (
              <PropositionEvolution
                consigne={b.evo.consigne} github={evos.github} occupe={lancement === b.id} erreur={b.evo.erreur ?? ''}
                onConsigne={v => maj(b.id, { evo: { ...b.evo!, consigne: v, erreur: '' } })}
                onLancer={() => void lancerEvo(b)} onIdee={() => void deposer(b, b.evo!.consigne)}
                onEcarter={() => maj(b.id, { evo: { ...b.evo!, ecartee: true } })} onRegler={() => ouvrirTiroir('cle')}
              />
            ))}
            {b.img && <CarteImage img={b.img} onChange={i => maj(b.id, { img: i })} onRegler={() => ouvrirTiroir('cle')} />}
            {(b.retenu || b.oublie) && <p className="bulle-note bulle-memoire">{b.retenu ? `Retenu : « ${b.retenu} »` : 'Souvenir effacé.'}</p>}
            {(b.preparerTout || b.tiroir || b.lien || b.ecrire || (b.idee && !b.evo)) && (
              <div className="bulle-actions">
                {b.preparerTout && (
                  <button type="button" className="btn primary" onClick={lancerPreparationTotale}>
                    🚀 Préparer et ouvrir les {nbEligibles || 'nouvelles'} candidatures maintenant
                  </button>
                )}
                {b.tiroir && !b.preparerTout && <button type="button" className="btn primary" onClick={() => ouvrirTiroir(b.tiroir!)}>{OUVRIR[b.tiroir]}</button>}
                {b.lien && <a className="btn" href={b.lien}>{b.lien === '#atelier' ? 'Voir mon atelier' : 'Voir mon site'}</a>}
                {b.ecrire && <button type="button" className="btn" onClick={() => { setEdition(true); location.hash = 'today'; }}>Écrire sur le site</button>}
                {b.idee && !b.evo && evos.github?.actif && !b.ideeEnvoyee && <button type="button" className="btn primary" onClick={() => enProfondeur(b)}>Le faire en profondeur</button>}
                {b.idee && !b.evo && (b.ideeEnvoyee
                  ? <span className="bulle-note">C’est dans la boîte à idées.</span>
                  : <button type="button" className="btn" onClick={() => void deposer(b)}>Mettre dans la boîte à idées</button>)}
              </div>
            )}
            {b.choix && b.id === dernierKami && (
              <div className="bulle-choix">
                {b.choix.map(c => <button key={c} type="button" onClick={() => void envoyer(c)} disabled={pense}>{c}</button>)}
              </div>
            )}
            <span className="bulle-meta">
              <time>{b.heure}</time>
              {b.avance && <span className="bulle-avance">Raisonnement avancé</span>}
            </span>
          </li>
        ))}
        {pense && (
          <li className="bulle de-kami est-pense">
            <span className="pense-points" aria-hidden="true"><i /><i /><i /></span>
            Je réfléchis…
          </li>
        )}
      </ol>

      <form className={`assistante-saisie vi-barre${dictee.ecoute ? ' est-a-l-ecoute' : ''}`} style={styleVoix(energieVoix)} onSubmit={e => { e.preventDefault(); void envoyer(brouillon); }}>
        <MicroIrise ecoute={dictee.ecoute} onClick={dictee.ecoute ? dictee.arreter : dictee.demarrer} disabled={!dictee.disponible}
          labelRepos="Dicter ta demande" labelEcoute="Arrêter la dictée" />
        <label className="sr-only" htmlFor={idChamp}>Ta demande</label>
        <span className="vi-champ">
          <textarea
            id={idChamp} ref={champ} rows={1} value={brouillon} maxLength={1500} enterKeyHint="send"
            placeholder="Parle à Kami (« Envoie un mail à chaque nouvelle offre », « Montre mes mails »…)"
            onChange={e => setBrouillon(e.target.value)} onKeyDown={touche}
          />
          {dictee.ecoute && <SceneEcoute entendu={entendu} />}
        </span>
        <button type="submit" className="vi-envoyer" aria-label="Envoyer" disabled={!brouillon.trim() || pense}><IconeEnvoyer /></button>
      </form>
      {dictee.ecoute && <p className="sr-only" role="status">{entendu ? `Kami entend : ${entendu}` : 'Kami t’écoute'}</p>}
      {dictee.erreur && <p className="message mauvais" role="alert">{MESSAGES_DICTEE[dictee.erreur]}</p>}
    </div>
  );
}
