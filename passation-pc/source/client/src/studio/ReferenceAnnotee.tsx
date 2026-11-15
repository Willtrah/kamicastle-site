import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { idTravail, type ReferenceTravail, type RepereTravail } from './dossierTravail';

export default function ReferenceAnnotee({ reference, reperes, disabled, onChange }: { reference: ReferenceTravail; reperes: RepereTravail[]; disabled: boolean; onChange: (p: RepereTravail[]) => void }) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const mesurer = () => { const r = imageRef.current?.getBoundingClientRect(); if (r) setDimensions({ width: r.width, height: r.height }); };
  useEffect(() => {
    const image = imageRef.current; if (!image) return;
    const mesure = () => { const r = image.getBoundingClientRect(); setDimensions({ width: r.width, height: r.height }); };
    const observateur = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(mesure) : null;
    observateur?.observe(image); window.addEventListener('resize', mesure); mesure();
    return () => { observateur?.disconnect(); window.removeEventListener('resize', mesure); };
  }, [reference.id]);
  const placer = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled || reperes.length >= 8) return;
    const image = e.currentTarget.querySelector('img'); if (!image) return;
    const r = image.getBoundingClientRect(); if (!r.width || !r.height) return;
    setDimensions({ width: r.width, height: r.height });
    const x = e.detail === 0 ? .5 : Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const y = e.detail === 0 ? .5 : Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    onChange([...reperes, { id: idTravail(), x, y, texte: '' }]);
  };
  const modifier = (id: string, patch: Partial<RepereTravail>) => onChange(reperes.map(p => p.id === id ? { ...p, ...patch } : p));
  return <div className="reference-annotee">
    <p>Touche un détail à commenter. Au clavier, Entrée place un repère au centre ; ses positions se règlent ensuite.</p>
    <button type="button" className="reference-canevas" aria-label="Ajouter un repère sur la référence" disabled={disabled || reperes.length >= 8} onClick={placer}>
      <span className="reference-image"><img ref={imageRef} onLoad={mesurer} src={`data:image/jpeg;base64,${reference.data}`} alt="Référence de travail à annoter" />
      {reperes.map((p, i) => <span key={p.id} className="reference-repere" aria-hidden="true" style={{ left: p.x * dimensions.width, top: p.y * dimensions.height }}>{i + 1}</span>)}</span>
    </button>
    <ol className="reference-notes">{reperes.map((p, i) => <li key={p.id}>
      <label>Repère {i + 1}<input value={p.texte} maxLength={240} disabled={disabled} onChange={e => modifier(p.id, { texte: e.target.value })} placeholder="Le bras doit rester lisible devant le buste…" /></label>
      <details><summary>Régler sa position</summary>
        <label>Position horizontale du repère {i + 1}<input type="range" min={0} max={100} value={Math.round(p.x * 100)} disabled={disabled} onChange={e => modifier(p.id, { x: Number(e.target.value) / 100 })} /></label>
        <label>Position verticale du repère {i + 1}<input type="range" min={0} max={100} value={Math.round(p.y * 100)} disabled={disabled} onChange={e => modifier(p.id, { y: Number(e.target.value) / 100 })} /></label>
      </details>
      <button type="button" className="btn" disabled={disabled} onClick={() => onChange(reperes.filter(x => x.id !== p.id))}>Retirer le repère {i + 1}</button>
    </li>)}</ol>
  </div>;
}
