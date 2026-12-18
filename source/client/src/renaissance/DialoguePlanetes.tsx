import { useState, useRef, useEffect, type FormEvent } from 'react';
import { creerFil, type Planete, type Source } from '../../../shared/renaissance/dialogue-planetes';
import type { PoseDark } from '../../../shared/renaissance/noyau-dark-kami';
import { VisageDarkKami } from './DarkKamiScene';
import { KamiEnOrbite } from './KamiEnOrbite';
import { surLePC, verifierPC, genererPC, parisDisponible, paris, genererParis } from './liaison-planetes';
import { arreterVoixKami, parlerReponseDarkKami, jouerCarillonKawaii } from '../utils/voix-kami';
import { isStudioSoundEnabled, setStudioSoundEnabled } from '../utils/sound';
import './dialogue-local.css';
import './dialogue-planetes.css';

type Ligne = { auteur: string; texte: string };
const origine: Record<Source, string> = {
  modele: 'Réponse du modèle',
  filtre: 'Réponse écartée · réflexes locaux',
  protection: 'Protection locale',
  secours: 'Modèle indisponible · réflexes locaux',
  reflexe: 'Réflexes locaux',
};
export default function DialoguePlanetes({ planete }: { planete: Planete }) {
  const dark = planete === 'dark',
    nom = dark ? 'Dark Kami' : 'Kami';
  const [modele, connecter] = useState(parisDisponible ? paris : '');
  const [test, sonder] = useState(surLePC);
  const [absent, indisponible] = useState(false);
  const [dialogue, maj] = useState<Ligne[]>([]);
  const [texte, ecrire] = useState('');
  const [attente, patienter] = useState(false);
  const [silence, taire] = useState(false);
  const [pose, bouger] = useState<PoseDark>('jauge');
  const [notes, compter] = useState(0);
  const [source, indiquer] = useState<Source>();
  const [confirmer, demander] = useState(false);
  const [son, basculer] = useState(isStudioSoundEnabled);
  const [parle, voix] = useState(false);
  const [long, prevoir] = useState(false);
  const [incident, alerter] = useState(false);
  const cerveau = useRef(creerFil(planete)),
    operation = useRef<AbortController | null>(null);
  const zone = useRef<HTMLTextAreaElement>(null),
    fil = useRef<HTMLOListElement>(null);
  const sonVoulu = useRef(son);
  function sortir() {
    operation.current?.abort();
    operation.current = null;
    arreterVoixKami();
  }
  useEffect(() => {
    const precedent = document.title;
    document.title = nom + ' · Kami Castle';
    return () => {
      sortir();
      document.title = precedent;
    };
  }, [nom]);
  useEffect(() => {
    if (!test) return;
    const ctrl = new AbortController();
    const delai = setTimeout(() => ctrl.abort(), 4500);
    let actif = true;
    verifierPC(ctrl.signal)
      .then((m) => {
        if (actif) {
          connecter(m);
          indisponible(false);
        }
      })
      .catch(() => {
        if (actif) indisponible(true);
      })
      .finally(() => {
        clearTimeout(delai);
        if (actif) sonder(false);
      });
    return () => {
      actif = false;
      ctrl.abort();
      clearTimeout(delai);
    };
  }, [test]);
  useEffect(() => {
    if (fil.current) fil.current.scrollTop = fil.current.scrollHeight;
  }, [dialogue]);
  useEffect(() => {
    const liste = fil.current;
    if (!liste || typeof ResizeObserver === 'undefined') return;
    let suivre = true;
    const defilement = () => {
      suivre = liste.scrollHeight - liste.clientHeight - liste.scrollTop < 16;
    };
    const observer = new ResizeObserver(() => {
      if (suivre) liste.scrollTop = liste.scrollHeight;
    });
    observer.observe(liste);
    liste.addEventListener('scroll', defilement, { passive: true });
    return () => {
      observer.disconnect();
      liste.removeEventListener('scroll', defilement);
    };
  }, []);
  function effacer() {
    sortir();
    cerveau.current = creerFil(planete);
    if (parisDisponible) connecter(paris);
    indisponible(false);
    maj([]);
    ecrire('');
    patienter(false);
    indiquer(undefined);
    bouger('jauge');
    compter(0);
    taire(false);
    demander(false);
    voix(false);
    alerter(false);
    zone.current?.focus();
  }
  async function envoyer(e: FormEvent) {
    e.preventDefault();
    const brut = texte.trim();
    if (!brut || test || operation.current) return;
    const ctrl = new AbortController();
    operation.current = ctrl;
    arreterVoixKami();
    voix(false);
    alerter(false);
    demander(false);
    patienter(true);
    prevoir(false);
    ecrire('');
    // Les messages sensibles sont masqués avant le premier affichage.

    let montre = false;
    const ajouter = (question: string) => {
      maj((d) => [...d.slice(-78), { auteur: 'Toi', texte: question }]);
      montre = true;
    };
    const froid = setTimeout(() => {
      if (operation.current === ctrl) prevoir(true);
    }, 4500);
    const timer = setTimeout(() => ctrl.abort(), 110000);
    try {
      const r = await cerveau.current(
        brut,
        modele
          ? (demande, signal) => {
              ajouter(brut);
              return (modele === paris ? genererParis : genererPC)(demande, signal);
            }
          : undefined,
        ctrl.signal,
      );
      if (operation.current !== ctrl) return;
      if (r.source === 'secours') {
        connecter('');
        indisponible(true);
      }
      if (!montre) ajouter(r.masque ? '[Détail privé masqué]' : brut);
      indiquer(r.source);
      bouger(r.pose);
      compter(r.notes);
      taire(r.silence);
      if (r.texte && !r.silence && r.texte !== '…') {
        maj((d) => [...d, { auteur: nom, texte: r.texte }]);
        if (sonVoulu.current && isStudioSoundEnabled()) {
          if (dark) parlerReponseDarkKami(r.texte, { onEtat: (e) => voix(e.etat === 'parle') });
          else jouerCarillonKawaii(2);
        }
      }
    } catch {
      if (operation.current === ctrl) alerter(true);
    } finally {
      clearTimeout(timer);
      clearTimeout(froid);
      if (operation.current === ctrl) {
        operation.current = null;
        patienter(false);
      }
    }
  }
  const etat = test
    ? 'Connexion au PC…'
    : attente
      ? long
        ? 'Le modèle travaille encore…'
        : 'Réflexion…'
      : source && source !== 'modele'
        ? origine[source]
        : modele || 'Sur cet appareil';
  return (
    <main className="dk-local salon-planetes" data-planete={planete} data-moteur={source || 'depart'}>
      <header>
        <a href={surLePC ? 'https://kamicastle.art/#today' : '#today'}>‹ Château</a>
        <a className="autre-planete" href={dark ? '#kami' : '#dark-kami'}>
          {dark ? '✿ Kami' : '☾ Dark Kami'}
        </a>
        <button
          type="button"
          aria-pressed={son}
          onClick={() => {
            sonVoulu.current = !son;
            setStudioSoundEnabled(!son);
            basculer(!son);
            if (son) {
              arreterVoixKami();
              voix(false);
            }
          }}
        >
          {son ? 'Son actif' : 'Son coupé'}
        </button>
      </header>
      <div className="dk-local-univers">
        <section className="dk-local-orbite" aria-label={nom}>
          <div className="dk-local-astre">
            {dark ? (
              <VisageDarkKami
                etiquette="Écrire à Dark Kami"
                pose={attente ? 'ecoute' : pose}
                parle={parle}
                enFuite={false}
                viseeCss="translate(0px,0px)"
                onCliquer={() => zone.current?.focus()}
              />
            ) : (
              <button
                className="rose-en-orbite"
                type="button"
                aria-label="Écrire à Kami"
                onClick={() => zone.current?.focus()}
              >
                <KamiEnOrbite anime={parle} attente={attente} />
              </button>
            )}
          </div>
          <div className="dk-local-nom">
            <h1>{nom}</h1>
            <span>{dark ? 'Éclipse' : 'Aurore'}</span>
          </div>
        </section>
        <section className="dk-local-salon" aria-label={'Conversation avec ' + nom}>
          <div className="dk-local-outils">
            <div className="dk-local-etat" role="status">
              {etat}
            </div>
            <button
              type="button"
              disabled={!dialogue.length && !attente}
              onClick={() => demander(!confirmer)}
            >
              Nouveau fil
            </button>
          </div>
          {confirmer && (
            <div className="dk-local-confirm">
              Effacer ce fil et ses notes ?<button onClick={effacer}>Effacer</button>
              <button onClick={() => demander(false)}>Annuler</button>
            </div>
          )}
          {!dialogue.length && (
            <div className="dk-local-debut">
              <h2>{dark ? 'Tu as mon attention.' : 'Raconte-moi ton idée.'}</h2>
              <p>
                {dark
                  ? 'Je faisais semblant de dormir. Enfin… presque.'
                  : 'Même une toute petite idée. On peut commencer par une couleur.'}
              </p>
              <p>
                {modele === paris
                  ? 'Tes messages libres sont traités à Paris par Scaleway. Aucun détail personnel.'
                  : modele
                    ? 'Le modèle tourne sur ce PC.'
                    : 'Le mode léger répond sans téléchargement.'}{' '}
                Chaque planète a son propre fil, effacé en quittant la discussion.
              </p>
            </div>
          )}
          <ol className="dk-local-fil" ref={fil} aria-live="polite" aria-label="Messages">
            {dialogue.map((l, i) => (
              <li data-auteur={l.auteur} key={i}>
                <strong>{l.auteur}</strong>
                <p>{l.texte}</p>
              </li>
            ))}
          </ol>
          {incident && <p role="alert">Réponse interrompue. Réessaie ou ouvre un nouveau fil.</p>}
          {parisDisponible && (!modele || modele === paris) && !test && !dialogue.length && (
            <div className="choix-pc">
              <button
                type="button"
                disabled={attente}
                onClick={() => {
                  cerveau.current = creerFil(planete);
                  connecter(modele === paris ? '' : paris);
                }}
              >
                {modele === paris ? 'Rester en local' : 'Activer Paris'}
              </button>
              <small>
                {modele === paris
                  ? 'Le carnet reste sur cet appareil.'
                  : 'Paris transmet les messages libres et leur contexte à Scaleway.'}
              </small>
            </div>
          )}
          {!modele && !test && (
            <div className="choix-pc">
              <button type="button" disabled={attente} onClick={() => sonder(true)}>
                Relier ce PC
              </button>
              <small>
                {absent ? 'Mode local. Nouveau fil pour réessayer Paris.' : 'Alternative locale avec Ollama.'}
              </small>
              {dark && (
                <a href="#dark-kami-e5" title="Ancienne version · 151 Mio">
                  E5 · 151 Mio
                </a>
              )}
            </div>
          )}
          <div className="dk-local-aide" role="status">
            <span>
              {silence
                ? 'Silence · écris « Tu peux reparler »'
                : attente
                  ? long
                    ? 'Le réveil du modèle peut prendre une minute.'
                    : 'Réponse en cours…'
                  : modele
                    ? modele === paris
                      ? 'Paris · carnet local'
                      : 'Modèle sur ce PC'
                    : 'Carnet de session'}
            </span>
            <span>
              {notes} {notes > 1 ? 'notes' : 'note'}
            </span>
          </div>
          <form onSubmit={envoyer}>
            <textarea
              maxLength={1200}
              rows={2}
              ref={zone}
              value={texte}
              aria-label={'Message à ' + nom}
              onChange={(e) => ecrire(e.target.value)}
              placeholder={'Parle à ' + nom + '…'}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <button type="submit" disabled={!texte.trim() || attente || test}>
              Envoyer <span aria-hidden="true">↑</span>
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
