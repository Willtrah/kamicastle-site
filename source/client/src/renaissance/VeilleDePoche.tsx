import {Aura,useAura} from './aura';
import {Pupitre} from './Pupitre';
import { useMemo, useRef, useState, type Ref } from 'react';
import { LIBELLE_CONTRAT, type OffreAnalysee, type Specialite, type Statut } from '../../../shared/types';
import { dateLisible } from '../components/Offre';
import type { Monde } from './dimensions';
import { Signe } from './Boussole';

const domaines = {
  nuit: ['Le château', 'des étoiles'],
  glace: ['Le palais', 'des aurores'],
  sakura: ['Le temple', 'des cerisiers'],
  nexus: ['La citadelle', 'des signes'],
  bureau: ['La maison', 'des plans'],
};

const specialites = [
  ['tout', 'Tout'],
  ['cut_out_2d', 'Cut-out'],
  ['layout_posing', 'Layout'],
  ['video_mapping', 'Mapping'],
] as const;

export function choisirPlans(
  offres: readonly OffreAnalysee[],
  type: Specialite | 'tout',
  statuts: Record<string, Statut>,
) {
  return offres
    .filter(
      (o) =>
        o.origine !== 'exemple' &&
        (!statuts[o.id] || ['nouvelle', 'a_regarder'].includes(statuts[o.id]!)) &&
        (type === 'tout' || o.analyse.specialites.includes(type)),
    )
    .sort(
      (a, b) =>
        b.analyse.score - a.analyse.score ||
        (b.datePublication ?? b.dateCollecte).localeCompare(a.datePublication ?? a.dateCollecte) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 24);
}

