import { useMemo, useState } from 'react';
import type { OffreAnalysee } from '../../../shared/types';
import { aVerifier, ecrireCoches, exigencesDe, lireCoches, marquerAnnonce, repondA } from './calque';
import './brouillon-calque.css';

/**
 * Le brouillon sous calque (BÊTA) : l'annonce est posée sur la lumière, sous la feuille de candidature.
 * Les passages qui portent une exigence brillent tant que le brouillon n'y répond pas.
 * Rien n'est rédigé, rien n'est envoyé : c'est une aide de relecture.
 */
export default function BrouillonCalque({ offre, texte }: { offre: OffreAnalysee; texte: string }) {
  const exigences = useMemo(() => exigencesDe(offre), [offre]);
  const morceaux = useMemo(() => marquerAnnonce(offre.description, exigences), [offre.description, exigences]);
  const [coches, setCoches] = useState<string[]>(() => lireCoches(offre.id));

  const repondues = new Set(exigences.filter(e => coches.includes(e.id) || repondA(e, texte)).map(e => e.id));
  const eclairees = exigences.filter(e => !repondues.has(e.id));
  const verifier = aVerifier(exigences, texte);

  const basculer = (id: string) => {
    const suivantes = coches.includes(id) ? coches.filter(x => x !== id) : [...coches, id];
    setCoches(suivantes);
    ecrireCoches(offre.id, suivantes);
  };

  const etat = eclairees.length === 0
    ? 'Chaque exigence repérée trouve un écho dans ton brouillon. Relis quand même l’annonce entière.'
    : `${eclairees.length} exigence${eclairees.length > 1 ? 's' : ''} encore éclairée${eclairees.length > 1 ? 's' : ''} sous le calque.`;

  return (
    <section className="bc-calque" aria-labelledby="bc-titre">
      <h3 id="bc-titre">Sous le calque : l’annonce</h3>
      <div className="bc-table">
        <div className="bc-annonce" aria-label="Texte de l’annonce, exigences en lumière">
          {morceaux.length > 0 ? morceaux.map((m, i) => m.exigence
            ? <mark key={i} className={repondues.has(m.exigence) ? 'bc-eteint' : 'bc-allume'}>{m.texte}</mark>
            : <span key={i}>{m.texte}</span>) : <p>Annonce sans texte.</p>}
        </div>
        <aside className="bc-marge" aria-labelledby="bc-marge-titre">
          <h4 id="bc-marge-titre">Ce que l’annonce attend</h4>
          <p className="bc-etat" role="status" aria-live="polite">{etat}</p>
          <ul>
            {exigences.map(e => {
              const parLeTexte = repondA(e, texte);
              return (
                <li key={e.id} className={repondues.has(e.id) ? 'bc-repondue' : 'bc-ouverte'}>
                  <label>
                    <input type="checkbox" aria-label={`J’y réponds : ${e.libelle}`} checked={coches.includes(e.id)} onChange={() => basculer(e.id)}/>
                    <span>{e.libelle}</span>
                  </label>
                  <small>{parLeTexte ? 'Ton brouillon en parle.' : coches.includes(e.id) ? 'Tu as noté y répondre.' : 'Pas encore dans ton brouillon.'}</small>
                </li>
              );
            })}
          </ul>
          {verifier.length > 0 && (
            <div className="bc-rouge">
              <strong>À vérifier</strong>
              <ul>{verifier.map(e => <li key={e.id}>{e.libelle} : pas dans ton profil. Cite-le seulement si tu l’as vraiment pratiqué.</li>)}</ul>
            </div>
          )}
          <p className="bc-note">Repérage par mots, sans IA : il peut se tromper. La case « j’y réponds » l’emporte toujours.</p>
        </aside>
      </div>
    </section>
  );
}
