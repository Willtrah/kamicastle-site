import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  reponse,
  type Critere,
  type Demande,
  type Recherche,
} from '../../../shared/dialogue-planete';
import { repondreCerveauKami, type PersonaKami, type EtatDiscoursKami } from '../../../shared/renaissance/cerveau-kami';
import type { OffreAnalysee } from '../../../shared/types';
import { texteCompagnon, useMasse } from './nexus/naissance';
import './recherche-kami.css';

interface RechercheKamiBarreProps {
  ouvert: boolean;
  nexus?: boolean;
  onBasculer: (ouvert: boolean) => void;
  demande: Demande | null;
  resultat: Recherche | null;
  offres?: readonly OffreAnalysee[];
  onSoumettre: (texte: string) => void;
  onRetirerCritere: (cle: string) => void;
  onReinitialiser: () => void;
  onOuvrirDarkKami?: () => void;
}

const EXEMPLES_KAMI = [
  'mes 3 meilleures offres',
  'salaires publiés',
  'layout à Paris',
  'conseil rythme Harmony',
] as const;

const EXEMPLES_DARK = [
  'quelles offres valent le coup ?',
  'ouvre ta porte interdite !',
  'salaires publiés',
  't’es adorable Dark Kami',
] as const;

/**
 * Barre de dialogue & recherche contextuelle « Demander à Kami / Dark Kami » intégrée aux Offres.
 * - S'appuie sur `cerveau-kami.ts` + `dialogue-planete.ts` : zéro « même pavé », zéro offre inventée ;
 * - Permet de basculer librement entre Planète Kami (chaleureuse) et Dark Kami (analytique & mordant) ;
 * - Filtre les offres en direct quand des critères sont détectés ET répond aux questions libres (salaires, studios, CV, 24 ips).
 */
