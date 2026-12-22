import { useState, useSyncExternalStore } from 'react';
import { envoyer, lireCarnet, observerNinja, type Rapport } from './mission';
import { analyseMemo } from '../scores';
import type { Offre } from '../../../shared/types';
import './mission.css';

const mode = { api: 'API', page_publique: 'page publique', flux_ats: 'flux studio', alerte_email: 'alerte', import_manuel: 'manuel' };
const statut = { ok: 'lecture réussie', erreur: 'erreur', non_configuree: 'non configurée', a_implementer: 'indisponible', import_manuel: 'manuel', exemple: 'exemple' };
const heure = (t: number) => new Date(t).toLocaleTimeString('fr-FR');

function Bilan({ rapport: r, catalogue }: { rapport: Rapport; catalogue: Offre[] }) {
  const ids = new Set(r.nouvelles);
  const recues = catalogue.filter(o => o.origine === 'reelle' && ids.has(o.id))
    .map(o => ({ o, a: analyseMemo(o) })).sort((x, y) => y.a.score - x.a.score);
  const accessibles = r.sources.filter(s => s.statut === 'ok' && s.acces !== 'import_manuel');
  const echecs = r.sources.filter(s => s.statut === 'erreur');
  return <div className="ninja-papier">
    <strong>Rapport du Ninja · {heure(r.debut)} – {heure(r.fin)}</strong>
    {r.etat === 'frais' ? <p>Un relevé a déjà été effectué depuis moins de 15 minutes. Aucune nouvelle mission lancée.</p>
    : r.etat === 'indisponible' ? <p>Le serveur n’a pas confirmé le départ. Les annonces restent accessibles.</p>
    : r.etat === 'delai' ? <p>Le délai de suivi est dépassé. Je n’ai reçu aucun relevé plus récent.</p>
    : <>
      {r.etat === 'rejoint' && <p>La veille était déjà en cours. Voici son résultat.</p>}
      <p>{accessibles.length ? 'Lectures réussies · ' + accessibles.map(s => s.nom).join(', ') : 'Aucune lecture confirmée.'}</p>
      {echecs.length > 0 && <p>Collecte partielle · {echecs.map(s => s.nom).join(', ')} en échec.</p>}
      <p>{r.nouvelles.length} nouvelle(s) dans la veille · {r.deja} déjà connue(s) au départ.
        {r.nouvelles.length>0 && ' ' + recues.length + ' visible(s) actuellement dans les annonces.'}</p>
      <ol>{recues.slice(0, 5).map(({o,a})=><li key={o.id}>
        <a href={'#offre/'+encodeURIComponent(o.id)}>{o.titre} · {o.entreprise} · {a.score} %</a>
        <span>{[o.lieu.ville,o.lieu.pays,...a.pointsForts.slice(0,3)].filter(Boolean).join(' · ')}</span>
        <a href={o.urlOrigine} target="_blank" rel="noreferrer">Fiche d’origine ↗</a>
      </li>)}</ol>
      <details>
        <summary>Journal des sources · {r.sources.length}</summary>
        <p>Veille à la demande · dernier relevé {new Date(r.maj!).toLocaleString('fr-FR')}</p>
        {r.sources.map((s,i)=><p key={s.id+i}><b>{s.nom}</b> · {mode[s.acces]} · {statut[s.statut]}<br/>{s.message}</p>)}
        <p>LinkedIn et Facebook restent en lecture manuelle. Le relevé quotidien Jobotropo et studios est séparé.</p>
      </details>
    </>}
    <a href="#offres/prospecteur">Ouvrir les relevés quotidiens</a>
  </div>;
}

export function MissionNinja({catalogue}: {catalogue: Offre[]}) {
  const { enCours, rejoint, journal } = useSyncExternalStore(observerNinja, lireCarnet, lireCarnet);
  const [ancien, revoir] = useState<Rapport | null>(null);
  const [ferme, masquer] = useState<Rapport | null>(null);
  const recent = journal[0];
  const ouvert = ancien && journal.includes(ancien) ? ancien : recent;
  return <section className="ninja-mission" aria-label="Mission de veille">
    <button className="ninja-envoyer" type="button" disabled={enCours || !catalogue.length}
      onClick={()=>{revoir(null);masquer(null);envoyer(catalogue);}}>
      <svg viewBox="0 0 42 38" width="42" height="38" aria-hidden="true">
        <path fill="#f3bd56" d="M22 25Q16 18 2 15L1 21L11 21L4 25L7 28Z"/>
        <circle cx="24" cy="18" r="15" fill="#12172f" stroke="#abdacc"/>
        <path fill="#9cfff0" d="M10 13 Q24 17 38 13L36 20Q25 23 12 20Z"/>
        <path fill="#14182b" d="M15 16L22 18Q17 22 15 16M34 16L26 18Q31 22 34 16"/>
        <path fill="#f3bd56" d="M24 4l3 5-3 3-3-3Z"/>
      </svg>
      {enCours ? (rejoint ? 'Le Ninja est déjà en mission' : 'Le Ninja est en mission…') : 'Envoyer le Ninja en mission'}
    </button>
    <span className="ninja-limite" role="status">{enCours ? 'Lecture des sources en cours. Tu peux continuer ta visite.' :
      !catalogue.length ? 'En attente du catalogue…' : 'Veille emploi · 110 s de collecte maximum · Hors candidatures'}</span>
    {recent && !enCours && <>
      <div className="ninja-archives">
        <button type="button" onClick={()=>{revoir(null);masquer(ferme===recent?null:recent);}}>
          {ferme===recent ? 'Relire le rapport' : 'Replier le rapport'}
        </button>
        {journal.length>1 && <select aria-label="Historique de cette visite" value={journal.indexOf(ouvert!)}
          onChange={e=>{revoir(journal[Number(e.target.value)]!);masquer(null);}}>
          {journal.map((r,i)=><option key={i} value={i}>{i===0?'Dernière mission':'Mission'} · {heure(r.debut)}</option>)}
        </select>}
      </div>
      {ferme!==recent && ouvert && <div role="status"><Bilan key={ouvert.debut} rapport={ouvert} catalogue={catalogue}/></div>}
    </>}
  </section>;
}
