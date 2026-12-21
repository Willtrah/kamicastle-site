import { useEffect, useMemo, useState } from 'react';
import { comparer, lotSchema, type Lot } from '../../../collector/prospecteur/lot';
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
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    let actif = true;
    fetch(import.meta.env.BASE_URL + 'veille/prospecteur.php', {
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
  }, [essai]);
  const { aVoir, douteuses, dejaVues } = useMemo(
    () => comparer(lot?.pistes ?? [], catalogue),
    [lot, catalogue],
  );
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
          <h2 id="titre-ninja">
            {lot
              ? !aVoir.length
                ? 'Aucune nouvelle piste'
                : aVoir.length === 1
                  ? 'Une nouvelle piste'
                  : aVoir.length + ' nouvelles pistes'
              : 'Les pistes du jour'}
          </h2>
          <p>
            En complément des API, Ninja lit des annonces publiques et les rapproche de tes trois métiers. Elles sont publiées directement dans les annonces générales, dédoublonnées, avec leur source.
          </p>
        </div>
      </header>
      {erreur ? (
        <p role="status">
          Le dernier relevé est indisponible.{' '}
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
        <p role="status">Lecture du dernier relevé…</p>
      ) : (
        <>
          <details className="piste-rapport">
            <summary>
              {date(lot.genereLe)} à {heure(lot.genereLe)} · {total} fiches lues ·{' '}
              {lot.moteur === 'E5' ? 'IA locale E5' : 'Filtre par métier'}{' '}
              {lot.sources.some((s) => s.indisponible) && '· collecte partielle'}
            </summary>
            {lot.sources.map((s) => (
              <p key={s.nom}>
                {s.nom} · {s.indisponible ? 'accès indisponible' : s.lues + ' fiches'}
              </p>
            ))}
            <p>
              {lot.pistes.length} pistes retenues avant comparaison au catalogue. {dejaVues} déjà présentes.{' '}
              {douteuses.length} rapprochements à vérifier.
            </p>
            {douteuses.map(({ offre: o }) => (
              <p key={o.id}>
                <a href={o.urlOrigine} target="_blank" rel="noreferrer">
                  {o.entreprise} · {o.titre}
                </a>{' '}
                · doublon possible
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
            {aVoir.map(({ offre: o, annexe, proche }) => {
              const analyse = analyseMemo(o);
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
                    <a href={o.urlOrigine} target="_blank" rel="noreferrer">
                      Fiche d’origine ↗
                    </a>
                  </footer>
                </article>
              );
            })}
          </div>
          {!!aVoir.length && (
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
