import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useStudio } from './Studio';
import { normaliserCle } from './api';
import SuperKamiAvatar from './SuperKamiAvatar';
import './courrier.css';

const MAX_SELECTION = 8;

type Entete = {
  id: string;
  sujet: string;
  expediteur: string;
  date: string;
  nonLu?: boolean;
  recuLe?: string | null;
  technique?: boolean;
};

type EtatIa = {
  disponible: boolean;
  fournisseur: string;
  limiteJour: number;
  restant: number;
};

type SourceIa = { id: string; sujet: string };

type Reponse = {
  ok: boolean;
  err?: string;
  connectee?: boolean;
  messages?: Entete[];
  total?: number;
  aujourdHui?: number;
  jour?: string;
  fuseau?: string;
  ia?: EtatIa;
  message?: Entete & { texte: string };
  reponse?: string;
  sources?: SourceIa[];
  partiel?: boolean;
};

const ERREURS: Record<string, string> = {
  cle: 'Rouvre ta chambre pour accéder au courrier.',
  boite_non_connectee: 'Connecte d’abord ta boîte Joanna.',
  boite_imap_indisponible: 'La lecture des emails est indisponible sur cet hébergement.',
  boite_connexion: 'Connexion refusée ou serveur indisponible. Vérifie le mot de passe de la boîte Joanna.',
  boite_reconnecter: 'La clé de la chambre a changé ou la connexion doit être renouvelée. Reconnecte ta boîte avec son mot de passe.',
  boite_message_absent: 'Ce message a changé ou a été déplacé. Actualise la liste.',
  patience: 'Trop de tentatives. Patiente quelques minutes.',
  boite_patience: 'Cinq tentatives de connexion ont déjà été effectuées. Patiente quinze minutes.',
  boite_confirmation: 'Confirme la connexion et saisis le mot de passe de la boîte Joanna.',
  boite_ia_consentement: 'Coche l’autorisation avant de confier les emails sélectionnés à Kami.',
  boite_ia_question: 'Écris une question (1 200 caractères maximum).',
  boite_ia_selection: 'Sélectionne entre 1 et 8 emails à confier à Kami.',
  boite_ia_non_configuree: 'Active d’abord la clé Anthropic dans le tiroir « La clé » pour interroger Kami sur tes emails.',
  boite_ia_quota: 'Le quota de questions courrier (6 par heure, 20 par jour) est atteint. Réessaie plus tard.',
  boite_ia_indisponible: 'Le raisonnement avancé ne répond pas pour le moment. Réessaie dans un instant.',
  boite_ia_reponse: 'La réponse reçue était incomplète. Réessaie avec moins d’emails sélectionnés.',
  boite_ia_compteur: 'Le compteur du raisonnement avancé est momentanément indisponible.',
};

const QUESTIONS_RAPIDES = [
  'Résume-moi ces messages',
  'Y a-t-il une réponse d’entreprise ou un entretien ?',
  'Quels messages demandent une réponse de ma part ?',
] as const;

function selectionInitiale(liste: Entete[]): string[] {
  const nonTechniques = liste.filter(m => !m.technique).slice(0, 5).map(m => m.id);
  if (nonTechniques.length > 0) return nonTechniques;
  return liste.slice(0, Math.min(5, liste.length)).map(m => m.id);
}