export function RechercheKamiBarre({
  ouvert,
  onBasculer,
  demande,
  resultat,
  offres = [],
  onSoumettre,
  onRetirerCritere,
  onReinitialiser,
  onOuvrirDarkKami, nexus=true,
}: RechercheKamiBarreProps) {
  const masse = useMasse();
  const [saisie, setSaisie] = useState('');
  const [persona, setPersona] = useState<PersonaKami>('kami');
  const [reponseLibre, setReponseLibre] = useState<string>('');
  const [cameoTexte, setCameoTexte] = useState<string>('');
  const [offresSuggeres, setOffresSuggeres] = useState<string[]>([]);
  const historiqueRef = useRef<string[]>([]);
  const tourRef = useRef(0);
  const fil=useRef<EtatDiscoursKami|null>(null);

  const offresParId = useMemo(() => new Map(offres.map(o => [o.id, o])), [offres]);
  const actif = Boolean(demande && !demande.tout && demande.criteres.length > 0);
  const phraseBase = resultat ? reponse(resultat, false) : '';
  const phraseAffichee = reponseLibre || phraseBase;

  const traiterQuestion = (propre: string, p: PersonaKami = persona) => {
    const rep = repondreCerveauKami(propre, {
      offres,
      persona: p,
      tour: tourRef.current++,
      historiqueReponses: historiqueRef.current,
      demandePrecedente: demande,
      discoursPrecedent: fil.current,
    });
    fil.current=rep.discours;
    historiqueRef.current = [...historiqueRef.current, rep.texte].slice(-10);
    setReponseLibre(texteCompagnon(rep, masse));
    setCameoTexte(nexus && rep.cameo ? `${rep.cameo.de === 'kami' ? '✿ Planète Kami' : '◈ Dark Kami'} : ${rep.cameo.texte}` : '');
    setOffresSuggeres(rep.offresIds.slice(0, 3));

    // Synchronise aussi le filtre d'offres du tableau si des critères structurés ont été reconnus
    if (rep.demande && rep.demande.criteres.length > 0) {
      onSoumettre(propre);
    } else if (/^(tout|toutes les offres|montre tout|efface)$/i.test(propre)) {
      onSoumettre(propre);
    }
  };

  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    const propre = saisie.trim();
    if (!propre) return;
    traiterQuestion(propre);
    setSaisie('');
  };

  const cliquerExemple = (texte: string) => {
    traiterQuestion(texte);
    setSaisie('');
  };

  const toutEffacer = () => {
    fil.current=null;
    setReponseLibre('');
    setCameoTexte('');
    setOffresSuggeres([]);
    onReinitialiser();
  };

  if (!ouvert && !actif) {
    return null;
  }

  const exemples = persona === 'dark' ? EXEMPLES_DARK : EXEMPLES_KAMI;

  return (
    <section
      className={`recherche-kami-panneau${persona === 'dark' ? ' est-dark-kami' : ''}`}
      aria-label={persona === 'dark' ? 'Dialogue et recherche avec Dark Kami' : 'Recherche contextuelle avec Kami'}
    >
      <div className="recherche-kami-tete">
        <div className="recherche-kami-identite">
          <span className="recherche-kami-titre">
            {!nexus?'Recherche en français':persona === 'dark' ? '◈ Demander à Dark Kami' : '✿ Demander à Kami'}
          </span>
          {nexus&&<div className="recherche-kami-persona-switch" role="group" aria-label="Choisir le compagnon">
            <button
              type="button"
              className={persona === 'kami' ? 'is-active' : ''}
              aria-pressed={persona === 'kami'}
              onClick={() => setPersona('kami')}
            >
              PK {persona === 'kami' ? '🟢' : '○'}
            </button>
            <button
              type="button"
              className={persona === 'dark' ? 'is-active' : ''}
              aria-pressed={persona === 'dark'}
              onClick={() => setPersona('dark')}
            >
              DK {persona === 'dark' ? '🟢' : '○'}
            </button>
          </div>}
        </div>
        <div className="recherche-kami-actions-tete">
          {onOuvrirDarkKami && (
            <button
              type="button"
              className="recherche-kami-dark-scene"
              onClick={onOuvrirDarkKami}
            >
              ⚡ Scène Dark Kami
            </button>
          )}
          {(actif || reponseLibre) && (
            <button
              type="button"
              className="recherche-kami-reset"
              onClick={toutEffacer}
            >
              Toutes les offres
            </button>
          )}
          <button
            type="button"
            className="recherche-kami-fermer"
            onClick={() => onBasculer(false)}
            aria-label="Fermer la recherche Kami"
          >
            Fermer
          </button>
        </div>
      </div>

      <form className="recherche-kami-form" onSubmit={envoyer}>
        <label className="sr-only" htmlFor="recherche-kami-input">
          Pose une question ou décris ce que tu cherches en français naturel
        </label>
        <input
          id="recherche-kami-input"
          type="search"
          value={saisie}
          onChange={e => setSaisie(e.target.value)}
          placeholder={
            persona === 'dark'
              ? 'Pose une vraie question : studio, salaire, critique CV entre « guillemets »…'
              : actif
                ? 'Affiner : « Et en Suisse ? », « plutôt en CDI », « salaires »…'
                : 'Ex. « meilleures offres », « salaires », « layout à Paris », « conseil Harmony »…'
          }
        />
        <button type="submit" className="recherche-kami-envoyer" disabled={!saisie.trim()}>
          {persona === 'dark' ? 'Analyser' : 'Demander'}
        </button>
      </form>

      <div className="recherche-kami-exemples" role="group" aria-label="Exemples de demandes">
        {exemples.map(ex => (
          <button
            key={ex}
            type="button"
            className="recherche-kami-exemple"
            onClick={() => cliquerExemple(ex)}
          >
            «&nbsp;{ex}&nbsp;»
          </button>
        ))}
      </div>

      {demande && demande.criteres.length > 0 && (
        <div className="recherche-kami-criteres" role="list" aria-label="Critères actifs">
          {demande.criteres.map((c: Critere) => (
            <span key={c.cle} role="listitem" className={`recherche-kami-chip${c.negatif ? ' est-negatif' : ''}`}>
              <span>{c.negatif ? `sans ${c.libelle}` : c.libelle}</span>
              <button
                type="button"
                aria-label={`Retirer le critère ${c.libelle}`}
                onClick={() => onRetirerCritere(c.cle)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {phraseAffichee && (
        <div className="recherche-kami-reponse-bloc" role="status" aria-live="polite">
          <p className="recherche-kami-reponse">
            {phraseAffichee}
            {resultat && resultat.complets.length === 0 && resultat.proches.length > 0 && (
              <span className="recherche-kami-proches-note">
                {' '}
                Critères manquants indiqués sur chaque piste approchante.
              </span>
            )}
          </p>
          {cameoTexte && <p className="recherche-kami-cameo">{cameoTexte}</p>}
          {offresSuggeres.length > 0 && (
            <div className="recherche-kami-liens">
              {offresSuggeres.map(id => {
                const o = offresParId.get(id);
                if (!o) return null;
                return (
                  <a key={id} href={`#offre/${encodeURIComponent(id)}`} className="recherche-kami-offre-lien">
                    <strong>{o.entreprise.replace(/\s*\(fictif\)/gi, '')}</strong>
                    <span>{o.analyse.score} % ↗</span>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
