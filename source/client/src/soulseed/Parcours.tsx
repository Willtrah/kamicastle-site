import { useState, type FormEvent } from 'react';
import { coeurReel } from './coeur';
import { chercherChemin } from './parcours';
import { ENTITES, LIENS, NOMS, type Entite, type Lien } from './registre';

type Resultat = { de: Entite; vers: Entite; liens: readonly Lien[] | null };
export type Dessin = { liens: readonly Lien[]; etape?: Lien };

export function Parcours({ dessiner, observer, ouvertAuDepart, voirCarte }: {
  voirCarte: () => void;
  ouvertAuDepart: boolean;
  dessiner: (dessin: Dessin | null) => void;
  observer: (id: string) => void;
}) {
  const [ouvert, setOuvert] = useState(ouvertAuDepart);
  const [de, setDe] = useState<Entite>('portail');
  const [vers, setVers] = useState<Entite>('dark');
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [indice, setIndice] = useState(0);
  const liens = resultat?.liens;
  const etape = liens?.[indice];
  const options = NOMS.map(id => <option key={id} value={id}>{ENTITES[id].nom}</option>);

  function invalider() {
    setResultat(null);
    dessiner(null);
  }

  function tracer(event: FormEvent) {
    event.preventDefault();
    const op = coeurReel.demarrer('chemin', { extremites: [de, vers] });
    op.passage();
    const trouves = chercherChemin(de, vers);
    if (trouves === null) op.finir('inconnu', undefined, 'absent');
    else op.finir('resolution', trouves.length);
    setResultat({ de, vers, liens: trouves });
    setIndice(0);
    dessiner(trouves?.length ? { liens: trouves, etape: trouves[0] } : null);
    observer(op.id);
  }

  function avancer(index: number) {
    if (!liens?.[index]) return;
    setIndice(index);
    dessiner({ liens, etape: liens[index] });
  }

  return <details className="ss-parcours" open={ouvert} onToggle={event => {
    setOuvert(event.currentTarget.open);
    if (!event.currentTarget.open) invalider();
  }}>
    <summary>Explorer un chemin</summary>
    <form onSubmit={tracer}>
      <label>Départ<select value={de} onChange={e => { setDe(e.target.value as Entite); invalider(); }}>{options}</select></label>
      <label>Arrivée<select value={vers} onChange={e => { setVers(e.target.value as Entite); invalider(); }}>{options}</select></label>
      <button type="submit">Tracer le chemin</button>
    </form>
    {resultat && <div className="ss-itineraire" role="status" aria-live="polite" aria-atomic="true">
      {liens == null ? <p>Aucun chemin orienté enregistré de {ENTITES[resultat.de].nom} vers {ENTITES[resultat.vers].nom}.</p>
        : liens.length === 0 ? <p>Le départ et l’arrivée désignent la même entité.</p>
        : etape && <>
          <p className="ss-route-noms">{[resultat.de, ...liens.map(id => LIENS[id].vers)].map(n => ENTITES[n].nom).join(' → ')}</p>
          <p>Étape {indice + 1} sur {liens.length} · {LIENS[etape].nom}</p>
          <code>{LIENS[etape].source}</code>
        </>}
    </div>}
    {liens && liens.length > 0 && <div className="ss-pas" aria-label="Étapes du chemin">
      {liens.length > 1 && <><button type="button" disabled={indice === 0} onClick={() => avancer(indice - 1)}>Précédente</button>
      <button type="button" disabled={indice === liens.length - 1} onClick={() => avancer(indice + 1)}>Suivante</button></>}
      <button type="button" onClick={voirCarte}>Voir la carte</button>
    </div>}
    <small>Les pointillés dorés suivent les relations déclarées. Une impulsion indique une opération observée.</small>
  </details>;
}
