import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { OffreAnalysee } from '../../../shared/types';
import { profil } from '../../../shared/profil-joanna';
import {
  construireLettre,
  compterMots,
  LIBELLE_TON,
  nettoyerTitre,
  TONS_LETTRE,
  type ConsignesLettre,
  type TonLettre,
} from '../../../shared/lettres';
import { enregistrerBrouillon, lireBrouillon, type StockageBrouillons } from '../../../shared/lettres-brouillons';
import { ajouterSegment, IconeMicro, MESSAGES_DICTEE, useDictee } from '../studio/BoiteIdees';
import { useStudio } from '../studio/Studio';
import { normaliserCle } from '../studio/api';
import SuperKamiAvatar from '../studio/SuperKamiAvatar';
import './lettre.css';
import { EnvoiCandidature } from './Candidature';

// BÊTA seulement : le brouillon sous calque, chargé à la demande (rien de plus dans l'Original).
const BrouillonCalque = lazy(() => import('../beta/BrouillonCalque'));
const enBeta = () => typeof document !== 'undefined' && document.documentElement.dataset.kamiVersion === 'beta';

/** Export historique conservé pour les autres écrans et les reprises d'IA. */
export function genererLettre(offre: OffreAnalysee, consignes?: ConsignesLettre): string {
  return construireLettre(offre, profil, 'naturel', consignes).texte;
}

function stockageLocal(): StockageBrouillons | null {
  try { return window.localStorage; } catch { return null; }
}
type Edition = { texte: string; ton: TonLettre; consignes?: ConsignesLettre };
type EtatSauvegarde = 'proposition' | 'sauve' | 'erreur';
type PropositionKami = { texte: string; conseil: string; sources: string[]; consignes?: ConsignesLettre; ton: TonLettre };

const SUGGESTIONS_INCLURE = [
  'Mon goût pour l’acting et le jeu des personnages',
  'Ma régularité sur Toon Boom Harmony en production',
  'Mon énergie pour le travail d’équipe en studio',
];

const SUGGESTIONS_EVITER = [
  'production',
  'lip-sync',
  'rigging 2D',
];

/** Raison lisible d'un refus du service de rédaction (catégories fermées renvoyées par le serveur, jamais son texte). */
export function raisonFournisseur(diagnostic: unknown): string {
  if (!diagnostic || typeof diagnostic !== 'object') return '';
  const d = diagnostic as { http?: unknown; curl?: unknown; type?: unknown };
  const http = typeof d.http === 'number' ? d.http : 0;
  const type = typeof d.type === 'string' ? d.type : '';
  if (http === 401 || http === 403 || type === 'authentication_error' || type === 'permission_error') return ' Cause : la clé Anthropic de Planète Kami est refusée.';
  if (http === 429 || type === 'rate_limit_error') return ' Cause : trop de demandes en peu de temps chez Anthropic. Réessaie dans une minute.';
  if (http === 529 || type === 'overloaded_error') return ' Cause : le service Anthropic est surchargé. Réessaie dans un moment.';
  if (d.curl === 28) return ' Cause : Anthropic a mis trop de temps à répondre.';
  if (http === 400 || type === 'invalid_request_error') return ' Cause : Anthropic a refusé la demande (crédit du compte ou réglage à vérifier).';
  if (http >= 500) return ' Cause : incident temporaire chez Anthropic.';
  return '';
}

export function LettreDialogue({ offre, onFermer }: { offre: OffreAnalysee; onFermer: () => void }) {
  // Changer d'offre monte une session distincte, jamais le texte de l'offre précédente.
  return <EditeurLettre key={offre.id} offre={offre} onFermer={onFermer} />;
}

