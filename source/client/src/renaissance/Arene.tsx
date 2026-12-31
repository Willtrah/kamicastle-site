import { memo, useEffect, useMemo, useState } from 'react';
import { ambianceEnPause } from '../components/FondCinema';
import type { OffreAnalysee } from '../../../shared/types';
import { attribuerAura, useAura } from './aura';
import { bilan, confronter, type Camp } from './manches';
import './arene.css';

const camps = [0, 1] as const;
type Duo = [OffreAnalysee, OffreAnalysee];

const Liste = memo(function Liste({ offres, autre }: { offres: readonly OffreAnalysee[]; autre: string }) {
  return (
    <>
      {offres.map((o) => (
        <option key={o.id} value={o.id} disabled={o.id === autre}>
          {o.entreprise} — {o.titre} · {o.lieu.ville || o.lieu.pays || 'Lieu non précisé'}
        </option>
      ))}
    </>
  );
});

// Les initiales reprennent le nom publié. Le blason de la salle n'est pas le logo du studio.
function Insigne({ nom }: { nom: string }) {
  const mots = nom.trim().split(/\s+/);
  const initials = (mots[0]?.[0] ?? '') + (mots[1]?.[0] ?? '');
  return (
    <svg className="ka-blason" viewBox="0 0 110 86" fill="none" aria-hidden="true">
      <g stroke="currentColor">
        {[false, true].map((flip) => (
          <g key={String(flip)} transform={flip ? 'translate(110 0) scale(-1 1)' : undefined}>
            <path
              d="M37 33 2 17l7 14 24 11M32 46 10 36l7 12 16 6M37 60l-18-7 11 12 15 3"
              fill="currentColor"
              fillOpacity=".23"
            />
          </g>
        ))}
        <path d="M55 3 81 18v34L55 81 29 52V18Z" strokeWidth="2" fill="#101323" />
        <path d="M55 9 76 21v29L55 73 34 50V21Z" strokeOpacity=".6" />
      </g>
      <text
        x="55"
        y="46"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="Georgia,serif"
        fontSize="22"
        fontWeight="bold"
      >
        {initials.toUpperCase()}
      </text>
      <path d="m55 53 4 5-4 5-4-5Z" fill="currentColor" />
    </svg>
  );
}

export default function Arene({
  offres,
  premiere,
  fermer,
}: {
  offres: readonly OffreAnalysee[];
  premiere?: string;
  fermer: () => void;
}) {
  const [choix, choisir] = useState(() => {
    try {
      const duo = JSON.parse(localStorage.getItem('kami-dernier-duel-v1') ?? 'null');
      if (
        Array.isArray(duo) &&
        duo.length === 2 &&
        duo.every((id) => typeof id === 'string') &&
        (!premiere || premiere === duo[0]) &&
        duo.every((id) => offres.some((o) => o.id === id))
      )
        return duo as string[];
    } catch {
      /* Repartir de l’affiche si le stockage est inaccessible. */
    }
    return [premiere ?? '', ''];
  });
  const a = offres.find((o) => o.id === choix[0]) ?? offres[0]!;
  const b = offres.find((o) => o.id === choix[1] && o.id !== a.id) ?? offres.find((o) => o.id !== a.id)!;
  return (
    <Match
      key={JSON.stringify([a.id, b.id])}
      duo={[a, b]}
      offres={offres}
      choisir={choisir}
      fermer={fermer}
    />
  );
}

