import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ElementType, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import {
  CONTENU_DEFAUT, ajouterIdee, changerCle, demanderAssistante, majIdee, normaliserCandidaturesServeur, normaliserIdees, cleMemorisee, majMur, memoriserCle, normaliserCarnet, normaliserContenu, oublierCle, ouvrirChambre, reglagesPlanete,
  lireContenuPublic, sauverCarnet, sauverSite, supprimerOeuvre, televerser,
  type CandidatureServeur, type Carnet, type Contenu, type Echec, type Idee, type MetaOeuvre, type MurItem, type Note,
} from './api';

/** Modifications envoyées au serveur : mêmes noms que côté PHP (api.php → appliquer_site). */
export type Patch = {
  site?: Partial<Omit<Contenu['site'], 'liens'>> & { liens?: Partial<Contenu['site']['liens']> };
  theme?: Partial<Contenu['theme']>;
  textes?: Record<string, string | null>;
  commissions?: Partial<Contenu['commissions']>;
};

export type EtatSauvegarde = 'repos' | 'envoi' | 'ok' | 'erreur';

interface StudioCtx {
  contenu: Contenu;
  charge: boolean;
  indisponible: boolean;
  admin: boolean;
  edition: boolean;
  setEdition: (b: boolean) => void;
  carnet: Carnet;
  idees: Idee[];
  candidatures: CandidatureServeur[];
  etat: EtatSauvegarde;
  derniereSauvegarde: number | null;
  ouvrir: (cle: string, durable: boolean) => Promise<{ ok: true } | Echec>;
  fermer: () => void;
  patcher: (p: Patch, immediat?: boolean) => void;
  texte: (cle: string, defaut: string) => string;
  ecrireTexte: (cle: string, valeur: string, defaut: string) => void;
  ajouterOeuvre: (blob: Blob, nom: string, meta: MetaOeuvre, extra?: { mini?: Blob; w?: number; h?: number }, progression?: (p: number) => void) => Promise<{ ok: true; item: MurItem } | Echec>;
  modifierOeuvres: (patch: { ordre?: string[]; items?: Record<string, Partial<Pick<MurItem, 'titre' | 'cat' | 'public'>>> }) => Promise<boolean>;
  retirerOeuvre: (id: string) => Promise<boolean>;
  enregistrerCarnet: (notes: Note[]) => Promise<boolean>;
  envoyerIdee: (texte: string, source: Idee['source']) => Promise<boolean>;
  changerEtatIdee: (id: string, patch: { fait?: boolean; supprimer?: boolean }) => Promise<boolean>;
  nouvelleCle: (cle: string) => Promise<boolean>;
  /** Raisonnement avancé de la planète : lire l'état (sans argument) ou le régler. */
  planete: (corps?: Parameters<typeof reglagesPlanete>[1]) => ReturnType<typeof reglagesPlanete>;
  /** L'assistante de la chambre (raisonnement avancé) : propose des changements, n'écrit rien. */
  assistante: (corps: unknown, signal?: AbortSignal) => ReturnType<typeof demanderAssistante>;
  /** Un appel qui demande la clé de la chambre (mémoire de Kami, accès GitHub, évolutions). Sans clé : { ok: false, err: 'cle' }. */
  avecCle: <T>(f: (cle: string) => Promise<T>) => Promise<T | Echec>;
}

const Ctx = createContext<StudioCtx | null>(null);
export function useStudio(): StudioCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStudio hors de <StudioProvider>');
  return c;
}

const CACHE = 'kami-contenu-v1';
function lireCache(): Contenu {
  try { const t = localStorage.getItem(CACHE); if (t) return normaliserContenu(JSON.parse(t)); } catch { /* cache absent */ }
  return CONTENU_DEFAUT;
}
function ecrireCache(c: Contenu) {
  try {
    // Le cache ne sert qu'à éviter un flash de couleurs : jamais d'œuvres privées dedans.
    localStorage.setItem(CACHE, JSON.stringify({ ...c, mur: c.mur.filter(m => m.public) }));
  } catch { /* stockage plein ou bloqué */ }
}