export function VeilleDePoche({
  monde,
  chargement,
  offres,
  france,
  pertinentes,
  seuil,
  sauvees,
  collecte,
  heading,
  statuts,
  onStatut,
  onVoir,
}: {
  monde: Monde;
  chargement: boolean;
  offres: readonly OffreAnalysee[];
  france: number;
  pertinentes: number;
  seuil: number;
  sauvees: number;
  collecte: string | null;
  heading: Ref<HTMLHeadingElement>;
  statuts: Record<string, Statut>;
  onStatut: (id: string, s: Statut) => void;
  onVoir: (vue: 'tout' | 'selection' | 'score' | 'france', q?: string) => void;
}) {
  const [type, setType] = useState<Specialite | 'tout'>('tout');
  const [position, setPosition] = useState(0);
  const [recherche, setRecherche] = useState('');
  const debut = useRef<{ x: number; y: number } | null>(null);
  const auras=useAura();
  const couronnee=useMemo(()=>{
    const ids=[...auras].reverse();
    if(!ids.length)return;
    const index=new Map(offres.map(o=>[o.id,o]));
    for(const id of ids)if(index.has(id))return index.get(id);
  },[offres,auras]);
  const plans = useMemo(() => choisirPlans(offres, type, statuts), [offres, type, statuts]);
  const i = Math.min(position, Math.max(0, plans.length - 1));
  const plan = plans[i];
  const garde = plan && statuts[plan.id] === 'a_regarder';
  const date = new Date();
  const salutation = date.getHours() >= 18 || date.getHours() < 5 ? 'Bonsoir' : 'Bonjour';
  const jour = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const nombre = (n: number) => (chargement ? '…' : n.toLocaleString('fr-FR'));
  const tourner = (delta: number) => setPosition(Math.max(0, Math.min(plans.length - 1, i + delta)));
  return (
    <section className="kc-veille" aria-label="Veille du jour">
      <div className="kc-bienvenue">
      <div className="kc-date">
        <i aria-hidden="true" />
        {jour.charAt(0).toUpperCase() + jour.slice(1)}
      </div>
      <h1 ref={heading} tabIndex={-1}>
        <span className="kc-salut">{salutation}, Joanna</span>
        <span className="kc-domaine" key={monde}>
          {domaines[monde][0]} <em>{domaines[monde][1]}</em>
        </span>
      </h1>
      <p className="kc-accroche">{salutation}, Joanna. {chargement ? 'La Vigie rassemble tes offres.' :
        pertinentes ? <>La Vigie a repéré <strong>{nombre(pertinentes)} {pertinentes === 1 ? 'offre' : 'offres'}</strong> à {seuil}&nbsp;% ou plus.</> :
        'Ta sélection est dans la Vigie.'}</p>
      <div className="kc-compteurs">
        <button type="button" onClick={() => onVoir('tout')}>
          <strong>{nombre(offres.length)}</strong>Offres
        </button>
        <button
          type="button"
          onClick={() => onVoir('score')}
          aria-label={nombre(pertinentes) + ' Score ≥ ' + seuil + ' % · Voir les offres'}
        >
          <strong>{nombre(pertinentes)}</strong>Score ≥ {seuil}&nbsp;%
        </button>
        <button type="button" onClick={() => onVoir('france')}>
          <strong>{nombre(france)}</strong>En France
        </button>
        <button type="button" onClick={() => onVoir('selection')}>
          <strong>{nombre(sauvees)}</strong>Gardées
        </button>
      </div>
      <form
        className="kc-recherche"
        role="search"
        aria-label="Recherche dans les offres"
        onSubmit={(e) => {
          e.preventDefault();
          onVoir('tout', recherche.trim());
        }}
      >
        <Signe nom="trouver" />
        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Poste ou studio…"
          aria-label="Rechercher un poste, un studio ou un logiciel"
        />
        <button type="submit">{recherche.trim() ? 'Chercher' : 'Voir les offres'}</button>
      </form>
      {couronnee&&<a className="ka-retour" href={'#offre/'+encodeURIComponent(couronnee.id)}>
        <Aura offre={couronnee}/><span>{couronnee.entreprise} · {couronnee.titre}</span><Signe nom="aller"/>
      </a>}
      </div>
      <div className="kc-projection" id="affiche-du-jour" tabIndex={-1}>
        <div className="kc-ligne">
          <h2>À l’affiche</h2>
          {plan && (
            <div className="kc-transport">
              <button
                type="button"
                aria-label="Offre précédente"
                disabled={i === 0}
                onClick={() => tourner(-1)}
              >
                <Signe nom="aller" />
              </button>
              <span>
                {i + 1} / {plans.length}
              </span>
              <button
                type="button"
                aria-label="Offre suivante"
                disabled={i >= plans.length - 1}
                onClick={() => tourner(1)}
              >
                <Signe nom="aller" />
              </button>
            </div>
          )}
        </div>
        <div role="group" aria-label="Métier à l’affiche" className="kc-metiers">
          {specialites.map(([cle, label]) => (
            <button
              type="button"
              key={cle}
              aria-pressed={type === cle}
              onClick={() => {
                setType(cle);
                setPosition(0);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          {chargement ? (
            <p className="kc-vide" role="status">
              Lecture des offres et calcul des scores…
            </p>
          ) : plan ? (
            <article
              key={plan.id}
              className="kc-billet"
              onTouchStart={(e) => {
                const t = e.touches[0];
                debut.current = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
              }}
              onTouchCancel={() => {
                debut.current = null;
              }}
              onTouchEnd={(e) => {
                const t = e.changedTouches[0],
                  d = debut.current;
                debut.current = null;
                if (t && d && Math.abs(t.clientX - d.x) > Math.max(42, 1.8 * Math.abs(t.clientY - d.y)))
                  tourner(t.clientX < d.x ? 1 : -1);
              }}
            >
              <a href={'#offre/' + encodeURIComponent(plan.id)} className="kc-affiche">
                <span
                  className="kc-score"
                  aria-label={'Score de correspondance ' + plan.analyse.score + ' %'}
                >
                  <svg aria-hidden="true" viewBox="0 0 52 52">
                    <circle cx="26" cy="26" r="23" />
                    <circle
                      cx="26"
                      cy="26"
                      r="23"
                      pathLength="100"
                      strokeDasharray={plan.analyse.score + ' 100'}
                    />
                  </svg>
                  {plan.analyse.score}
                  <small>%</small>
                </span>
                <span>
                  <Aura offre={plan}/>
                  <strong>{plan.titre}</strong>
                  <span>
                    {[plan.entreprise, plan.lieu.ville || plan.lieu.pays].filter(Boolean).join(' · ')}
                  </span>
                  <small>
                    {LIBELLE_CONTRAT[plan.contrat]} · {plan.datePublication ? 'Publiée' : 'Repérée'} le{' '}
                    {dateLisible(plan.datePublication ?? plan.dateCollecte)}
                  </small>
                </span>
              </a>
              <button
                type="button"
                aria-label={garde ? 'Retirer de ma sélection' : 'Garder cette offre'}
                aria-pressed={!!garde}
                onClick={() => onStatut(plan.id, garde ? 'nouvelle' : 'a_regarder')}
              >
                <Signe nom="garder" plein={!!garde} />
              </button>
            </article>
          ) : (
            <p className="kc-vide">
              Aucune offre à afficher ici pour le moment. <a href="#offres">Parcourir la Vigie</a>
            </p>
          )}
        </div>
        <Pupitre offres={offres} statuts={statuts} garder={onStatut} premiere={plan?.id}/>
        <div className="kc-releve">
          <a href="#sources">{collecte ? 'Dernière veille le ' + collecte : 'État de la veille'}</a>
          <a href="#salaires">Salaires publiés</a>
        </div>
      </div>
    </section>
  );
}
