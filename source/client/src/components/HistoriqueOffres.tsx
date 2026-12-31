import { useMemo, useState } from 'react';
import { normaliser } from '../../../collector/scoring/normaliser';
import { indexHistorique, type FicheConservee } from '../historique';
import type { BilanNinja } from '../veille';
import { dateLisible } from './Offre';
import './historique.css';

type Props = {
  fiches: readonly FicheConservee[];
  ninja?: BilanNinja;
  recherche: string;
  chercher: (texte: string) => void;
  chargement: boolean;
};

function Bilan({ ninja }: { ninja: BilanNinja }) {
  const motifs = Object.entries(ninja.motifs).filter(([,n])=>n>0);
  return (
    <details className="bilanhisto" open={ninja.baisse > 0}>
      <summary>Rapport du Ninja · {dateLisible(ninja.date)}
        {ninja.baisse > 0 && <strong> −{ninja.baisse} en veille active</strong>}
      </summary>
      <p>La veille passe de {ninja.activesAvant} à {ninja.activesApres} {ninja.activesApres>1?'fiches actives':'fiche active'}.
        {' '}{ninja.totalConserve} {ninja.totalConserve>1?'fiches conservées':'fiche conservée'} au total, avant les regroupements et les ajouts locaux.</p>
      <p>{ninja.entrees} {ninja.entrees>1?'entrées':'entrée'} · {ninja.sorties} {ninja.sorties>1?'sorties':'sortie'} de la liste active</p>
      {motifs.length>0 && <ul>{motifs.map(([motif,n])=><li key={motif}>{motif} · {n}</li>)}</ul>}
    </details>
  );
}

export function HistoriqueOffres({ fiches, ninja, recherche, chercher, chargement }: Props) {
  const [limite, afficher] = useState(24);
  const index = useMemo(()=>indexHistorique(fiches),[fiches]);
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const resultats = mots.length ? index.filter(o=>mots.every(m=>o.texte.includes(m))) : index;
  return (
    <section className="archives-kami" aria-label="Fiches conservées">
      <a className="text-link" href="#offres">‹ Retour aux offres actives</a>
      <p>Retrouve les anciennes annonces et les fiches regroupées. Vérifie la disponibilité du poste à la source.</p>
      {ninja && <Bilan ninja={ninja}/>}
      <label htmlFor="champ-archives">Rechercher dans l’historique</label>
      <input id="champ-archives" type="search" value={recherche}
        placeholder="Poste, studio, ville, source ou identifiant"
        onChange={e=>{chercher(e.target.value); afficher(24);}} />
      <p role="status">{chargement && !fiches.length ? 'Lecture de l’historique…' :
        !fiches.length ? 'Aucune fiche reçue pour cet historique.' :
        !resultats.length ? 'Aucune fiche ne correspond à cette recherche.' :
        `${resultats.length} ${resultats.length===1?'fiche':'fiches'} sur ${fiches.length}`}</p>
      <ul className="archives-resultats">
        {resultats.slice(0,limite).map(({fiche:o})=><li key={o.id}>
          <a href={'#offre/'+encodeURIComponent(o.id)}>
            <small>{o.motifArchive || 'À revérifier'} · {dateLisible(o.datePublication??o.dateCollecte)}</small>
            <strong>{o.titre}</strong>
            <span>{[o.entreprise, o.lieu.ville, o.lieu.pays].filter(Boolean).join(' · ')}</span>
            <small>{o.sources[0]?.nom} · {o.id}</small>
          </a>
        </li>)}
      </ul>
      {limite<resultats.length && <button className="btn" type="button" onClick={()=>afficher(n=>n+24)}>Afficher la suite</button>}
    </section>
  );
}
