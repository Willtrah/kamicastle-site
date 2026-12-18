import { useEffect, useRef, useState } from 'react';
import { noms, ouvrirPartie, prochaine, type Geste } from './moteurJoute';
import type { Camp } from './repliques';
import { declamer, etatVoix } from './voixJoute';
import './joute.css';
import { fiche, correspond, catalogueActif } from '../guide';
import { scenarioMetier } from './scenarioMetier';

type Props = {
  choix: Camp;
  contexte: string;
  son: boolean;
  pause: boolean;
  onParle: (qui: Camp | null, humeur: string) => void;
  fermer: () => void;
  offres: readonly import('../../../../shared/types').OffreAnalysee[];
  onSortir: () => void;
  pression: number;
};

// Mémoire de la visite uniquement. Les textes et les actions ne quittent jamais l'appareil.
let memoire: number[] = [];
const ouvrir = (contexte: string) =>
  prochaine(ouvrirPartie('kami', contexte, new Date().getHours(), memoire), 'suite', 0);

export function Joute(props: Props) {
  const { contexte, son, pause, onSortir } = props;
  const [numero, changer] = useState(() => {
    try {
      return Number(sessionStorage.getItem('joute-metier')) || 0;
    } catch {
      return 0;
    }
  });
  const scenario = scenarioMetier(numero);
  useEffect(() => {
    try {
      sessionStorage.setItem('joute-metier', String(numero + 1));
    } catch {}
  }, [numero]);
  const [partie, jouer] = useState(() => ouvrir(contexte));
  const [sourdine, taire] = useState(false);
  const [cache, masquer] = useState(() => document.hidden);
  const [pose, poser] = useState<'souffle' | 'parle' | 'attente'>('souffle');
  const [etat, decrire] = useState(() => etatVoix(son));
  const actions = useRef(props);

  const score = partie.points;
  const courante = scenario.ligne(partie.courante!, partie.tour, !!partie.vainqueur);
  const piste = props.offres
    .filter((o) => catalogueActif(o) && correspond(o, scenario.metier(courante.camp)))
    .sort((a, b) => b.analyse.score - a.analyse.score)[0];
  const vainqueur = partie.vainqueur;
  const arret = pause || sourdine || cache;
  const parle = pose === 'parle' && !arret;
  const suspendu = courante.moment === 'silence' && pose === 'souffle';
  const affronter = (geste: Geste) => {
    const nouveau = prochaine(partie, geste, actions.current.pression);
    poser('souffle');
    jouer(nouveau);
  };
  useEffect(() => {
    actions.current = props;
  });
  useEffect(() => {
    const suivre = () => masquer(document.hidden);
    document.addEventListener('visibilitychange', suivre);
    return () => document.removeEventListener('visibilitychange', suivre);
  }, []);
  useEffect(() => {
    memoire = partie.memoire;
    if (arret) return;
    const derniere = courante;
    let nettoyer: (() => void) | undefined;
    let suite: ReturnType<typeof setTimeout>;
    let ferme = false;
    const attendre =
      derniere.moment === 'silence'
        ? 1250
        : derniere.moment === 'souffle'
          ? 550
          : derniere.moment === 'interruption'
            ? 40
            : 160;
    const lancer = setTimeout(() => {
      if (ferme) return;
      nettoyer = declamer(
        derniere,
        son,
        () => {
          if (ferme) return;
          poser('attente');
          actions.current.onParle(null, 'calme');
          if (!partie.vainqueur)
            suite = setTimeout(() => {
              if (!ferme) affronter('suite');
            }, 300);
        },
        decrire,
        () => {
          if (ferme) return;
          poser('parle');
          actions.current.onParle(derniere.camp, derniere.humeur);
        },
      );
    }, attendre);
    return () => {
      ferme = true;
      clearTimeout(lancer);
      clearTimeout(suite);
      nettoyer?.();
      actions.current.onParle(null, 'calme');
    };
  }, [partie, son, arret]);

  const part = ((score.kami + 1) / (score.kami + score.dark + 2)) * 100;
  const decalage = parle ? (courante.camp === 'kami' ? 1 : -1) * partie.force * 1.4 : 0;
  const plus = parle && !vainqueur ? ' +' + partie.force : '';
  const rejouer = () => {
    changer((n) => n + 1);
    poser('souffle');
    taire(false);
    jouer(ouvrir(contexte));
  };
  return (
    <section
      className="nex-joute"
      aria-label="Joute des planètes"
      data-camp={courante.camp}
      data-active={parle}
    >
      <div className="nj-ecart">
        <b>
          Kami {score.kami}
          {courante.camp === 'kami' && plus}
        </b>
        <span>{vainqueur ? 'Verdict' : 'Tour ' + partie.tour}</span>
        <b>
          {courante.camp === 'dark' && plus} Dark {score.dark}
        </b>
      </div>
      <div className="nj-tension" aria-hidden="true">
        <i style={{ width: Math.min(96, Math.max(4, part + decalage)) + '%' }} />
        <em
          key={partie.tour + '-' + pose}
          style={{ left: part + '%', transform: 'rotate(' + decalage * 3 + 'deg)' }}
        />
      </div>
      <div className="nj-texte" aria-live="polite" aria-atomic="true">
        <strong>
          {vainqueur ? 'Victoire de ' + noms[vainqueur] : noms[courante.camp] + ' · ' + courante.humeur}
        </strong>
        <span>{suspendu ? '…' : courante.texte}</span>
      </div>
      {piste && (
        <a className="nj-piste" href={fiche(piste).href} onClick={props.fermer}>
          {noms[courante.camp]} défend · {fiche(piste).nom}
        </a>
      )}
      <div className="nj-son" title={etat}>
        {arret ? 'Joute en pause' : suspendu ? 'Silence…' : etat}
      </div>
      <div className="nj-commandes">
        {vainqueur ? (
          <button type="button" onClick={rejouer}>
            Revanche
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={arret || partie.tour >= 12 || !parle}
              onClick={() => affronter('interruption')}
            >
              Couper
            </button>
            <button
              type="button"
              disabled={arret || partie.tour >= 12 || !parle}
              onClick={() => affronter('rire')}
            >
              Rire
            </button>
            <button
              type="button"
              disabled={arret || partie.tour >= 12 || !parle}
              onClick={() => affronter('silence')}
            >
              Silence
            </button>
            <button type="button" disabled={pause} onClick={() => taire(!sourdine)}>
              {sourdine ? 'Reprise' : 'Pause'}
            </button>
          </>
        )}
        <button type="button" onClick={onSortir}>
          Sortir
        </button>
      </div>
      <details className="nj-regle">
        <summary>Comment marquer des points ?</summary>
        <p>
          Couper donne la parole à l’autre planète. Rire ou Silence relancent l’échange. Chaque prise de
          parole vaut de 1 à 4 points de jeu selon l’humeur, avec 1 point bonus pour le calme après la colère.
          Dès 3 points, elle donne une impulsion au plasma. La barre montre l’avantage et oscille à chaque
          prise de parole.
        </p>
        <p>
          La première planète en tête après un échange complet à partir du dixième tour gagne, sauf si la
          fusion survient avant. Dès le treizième tour, les deux terminent sans aide. En cas d’égalité après
          quatorze tours, la prochaine réplique tranche.
        </p>
      </details>
    </section>
  );
}