function fusion<T>(a: T, b: unknown): T {
  if (b === null || typeof b !== 'object' || Array.isArray(b)) return (b as T) ?? a;
  const base = (a && typeof a === 'object' && !Array.isArray(a) ? a : {}) as Record<string, unknown>;
  const sortie: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(b as Record<string, unknown>)) {
    sortie[k] = v && typeof v === 'object' && !Array.isArray(v) ? fusion(base[k], v) : v;
  }
  return sortie as T;
}

function appliquerLocal(c: Contenu, p: Patch): Contenu {
  const n: Contenu = { ...c, site: fusion(c.site, p.site), theme: fusion(c.theme, p.theme), commissions: fusion(c.commissions, p.commissions) };
  if (p.textes) {
    const t = { ...c.textes };
    for (const [k, v] of Object.entries(p.textes)) { if (v === null || v === '') delete t[k]; else t[k] = v; }
    n.textes = t;
  }
  return n;
}

export function StudioProvider({ children }: { children: ReactNode }) {
  const [contenu, setContenu] = useState<Contenu>(lireCache);
  const [charge, setCharge] = useState(false);
  const [indisponible, setIndisponible] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [edition, setEditionEtat] = useState(false);
  const [carnet, setCarnet] = useState<Carnet>({ notes: [] });
  const [idees, setIdees] = useState<Idee[]>([]);
  const [candidatures, setCandidatures] = useState<CandidatureServeur[]>([]);
  const [etat, setEtat] = useState<EtatSauvegarde>('repos');
  const [derniereSauvegarde, setDerniere] = useState<number | null>(null);
  const cle = useRef<string>('');
  const file = useRef<Patch>({});
  const minuteur = useRef<number | undefined>(undefined);
  const contenuRef = useRef(contenu);
  contenuRef.current = contenu;

  const recevoir = useCallback((brut: unknown, garderLocal = false) => {
    if (garderLocal && Object.keys(file.current).length) return;
    const c = normaliserContenu(brut);
    setContenu(c);
    ecrireCache(c);
  }, []);

  // Chargement du contenu public, puis reconnexion silencieuse si la clé est mémorisée sur l'appareil.
  useEffect(() => {
    let vivant = true;
    (async () => {
      const r = await lireContenuPublic();
      if (!vivant) return;
      if (r.ok) recevoir(r.contenu); else setIndisponible(true);
      setCharge(true);
      const m = cleMemorisee();
      if (m && r.ok) {
        const o = await ouvrirChambre(m.cle);
        if (!vivant) return;
        if (o.ok) { cle.current = m.cle; recevoir(o.contenu); setCarnet(normaliserCarnet(o.carnet)); setIdees(normaliserIdees(o.idees)); setCandidatures(normaliserCandidaturesServeur(o.candidatures)); setAdmin(true); }
        else if (o.err === 'cle') oublierCle();
      }
    })();
    return () => { vivant = false; };
  }, [recevoir]);

  const envoyer = useCallback(async () => {
    window.clearTimeout(minuteur.current);
    const patch = file.current;
    if (!Object.keys(patch).length || !cle.current) return;
    file.current = {};
    setEtat('envoi');
    const r = await sauverSite(cle.current, patch);
    if (r.ok) { setEtat('ok'); setDerniere(Date.now()); recevoir(r.contenu, true); } else setEtat('erreur');
  }, [recevoir]);

  const patcher = useCallback((p: Patch, immediat = false) => {
    setContenu(c => { const n = appliquerLocal(c, p); ecrireCache(n); return n; });
    file.current = fusion(file.current, p) as Patch;
    window.clearTimeout(minuteur.current);
    if (immediat) void envoyer(); else minuteur.current = window.setTimeout(() => void envoyer(), 700);
  }, [envoyer]);

  const ouvrir = useCallback<StudioCtx['ouvrir']>(async (saisie, durable) => {
    const r = await ouvrirChambre(saisie);
    if (!r.ok) return r;
    cle.current = saisie;
    memoriserCle(saisie, durable);
    recevoir(r.contenu);
    setCarnet(normaliserCarnet(r.carnet));
    setIdees(normaliserIdees(r.idees));
    setCandidatures(normaliserCandidaturesServeur(r.candidatures));
    setAdmin(true);
    return { ok: true };
  }, [recevoir]);

  const fermer = useCallback(() => {
    void envoyer();
    cle.current = '';
    oublierCle();
    setAdmin(false);
    setEditionEtat(false);
    setCarnet({ notes: [] });
    setIdees([]);
    setCandidatures([]);
    // On revient à la vue publique.
    void lireContenuPublic().then(r => { if (r.ok) recevoir(r.contenu); });
  }, [envoyer, recevoir]);

  const texte = useCallback((k: string, defaut: string) => contenu.textes[k] ?? defaut, [contenu.textes]);

  const ecrireTexte = useCallback((k: string, valeur: string, defaut: string) => {
    const v = valeur.trim();
    if (k.startsWith('site.')) { patcher({ site: { [k.slice(5)]: v } as Patch['site'] }, true); return; }
    patcher({ textes: { [k]: v === '' || v === defaut ? null : v } }, true);
  }, [patcher]);

  const ajouterOeuvre = useCallback<StudioCtx['ajouterOeuvre']>(async (blob, nom, meta, extra, progression) => {
    if (!cle.current) return { ok: false, err: 'cle' };
    const r = await televerser(cle.current, blob, nom, meta, extra, progression);
    if (!r.ok) return r;
    recevoir(r.contenu);
    return { ok: true, item: r.item };
  }, [recevoir]);

  const modifierOeuvres = useCallback<StudioCtx['modifierOeuvres']>(async patch => {
    if (!cle.current) return false;
    // Effet immédiat à l'écran, puis confirmation du serveur.
    setContenu(c => {
      let mur = c.mur.map(m => (patch.items?.[m.id] ? { ...m, ...patch.items[m.id] } : m));
      if (patch.ordre) {
        const parId = new Map(mur.map(m => [m.id, m]));
        const ordonne = patch.ordre.map(id => parId.get(id)).filter(Boolean) as MurItem[];
        mur = [...ordonne, ...mur.filter(m => !patch.ordre!.includes(m.id))];
      }
      return { ...c, mur };
    });
    setEtat('envoi');
    const r = await majMur(cle.current, patch);
    if (r.ok) { setEtat('ok'); setDerniere(Date.now()); recevoir(r.contenu, true); return true; }
    setEtat('erreur');
    return false;
  }, [recevoir]);

  const retirerOeuvre = useCallback<StudioCtx['retirerOeuvre']>(async id => {
    if (!cle.current) return false;
    const r = await supprimerOeuvre(cle.current, id);
    if (r.ok) { recevoir(r.contenu); setEtat('ok'); setDerniere(Date.now()); return true; }
    setEtat('erreur');
    return false;
  }, [recevoir]);

  const enregistrerCarnet = useCallback<StudioCtx['enregistrerCarnet']>(async notes => {
    if (!cle.current) return false;
    setCarnet({ notes });
    setEtat('envoi');
    const r = await sauverCarnet(cle.current, notes);
    if (r.ok) { setEtat('ok'); setDerniere(Date.now()); setCarnet(normaliserCarnet(r.carnet)); return true; }
    setEtat('erreur');
    return false;
  }, []);

  const envoyerIdee = useCallback<StudioCtx['envoyerIdee']>(async (texte, source) => {
    if (!cle.current) return false;
    const r = await ajouterIdee(cle.current, texte, source);
    if (!r.ok) return false;
    setIdees(normaliserIdees(r.idees));
    return true;
  }, []);

  const changerEtatIdee = useCallback<StudioCtx['changerEtatIdee']>(async (id, patch) => {
    if (!cle.current) return false;
    setIdees(l => (patch.supprimer ? l.filter(i => i.id !== id) : l.map(i => (i.id === id ? { ...i, ...(patch.fait !== undefined ? { fait: patch.fait } : {}) } : i))));
    const r = await majIdee(cle.current, id, patch);
    if (!r.ok) return false;
    setIdees(normaliserIdees(r.idees));
    return true;
  }, []);

  const nouvelleCle = useCallback<StudioCtx['nouvelleCle']>(async nouvelle => {
    if (!cle.current) return false;
    const r = await changerCle(cle.current, nouvelle);
    if (!r.ok) return false;
    cle.current = nouvelle;
    const m = cleMemorisee();
    memoriserCle(nouvelle, m?.durable ?? false);
    return true;
  }, []);

  const planete = useCallback<StudioCtx['planete']>(async corps => {
    if (!cle.current) return { ok: false, err: 'cle' };
    return reglagesPlanete(cle.current, corps);
  }, []);

  const avecCle = useCallback(<T,>(f: (c: string) => Promise<T>): Promise<T | Echec> => (cle.current ? f(cle.current) : Promise.resolve({ ok: false, err: 'cle' } as Echec)), []);
  const assistante = useCallback<StudioCtx['assistante']>(async (corps, signal) => {
    if (!cle.current) return { ok: false, err: 'cle' };
    return demanderAssistante(cle.current, corps, signal);
  }, []);

  const setEdition = useCallback((b: boolean) => { setEditionEtat(b); if (!b) void envoyer(); }, [envoyer]);

  // Avant de quitter la page, on termine l'enregistrement en cours.
  useEffect(() => {
    const quitter = () => { void envoyer(); };
    document.addEventListener('visibilitychange', quitter);
    window.addEventListener('pagehide', quitter);
    return () => { document.removeEventListener('visibilitychange', quitter); window.removeEventListener('pagehide', quitter); };
  }, [envoyer]);

  const valeur = useMemo<StudioCtx>(() => ({
    contenu, charge, indisponible, admin, edition, setEdition, carnet, idees, candidatures, etat, derniereSauvegarde,
    ouvrir, fermer, patcher, texte, ecrireTexte, ajouterOeuvre, modifierOeuvres, retirerOeuvre, enregistrerCarnet, envoyerIdee, changerEtatIdee, nouvelleCle, planete, assistante, avecCle,
  }), [contenu, charge, indisponible, admin, edition, setEdition, carnet, idees, candidatures, etat, derniereSauvegarde, ouvrir, fermer, patcher, texte, ecrireTexte, ajouterOeuvre, modifierOeuvres, retirerOeuvre, enregistrerCarnet, envoyerIdee, changerEtatIdee, nouvelleCle, planete, assistante, avecCle]);

  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}

