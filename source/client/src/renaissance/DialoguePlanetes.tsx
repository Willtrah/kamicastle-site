import {epreuveMahoraga} from '../../../shared/renaissance/mahoraga-dark-kami';
import { useState, useRef, useEffect, type FormEvent } from 'react';
import { creerFil, type Planete, type Source } from '../../../shared/renaissance/dialogue-planetes';
import type { PoseDark } from '../../../shared/renaissance/noyau-dark-kami';
import { Portraits } from './nexus/Portraits';
import type { OffreAnalysee, Statut } from '../../../shared/types';
import { catalogueActif, guide, type Lien } from './guide';

import { selectionnerCompagnon } from './nexus/compagnon';
import { surLePC, verifierPC, genererPC, parisDisponible, paris, genererParis } from './liaison-planetes';
import { arreterVoixKami, parlerReponseDarkKami, jouerCarillonKawaii } from '../utils/voix-kami';
import { isStudioSoundEnabled, setStudioSoundEnabled } from '../utils/sound';
import './dialogue-local.css';
import './dialogue-planetes.css';

type Ligne = { auteur: string; texte: string; liens?: Lien[] };
const origine: Record<Source, string> = {
  modele: 'Réponse du modèle',
  filtre: 'Réponse écartée · réflexes locaux',
  protection: 'Protection locale',
  secours: 'Modèle indisponible · réflexes locaux',
  reflexe: 'Réflexes locaux',
};
export default function DialoguePlanetes({
  planete,
  offres,
  statuts = {},
  chargement=false,
}: {
  chargement?:boolean;
  planete: Planete;
  offres: readonly OffreAnalysee[];
  statuts?: Readonly<Record<string, Statut>>;
}) {
  const disponibles=offres.filter(catalogueActif).length;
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
  const [depuisChambre] = useState(() => {
    try {
      return sessionStorage.getItem('genesis-retour') === '1' && !!sessionStorage.getItem('genesis-position');
    } catch { return false; }
  });
  const catalogue = useRef(offres),
    suivi = useRef(statuts),
    liens = useRef<Lien[]>([]);
  catalogue.current = offres;
  suivi.current = statuts;
  useEffect(() => selectionnerCompagnon(planete), [planete]);
  function nouveau() {
    const lire = guide(planete, () => catalogue.current, () => suivi.current);
    return creerFil(planete, (q) => {
      const rep = lire(q);
      liens.current = rep?.liens ?? [];
      return rep?.texte;
    });
  }
  const cerveau = useRef(nouveau()),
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
    const liste = fil.current;
    if (!liste) return;
    // Sur téléphone, une réponse avec plusieurs fiches peut dépasser la hauteur du fil.
    const reponse = liste.lastElementChild;
    if (reponse && reponse.clientHeight > liste.clientHeight) {
      liste.scrollTop += reponse.getBoundingClientRect().top - liste.getBoundingClientRect().top;
    } else liste.scrollTop = liste.scrollHeight;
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
    cerveau.current = nouveau();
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
  function envoyer(e: FormEvent) {
    e.preventDefault();
    void interroger(texte.trim());
  }
  async function interroger(brut: string, raccourci = false) {
    if (!brut || test || operation.current) return;
    const ctrl = new AbortController();
    operation.current = ctrl;
    arreterVoixKami();
    voix(false);
    alerter(false);
    demander(false);
    patienter(true);
    prevoir(false);
    if (!raccourci) ecrire('');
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
      liens.current = [];
      const r = await cerveau.current(
        brut,
        modele && !raccourci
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
        if(dark)epreuveMahoraga('interaction');
        const pistes = liens.current;
        maj((d) => [...d, { auteur: nom, texte: r.texte, liens: pistes }]);
        if (!pistes.length && document.documentElement.dataset.nexus !== 'true' &&
            sonVoulu.current && isStudioSoundEnabled()) {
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
        ? source === 'reflexe' && dialogue.at(-1)?.liens?.length
          ? 'Guide du château · local'
          : origine[source]
        : modele || 'Sur cet appareil';
  return (
    <main className="dk-local salon-planetes" data-planete={planete} data-moteur={source || 'depart'}>
      <header>
        {depuisChambre && !surLePC ? (
          <a
            href="#emeraude"
            onClick={() => { try { sessionStorage.removeItem('genesis-retour'); } catch { /* rien */ } }}
          >
            ‹ Chambre d’Émeraude
          </a>
        ) : (
          <a href={surLePC ? 'https://kamicastle.art/#today' : '#today'}>‹ Château</a>
        )}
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
            <button
              type="button"
              className="portrait-vs"
              aria-label={'Écrire à ' + nom}
              onClick={() => zone.current?.focus()}
            >
              <Portraits
                solo={planete}
                choix={planete}
                parle={parle || attente ? planete : null}
                humeur={pose}
                masse={0}
                pression={0}
                pause={silence}
              />
            </button>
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
              <h2>{dark ? 'On lit les petites lignes ?' : 'On cherche ta prochaine équipe ?'}</h2>
              <p>
                {dark
                  ? 'Je compare deux offres et je repère ce qui mérite une question au studio.'
                  : 'Je repère les offres qui collent à ton profil et je t’explique pourquoi.'}
              </p>
              <p>
                {modele === paris
                  ? 'Tes messages libres sont traités à Paris par Scaleway. Aucun détail personnel.'
                  : modele
                    ? 'Le modèle tourne sur ce PC.'
                    : 'Le mode léger répond sans téléchargement.'}{' '}
                Les boutons de recherche utilisent le catalogue sur cet appareil. Le fil s’efface à la sortie.
              </p>
            </div>
          )}
          <ol className="dk-local-fil" ref={fil} aria-live="polite" aria-label="Messages">
            {dialogue.map((l, i) => (
              <li data-auteur={l.auteur} key={i}>
                <strong>{l.auteur}</strong>
                <p>{l.texte}</p>
                {l.liens?.map((v) => (
                  <a className="piste-guide" key={v.href} href={v.href}
                    onClick={(event) => {
                      if (!depuisChambre || !v.href.startsWith('#offre/') ||
                          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      // La fiche réutilise le retour existant sans réécrire la position de Joanna.
                      try { sessionStorage.setItem('genesis-offre', v.href); } catch { /* stockage indisponible */ }
                    }}>
                    <span>{v.nom}</span>
                    {v.detail && <small>{v.detail}</small>}
                  </a>
                ))}
              </li>
            ))}
          </ol>
          <div className="missions-planetes" role="group" aria-label="Conseils sur cet appareil">
            <button type="button" disabled={test || attente || silence || (chargement && !disponibles)}
              onClick={() => void interroger(dark ? 'Comparer mes pistes' : 'Mes meilleures pistes', true)}>
              <span aria-hidden="true">{dark ? '◐' : '✦'}</span>
              {dark ? 'Comparer mes pistes' : 'Mes meilleures pistes'}
            </button>
            <button type="button" disabled={test || attente || silence || (chargement && !disponibles)}
              onClick={() => void interroger('Offres chez Ankama', true)}>Ankama</button>
            {dialogue.at(-2)?.texte==='Offres chez Ankama'&&<button type="button" className="autres-studios"
              disabled={test || attente || silence} onClick={() => void interroger('Autres studios', true)}>
              Explorer d’autres studios d’animation
            </button>}
          </div>
          {incident && <p role="alert">Réponse interrompue. Réessaie ou ouvre un nouveau fil.</p>}
          {parisDisponible && (!modele || modele === paris) && !test && !dialogue.length && (
            <div className="choix-pc">
              <button
                type="button"
                disabled={attente}
                onClick={() => {
                  cerveau.current = nouveau();
                  connecter(modele === paris ? '' : paris);
                }}
              >
                {modele === paris ? 'Rester en local' : 'Activer Paris'}
              </button>
              <small>
                {modele === paris
                  ? 'Le carnet et les recherches restent ici.'
                  : 'Paris transmet les messages libres et leur contexte à Scaleway.'}
              </small>
            </div>
          )}
          {!modele && !test && surLePC && (
            <div className="choix-pc">
              <button type="button" disabled={attente} onClick={() => sonder(true)}>
                Relier ce PC
              </button>
              <small>
                {absent ? 'Mode local. Nouveau fil pour réessayer Paris.' : 'Alternative locale avec Ollama.'}
              </small>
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
              {notes>0 ? notes+(notes>1?' notes':' note') : chargement ? 'Chargement des offres…' : disponibles+' offre'+(disponibles===1?'':'s')+' chargée'+(disponibles===1?'':'s')}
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