function EditeurLettre({ offre, onFermer }: { offre: OffreAnalysee; onFermer: () => void }) {
  const { admin, avecCle } = useStudio();
  const [session] = useState(() => {
    const sauvegarde = lireBrouillon(stockageLocal(), offre.id);
    return {
      edition: {
        texte: sauvegarde?.texte ?? genererLettre(offre),
        ton: sauvegarde?.ton ?? 'naturel',
        consignes: sauvegarde?.consignes,
      } as Edition,
      restaure: sauvegarde !== null,
    };
  });
  const [edition, setEdition] = useState<Edition>(session.edition);
  const [sauvegarde, setSauvegarde] = useState<EtatSauvegarde>(session.restaure ? 'sauve' : 'proposition');
  const [message, setMessage] = useState('');
  const [remplacement, setRemplacement] = useState<TonLettre | null>(null);
  const [historique, setHistorique] = useState({ retour: 0, avance: 0 });
  const [kamiOuvert, setKamiOuvert] = useState(admin);
  const [demandeLibre, setDemandeLibre] = useState(session.edition.consignes?.demandeLibre ?? '');
  const [inclure, setInclure] = useState(session.edition.consignes?.inclure ?? '');
  const [eviter, setEviter] = useState(session.edition.consignes?.eviter ?? '');
  const [retourKami, setRetourKami] = useState<string | null>(null);
  const [composition, setComposition] = useState(false);
  const [apercuKami, setApercuKami] = useState<PropositionKami | null>(null);
  const requete = useRef<AbortController | null>(null);
  const consigneZone = useRef<HTMLTextAreaElement>(null);
  const apercuZone = useRef<HTMLDivElement>(null);

  const dictee = useDictee(segment => {
    setDemandeLibre(actuel => ajouterSegment(actuel, segment).slice(0, 1600));
  });

  const zone = useRef<HTMLTextAreaElement>(null);
  const dialogue = useRef<HTMLDivElement>(null);
  const fermeRef = useRef(onFermer);
  const editionRef = useRef(edition);
  const copies = useRef<number | undefined>(undefined);
  const retour = useRef<Edition[]>([]);
  const avance = useRef<Edition[]>([]);
  const derniereSaisie = useRef(0);
  fermeRef.current = onFermer;
  editionRef.current = edition;

  useEffect(() => {
    const precedent = document.activeElement;
    const debordement = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    (consigneZone.current ?? zone.current)?.focus({ preventScroll: true });
    const clavier = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); fermeRef.current(); return; }
      if (event.key !== 'Tab') return;
      const actifs = Array.from(dialogue.current?.querySelectorAll<HTMLElement>('button:not([disabled]), textarea, summary, a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]') ?? [])
        .filter(element => element.getClientRects().length > 0);
      const premier = actifs[0]; const dernier = actifs.at(-1);
      if (event.shiftKey && (document.activeElement === premier || !dialogue.current?.contains(document.activeElement))) { event.preventDefault(); dernier?.focus(); }
      else if (!event.shiftKey && (document.activeElement === dernier || !dialogue.current?.contains(document.activeElement))) { event.preventDefault(); premier?.focus(); }
    };
    // Capture : Échap ferme cette feuille avant une éventuelle fiche d'offre en dessous.
    document.addEventListener('keydown', clavier, true);
    return () => {
      clearTimeout(copies.current);
      requete.current?.abort();
      document.removeEventListener('keydown', clavier, true);
      document.body.style.overflow = debordement;
      if (precedent instanceof HTMLElement && precedent.isConnected) precedent.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (admin) return;
    requete.current?.abort();
    requete.current = null;
    setComposition(false);
    setApercuKami(null);
    setRetourKami(null);
    setKamiOuvert(false);
    dictee.arreter();
  }, [admin, dictee.arreter]);

  const consignesActuelles = (): ConsignesLettre | undefined => {
    const net: ConsignesLettre = {
      ...(inclure.trim() ? { inclure: inclure.trim() } : {}),
      ...(eviter.trim() ? { eviter: eviter.trim() } : {}),
      ...(demandeLibre.trim() ? { demandeLibre: demandeLibre.trim() } : {}),
    };
    return net.inclure || net.eviter || net.demandeLibre ? net : undefined;
  };

  const memoriser = (suivante: Edition) => {
    editionRef.current = suivante;
    setEdition(suivante);
    // Écriture synchrone après chaque geste : fermer aussitôt ne perd pas le dernier mot.
    setSauvegarde(enregistrerBrouillon(stockageLocal(), offre.id, suivante.texte, suivante.ton, new Date(), suivante.consignes) ? 'sauve' : 'erreur');
    setMessage('');
  };
  const compteurHistorique = () => setHistorique({ retour: retour.current.length, avance: avance.current.length });
  const modifier = (suivante: Edition, saisie = false) => {
    const maintenant = Date.now();
    if (!saisie || maintenant - derniereSaisie.current > 650 || !retour.current.length) {
      retour.current.push(editionRef.current);
      if (retour.current.length > 60) retour.current.shift();
    }
    derniereSaisie.current = saisie ? maintenant : 0;
    avance.current = [];
    memoriser(suivante);
    compteurHistorique();
  };
  const parcourir = (sens: 'retour' | 'avance') => {
    const origine = sens === 'retour' ? retour.current : avance.current;
    const destination = sens === 'retour' ? avance.current : retour.current;
    const precedente = origine.pop();
    if (!precedente) return;
    destination.push(editionRef.current);
    derniereSaisie.current = 0;
    memoriser(precedente);
    compteurHistorique();
    zone.current?.focus();
  };

  const composerAvecKami = async () => {
    if (!admin || requete.current) return;
    if (dictee.ecoute) dictee.arreter();
    const consignes = consignesActuelles();
    const consigne = [consignes?.demandeLibre, consignes?.inclure && `À mettre en avant : ${consignes.inclure}`, consignes?.eviter && `À éviter : ${consignes.eviter}`].filter(Boolean).join('\n');
    if (!consigne.trim()) { consigneZone.current?.focus(); return; }
    const controle = new AbortController();
    const editionDemandee = editionRef.current;
    // Le serveur abandonne à 85 s : la page attend un peu plus pour recevoir sa réponse.
    const delai = window.setTimeout(() => controle.abort(), 95_000);
    requete.current = controle;
    setComposition(true); setRetourKami(null); setApercuKami(null);
    // Mémoriser la demande ne remplace jamais le texte en cours.
    memoriser({ ...editionRef.current, consignes });
    try {
      const resultat = await avecCle(async cle => {
        const headers: Record<string, string> = { 'Content-Type': 'application/json', 'X-Kami-Cle': normaliserCle(cle) };
        if (import.meta.env.DEV) headers['X-Kami-Bac'] = 'test';
        const reponse = await fetch(new URL('chambre/api.php?a=lettre-proposer', document.baseURI), {
          method: 'POST', headers, cache: 'no-store', signal: controle.signal,
          body: JSON.stringify({ offreId: offre.id, consigne, texteActuel: editionDemandee.texte.slice(0, 6000), ton: editionDemandee.ton, consentement: true }),
        });
        const json: unknown = await reponse.json();
        return json;
      });
      if (controle.signal.aborted) return;
      const contenu = resultat && typeof resultat === 'object' ? resultat as Record<string, unknown> : {};
      if (contenu.ok !== true) {
        const erreur = contenu.err;
        setRetourKami(erreur === 'cle' ? 'Ouvre ta chambre avec ta clé pour retrouver Super Kami.' : erreur === 'lettre_quota' ? 'La pause du jour est atteinte. Ta lettre reste ici, tu peux la modifier à la main.' : erreur === 'lettre_offre_absente' ? 'Cette annonce n’est plus dans le catalogue. Tu peux conserver et modifier ta lettre.' : `La rédaction avec Super Kami est indisponible pour le moment. Ta lettre reste intacte ; la proposition classique est toujours disponible.${raisonFournisseur(contenu.diagnostic)}`);
        return;
      }
      if (typeof contenu.texte !== 'string' || !contenu.texte.trim() || contenu.texte.length > 2500 || typeof contenu.conseil !== 'string' || !Array.isArray(contenu.sources) || !contenu.sources.every((s: unknown) => typeof s === 'string')) throw new Error('reponse');
      setApercuKami({ texte: contenu.texte, conseil: contenu.conseil, sources: contenu.sources, consignes, ton: editionDemandee.ton });
      window.setTimeout(() => apercuZone.current?.focus({ preventScroll: true }), 0);
    } catch {
      if (!controle.signal.aborted) setRetourKami('Je n’ai pas pu terminer cette proposition. Ta lettre reste intacte. Réessaie ou continue à la main.');
    } finally {
      window.clearTimeout(delai);
      if (requete.current === controle) { requete.current = null; setComposition(false); }
    }
  };

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(edition.texte);
      setMessage('Lettre copiée.');
      clearTimeout(copies.current);
      copies.current = window.setTimeout(() => setMessage(''), 2500);
    } catch {
      zone.current?.focus(); zone.current?.select();
      setMessage('Texte sélectionné. Utilise Copier sur ton appareil.');
    }
  };
  const telecharger = () => {
    const url = URL.createObjectURL(new Blob([edition.texte], { type: 'text/plain;charset=utf-8' }));
    const lien = document.createElement('a');
    const studio = offre.entreprise.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').slice(0, 55);
    lien.href = url; lien.download = `lettre-joanna-${studio || 'candidature'}.txt`;
    document.body.append(lien); lien.click(); lien.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const proposition = construireLettre(offre, profil, edition.ton);
  const mots = compterMots(edition.texte);
  const aConsignes = Boolean(inclure.trim() || eviter.trim() || demandeLibre.trim());

  return createPortal(
    <div className="lettre-fond" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onFermer(); }}>
      <div ref={dialogue} className="lettre" role="dialog" aria-modal="true" aria-labelledby="lettre-titre" aria-describedby="lettre-aide">
        <header className="lettre-entete">
          <div className="lettre-entete-texte">
            <div className="lettre-kicker">
              <span className="lettre-orbe" aria-hidden="true" />
              <span>L’atelier des lettres</span>
            </div>
            <h2 id="lettre-titre">Quelques mots, à ta façon.</h2>
            <p id="lettre-aide" className="lettre-aide">{nettoyerTitre(offre.titre)}<span>{offre.entreprise}</span></p>
          </div>
          <button type="button" className="lettre-fermer" onClick={onFermer} aria-label="Fermer la lettre">×</button>
        </header>

        <div className="lettre-outils">
          <div className="lettre-tons" role="group" aria-label="Ton de la proposition">
            {TONS_LETTRE.map(ton => (
              <button
                type="button"
                key={ton}
                aria-pressed={edition.ton === ton}
                onClick={() => { if (ton !== edition.ton) setRemplacement(ton); }}
              >
                {LIBELLE_TON[ton]}
              </button>
            ))}
            {admin && <button
              type="button"
              className={`lettre-bouton-kami${kamiOuvert || aConsignes ? ' actif' : ''}`}
              aria-expanded={kamiOuvert}
              onClick={() => setKamiOuvert(v => !v)}
            >
              Parler à Kami
            </button>}
          </div>
          <div className="lettre-historique" role="group" aria-label="Historique du texte">
            <button type="button" disabled={!historique.retour} onClick={() => parcourir('retour')} aria-label="Annuler la dernière modification" title="Annuler">↶</button>
            <button type="button" disabled={!historique.avance} onClick={() => parcourir('avance')} aria-label="Rétablir la modification" title="Rétablir">↷</button>
          </div>
        </div>

        {!admin && <p className="lettre-acces">Ta lettre classique est prête à modifier. Ouvre ta chambre pour la composer avec Super Kami.</p>}
        {admin && kamiOuvert && (
          <section className="lettre-kami-studio" aria-label="Guider Super Kami pour personnaliser la lettre">
            <div className="lettre-kami-bulle">
              <div className="lettre-kami-avatar"><SuperKamiAvatar evolue actif={composition} parle={dictee.parle} /></div>
              <div>
                <strong>On trouve les mots ensemble ?</strong>
                <p>Dis-moi ce que tu veux mettre en avant, ce que tu préfères éviter. Je prépare une lettre courte à partir de ton parcours et de cette annonce.</p>
              </div>
            </div>

            <div className="lettre-kami-dictee">
              <label className="lettre-kami-champ" htmlFor="lettre-demande">Ce que je veux, ce que je ne veux pas</label>
                <div className="lettre-kami-input-bar">
                  <textarea
                    id="lettre-demande"
                    ref={consigneZone}
                    rows={3}
                    maxLength={1600}
                    value={demandeLibre}
                    onChange={e => setDemandeLibre(e.target.value)}
                    placeholder="J’aimerais un ton simple, parler de mon acting et de Harmony, sans citer ma production en cours…"
                    aria-describedby="lettre-confidentialite"
                  />
                  <button
                    type="button"
                    className={`lettre-micro-btn${dictee.ecoute ? ' ecoute' : ''}`}
                    onClick={dictee.ecoute ? dictee.arreter : dictee.demarrer}
                    disabled={!dictee.disponible || composition}
                    aria-pressed={dictee.ecoute}
                    title={dictee.ecoute ? 'Arrêter la dictée vocale' : 'Dicter à Super Kami au micro'}
                  >
                    <IconeMicro />
                    <span>{dictee.ecoute ? 'Arrêter' : 'Dicter'}</span>
                  </button>
                </div>
              <p className="lettre-kami-note">{dictee.disponible ? 'La dictée utilise le service vocal de ton navigateur. Tu peux relire avant de demander la lettre.' : 'La dictée n’est pas disponible dans ce navigateur. Tu peux écrire ici.'}</p>
              {dictee.provisoire && <p className="lettre-kami-provisoire">{dictee.provisoire}</p>}
              {dictee.erreur && <p className="lettre-kami-erreur" role="alert">{MESSAGES_DICTEE[dictee.erreur]}</p>}
            </div>

            <details className="lettre-kami-precisions"><summary>Préciser mes envies</summary><div className="lettre-kami-grille">
              <div className="lettre-kami-col">
                <label className="lettre-kami-champ">
                  <span>Ce que je veux voir dans la lettre</span>
                  <input
                    type="text"
                    maxLength={350}
                    value={inclure}
                    onChange={e => setInclure(e.target.value)}
                    placeholder="Ex. : mon sens du rythme, mon goût pour l'acting…"
                  />
                </label>
                <div className="lettre-kami-puces">
                  {SUGGESTIONS_INCLURE.map(sug => (
                    <button
                      type="button"
                      key={sug}
                      onClick={() => setInclure(actuel => (actuel.includes(sug) ? actuel : actuel ? `${actuel}, ${sug}` : sug))}
                    >
                      + {sug}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lettre-kami-col">
                <label className="lettre-kami-champ">
                  <span>Ce que je ne veux pas voir</span>
                  <input
                    type="text"
                    maxLength={350}
                    value={eviter}
                    onChange={e => setEviter(e.target.value)}
                    placeholder="Ex. : lip-sync, production en cours, rigging…"
                  />
                </label>
                <div className="lettre-kami-puces eviter">
                  {SUGGESTIONS_EVITER.map(mot => (
                    <button
                      type="button"
                      key={mot}
                      onClick={() => setEviter(actuel => (actuel.includes(mot) ? actuel : actuel ? `${actuel}, ${mot}` : mot))}
                    >
                      − Sans {mot}
                    </button>
                  ))}
                </div>
              </div>
            </div></details>

            <p id="lettre-confidentialite" className="lettre-kami-note">En demandant une proposition, tu transmets tes consignes, cette lettre, l’annonce et les faits de ton profil à Anthropic. Aucun e-mail de ta boîte n’est lu.</p>
            <div className="lettre-kami-actions">
              <button type="button" className="lettre-kami-composer" onClick={() => void composerAvecKami()} disabled={composition || !aConsignes}>
                {composition ? 'Kami cherche les mots…' : 'Préparer ma lettre avec Kami'}
              </button>
              {composition && <button type="button" onClick={() => { requete.current?.abort(); requete.current = null; setComposition(false); setRetourKami('Demande interrompue. Ta lettre n’a pas changé.'); }}>Interrompre</button>}
              {aConsignes && (
                <button
                  type="button"
                  onClick={() => {
                    setDemandeLibre('');
                    setInclure('');
                    setEviter('');
                    setRetourKami(null);
                    setApercuKami(null);
                    memoriser({ ...editionRef.current, consignes: undefined });
                  }}
                  disabled={composition}
                >
                  Effacer mes consignes
                </button>
              )}
              <p className="lettre-kami-statut" role="status" aria-live="polite">{composition ? 'Je prépare une proposition. Tu pourras la relire avant de la garder.' : retourKami}</p>
            </div>
            {apercuKami && <div className="lettre-kami-apercu" ref={apercuZone} tabIndex={-1} aria-label="Proposition de Super Kami">
              <h3>Voilà ma proposition.</h3>
              <p>{apercuKami.conseil}</p>
              <div className="lettre-kami-texte">{apercuKami.texte}</div>
              <details><summary>Les faits du profil utilisés</summary><ul>{apercuKami.sources.map(source => <li key={source}>{source}</li>)}</ul></details>
              <div className="lettre-kami-actions">
                <button type="button" className="lettre-kami-composer" onClick={() => { modifier({ texte: apercuKami.texte, ton: apercuKami.ton, consignes: apercuKami.consignes }); setApercuKami(null); setRetourKami('Proposition ajoutée à ta feuille. Relis-la et ajuste les derniers mots ; tu peux aussi annuler.'); zone.current?.focus(); }}>Garder cette proposition</button>
                <button type="button" onClick={() => { setApercuKami(null); consigneZone.current?.focus(); }}>Revoir mes consignes</button>
              </div>
            </div>}
          </section>
        )}

        {remplacement !== null && <div className="lettre-confirmation" role="group" aria-label="Confirmer le remplacement du texte">
          <p>Remplacer le texte par la proposition « {LIBELLE_TON[remplacement].toLowerCase()} » ? Tu pourras annuler ce changement.</p>
          <button type="button" onClick={() => { modifier({ texte: construireLettre(offre, profil, remplacement).texte, ton: remplacement, consignes: consignesActuelles() }); setRemplacement(null); zone.current?.focus(); }}>Remplacer le texte</button>
          <button type="button" onClick={() => setRemplacement(null)}>Garder mon texte</button>
        </div>}

        <div className="lettre-feuille">
          <div className="lettre-feuille-entete">
            <label className="lettre-label" htmlFor="lettre-texte">Feuille de candidature — prête à relire et modifier</label>
            <span className="lettre-signature-badge">Signée {profil.identite.prenom_nom}</span>
          </div>
          <textarea id="lettre-texte" ref={zone} value={edition.texte} spellCheck lang="fr" rows={13}
            onChange={event => modifier({ ...edition, texte: event.target.value }, true)}
            onKeyDown={event => {
              if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
              if (event.key.toLowerCase() === 'z') { event.preventDefault(); parcourir(event.shiftKey ? 'avance' : 'retour'); }
              else if (event.key.toLowerCase() === 'y') { event.preventDefault(); parcourir('avance'); }
            }} />
          <div className="lettre-meta"><span className={mots > 110 ? 'lettre-compteur long' : 'lettre-compteur'}>{mots} mots{mots > 110 ? ' · Tu peux encore raccourcir.' : ' · L’essentiel suffit.'}</span>
            <button type="button" onClick={() => setRemplacement(edition.ton)}>Repartir de la proposition</button></div>
        </div>
        {enBeta() && <Suspense fallback={null}><BrouillonCalque offre={offre} texte={edition.texte}/></Suspense>}
        <details className="lettre-sources"><summary>Les repères du profil pour cette offre</summary>
          <ul>{proposition.preuves.map(preuve => <li key={preuve}>{preuve}</li>)}</ul>
          <p>Extraits du profil de Joanna, à comparer avec ta lettre. La proposition classique est un modèle local. Vérifie tes ajouts avant de candidater.</p>
        </details>
        <EnvoiCandidature offre={offre} texte={edition.texte} />
        <footer className="lettre-pied">
          <p className={sauvegarde === 'erreur' ? 'lettre-sauvegarde erreur' : 'lettre-sauvegarde'}>{sauvegarde === 'sauve' ? 'Brouillon conservé sur cet appareil.' : sauvegarde === 'erreur' ? 'Sauvegarde indisponible : copie ou télécharge ton texte avant de fermer.' : 'À relire et à personnaliser. Aucun envoi sans ta confirmation.'}</p>
          <div className="lettre-actions">
            <button type="button" className="lettre-copier" onClick={() => void copier()} disabled={!edition.texte.trim()}>Copier le message</button>
            <button type="button" onClick={telecharger} disabled={!edition.texte.trim()}>Fichier texte</button>
            <button type="button" onClick={() => window.print()} disabled={!edition.texte.trim()}>Imprimer / PDF</button>
          </div>
          <p className="lettre-message" role="status" aria-live="polite">{message}</p>
        </footer>
        <div className="lettre-impression"><p className="lettre-objet">Candidature — {nettoyerTitre(offre.titre)}<br />{offre.entreprise}</p><p>{edition.texte}</p></div>
      </div>
    </div>, document.body,
  );
}