/**
 * Texte du site que Joanna peut réécrire elle-même.
 * Hors édition : un texte normal. En édition : on clique et on tape, Entrée valide, Échap annule.
 */
export function Ed({ k, def, as, className }: { k: string; def: string; as?: ElementType; className?: string }) {
  const { contenu, edition, ecrireTexte } = useStudio();
  const Balise = (as ?? 'span') as ElementType;
  const valeur = k.startsWith('site.') ? ((contenu.site as unknown as Record<string, string>)[k.slice(5)] || def) : (contenu.textes[k] ?? def);
  if (!edition) return <Balise className={className}>{valeur}</Balise>;
  const touche = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
    if (e.key === 'Escape') { e.currentTarget.textContent = valeur; e.currentTarget.blur(); }
    e.stopPropagation();
  };
  return (
    <Balise
      className={`${className ?? ''} ed-champ`.trim()}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      role="textbox"
      aria-label="Texte modifiable"
      data-ed={k}
      onKeyDown={touche}
      onKeyUp={(e: KeyboardEvent<HTMLElement>) => e.stopPropagation()}
      onClick={(e: MouseEvent<HTMLElement>) => e.stopPropagation()}
      onBlur={(e: FocusEvent<HTMLElement>) => { const t = (e.currentTarget.textContent ?? '').trim(); if (t !== valeur) ecrireTexte(k, t, def); }}
    >{valeur}</Balise>
  );
}
