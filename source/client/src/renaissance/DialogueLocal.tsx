import { epreuveMahoraga } from '../../../shared/renaissance/mahoraga-dark-kami';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { VisageDarkKami } from './DarkKamiScene';
import type { SortieLocale } from './dark-local.worker';
import type { PoseDark } from '../../../shared/renaissance/noyau-dark-kami';
import { arreterVoixKami, lirePreferenceVoixLocale, parlerReponseDarkKami } from '../utils/voix-kami';
import { isStudioSoundEnabled } from '../utils/sound';
import './dialogue-local.css';

type Etat = 'depart' | 'chargement' | 'semantique' | 'repli' | 'protection' | 'erreur';
type Ligne = { auteur: 'Toi' | 'Dark Kami'; texte: string };

export default function DialogueLocal() {
  const [dialogue, setDialogue] = useState<Ligne[]>([]);
  const [saisie, setSaisie] = useState('');
  const [etat, setEtat] = useState<Etat>('depart');
  const [charge, setCharge] = useState(0);
  const [pose, setPose] = useState<PoseDark>('jauge');
  const [muet, setMuet] = useState(false);
  const [notes, setNotes] = useState(0);
  const [voix, setVoix] = useState(
    () => isStudioSoundEnabled() && lirePreferenceVoixLocale('dark').autoParole !== false,
  );
  const [parle, setParle] = useState(false);
  const [information, setInformation] = useState('');
  const [confirmer, setConfirmer] = useState(false);
  const [visee, setVisee] = useState('translate(0px,0px)');
  const autorise = useRef(voix);
  const moteur = useRef<Worker | null>(null);
  const attente = useRef(false);
  const minuterie = useRef<number | undefined>(undefined);
  const fil = useRef<HTMLOListElement>(null);
  const champ = useRef<HTMLTextAreaElement>(null);
  const pret = useRef(false);

  function arreter() {
    window.clearTimeout(minuterie.current);
    moteur.current?.terminate();
    moteur.current = null;
    attente.current = false;
    pret.current = false;
    arreterVoixKami();
  }
  useEffect(() => {
    arreterVoixKami();
    return arreter;
  }, []);
  useEffect(() => {
    if (fil.current) fil.current.scrollTop = fil.current.scrollHeight;
  }, [dialogue, etat]);

  function recommencer() {
    arreter();
    setDialogue([]);
    setSaisie('');
    setParle(false);
    setPose('jauge');
    setEtat('depart');
    setMuet(false);
    setNotes(0);
    setConfirmer(false);
    setCharge(0);
    setInformation('');
    champ.current?.focus();
  }
  function basculerVoix() {
    autorise.current = !autorise.current;
    setVoix(autorise.current);
    setInformation('');
    if (!autorise.current) {
      arreterVoixKami();
      setParle(false);
    }
  }
  function echec() {
    arreter();
    setParle(false);
    setEtat('erreur');
  }
  function creerMoteur() {
    const w = new Worker('/modeles/dark-8b71b26.js', { type: 'module', name: 'Dark Kami 8b71b26' });
    moteur.current = w;
    const interrompre = () => {
      if (moteur.current === w) echec();
    };
    w.onerror = interrompre;
    w.onmessageerror = interrompre;
    w.onmessage = ({ data: r }: { data: SortieLocale }) => {
      if (moteur.current !== w) return;
      if (r.type === 'charge') {
        setCharge(Math.floor((100 * r.octets) / 118308185));
        return;
      }
      if (r.type === 'erreur') {
        echec();
        return;
      }
      window.clearTimeout(minuterie.current);
      attente.current = false;
      if (r.statut !== 'protection') pret.current = r.statut === 'semantique';
      setEtat(r.statut === 'protection' && pret.current ? 'semantique' : r.statut);
      setPose(r.pose);
      setMuet(r.silence);
      setNotes(r.notes);
      // Le worker ne peut pas accéder à la mémoire de l’onglet.
      if (!r.silence && r.texte && r.texte !== '…' && r.statut !== 'protection') epreuveMahoraga('interaction');
      if (r.texte && r.texte !== '…') setDialogue((d) => [...d, { auteur: 'Dark Kami' as const, texte: r.texte }]);
      if (!r.silence && autorise.current && isStudioSoundEnabled() && r.texte && r.texte !== '…') {
        parlerReponseDarkKami(r.texte, {
          onExtrait: () => setInformation('Extrait vocal · réponse complète à l’écran'),
          onEtat: (e) => {
            if (moteur.current !== w) return;
            setParle(e.etat === 'parle');
            if (e.etat === 'texte') setInformation('Réponse écrite · voix indisponible pour cette phrase');
          },
        });
      }
    };
    return w;
  }
  function envoyer(e: FormEvent) {
    e.preventDefault();
    const texte = saisie.trim();
    if (!texte || attente.current || etat === 'erreur') return;
    arreterVoixKami();
    setParle(false);
    setInformation('');
    setConfirmer(false);
    attente.current = true;
    setEtat('chargement');
    setCharge(0);
    setSaisie('');
    setDialogue((d) => [...d.slice(-78), { auteur: 'Toi', texte }]);
    try {
      const w = moteur.current ?? creerMoteur();
      minuterie.current = window.setTimeout(() => {
        if (w === moteur.current) echec();
      }, 180000);
      w.postMessage(texte);
    } catch {
      echec();
    }
  }

  return (
    <main className="dk-local" data-version="8b71b26" data-moteur={etat}>
      <header>
        <a href="#today" aria-label="Retour au château">
          ‹ Château
        </a>
        <span>NEXUS</span>
        <button type="button" onClick={basculerVoix} aria-pressed={voix}>
          {voix ? 'Voix active' : 'Voix coupée'}
        </button>
      </header>
      <div className="dk-local-univers">
        <section
          className="dk-local-orbite"
          aria-label="Planète Dark Kami"
          onPointerMove={(e) => {
            if (e.pointerType === 'touch') return;
            const b = e.currentTarget.getBoundingClientRect();
            setVisee(
              'translate(' +
                ((e.clientX - b.left) / b.width - 0.5) * 9 +
                'px,' +
                ((e.clientY - b.top) / b.height - 0.5) * 7 +
                'px)',
            );
          }}
          onPointerLeave={() => setVisee('translate(0px,0px)')}
        >
          <div className="dk-local-astre">
            <VisageDarkKami
              pose={etat === 'chargement' ? 'ecoute' : pose}
              parle={parle}
              enFuite={false}
              viseeCss={visee}
              etiquette="Écrire à Dark Kami"
              onCliquer={() => champ.current?.focus()}
            />
          </div>
          <div className="dk-local-nom">
            <h1>Dark Kami</h1>
            <span>Éclipse · 8b71b26</span>
          </div>
        </section>
        <section className="dk-local-salon" aria-label="Conversation avec Dark Kami">
          <div className="dk-local-outils">
            <div className="dk-local-etat" role="status">
              {etat === 'erreur'
                ? 'Moteur interrompu'
                : etat === 'repli'
                  ? 'Mode limité · E5 indisponible'
                  : etat === 'chargement'
                    ? pret.current
                      ? 'Réflexion…'
                      : charge
                        ? 'Chargement du modèle · ' + charge + ' %'
                        : 'Ouverture du modèle…'
                    : etat === 'semantique'
                      ? 'E5 actif · sur cet appareil'
                      : etat === 'protection'
                        ? 'Protection locale'
                        : 'Discussion locale'}
            </div>
            <button type="button" onClick={() => setConfirmer((v) => !v)} disabled={!dialogue.length}>
              Nouveau fil
            </button>
          </div>
          {confirmer && (
            <div className="dk-local-confirm">
              Effacer ce fil et ses notes ?
              <button type="button" onClick={recommencer}>
                Effacer
              </button>
              <button type="button" onClick={() => setConfirmer(false)}>
                Annuler
              </button>
            </div>
          )}
          {!dialogue.length && (
            <div className="dk-local-debut">
              <span aria-hidden="true">✦</span>
              <h2>Entre nous, en orbite</h2>
              <p>
                Les messages restent sur cet appareil. Le fil et les notes disparaissent quand tu quittes la
                discussion.
              </p>
              <p>Premier envoi · environ 151 Mio à charger.</p>
            </div>
          )}
          <ol className="dk-local-fil" aria-live="polite" aria-label="Messages" ref={fil}>
            {dialogue.map((l, i) => (
              <li data-auteur={l.auteur} key={i}>
                <strong>{l.auteur}</strong>
                <p>{l.texte}</p>
              </li>
            ))}
          </ol>
          {etat === 'erreur' && (
            <div role="alert">
              La session locale s’est arrêtée. Vérifie la connexion et relance le moteur.
              <button type="button" onClick={() => setConfirmer(true)}>
                Recommencer
              </button>
            </div>
          )}
          {etat === 'repli' && (
            <p role="alert">Seules les règles locales répondent. Le modèle sera réessayé au prochain message.</p>
          )}
          <div className="dk-local-aide" role="status">
            <span>
              {muet ? 'Silence · écris « Tu peux reparler » pour reprendre' : information || 'Carnet de session'}
            </span>
            <span>
              {notes} {notes > 1 ? 'notes' : 'note'}
            </span>
          </div>
          <form onSubmit={envoyer}>
            <textarea
              ref={champ}
              rows={2}
              maxLength={1200}
              aria-label="Message à Dark Kami"
              placeholder="Parle à Dark Kami…"
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <button type="submit" disabled={!saisie.trim() || etat === 'chargement' || etat === 'erreur'}>
              Envoyer <span aria-hidden="true">↑</span>
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