/** Les emails restent uniquement en mémoire de ce tiroir, jamais dans le carnet ou le stockage navigateur. */
export default function Courrier() {
  const { avecCle } = useStudio();
  const [connectee, setConnectee] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<Entete[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [aujourdHui, setAujourdHui] = useState<number | null>(null);
  const [ia, setIa] = useState<EtatIa | null>(null);
  const [message, setMessage] = useState<Reponse['message']>();
  const [erreur, setErreur] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [consentement, consentir] = useState(false);
  const [regler, setRegler] = useState(false);

  const [selectionIds, setSelectionIds] = useState<string[]>([]);
  const [question, setQuestion] = useState('');
  const [reponseIa, setReponseIa] = useState<{ reponse: string; sources: SourceIa[]; partiel: boolean } | null>(null);

  const mot = useRef<HTMLInputElement>(null);
  const requete = useRef<AbortController | null>(null);
  const vivant = useRef(true);
  const verrou = useRef(false);
  const avecCleRef = useRef(avecCle);
  avecCleRef.current = avecCle;

  const annuler = useCallback(() => {
    requete.current?.abort();
    requete.current = null;
    verrou.current = false;
  }, []);

  const appeler = useCallback(async (action: string, corps: object = {}, silencieuxSiNonConnectee = false): Promise<Reponse | null> => {
    if (verrou.current) return null;
    verrou.current = true;
    const controle = new AbortController();
    requete.current = controle;
    setOccupe(true);
    setErreur('');
    try {
      const resultat = await avecCleRef.current(async cle => {
        const r = await fetch(`/chambre/api.php?a=${action}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Kami-Cle': normaliserCle(cle) },
          body: JSON.stringify(corps),
          cache: 'no-store',
          signal: controle.signal,
        });
        return await r.json() as Reponse;
      });
      if (!vivant.current || controle.signal.aborted) return null;
      if (!resultat.ok) {
        if (resultat.err === 'boite_reconnecter' || resultat.err === 'boite_non_connectee') {
          setConnectee(false);
          if (silencieuxSiNonConnectee && resultat.err === 'boite_non_connectee') return null;
        }
        setErreur(ERREURS[resultat.err || ''] || 'Le courrier est momentanément indisponible. Réessaie ou ouvre le webmail.');
        return null;
      }
      return resultat;
    } catch {
      if (vivant.current && !controle.signal.aborted) setErreur('Connexion interrompue. Réessaie dans un instant.');
      return null;
    } finally {
      if (requete.current === controle) {
        verrou.current = false;
        if (vivant.current) setOccupe(false);
      }
    }
  }, []);

  const appliquerBilan = useCallback((r: Reponse) => {
    const liste = r.messages || [];
    setConnectee(true);
    setMessages(liste);
    setTotal(r.total ?? liste.length);
    setAujourdHui(typeof r.aujourdHui === 'number' ? r.aujourdHui : null);
    if (r.ia) setIa(r.ia);
    setSelectionIds(prev => {
      const valides = prev.filter(id => liste.some(m => m.id === id));
      return valides.length > 0 ? valides.slice(0, MAX_SELECTION) : selectionInitiale(liste);
    });
  }, []);

  const chargerBilan = useCallback(async (silencieux = false) => {
    const r = await appeler('boite_bilan', {}, silencieux);
    if (r) {
      appliquerBilan(r);
      setMessage(undefined);
    }
  }, [appeler, appliquerBilan]);

  useEffect(() => {
    vivant.current = true;
    void chargerBilan(true);
    const cacher = () => {
      if (document.hidden) {
        annuler();
        setMessages([]);
        setMessage(undefined);
        setTotal(null);
        setAujourdHui(null);
        setSelectionIds([]);
        setReponseIa(null);
        setOccupe(false);
        if (mot.current) mot.current.value = '';
      }
    };
    document.addEventListener('visibilitychange', cacher);
    return () => {
      vivant.current = false;
      annuler();
      document.removeEventListener('visibilitychange', cacher);
    };
  }, [chargerBilan, annuler]);

  const connecter = async (e: FormEvent) => {
    e.preventDefault();
    if (!consentement || verrou.current || !mot.current?.value) return;
    const password = mot.current.value;
    mot.current.value = '';
    const r = await appeler('boite_connecter', { password, confirme: true });
    if (r) {
      setConnectee(true);
      setRegler(false);
      consentir(false);
      setMessages([]);
      setMessage(undefined);
      setTotal(null);
      setAujourdHui(null);
      setReponseIa(null);
      void chargerBilan();
    }
  };

  const deconnecter = async () => {
    const r = await appeler('boite_deconnecter');
    if (r) {
      setConnectee(false);
      setRegler(false);
      consentir(false);
      setMessages([]);
      setMessage(undefined);
      setTotal(null);
      setAujourdHui(null);
      setSelectionIds([]);
      setReponseIa(null);
    }
  };

  const lireMessage = async (id: string) => {
    const r = await appeler('boite_lire', { id });
    if (r?.message) setMessage(r.message);
  };

  const basculerSelection = (id: string) => {
    setSelectionIds(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= MAX_SELECTION) return prev;
      return [...prev, id];
    });
  };

  const poserQuestion = async (texteQuestion: string) => {
    const q = texteQuestion.trim();
    if (!q || selectionIds.length === 0 || selectionIds.length > MAX_SELECTION) return;
    const r = await appeler('boite_question', {
      question: q,
      ids: selectionIds,
      consentement: true,
    });
    if (r && typeof r.reponse === 'string') {
      setReponseIa({
        reponse: r.reponse,
        sources: r.sources || [],
        partiel: !!r.partiel,
      });
      setIa(prev => prev ? { ...prev, restant: Math.max(0, prev.restant - 1) } : prev);
    }
  };

  const nbTechniques = messages.filter(m => m.technique).length;
  const paroleKami = (() => {
    if (connectee === false) {
      return 'Relie une seule fois ta boîte joanna@kamicastle.art : je garderai l’accès chiffré dans ta chambre et te ferai le point à chaque visite.';
    }
    if (total === null) {
      return occupe
        ? 'Je consulte ta boîte joanna@kamicastle.art pour compter les messages du jour…'
        : 'Ouvre ou actualise ton courrier : je te dis tout de suite combien de mails sont arrivés aujourd’hui.';
    }
    if (total === 0) {
      return 'Tu as reçu 0 mail aujourd’hui. Ta boîte joanna@kamicastle.art est vide pour le moment.';
    }
    const base = aujourdHui !== null
      ? `Tu as reçu ${aujourdHui} mail${aujourdHui > 1 ? 's' : ''} aujourd’hui (${total} message${total > 1 ? 's' : ''} au total dans ta boîte).`
      : `${total} message${total > 1 ? 's' : ''} dans ta boîte joanna@kamicastle.art.`;
    const precision = nbTechniques > 0
      ? ` Dont ${nbTechniques} notice${nbTechniques > 1 ? 's' : ''} technique${nbTechniques > 1 ? 's' : ''} de configuration serveur (pas une réponse d’entreprise).`
      : ' Sélectionne les messages de ton choix si tu veux que je les lise avec toi.';
    return base + precision;
  })();

  return (
    <section className="tiroir courrier" aria-label="Mon courrier privé">
      <header className="courrier-entree">
        <div className="courrier-embleme" aria-hidden="true"><span>✉</span><i /></div>
        <div>
          <p className="courrier-kicker">Kami · Correspondance privée</p>
          <h2>Mon courrier</h2>
          <p>joanna@kamicastle.art</p>
        </div>
      </header>

      <div className="courrier-kami">
        <SuperKamiAvatar evolue actif={occupe} compact />
        <div className="courrier-kami-bulle">
          <strong>Bilan de Kami</strong>
          <p>{paroleKami}</p>
          {aujourdHui !== null && total !== null && (
            <div className="courrier-compteurs" aria-label="Compteurs du courrier">
              <span><strong>{aujourdHui}</strong> reçu{aujourdHui > 1 ? 's' : ''} aujourd’hui</span>
              <span><strong>{total}</strong> dans la boîte</span>
              {ia && <span><strong>{ia.disponible ? `${ia.restant}/${ia.limiteJour}` : 'Inactif'}</strong> questions IA aujourd’hui</span>}
            </div>
          )}
        </div>
      </div>

      <p className="courrier-confidentialite">
        Privé · déverrouillé par la clé de ta chambre. Aucun email n’est envoyé à une IA sans ta sélection et ton accord ci-dessous.
      </p>

      {(connectee === false || regler) && (
        <form onSubmit={connecter} className="courrier-connexion">
          <h3>{connectee ? 'Reconnecter la boîte' : 'Relier ma boîte Joanna'}</h3>
          <p>
            Utilise le mot de passe de <strong>joanna@kamicastle.art</strong>, pas celui de Namecheap. Il reste chiffré sur ton hébergement, hors des fichiers publics : tu n’auras plus besoin de le ressaisir en entrant dans ta chambre.
          </p>
          <label>
            Mot de passe de la boîte Joanna
            <input ref={mot} type="password" autoComplete="off" required maxLength={256} disabled={occupe} />
          </label>
          <label className="courrier-accord">
            <input type="checkbox" checked={consentement} onChange={e => consentir(e.target.checked)} disabled={occupe} />
            J’autorise Kami à mémoriser ce mot de passe chiffré pour lire cette boîte dans ma chambre.
          </label>
          <button className="btn primary" disabled={occupe || !consentement}>Connecter ma boîte privée</button>
          {connectee && <button type="button" className="btn" onClick={() => setRegler(false)}>Annuler</button>}
          {connectee && (
            <>
              <button type="button" className="btn" disabled={occupe} onClick={() => void deconnecter()}>Déconnecter cette boîte de Kami</button>
              <p>Retire le mot de passe mémorisé. Aucun email n’est supprimé ; tu pourras reconnecter la boîte.</p>
            </>
          )}
        </form>
      )}

      {connectee && !regler && (
        <>
          <div className="courrier-commandes">
            <button className="btn primary" disabled={occupe} onClick={() => void chargerBilan()}>
              {occupe ? 'Lecture en cours…' : 'Actualiser le bilan et les messages'}
            </button>
            <button className="btn" disabled={occupe} onClick={() => setRegler(true)}>Réglage de connexion</button>
          </div>

          {messages.length > 0 && (
            <section className="courrier-ia" aria-label="Poser une question à Kami sur mes emails">
              <div className="courrier-ia-entete">
                <div>
                  <h3>Poser une question à Kami</h3>
                  <p>
                    Choisis jusqu’à {MAX_SELECTION} emails dans la liste ({selectionIds.length}/{MAX_SELECTION} sélectionné{selectionIds.length > 1 ? 's' : ''}), puis pose ta question.
                  </p>
                </div>
                <div className="courrier-ia-raccourcis">
                  <button
                    type="button"
                    className="btn"
                    disabled={occupe}
                    onClick={() => setSelectionIds(messages.slice(0, MAX_SELECTION).map(m => m.id))}
                  >
                    Les {Math.min(MAX_SELECTION, messages.length)} plus récents
                  </button>
                  {message && (
                    <button
                      type="button"
                      className="btn"
                      disabled={occupe}
                      onClick={() => setSelectionIds([message.id])}
                    >
                      Uniquement le mail ouvert
                    </button>
                  )}
                  {selectionIds.length > 0 && (
                    <button type="button" className="btn" disabled={occupe} onClick={() => setSelectionIds([])}>
                      Aucun
                    </button>
                  )}
                </div>
              </div>

              <div className="courrier-ia-suggestions">
                {QUESTIONS_RAPIDES.map(q => (
                  <button
                    key={q}
                    type="button"
                    className="courrier-puce"
                    disabled={occupe}
                    onClick={() => setQuestion(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                className="courrier-ia-form"
                onSubmit={e => {
                  e.preventDefault();
                  void poserQuestion(question);
                }}
              >
                <label className="courrier-ia-champ">
                  <span>Ta question sur les emails sélectionnés</span>
                  <input
                    type="text"
                    value={question}
                    onChange={e => setQuestion(e.target.value)}
                    placeholder="Ex. : Qu’est-ce que ce mail me demande ? Y a-t-il une réponse de studio ?"
                    maxLength={1200}
                    disabled={occupe}
                  />
                </label>
                <button
                  type="submit"
                  className="btn primary"
                  disabled={occupe || !question.trim() || selectionIds.length === 0}
                >
                  {occupe ? 'Kami lit tes mails…' : 'Demander à Kami'}
                </button>
              </form>

              {reponseIa && (
                <div className="courrier-ia-reponse" role="region" aria-label="Réponse de Kami">
                  <p className="courrier-ia-texte">{reponseIa.reponse}</p>
                  {reponseIa.partiel && (
                    <p className="courrier-note">
                      Certains emails longs ont été abrégés pour l’analyse : ouvre le message original pour tout lire.
                    </p>
                  )}
                  {reponseIa.sources.length > 0 && (
                    <div className="courrier-ia-sources">
                      <span>Messages examinés :</span>
                      {reponseIa.sources.map(s => (
                        <button key={s.id} type="button" className="courrier-puce" onClick={() => void lireMessage(s.id)}>
                          {s.sujet || 'Sans objet'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          <div className="courrier-bureau">
            <nav className="courrier-liste" aria-label="Messages reçus">
              {messages.map(m => {
                const coche = selectionIds.includes(m.id);
                return (
                  <div key={m.id} className={`courrier-item${message?.id === m.id ? ' est-ouvert' : ''}`}>
                    <label className="courrier-case" title="Sélectionner cet email pour une question à Kami">
                      <input
                        type="checkbox"
                        checked={coche}
                        disabled={occupe || (!coche && selectionIds.length >= MAX_SELECTION)}
                        onChange={() => basculerSelection(m.id)}
                        aria-label={`Inclure « ${m.sujet || 'Sans objet'} » dans la sélection Kami`}
                      />
                    </label>
                    <button
                      type="button"
                      className="courrier-item-lecture"
                      disabled={occupe}
                      aria-current={message?.id === m.id ? 'true' : undefined}
                      onClick={() => void lireMessage(m.id)}
                    >
                      <span className="courrier-expediteur">
                        {m.nonLu && <i aria-label="Non lu" />}
                        {m.expediteur || 'Expéditeur non précisé'}
                        {m.technique && <b className="courrier-badge-technique">Notice technique</b>}
                      </span>
                      <strong>{m.sujet || 'Sans objet'}</strong>
                      <small>{m.date}</small>
                    </button>
                  </div>
                );
              })}
              {total !== null && (
                <p className="courrier-note">
                  {messages.length} dernier{messages.length > 1 ? 's' : ''} message{messages.length > 1 ? 's' : ''} affiché{messages.length > 1 ? 's' : ''}. La lecture ici ne marque pas tes emails comme lus.
                </p>
              )}
            </nav>
            {message && (
              <article className="courrier-message" aria-label="Message ouvert">
                <p>{message.expediteur}</p>
                <h3>{message.sujet || 'Sans objet'}</h3>
                <small>{message.date}</small>
                <pre>{message.texte}</pre>
                <p className="courrier-note">Texte uniquement. Images distantes et pièces jointes restent dans le webmail.</p>
              </article>
            )}
          </div>
        </>
      )}

      <p role="status">{occupe ? 'Connexion sécurisée au serveur de courrier…' : erreur}</p>
      {connectee === null && !occupe && (
        <button className="btn" onClick={() => void chargerBilan()}>Réessayer la connexion</button>
      )}
      <a className="btn" href="https://server702.web-hosting.com:2096/" target="_blank" rel="noopener noreferrer">
        Ouvrir le webmail complet ↗
      </a>
    </section>
  );
}