function Match({
  duo,
  offres,
  choisir,
  fermer,
}: {
  duo: Duo;
  offres: readonly OffreAnalysee[];
  choisir: (ids: string[]) => void;
  fermer: () => void;
}) {
  const [a, b] = duo;
  const ids = useAura();
  const manches = useMemo(() => confronter(a, b), [a, b]);
  const [filtre,filtrer]=useState('');
  const propositions=useMemo(()=>{
    const norm=(texte:string)=>texte.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const mots=norm(filtre).trim().split(/\s+/);
    return offres.filter(o=>{
      const texte=norm([o.titre,o.entreprise,o.lieu.ville,o.lieu.pays,o.teletravail].join(' '));
      return mots.every(m=>texte.includes(m));
    });
  },[filtre,offres]);
  const [tour, avancer] = useState(0);
  const [erreur, signaler] = useState(false);
  const [sansMouvement] = useState(
    () => ambianceEnPause() || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  const { points, vainqueur } = bilan(manches, tour);
  const fini = tour === manches.length;
  const changerAura = (id: string) => {
    const autre = id === a.id ? b.id : a.id;
    const elu = ids.has(id) ? (ids.has(autre) ? autre : null) : id;
    signaler(!attribuerAura(a.id, b.id, elu));
  };
  useEffect(() => {
    if (!tour || fini) return;
    const t = setTimeout(() => avancer((n) => n + 1), 525);
    return () => clearTimeout(t);
  }, [tour, fini]);
  useEffect(() => {
    if (!fini) return;
    if (vainqueur !== null) signaler(!attribuerAura(a.id, b.id, duo[vainqueur].id));
    try {
      localStorage.setItem('kami-dernier-duel-v1', JSON.stringify([a.id, b.id]));
    } catch {
      /* facultatif */
    }
  }, [fini, vainqueur, a.id, b.id]);
  const titre = !tour
    ? 'Cinq manches'
    : !fini
      ? 'Manche ' + tour + ' / ' + manches.length
      : vainqueur === null
        ? 'Égalité'
        : 'Victoire de ' + duo[vainqueur].entreprise;
  const lancer = () => avancer(fini ? 0 : tour || sansMouvement ? manches.length : 1);
  return (
    <div className="ka-match" data-fixe={!!sansMouvement}>
      <div className="pc-duo">
        <header>
          <h2>Face à face</h2>
          <button type="button" onClick={fermer} aria-label="Fermer le comparateur">
            ×
          </button>
          <button type="button" className="ka-action" aria-pressed={tour > 0} onClick={lancer}>
            {fini ? 'Nouveau duel' : tour ? 'Voir le verdict' : 'Lancer le duel'}
          </button>
        </header>
        <label className="ka-recherche">
          <input type="search" aria-label="Filtrer les offres à comparer" value={filtre} onChange={e=>filtrer(e.currentTarget.value)} placeholder="Poste, ville, studio…"/>
          <span aria-live="polite">{propositions.length} / {offres.length}</span>
        </label>
        <div className="ka-tribunes">
          {camps.map((i) => {
            const o = duo[i];
            return (
              <section
                key={i}
                data-camp={i}
                data-aura={ids.has(o.id)}
                data-victoire={fini && vainqueur === i}
              >
                <div className="ka-podium">
                  <Insigne nom={o.entreprise} />
                  <b>{o.entreprise}</b>
                  <a href={'#offre/' + encodeURIComponent(o.id)} onClick={fermer}>
                    {o.titre}
                  </a>
                </div>
                <div className="ka-choix">
                  <select
                    aria-label={'Offre ' + (i + 1)}
                    value={o.id}
                    onChange={(e) => choisir(i ? [a.id, e.target.value] : [e.target.value, b.id])}
                  >
                                      {!propositions.includes(o)&&<option value={o.id}>{o.titre} · choix actuel</option>}
                    <Liste offres={propositions} autre={duo[i === 0 ? 1 : 0].id} />
                  </select>
                  <span>
                    Changer l’offre <span aria-hidden="true">⌄</span>
                  </span>
                </div>
              </section>
            );
          })}
          <div className="ka-vs" aria-hidden="true">
            VS
          </div>
        </div>
      </div>
      <div className="ka-bandeau" role="status" aria-atomic="true">
        <strong data-camp="0">{points[0]}</strong>
        <div>
          {titre}
          {fini && vainqueur !== null && a.entreprise === b.entreprise && (
            <span> · Offre {vainqueur + 1}</span>
          )}
        </div>
        <strong data-camp="1">{points[1]}</strong>
      </div>
      <ol className="ka-manches">
        {manches.map((m, k) => {
          const jouee = k < tour;
          return (
            <li key={m.titre} data-jouee={jouee}>
              <div className="ka-entete">
                {camps.map((i) => (
                  <span
                    key={i}
                    data-camp={i}
                    className="ka-jauge"
                    data-point={jouee && m.point === i}
                    data-egal={jouee && m.point === null}
                  >
                    {jouee && m.point === null && (
                      <span aria-label={m.valeurs.includes(null) ? 'Non comparable' : 'Égalité'}>–</span>
                    )}
                    {jouee && m.point === i && (
                      <>
                        +1<span className="sr-only"> pour l’offre {i + 1}</span>
                      </>
                    )}
                  </span>
                ))}
                <b>{m.titre}</b>
              </div>
              <div className="ka-valeurs">
                {m.textes.map((t, i) => (
                  <span key={i} data-camp={i}>
                    <span className="sr-only">Offre {i + 1} · </span>
                    {t}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="ka-decision">
        {camps.map((i) => (
          <button
            type="button"
            key={i}
            aria-pressed={ids.has(duo[i].id)}
            disabled={!fini && tour > 0}
            aria-label={(ids.has(duo[i].id) ? 'Retirer l’aura de ' : 'Garder l’offre avec une aura · ') + duo[i].titre}
            onClick={() => changerAura(duo[i].id)}
          >
            {ids.has(duo[i].id) ? 'Retirer l’aura' : 'Garder'}
          </button>
        ))}
      </div>
      <p>
        {!tour
          ? 'Le vainqueur reçoit une aura dans les listes. Tu peux la déplacer ou la retirer.'
          : 'L’aura reste sur cet appareil. Ta sélection et tes candidatures restent inchangées.'}
      </p>
      {erreur && <p role="alert">Stockage indisponible. L’aura n’a pas été modifiée.</p>}
      <details>
        <summary>Comment les points sont-ils attribués ?</summary>
        <p>
          Un point par manche gagnée. Une égalité ou des données insuffisantes laissent la manche sans point.
          Le profil compte globalement, puis trois de ses critères sont mis en avant.
        </p>
        <ol>
          {manches.map((m) => (
            <li key={m.titre}>
              <b>{m.titre}</b> · {m.motif}{' '}
              {m.valeurs.includes(null)
                ? 'Données insuffisantes.'
                : m.point === null
                  ? 'Égalité.'
                  : joueeTexte(m.point, fini)}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}

function joueeTexte(camp: Camp, fini: boolean) {
  return fini ? 'Point pour l’offre ' + (camp + 1) + '.' : '';
}
