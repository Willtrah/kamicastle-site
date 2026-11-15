import { exporterDossier } from './coachingModel';
import type { EchangeTravail } from './dossierTravail';

export function telechargerTravail(texte: string, nom: string, type: string) {
  const url = URL.createObjectURL(new Blob([texte], { type }));
  const lien = document.createElement('a'); lien.href = url; lien.download = nom; lien.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function ConseilsTravail({ echange, numero, courant }: { echange: EchangeTravail; numero: number; courant: boolean }) {
  const e = echange;
  const exporter = () => telechargerTravail([`Question : ${e.question}`, '', exporterDossier(e.contexte.brief, e.contexte.logiciel, e.contexte.ips, e.analyse, e.contexte.contraintes), '', '## Repères transmis', ...e.reperes.map((p, i) => `- Repère ${i + 1} (${Math.round(p.x * 100)} %, ${Math.round(p.y * 100)} %) : ${p.texte}`)].join('\n'), 'kami-conseils.md', 'text/markdown;charset=utf-8');
  return <details className="travail-resultat" open={courant}>
    <summary>Échange {numero} : {e.question}</summary>
    <article aria-label={`Conseils de l’échange ${numero}`}>
      <header><h3>{e.analyse.objectif}</h3><p>{e.modele} · coût calculé avec les tarifs du site : {e.cout.toLocaleString('fr-FR', { maximumFractionDigits: 4 })} USD</p><button type="button" className="btn" onClick={exporter}>Télécharger les conseils de l’échange {numero}</button></header>
      <details><summary>Le contexte de cet échange</summary><p>{e.contexte.brief}</p><p>{e.contexte.logiciel} · {e.contexte.ips} images/s</p><p>{e.contexte.contraintes}</p>
        <p>{e.referenceId ? 'Une référence fixe était jointe à cet échange.' : 'Cet échange ne comportait pas d’image.'}</p>
        <ul>{e.reperes.map((p, i) => <li key={p.id}>Repère {i + 1} : {p.texte}</li>)}</ul>
      </details>
      <h4>Observations</h4><ul>{e.analyse.observations.map((o, i) => <li key={i}>{o.fait}{o.incertitude && <small>À confirmer : {o.incertitude}</small>}</li>)}</ul>
      <h4>Les étapes à essayer</h4><ol>{e.analyse.etapes.map((x, i) => <li key={i}><strong>{x.action}</strong><p>{x.resultat}</p></li>)}</ol>
      {e.analyse.timing.length > 0 && <><h4>Timing proposé</h4><div className="travail-timing"><table><thead><tr><th>Images</th><th>Pose</th><th>Intention</th></tr></thead><tbody>{e.analyse.timing.map((t, i) => <tr key={i}><td>{t.debut}–{t.fin}</td><td>{t.pose}</td><td>{t.note}</td></tr>)}</tbody></table></div></>}
      <h4>Contrôles de livraison</h4><ul>{e.analyse.controles.map((c, i) => <li key={i}>{c}</li>)}</ul>
      <h4>Limites</h4><ul>{e.analyse.limites.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </article>
  </details>;
}
