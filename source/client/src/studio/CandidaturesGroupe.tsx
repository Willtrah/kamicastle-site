import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { OffreAnalysee } from '../../../shared/types';
import {
  construireLettre,
  compterMots,
  LIBELLE_TON,
  TONS_LETTRE,
  type ConsignesLettre,
  type TonLettre,
} from '../../../shared/lettres';
import { profil } from '../../../shared/profil-joanna';
import { normaliserCle, type CandidatureServeur } from './api';
import { ajouterSegment, IconeMicro, MESSAGES_DICTEE, useDictee } from './BoiteIdees';
import { useStudio } from './Studio';
import { lireEtat } from '../state';
import './candidatures-groupe.css';

const INTERVALLE_SERVEUR_SEC = 90;

type Etat = 'brouillon' | 'attente' | 'envoi' | 'accepte' | 'incertain' | 'refuse' | 'doublon' | 'annule';
type Dossier = {
  offre: OffreAnalysee;
  emails: string[];
  email: string;
  texte: string;
  preuves: string[];
  choisi: boolean;
  relu: boolean;
  id: string;
  etat: Etat;
  tente: boolean;
  message: string;
  /** Figé avant le premier POST : un nouvel essai garde exactement le même contenu et identifiant. */
  piece?: { nom: string; taille: number } | null;
};
type DossierServeur = Omit<Dossier, 'offre' | 'emails' | 'preuves'> & { offre: string; titre: string; entreprise: string };
type FileServeur = { id: string; revision: number; etat: 'brouillon' | 'active' | 'pause' | 'annulee' | 'terminee'; dossiers: DossierServeur[]; historique?: CandidatureServeur[]; cv: { nom: string; taille: number } | null; prochainEnvoi: number; restants: number; estimationSecondes: number; cronActif?: boolean };
type Reponse = { ok?: boolean; err?: string; file?: FileServeur };

export function emailsCandidature(offre: OffreAnalysee): string[] {
  if (offre.origine !== 'reelle') return [];
  return [...new Set(offre.contacts.filter(c => c.type === 'email' && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(c.valeur)).map(c => c.valeur))];
}
function lienCandidature(offre: OffreAnalysee): string | null {
  const lien = offre.contacts.find(c => c.type === 'lien_candidature')?.valeur || offre.urlOrigine;
  try { const url = new URL(lien); return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : null; } catch { return null; }
}
/** Même normalisation que candidature_preparer() : l'objet ne peut être falsifié par le client. */
export function objetCandidature(titre: string): string {
  return `Candidature — ${Array.from(titre.replace(/[\r\n\x00-\x1f]/g, ' ')).slice(0, 180).join('')}`;
}
export function estimerDureeFile(nombre: number): string {
  if (nombre <= 1) return 'au prochain créneau disponible';
  const secondes = (nombre - 1) * INTERVALLE_SERVEUR_SEC;
  const minutes = Math.ceil(secondes / 60);
  return `au moins ${minutes} minutes`;
}
function libelleEtatServeur(etat: string): string {
  const libelles: Record<string, string> = {
    accepte: 'Acceptée par le transport',
    en_cours: 'Transmission en cours',
    attente: 'En attente de départ',
    incertain: 'Résultat incertain — vérifie ta boîte',
    doublon: 'Déjà envoyée pour cette offre',
    refuse: 'Refusée par le transport',
  };
  return libelles[etat] || etat;
}
function erreurCandidature(code: string | undefined): string {
  const messages: Record<string, string> = {
    cle: 'Rouvre ta chambre avant de continuer.',
    patience: 'Le plafond de cadence serveur est atteint. Aucun autre envoi n’a été lancé.',
    destinataire: 'Cette offre ou ce contact n’est plus autorisé dans le catalogue. Consulte son annonce d’origine.',
    doublon: 'Une candidature est déjà enregistrée pour cette offre. Aucun doublon envoyé.',
    verification_requise: 'Une tentative existe déjà. Vérifie ton courrier avant toute autre candidature à cette offre.',
    transport: 'Le transport n’a pas accepté cet email. La tentative reste enregistrée ; vérifie ton courrier.',
    cv: 'Le CV doit être un PDF de 5 Mo maximum.',
    texte: 'La lettre est vide ou trop longue.',
    bac: 'Cette version de test ne peut pas envoyer de candidature.',
    confirmation: 'La confirmation de cette candidature est incomplète.',
    conflit: 'La file a changé dans une autre fenêtre. Actualise son état avant de poursuivre.',
    file_active: 'Mets fin à la file en cours avant de modifier ses lettres.',
    relecture: 'Relis les lettres et leurs destinataires avant de lancer la file.',
  };
  return messages[code || ''] || 'L’envoi n’est pas confirmé. La série s’est arrêtée ; vérifie ton courrier avant de réessayer.';
}

/**
 * Point d'entrée privé : passer le catalogue ACTIF analysé, jamais les archives.
 * Aucun envoi à l'ouverture ni depuis un message de l'assistante. Joanna peut sélectionner
 * 100 % des offres éligibles sans plafond artificiel, personnaliser ses lettres avec Super Kami,
 * relire puis confirmer l'envoi dans une file progressive respectant la cadence Namecheap (90 s).
 */
