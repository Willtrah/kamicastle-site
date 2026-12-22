import { useEffect, useMemo, useState } from 'react';
import { MissionNinja } from './MissionNinja';
import { memeOffre } from '../../../shared/offres';
import { lotSchema, type Lot } from '../../../collector/prospecteur/lot';
import type { Offre } from '../../../shared/types';
import { analyseMemo } from '../scores';
import './prospecteur.css';

const date = (d: string) =>
  new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
const heure = (d: string) =>
  new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
type Props = { catalogue: Offre[] };

export function Prospecteur({ catalogue }: Props) {
  const [lot, charger] = useState<Lot | null>(null);
  const [erreur, echec] = useState(false);
  const [essai, refaire] = useState(0);
  const [precedent, historique] = useState(false);
  useEffect(() => {
    const retour = () => refaire(n => n+1);
    window.addEventListener('kami:ninja-retour', retour);
    return () => window.removeEventListener('kami:ninja-retour', retour);
  }, []);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    let actif = true;
    charger(null);
    echec(false);
    fetch(import.meta.env.BASE_URL + 'veille/prospecteur.php?releve=' + (precedent ? 'precedent' : 'dernier'), {
      signal: ctrl.signal,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { 'X-Kami-Prospecteur': '1' },
      redirect: 'error',
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return lotSchema.parse(await r.json());
      })
      .then((doc) => {
        if (actif) charger(doc);
      })
      .catch(() => {
        if (actif) echec(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      actif = false;
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [essai, precedent]);
  const publiees = useMemo(() => {
    const resultat = new Map<string, Offre>();
    for(const piste of lot?.pistes ?? []) {
      const o=piste.offre;
      const active=catalogue.find(c => c.origine === 'reelle' && (c.id===o.id || memeOffre(c,o)));
      if(active) resultat.set(o.id,active);
    }
    return resultat;
  }, [lot,catalogue]);
  const visibles = new Set([...publiees.values()].map(o => o.id)).size;
  const perime = lot && Date.now() - Date.parse(lot.genereLe) > 48 * 3600000;
  const total = lot?.sources.reduce((n, s) => n + s.lues, 0) ?? 0;
  return (
    <section className="piste-nexus" aria-labelledby="titre-ninja">
      <header>
        <div className="piste-signal" aria-hidden="true">
          <i />
          <b />
          <span />
        </div>
        <div>
          <small>Veille quotidienne · Agent Ninja</small>
          <h2 id="titre-ninja">{precedent ? 'Relevé précédent' : 'Dernier relevé'} du Ninja</h2>
          <p>Les pistes de Jobotropo et des studios rejoignent les annonces générales chaque jour. Les doublons sont réunis. Tu peux aussi demander une nouvelle lecture des autres sources de veille.</p>
        </div>
      </header>
      <MissionNinja catalogue={catalogue} />
      <div className="ninja-archives">
        <button type="button" aria-pressed={!precedent} onClick={()=>historique(false)}>Dernier relevé</button>
        <button type="button" aria-pressed={precedent} onClick={()=>historique(true)}>Relevé précédent</button>
      </div>
      {erreur ? (
        <p role="status">
          Ce relevé est indisponible.{' '}
          <button
            className="piste-action"
            onClick={() => {
              echec(false);
              refaire(essai + 1);
            }}
          >
            Recharger
          </button>
        </p>
      ) : !lot ? (
        <p role="status">Lecture du relevé…</p>
      ) : (
        <>
          <p role="status">{lot.pistes.length} pistes recueillies · {visibles} fiches distinctes retrouvées dans le catalogue actif. {lot.pistes.length - publiees.size} sans correspondance active.</p>
          <details className="piste-rapport">
            <summary>
              {date(lot.genereLe)} à {heure(lot.genereLe)} · {total} fiches lues ·{' '}
              {!lot.pistes.length ? 'Aucune piste retenue' : lot.moteur === 'E5' ? 'IA locale E5' : 'Filtre par métier'}{' '}
              {lot.sources.some((s) => s.indisponible) && '· collecte partielle'}
            </summary>
            {lot.sources.map((s) => (
              <p key={s.nom}>
                {s.nom} · {s.voie==='api' ? 'API Greenhouse · ' : s.voie==='navigateur' ? 'navigateur · ' : ''}{s.indisponible ? 'accès indisponible' : s.lues + ' fiches'}
              </p>
            ))}
            <p>
              Les pourcentages utilisent le profil et l’extrait public sur ton appareil. Vérifie les
              conditions dans l’annonce complète.
            </p>
          </details>
          {perime && (
            <p role="status">Ce relevé a plus de deux jours. Vérifie que le poste est encore ouvert.</p>
          )}
          <div className="piste-liste">
            {lot.pistes.map(({ offre: o, annexe, proche }) => {
              const active = publiees.get(o.id);
              const analyse = analyseMemo(active ?? o);
              return (
                <article key={o.id}>
                  <div className="piste-entete">
                    <small>
                      {o.sources[0]?.nom} · {o.datePublication ? date(o.datePublication) : 'Date inconnue'}
                    </small>
                    <strong title="Correspondance indicative sur extrait">{analyse.score} %</strong>
                  </div>
                  <h3>{o.titre}</h3>
                  <p>
                    {o.entreprise} · {[o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ')}
                  </p>
                  <small>
                    {annexe ? 'Métier voisin' : 'Métier cible'} · {proche}
                  </small>
                  <details>
                    <summary>Lire l’extrait et les contacts</summary>
                    <p>{o.description}</p>
                    {analyse.pointsForts.length > 0 && <p>{analyse.pointsForts.slice(0, 2).join(' · ')}</p>}
                    {o.contacts.length > 0 ? (
                      o.contacts.map((c) => <p key={c.valeur}>{c.valeur}</p>)
                    ) : (
                      <p>{o.contactsNote}</p>
                    )}
                  </details>
                  <footer>
                    {active ? <a href={'#offre/'+encodeURIComponent(active.id)}>Voir sur le site</a> : <small>À vérifier</small>}
                    <a href={o.urlOrigine} target="_blank" rel="noreferrer">
                      Fiche d’origine ↗
                    </a>
                  </footer>
                </article>
              );
            })}
          </div>
          {!!visibles && (
            <div className="piste-valider">
              <a className="piste-action" href="#offres">Voir dans les annonces générales</a>
              <span>Publication automatique du Ninja. Aucune candidature envoyée.</span>
            </div>
          )}
        </>
      )}
      <a href="#ajouter">Ajouter une annonce LinkedIn ou Facebook à la main</a>
    </section>
  );
}