export function CandidaturesGroupe({
  offres,
  archives = [],
  preparerAuMontage = false,
  postulerPartout = false,
}: {
  offres: readonly OffreAnalysee[];
  archives?: readonly OffreAnalysee[];
  preparerAuMontage?: boolean;
  /** Ouvre directement la feuille « Postuler partout » (bouton des offres ou carte de la chambre). */
  postulerPartout?: boolean;
}) {
  const { admin, avecCle } = useStudio();
  const uid = useId();
  const catalogue = useMemo(() => [...new Map(offres.filter(o => o.origine === 'reelle').map(o => [o.id, o])).values()], [offres]);
  const indexToutes = useMemo(() => new Map([...archives, ...offres].filter(o => o.origine === 'reelle').map(o => [o.id, o])), [offres, archives]);
  const eligibles = useMemo(() => catalogue.filter(o => emailsCandidature(o).length > 0), [catalogue]);
  const externes = useMemo(() => catalogue.filter(o => emailsCandidature(o).length === 0), [catalogue]);
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [cv, setCv] = useState<File | null>(null);
  const [cvEnCours, setCvEnCours] = useState(false);
  const [apercu, setApercu] = useState(false);
  const [confirme, setConfirme] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState('');
  const [fileServeur, setFileServeur] = useState<FileServeur | null>(null);
  const [charge, setCharge] = useState(false);
  const [sale, setSale] = useState(false);
  const [cvModifie, setCvModifie] = useState(false);

  // Studio Super Kami intégré pour personnaliser toutes les lettres d'un coup
  const [tonGlobal, setTonGlobal] = useState<TonLettre>('naturel');
  const [demandeLibre, setDemandeLibre] = useState('');
  const [inclure, setInclure] = useState('');
  const [eviter, setEviter] = useState('');
  const [studioKamiOuvert, setStudioKamiOuvert] = useState(false);
  /** « Postuler partout » : une feuille de confirmation unique, ou la démo qui n'envoie rien. */
  const [feuille, setFeuille] = useState<'fermee' | 'confirmer' | 'demo' | 'rafale'>(postulerPartout ? 'confirmer' : 'fermee');
  const [rafaleIndex, setRafaleIndex] = useState(0);
  const [faitesRafale, setFaitesRafale] = useState<ReadonlySet<string>>(() => {
    try { const { etat } = lireEtat(localStorage); return new Set(Object.entries(etat.statuts).filter(([, st]) => st === 'postule' || st === 'ecartee').map(([id]) => id)); } catch { return new Set(); }
  });
  const [copiee, setCopiee] = useState(false);
  const [demoPas, setDemoPas] = useState(0);

  const dictee = useDictee(segment => {
    setDemandeLibre(actuel => ajouterSegment(actuel, segment));
  });

  const vivant = useRef(true);
  const verrou = useRef(false);
  const requete = useRef<AbortController | null>(null);
  const lectureCv = useRef(0);
  const fichier = useRef<HTMLInputElement>(null);
  const annonce = useRef<HTMLDivElement>(null);
  const autoPrepareFait = useRef(false);
  const avecCleRef = useRef(avecCle); avecCleRef.current = avecCle;
  const catalogueRef = useRef(catalogue); catalogueRef.current = catalogue;
  const indexToutesRef = useRef(indexToutes); indexToutesRef.current = indexToutes;
  const derniereVersion = useRef(0);
  const sauvegarde = useRef<Promise<FileServeur | null> | null>(null);
  const donneesCourantes = useRef({ dossiers, cv, cvModifie }); donneesCourantes.current = { dossiers, cv, cvModifie };

  const appliquerFile = (file: FileServeur) => {
    derniereVersion.current = file.revision;
    setFileServeur(file);
    setDossiers(file.dossiers.map(d => {
      const connue = indexToutesRef.current.get(d.offre) ?? catalogueRef.current.find(o => o.id === d.offre);
      const offre = connue ?? { id: d.offre, titre: d.titre, entreprise: d.entreprise, origine: 'reelle', contacts: [{ type: 'email', valeur: d.email }], urlOrigine: '' } as OffreAnalysee;
      return { ...d, offre, emails: emailsCandidature(offre), preuves: ['Profil de Joanna'] };
    }));
    const accepteesIds = [...new Set([
      ...file.dossiers.filter(d => d.etat === 'accepte').map(d => d.offre),
      ...(file.historique ?? []).filter(h => h.etat === 'accepte').map(h => h.offre),
    ])];
    if (accepteesIds.length > 0) {
      window.dispatchEvent(new CustomEvent('kami:statut', { detail: { ids: accepteesIds, statut: 'postule' } }));
    }
  };
  const appeler = async (operation: string, donnees?: unknown, piece?: File | null): Promise<FileServeur> => {
    const resultat = await avecCleRef.current(async cle => {
      const corps = new FormData(); corps.set('operation', operation);
      if (donnees !== undefined) corps.set('donnees', JSON.stringify(donnees));
      if (piece) corps.set('cv', piece);
      const r = await fetch('/chambre/api.php?a=candidatures_file', { method: 'POST', headers: { 'X-Kami-Cle': normaliserCle(cle) }, body: corps, cache: 'no-store' });
      return await r.json() as Reponse;
    });
    if (!resultat.ok || !('file' in resultat) || !resultat.file) throw new Error(erreurCandidature(resultat.err));
    return resultat.file;
  };
  const enregistrer = async (): Promise<FileServeur | null> => {
    if (sauvegarde.current) { await sauvegarde.current; }
    const courant = donneesCourantes.current;
    const travail = appeler('sauver', { revision: derniereVersion.current, dossiers: courant.dossiers.map(d => ({ id: d.id, offre: d.offre.id, email: d.email, texte: d.texte, choisi: d.choisi, relu: d.relu })), retirerCv: courant.cvModifie && !courant.cv }, courant.cvModifie ? courant.cv : null)
      .then(file => {
        derniereVersion.current = file.revision;
        if (vivant.current) { setFileServeur(file); if (donneesCourantes.current.dossiers === courant.dossiers && donneesCourantes.current.cv === courant.cv) { setSale(false); setCvModifie(false); } }
        return file;
      }).catch((e: unknown) => { if (vivant.current) setMessage(e instanceof Error ? e.message : 'Enregistrement impossible.'); return null; })
      .finally(() => { if (sauvegarde.current === travail) sauvegarde.current = null; });
    sauvegarde.current = travail; return travail;
  };
  const enregistrerRef = useRef(enregistrer); enregistrerRef.current = enregistrer;

  useEffect(() => {
    vivant.current = true;
    return () => {
      vivant.current = false; lectureCv.current += 1; requete.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (admin) return;
    requete.current?.abort(); lectureCv.current += 1;
    setDossiers([]); setCv(null); setApercu(false); setConfirme(false);
    if (fichier.current) fichier.current.value = '';
  }, [admin]);
  useEffect(() => {
    if (!admin) return;
    let present = true;
    void appeler('etat').then(file => { if (present) { appliquerFile(file); setCharge(true); } }).catch((e: unknown) => { if (present) setMessage(e instanceof Error ? e.message : 'La file est indisponible.'); });
    return () => { present = false; };
  }, [admin]);
  useEffect(() => {
    if (!sale || !charge || !admin || occupe) return;
    const timer = window.setTimeout(() => { void enregistrerRef.current(); }, 600);
    return () => window.clearTimeout(timer);
  }, [dossiers, cv, sale, charge, admin, occupe]);
  useEffect(() => {
    if (!admin || fileServeur?.etat !== 'active') return;
    let present = true; let enCours = false;
    const avancer = async () => {
      if (enCours || document.hidden) return;
      enCours = true;
      try { const file = await appeler('avancer'); if (present) appliquerFile(file); }
      catch (e: unknown) { if (present) setMessage(e instanceof Error ? e.message : 'Suivi interrompu. Actualise la file avant toute nouvelle action.'); }
      finally { enCours = false; }
    };
    void avancer();
    const timer = window.setInterval(() => void avancer(), 15000);
    return () => { present = false; window.clearInterval(timer); };
  }, [admin, fileServeur?.etat]);

  const consignesCourantes = (): ConsignesLettre | undefined => {
    const net: ConsignesLettre = {
      ...(inclure.trim() ? { inclure: inclure.trim() } : {}),
      ...(eviter.trim() ? { eviter: eviter.trim() } : {}),
      ...(demandeLibre.trim() ? { demandeLibre: demandeLibre.trim() } : {}),
    };
    return net.inclure || net.eviter || net.demandeLibre ? net : undefined;
  };

  const preparer = () => {
    if (verrou.current || !admin || !charge || fileServeur?.etat === 'active' || fileServeur?.etat === 'pause') return;
    const consignes = consignesCourantes();
    setSale(true);
    // Fusion par offre : toutes les offres éligibles sont préparées et sélectionnées sans plafond.
    setDossiers(anciens => {
      const presents = new Set(anciens.map(d => d.offre.id));
      const ajouts = eligibles.filter(o => !presents.has(o.id)).map((offre): Dossier => {
        const emails = emailsCandidature(offre);
        const lettre = construireLettre(offre, profil, tonGlobal, consignes);
        return {
          offre,
          emails,
          email: emails[0]!,
          texte: lettre.texte,
          preuves: lettre.preuves,
          choisi: true,
          relu: false,
          id: crypto.randomUUID(),
          etat: 'brouillon',
          tente: false,
          message: '',
        };
      });
      return [...anciens, ...ajouts];
    });
    setApercu(false); setConfirme(false);
    setMessage(
      `Les ${eligibles.length} lettres personnalisées sont prêtes. Relis ou ajuste avec Super Kami avant l’aperçu final.`,
    );
  };

  useEffect(() => {
    if (preparerAuMontage && charge && admin && eligibles.length > 0 && !autoPrepareFait.current && dossiers.length === 0) {
      autoPrepareFait.current = true;
      preparer();
    }
  });

  const recomposerSelectionAvecKami = () => {
    if (verrou.current || occupe || fileServeur?.etat === 'active' || fileServeur?.etat === 'pause') return;
    setSale(true);
    if (dictee.ecoute) dictee.arreter();
    const consignes = consignesCourantes();
    const modifiees = dossiers.filter(d => d.choisi && d.etat === 'brouillon').length;
    setDossiers(anciens =>
      anciens.map(d => {
        if (!d.choisi || d.etat !== 'brouillon') return d;
        const lettre = construireLettre(d.offre, profil, tonGlobal, consignes);
        return { ...d, texte: lettre.texte, preuves: lettre.preuves, relu: false };
      }),
    );
    setApercu(false); setConfirme(false);
    setMessage(
      modifiees > 0
        ? `Super Kami a recomposé ${modifiees} lettre${modifiees > 1 ? 's' : ''} selon ton ton « ${LIBELLE_TON[tonGlobal]} »${consignes ? ' et les éléments attestés de ton profil' : ''}.`
        : 'Sélectionne au moins un brouillon non envoyé pour que Super Kami le recompose.',
    );
  };

  const selection = dossiers.filter(d => d.choisi && d.etat === 'brouillon');
  const nombre = selection.length;
  const prets = nombre > 0 && selection.every(d => d.relu && d.texte.trim().length > 0);
  const acceptes = useMemo(() => {
    const cles = new Set<string>();
    for (const d of dossiers) if (d.etat === 'accepte') cles.add(`${d.offre.id}|${d.email}`);
    for (const h of fileServeur?.historique ?? []) if (h.etat === 'accepte') cles.add(`${h.offre}|${h.to}`);
    return cles.size;
  }, [dossiers, fileServeur?.historique]);
  const historiqueRetrouve = useMemo(() => {
    const dejaDansFile = new Set(dossiers.map(d => `${d.offre.id}|${d.email}`));
    return (fileServeur?.historique ?? [])
      .filter(h => !dejaDansFile.has(`${h.offre}|${h.to}`))
      .map(h => {
        const connue = indexToutes.get(h.offre);
        return {
          ...h,
          titre: h.titre || connue?.titre || h.offre,
          entreprise: h.entreprise || connue?.entreprise || 'Studio',
        };
      });
  }, [dossiers, fileServeur?.historique, indexToutes]);

  const modifier = (id: string, patch: Partial<Pick<Dossier, 'choisi' | 'email' | 'texte' | 'relu'>>) => {
    if (verrou.current || fileServeur?.etat === 'active' || fileServeur?.etat === 'pause') return;
    setSale(true);
    setDossiers(ds => ds.map(d => d.id !== id ? d : {
      ...d, ...patch, ...(patch.email !== undefined || patch.texte !== undefined ? { relu: false } : {}),
    }));
    setApercu(false); setConfirme(false);
  };
  const choisirCv = async (piece: File | undefined) => {
    const generation = ++lectureCv.current;
    setSale(true); setCvModifie(true);
    setCv(null); setApercu(false); setConfirme(false); setCvEnCours(!!piece);
    if (!piece) { setCvEnCours(false); return; }
    try {
      const entete = await piece.slice(0, 5).text();
      if (!vivant.current || generation !== lectureCv.current) return;
      if (piece.size > 5 * 1024 * 1024 || entete !== '%PDF-') {
        setMessage('Choisis un vrai fichier PDF de 5 Mo maximum.');
        if (fichier.current) fichier.current.value = '';
      } else { setCv(piece); setMessage(`CV prêt : ${piece.name}. Il sera joint aux nouvelles candidatures de ce lot.`); }
    } catch { if (vivant.current && generation === lectureCv.current) setMessage('Ce fichier n’a pas pu être lu. Choisis-le à nouveau.'); }
    finally { if (vivant.current && generation === lectureCv.current) setCvEnCours(false); }
  };

  const envoyer = async () => {
    if (!admin || verrou.current || !confirme || !apercu || !prets || cvEnCours) return;
    verrou.current = true; setOccupe(true); setConfirme(false);
    try {
      const sauvegardee = await enregistrer();
      if (!sauvegardee) return;
      const file = await appeler('lancer', { revision: sauvegardee.revision, confirme: 'oui' });
      if (vivant.current) { appliquerFile(file); setApercu(false); setSale(false); setMessage('Ta sélection est enregistrée et autorisée. Les candidatures partent une par une, au rythme disponible.'); }
    } catch (e: unknown) { if (vivant.current) setMessage(e instanceof Error ? e.message : 'Le lancement n’est pas confirmé. Actualise la file avant de recommencer.'); }
    finally { verrou.current = false; if (vivant.current) setOccupe(false); }
  };
  const commanderFile = async (operation: 'pause' | 'reprendre' | 'annuler' | 'etat') => {
    if (verrou.current) return;
    verrou.current = true; setOccupe(true);
    try {
      const file = await appeler(operation);
      if (vivant.current) { appliquerFile(file); setSale(false); setMessage(operation === 'annuler' ? 'Les prochains envois sont annulés. Un message déjà transmis ne peut pas être rappelé.' : operation === 'pause' ? 'Pause enregistrée. Aucun nouveau message ne partira après celui déjà commencé.' : operation === 'reprendre' ? 'La file reprend avec les candidatures déjà autorisées.' : 'État de la file actualisé.'); }
    } catch (e: unknown) { if (vivant.current) setMessage(e instanceof Error ? e.message : 'Action non confirmée.'); }
    finally { verrou.current = false; if (vivant.current) setOccupe(false); }
  };
  const fileFigee = fileServeur?.etat === 'active' || fileServeur?.etat === 'pause';
  const bloque = occupe || fileFigee || !charge;

  // ── Postuler partout : un appui, une confirmation, et la file part (relecture une par une facultative). ──
  const partout = useMemo(() => {
    const dejaTraitees = new Set<string>();
    for (const d of dossiers) if (d.etat !== 'brouillon' && d.etat !== 'annule') dejaTraitees.add(d.offre.id);
    for (const h of fileServeur?.historique ?? []) if (['accepte', 'en_cours', 'attente', 'incertain'].includes(h.etat)) dejaTraitees.add(h.offre);
    return eligibles.filter(o => !dejaTraitees.has(o.id));
  }, [eligibles, dossiers, fileServeur?.historique]);
  const nomCv = cv?.name ?? (cvModifie ? null : fileServeur?.cv?.nom ?? null);
  const envoyerPartout = async () => {
    if (!admin || verrou.current || fileFigee || !charge || !partout.length || cvEnCours) return;
    verrou.current = true; setOccupe(true);
    try {
      const consignes = consignesCourantes();
      const cibles = new Set(partout.map(o => o.id));
      const presents = new Set(dossiers.map(d => d.offre.id));
      const complets: Dossier[] = [
        ...dossiers.map(d => (d.etat === 'brouillon' ? { ...d, choisi: cibles.has(d.offre.id) } : d)),
        ...partout.filter(o => !presents.has(o.id)).map((offre): Dossier => {
          const emails = emailsCandidature(offre);
          const lettre = construireLettre(offre, profil, tonGlobal, consignes);
          return { offre, emails, email: emails[0]!, texte: lettre.texte, preuves: lettre.preuves, choisi: true, relu: false, id: crypto.randomUUID(), etat: 'brouillon', tente: false, message: '' };
        }),
      ];
      setDossiers(complets);
      donneesCourantes.current = { ...donneesCourantes.current, dossiers: complets };
      const sauvee = await enregistrer();
      if (!sauvee) return;
      const file = await appeler('lancer', { revision: sauvee.revision, confirme: 'oui', express: 'oui' });
      if (vivant.current) {
        appliquerFile(file); setSale(false); setFeuille('fermee'); setApercu(false); setConfirme(false);
        setMessage(`C’est parti : ${partout.length} candidature${partout.length > 1 ? 's partent' : ' part'} une par une depuis joanna@kamicastle.art.`);
      }
    } catch (e: unknown) { if (vivant.current) setMessage(e instanceof Error ? e.message : 'Le lancement n’est pas confirmé. Actualise la file avant de recommencer.'); }
    finally { verrou.current = false; if (vivant.current) setOccupe(false); }
  };
  const relireAvant = () => {
    setFeuille('fermee');
    preparer();
    window.setTimeout(() => annonce.current?.focus(), 0);
  };
  // La démo déroule les départs sur l'écran seulement : aucun appel au serveur.
  useEffect(() => {
    if (feuille !== 'demo') { setDemoPas(0); return; }
    if (demoPas >= partout.length) return;
    const t = window.setTimeout(() => setDemoPas(n => n + 1), demoPas === 0 ? 700 : 450);
    return () => window.clearTimeout(t);
  }, [feuille, demoPas, partout.length]);
  // ── Rafale des formulaires : les offres sans adresse publiée, une par une, lettre copiée d'avance. ──
  const formulaires = useMemo(() => externes.filter(o => !faitesRafale.has(o.id)), [externes, faitesRafale]);
  const [listeRafale, setListeRafale] = useState<readonly OffreAnalysee[]>([]);
  const enCours = listeRafale[rafaleIndex];
  const lettreRafale = useMemo(() => (enCours ? construireLettre(enCours, profil, tonGlobal).texte : ''), [enCours, tonGlobal]);
  const lienRafale = enCours ? (enCours.contacts.find(c => c.type === 'lien_candidature')?.valeur || enCours.urlOrigine) : '';
  const ouvrirRafale = () => { setListeRafale(formulaires); setRafaleIndex(0); setCopiee(false); setFeuille('rafale'); };
  const copierEtOuvrir = async () => {
    if (!enCours) return;
    try { await navigator.clipboard.writeText(lettreRafale); setCopiee(true); } catch { setCopiee(false); }
    window.open(lienRafale, '_blank', 'noopener,noreferrer');
  };
  const suivanteRafale = (faite: boolean) => {
    if (faite && enCours) {
      setFaitesRafale(prev => new Set(prev).add(enCours.id));
      // App tient le suivi local : il enregistre « Postulé à la main » pour cette offre.
      window.dispatchEvent(new CustomEvent('kami:statut', { detail: { id: enCours.id, statut: 'postule' } }));
    }
    setCopiee(false);
    setRafaleIndex(i => i + 1);
  };
  const consentis = dossiers.filter(d => d.etat !== 'brouillon' && d.etat !== 'annule').length;
  const partis = dossiers.filter(d => ['accepte', 'incertain', 'refuse', 'doublon'].includes(d.etat)).length;
  const lettreDemo = useMemo(() => (feuille === 'demo' && partout[0] ? construireLettre(partout[0], profil, tonGlobal).texte : ''), [feuille, partout, tonGlobal]);

  if (!admin) return <p className="candidatures-groupe-verrou">Ouvre ta chambre pour préparer tes candidatures avec Super Kami.</p>;

  return <section className="candidatures-groupe" aria-labelledby={`${uid}-titre`}>
    <div className="cg-express">
      {fileFigee ? (
        <div className="cg-express-suivi" role="status">
          <strong>{partis} / {consentis} envoyée{partis > 1 ? 's' : ''}</strong>
          <span className="cg-express-barre" aria-hidden="true"><i style={{ width: `${consentis ? Math.round((partis / consentis) * 100) : 0}%` }} /></span>
          <small>{fileServeur?.etat === 'pause' ? 'En pause.' : fileServeur?.cronActif ? 'Le serveur continue même si tu fermes le site.' : 'Garde la chambre ouverte : l’envoi automatique du serveur n’est pas encore installé.'}</small>
        </div>
      ) : (
        <>
          <button type="button" className="postuler-bouton cg-express-bouton" disabled={bloque || !partout.length} onClick={() => setFeuille('confirmer')}>
            <span className="postuler-aura" aria-hidden="true" />
            <span className="postuler-texte">Postuler partout ({partout.length})</span>
          </button>
          <button type="button" className="cg-express-demo" disabled={!partout.length} onClick={() => setFeuille('demo')}>Voir la démo</button>
          <p className="cg-express-note">{partout.length ? 'Une lettre personnalisée par studio, envoyée depuis joanna@kamicastle.art.' : 'Aucune nouvelle offre avec un email publié pour l’instant.'}</p>
          {formulaires.length > 0 && (
            <div className="cg-express-formulaires">
              <button type="button" className="cg-express-demo" onClick={ouvrirRafale}>Enchaîner les formulaires ({formulaires.length})</button>
              <span>Les offres sans adresse : la lettre est copiée, tu colles, tu envoies, suivante.</span>
            </div>
          )}
        </>
      )}
    </div>

    {feuille === 'confirmer' && !fileFigee && (
      <div className="cg-feuille" role="dialog" aria-modal="false" aria-labelledby={`${uid}-feuille`}>
        <h3 id={`${uid}-feuille`}>Postuler partout</h3>
        <p className="cg-feuille-chiffre"><strong>{partout.length}</strong> candidature{partout.length > 1 ? 's' : ''}, une lettre personnalisée par studio, envoyée{partout.length > 1 ? 's' : ''} depuis <strong>joanna@kamicastle.art</strong>.</p>
        <ul className="cg-feuille-details">
          <li>Studios : {partout.slice(0, 6).map(o => o.entreprise).join(', ')}{partout.length > 6 ? ` et ${partout.length - 6} autres` : ''}.</li>
          <li>CV joint : {cvEnCours ? 'lecture…' : nomCv ?? 'aucun'}. <label className="cg-feuille-cv">{nomCv ? 'Changer' : 'Joindre mon CV (PDF)'}<input type="file" accept="application/pdf,.pdf" onChange={e => void choisirCv(e.target.files?.[0])} /></label></li>
          <li>Départs un par un, {estimerDureeFile(partout.length)} au total : c’est la limite de l’hébergement pour que les mails n’arrivent pas en spam.</li>
        </ul>
        <div className="cg-feuille-actions">
          <button type="button" className="postuler-bouton cg-express-bouton" disabled={occupe || !charge || !partout.length || cvEnCours} onClick={() => void envoyerPartout()}>
            <span className="postuler-aura" aria-hidden="true" />
            <span className="postuler-texte">{occupe ? 'Lancement…' : `Envoyer les ${partout.length} candidatures`}</span>
          </button>
          <button type="button" className="cg-feuille-lien" disabled={occupe} onClick={relireAvant}>Relire avant d’envoyer</button>
          <button type="button" className="cg-feuille-lien" disabled={occupe} onClick={() => setFeuille('fermee')}>Annuler</button>
        </div>
      </div>
    )}

    {feuille === 'rafale' && (
      <div className="cg-feuille cg-rafale" role="dialog" aria-modal="false" aria-labelledby={`${uid}-rafale`}>
        {enCours ? <>
          <p className="cg-rafale-compte">{rafaleIndex + 1} / {listeRafale.length}</p>
          <span className="cg-express-barre" aria-hidden="true"><i style={{ width: `${Math.round((rafaleIndex / listeRafale.length) * 100)}%` }} /></span>
          <h3 id={`${uid}-rafale`}>{enCours.entreprise}</h3>
          <p className="cg-rafale-titre">{enCours.titre}{/linkedin\.|indeed\.|glassdoor\./i.test(lienRafale) ? ' · formulaire non contrôlé par la veille' : ''}</p>
          <div className="cg-feuille-actions">
            <button type="button" className="postuler-bouton cg-express-bouton" onClick={() => void copierEtOuvrir()}>
              <span className="postuler-aura" aria-hidden="true" />
              <span className="postuler-texte">Copier la lettre et ouvrir le formulaire</span>
            </button>
          </div>
          <p className="cg-rafale-etat" role="status">{copiee ? 'Lettre copiée : colle-la dans le formulaire, joins ton CV, envoie.' : ''}</p>
          <details className="cg-demo-lettre"><summary>Voir la lettre</summary><pre>{lettreRafale}</pre></details>
          <div className="cg-feuille-actions">
            <button type="button" className="cg-feuille-lien cg-rafale-fait" onClick={() => suivanteRafale(true)}>C’est envoyé, suivante</button>
            <button type="button" className="cg-feuille-lien" onClick={() => suivanteRafale(false)}>Passer</button>
            <button type="button" className="cg-feuille-lien" onClick={() => setFeuille('fermee')}>Arrêter</button>
          </div>
        </> : <>
          <h3 id={`${uid}-rafale`}>Rafale terminée</h3>
          <p className="cg-feuille-chiffre">{listeRafale.filter(o => faitesRafale.has(o.id)).length} formulaire{listeRafale.filter(o => faitesRafale.has(o.id)).length > 1 ? 's' : ''} marqué{listeRafale.filter(o => faitesRafale.has(o.id)).length > 1 ? 's' : ''} « Postulé à la main ».</p>
          <div className="cg-feuille-actions"><button type="button" className="cg-feuille-lien" onClick={() => setFeuille('fermee')}>Fermer</button></div>
        </>}
      </div>
    )}

    {feuille === 'demo' && (
      <div className="cg-feuille cg-demo" role="dialog" aria-modal="false" aria-labelledby={`${uid}-demo`}>
        <h3 id={`${uid}-demo`}>Démo : rien n’est envoyé</h3>
        <p className="cg-feuille-chiffre">Voilà ce qui se passerait avec « Postuler partout » : <strong>{Math.min(demoPas, partout.length)} / {partout.length}</strong> parties.</p>
        <span className="cg-express-barre" aria-hidden="true"><i style={{ width: `${partout.length ? Math.round((Math.min(demoPas, partout.length) / partout.length) * 100) : 0}%` }} /></span>
        <ol className="cg-demo-liste">
          {partout.map((o, i) => (
            <li key={o.id} className={i < demoPas ? 'est-parti' : ''}>
              <span>{o.entreprise}</span><small>{emailsCandidature(o)[0]}</small><em>{i < demoPas ? 'Partie (démo)' : 'En attente'}</em>
            </li>
          ))}
        </ol>
        {lettreDemo && <details className="cg-demo-lettre"><summary>Exemple de lettre : {partout[0]?.entreprise}</summary><pre>{lettreDemo}</pre></details>}
        <div className="cg-feuille-actions">
          <button type="button" className="cg-feuille-lien" onClick={() => setFeuille('fermee')}>Fermer la démo</button>
          <button type="button" className="cg-feuille-lien" onClick={() => setDemoPas(0)}>Rejouer</button>
        </div>
      </div>
    )}

    <header className="cg-entete">
      <span className="cg-surtitre">Super Kami · Mes candidatures</span>
      <h2 id={`${uid}-titre`}>Tes prochains départs</h2>
      <p>Je prépare une lettre personnalisée pour <strong>chaque offre éligible</strong> à partir de ton profil. Tu choisis, tu relis, puis tu confirmes la sélection. Chaque candidature partira séparément depuis <strong>joanna@kamicastle.art</strong>.</p>
      <ol className="cg-etapes" aria-label="Étapes"><li>Préparer</li><li>Relire</li><li>Lancer</li></ol>
      <div className="cg-chiffres">
        <span><strong>{eligibles.length}</strong> avec email publié</span>
        <span><strong>{externes.length}</strong> via leur site</span>
        <span><strong>{acceptes}</strong> acceptées par le transport</span>
      </div>
      <div className="cg-entete-actions">
        <button type="button" className="cg-principal" disabled={bloque || !eligibles.length} onClick={preparer}>
          {dossiers.length ? 'Ajouter les nouvelles offres éligibles' : `Préparer les lettres des offres éligibles`}
        </button>
        {dossiers.length > 0 && (
          <button
            type="button"
            className="cg-bouton-kami"
            disabled={bloque}
            aria-expanded={studioKamiOuvert}
            onClick={() => setStudioKamiOuvert(v => !v)}
          >
            ✦ Parler à Super Kami pour personnaliser mes lettres
          </button>
        )}
      </div>
    </header>

    <div ref={annonce} tabIndex={-1} className="cg-retour" role="status" aria-live="polite">{message}</div>
    {!charge && <p>Je retrouve tes candidatures enregistrées… <button type="button" onClick={() => void appeler('etat').then(file => { appliquerFile(file); setCharge(true); setMessage('État retrouvé.'); }).catch((e: unknown) => setMessage(e instanceof Error ? e.message : 'La file reste indisponible.'))}>Réessayer</button></p>}
    {fileServeur && <div className="cg-suivi">
      <p>{sale ? 'Modifications en cours d’enregistrement…' : 'Enregistré dans ta chambre privée.'} {fileServeur.etat === 'terminee' && 'La file est terminée.'}{fileServeur.etat === 'annulee' && 'Les prochains envois ont été annulés.'}</p>
      {sale && <button type="button" disabled={occupe} onClick={() => void enregistrer()}>Enregistrer maintenant</button>}
      <button type="button" disabled={occupe || sale} onClick={() => void commanderFile('etat')}>Actualiser le suivi</button>
      {fileFigee && <>
        <p><strong>{fileServeur.restants} candidature{fileServeur.restants > 1 ? 's' : ''} en attente</strong> · {fileServeur.etat === 'pause' ? 'en pause' : `durée minimale estimée : ${Math.max(1, Math.ceil(fileServeur.estimationSecondes / 60))} min`}. La cadence tient compte des autres envois depuis le site ; elle ne garantit pas la réception.</p>
        <p>{fileServeur.cronActif ? 'Le suivi serveur est actif : après fermeture de cette page, la file est traitée toutes les cinq minutes.' : 'Garde cette page ouverte et visible pour faire avancer la file. En la quittant, tu conserves toute la sélection ; elle reprendra à ta prochaine ouverture.'}</p>
        <div className="cg-outils-boutons">
          <button type="button" disabled={occupe} onClick={() => void commanderFile(fileServeur.etat === 'active' ? 'pause' : 'reprendre')}>{fileServeur.etat === 'active' ? 'Mettre en pause' : 'Reprendre la file'}</button>
          <button type="button" disabled={occupe} onClick={() => void commanderFile('annuler')}>Annuler les prochains envois</button>
        </div>
        <p>Une transmission déjà commencée peut se terminer ; elle ne peut pas être rappelée.</p>
      </>}
    </div>}
    {dossiers.length > 0 && <>
      {studioKamiOuvert && (
        <section className="cg-kami-studio" aria-label="Personnaliser les lettres avec Super Kami">
          <div className="cg-kami-entete">
            <div>
              <h3>✦ Dis à Super Kami comment rédiger tes lettres</h3>
              <p>Indique les compétences ou productions à mettre en avant et celles à retirer. Je prépare des brouillons factuels à partir de ton CV ; aucune compétence inconnue n’est ajoutée. Pour une réécriture libre par IA, utilise le bouton Lettre de l’offre.</p>
            </div>
            <div className="cg-kami-tons" role="group" aria-label="Ton des lettres">
              {TONS_LETTRE.map(ton => (
                <button
                  type="button"
                  key={ton}
                  aria-pressed={tonGlobal === ton}
                  onClick={() => setTonGlobal(ton)}
                >
                  {LIBELLE_TON[ton]}
                </button>
              ))}
            </div>
          </div>

          <div className="cg-kami-champs">
            <label className="cg-kami-label">
              <span>Ta consigne libre à Super Kami (clavier ou micro)</span>
              <div className="cg-kami-micro-ligne">
                <input
                  type="text"
                  value={demandeLibre}
                  onChange={e => setDemandeLibre(e.target.value)}
                  placeholder="Ex. : Mets en avant mon acting et Harmony, mais ne parle pas de ma production en cours…"
                />
                <button
                  type="button"
                  className={dictee.ecoute ? 'cg-micro ecoute' : 'cg-micro'}
                  onClick={dictee.ecoute ? dictee.arreter : dictee.demarrer}
                  disabled={!dictee.disponible}
                  aria-pressed={dictee.ecoute}
                >
                  <IconeMicro />
                  <span>{dictee.ecoute ? 'Écoute…' : 'Dicter'}</span>
                </button>
              </div>
            </label>
            {dictee.provisoire && <p className="cg-kami-note">{dictee.provisoire}</p>}
            {dictee.erreur && <p className="cg-kami-note" role="alert">{MESSAGES_DICTEE[dictee.erreur]}</p>}

            <div className="cg-kami-duo">
              <label className="cg-kami-label">
                <span>Ce que je veux voir dans mes lettres</span>
                <input
                  type="text"
                  value={inclure}
                  onChange={e => setInclure(e.target.value)}
                  placeholder="Ex. : acting, Toon Boom Harmony, Wakfu…"
                />
              </label>
              <label className="cg-kami-label">
                <span>Ce que je ne veux pas voir</span>
                <input
                  type="text"
                  value={eviter}
                  onChange={e => setEviter(e.target.value)}
                  placeholder="Ex. : lip-sync, production en cours…"
                />
              </label>
            </div>
          </div>

          <div className="cg-kami-actions">
            <button type="button" className="cg-principal" disabled={bloque} onClick={recomposerSelectionAvecKami}>
              ✦ Adapter les {nombre} lettre{nombre > 1 ? 's' : ''} sélectionnée{nombre > 1 ? 's' : ''}
            </button>
          </div>
        </section>
      )}

      <div className="cg-outils">
        <label htmlFor={`${uid}-cv`}>CV commun, facultatif · PDF, 5 Mo maximum</label>
        <input ref={fichier} id={`${uid}-cv`} type="file" accept="application/pdf,.pdf" disabled={bloque} onChange={e => void choisirCv(e.target.files?.[0])} />
        <p>{cv ? `${cv.name} · ${Math.ceil(cv.size / 1024)} Ko` : fileServeur?.cv ? `${fileServeur.cv.nom} · enregistré` : 'Sans pièce jointe.'} Les lettres, les choix et le CV sont conservés dans ta chambre privée après enregistrement.</p>
        <p>
          <strong>{nombre}/{dossiers.length}</strong> sélectionnées pour l’envoi (aucun plafond de sélection — durée estimée de la file progressive : <strong>{estimerDureeFile(nombre)}</strong> à raison d’un départ toutes les {INTERVALLE_SERVEUR_SEC} s).
        </p>
        <div className="cg-outils-boutons">
          <button
            type="button"
            disabled={bloque}
            onClick={() => {
              setSale(true); setDossiers(ds => ds.map(d => (d.etat !== 'brouillon' ? d : { ...d, choisi: true })));
              setApercu(false); setConfirme(false);
            }}
          >
            Tout sélectionner ({dossiers.filter(d => d.etat === 'brouillon').length})
          </button>
          <button
            type="button"
            disabled={bloque}
            onClick={() => {
              setSale(true); setDossiers(ds => ds.map(d => ({ ...d, choisi: false })));
              setApercu(false); setConfirme(false);
            }}
          >
            Tout désélectionner
          </button>
          <button
            type="button"
            disabled={bloque || nombre === 0}
            onClick={() => {
              setSale(true); setDossiers(ds => ds.map(d => (d.choisi && d.etat === 'brouillon' && d.texte.trim() ? { ...d, relu: true } : d)));
              setApercu(false); setConfirme(false);
              setMessage(`Les ${nombre} lettres sélectionnées sont marquées comme relues. Tu peux ouvrir le récapitulatif final.`);
            }}
          >
            Valider les {nombre} lettres sélectionnées comme relues
          </button>
        </div>
      </div>
      <ol className="cg-liste">
        {dossiers.map((d, index) => <li key={d.id} className={`cg-dossier cg-etat-${d.etat}`}>
          <div className="cg-ligne-titre">
            <label className="cg-selection"><input type="checkbox" checked={d.choisi && d.etat !== 'accepte' && d.etat !== 'doublon'} disabled={bloque || d.etat !== 'brouillon'} onChange={e => modifier(d.id, { choisi: e.target.checked })} /><span>Sélectionner <strong>{d.offre.entreprise}</strong></span></label>
            <span className="cg-numero">{String(index + 1).padStart(2, '0')}</span>
          </div>
          <h3>{d.offre.titre}</h3>
          <p className="cg-statut">{d.message || 'Brouillon · à relire'}</p>
          <details>
            <summary>Relire le destinataire et la lettre · {compterMots(d.texte)} mots{d.relu ? ' · relue' : ''}</summary>
            <label htmlFor={`${uid}-email-${index}`}>À · email publié dans cette annonce</label>
            <select id={`${uid}-email-${index}`} value={d.email} disabled={bloque || d.etat !== 'brouillon'} onChange={e => modifier(d.id, { email: e.target.value })}>{d.emails.map(email => <option key={email} value={email}>{email}</option>)}</select>
            <p className="cg-objet"><strong>Objet :</strong> {objetCandidature(d.offre.titre)}</p>
            <label htmlFor={`${uid}-texte-${index}`}>Ta lettre personnalisée</label>
            <textarea id={`${uid}-texte-${index}`} rows={10} maxLength={7000} value={d.texte} disabled={bloque || d.etat !== 'brouillon'} onChange={e => modifier(d.id, { texte: e.target.value })} />
            <p className="cg-preuves">D’après ton profil : {d.preuves.join(' · ')}</p>
            {d.tente && <p>Cette tentative garde son texte, son destinataire, son identifiant et {d.piece ? `son CV (${d.piece.nom})` : 'son absence de pièce jointe'} pour éviter un double envoi.</p>}
            <label className="cg-selection"><input type="checkbox" checked={d.relu} disabled={bloque || !d.texte.trim() || d.etat !== 'brouillon'} onChange={e => modifier(d.id, { relu: e.target.checked })} /><span>J’ai relu cette lettre et son destinataire.</span></label>
            {lienCandidature(d.offre) && <a href={lienCandidature(d.offre)!} target="_blank" rel="noopener noreferrer">Consulter l’annonce d’origine ↗</a>}
          </details>
        </li>)}
      </ol>
      {!fileFigee && <button type="button" className="cg-principal" disabled={bloque || !prets || cvEnCours} onClick={() => { setApercu(true); setConfirme(false); }}>Voir le récapitulatif de {nombre} candidature{nombre > 1 ? 's' : ''}</button>}
      {!prets && nombre > 0 && <p>Relis et valide chaque lettre sélectionnée pour ouvrir le récapitulatif.</p>}
      {apercu && <div className="cg-confirmation">
        <h3>Dernière relecture avant le départ</h3>
        <p><strong>Expéditrice :</strong> Joanna Albert &lt;joanna@kamicastle.art&gt;</p>
        <p>Un email distinct sera envoyé à chacun des {nombre} destinataires ci-dessous, sans copie aux autres entreprises ({estimerDureeFile(nombre)}).</p>
        {selection.map(d => <details key={d.id} open>
          <summary>{d.offre.entreprise} · {d.email}</summary>
          <p><strong>Objet :</strong> {objetCandidature(d.offre.titre)}</p>
          <p><strong>CV :</strong> {cv?.name || fileServeur?.cv?.nom || 'Aucune pièce jointe'}</p>
          <p className="cg-lettre-apercu">{d.texte}</p>
        </details>)}
        <label className="cg-selection"><input type="checkbox" checked={confirme} disabled={bloque} onChange={e => setConfirme(e.target.checked)} /><span>J’autorise l’envoi réel des {nombre} candidatures ci-dessus, avec ces destinataires, ces lettres et ces pièces jointes.</span></label>
        <button type="button" className="cg-principal" disabled={!confirme || occupe || !prets || cvEnCours} onClick={() => void envoyer()}>Confirmer et envoyer {nombre} candidature{nombre > 1 ? 's' : ''}</button>
      </div>}

    </>}
    {historiqueRetrouve.length > 0 && <section className="cg-historique" aria-label="Candidatures enregistrées sur le serveur">
      <h3>Candidatures retrouvées ({historiqueRetrouve.length})</h3>
      <p>Déjà enregistrées dans ton journal privé sur le serveur (hors file en cours).</p>
      <ul>
        {historiqueRetrouve.map((h, i) => (
          <li key={`${h.id || h.offre}-${h.to}-${i}`} className={`cg-historique-item cg-etat-${h.etat}`}>
            <div>
              <strong>{h.entreprise}</strong> · <a href={`#offre/${encodeURIComponent(h.offre)}`}>{h.titre}</a>
              {h.to && <small>{h.to}</small>}
            </div>
            <span className="cg-historique-etat">
              {libelleEtatServeur(h.etat)}
              {h.t > 0 && <> · {new Date(h.t * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</>}
            </span>
          </li>
        ))}
      </ul>
    </section>}
    {externes.length > 0 && <details className="cg-externes"><summary>{externes.length} offres à candidater sur leur site</summary><p>Aucun email de candidature n’est publié pour ces offres. Super Kami n’invente aucune adresse et ne remplit pas les formulaires externes.</p><ul>{externes.map(o => <li key={o.id}>{lienCandidature(o) ? <a href={lienCandidature(o)!} target="_blank" rel="noopener noreferrer">{o.entreprise} · {o.titre} ↗</a> : <span>{o.entreprise} · {o.titre}</span>}</li>)}</ul></details>}
    {catalogue.length === 0 && <p>Aucune offre active disponible pour le moment. Actualise la veille depuis la page Offres.</p>}
  </section>;
}

export default CandidaturesGroupe;
