import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Liaison from './Liaison';
import { DIMENSIONS, type Dimension } from './decisions';

type Offre = { titre:string; lieu:string };
declare global { interface Window { KAMI_EXTRAIT?: { date:string; offres:Offre[] } } }
function Atelier(){
  const cible=useRef<HTMLAnchorElement>(null);
  const [dimension,voyager]=useState<Dimension>('nuit');
  const catalogue=window.KAMI_EXTRAIT;
  return <main className="terrain">
    <header className="navigation"><strong>Kami Castle</strong><a ref={cible} href="#offres">Offres</a></header>
    <div className="gi-dimension"><label htmlFor="dimension">Dimension</label> <select id="dimension" value={dimension} onChange={e=>voyager(e.target.value as Dimension)}>{Object.entries(DIMENSIONS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
    <Liaison cible={cible} dimension={dimension} autonome/>
    <section id="offres" tabIndex={-1}><h2>Offres</h2>{catalogue&&<><p>Extrait du catalogue du {catalogue.date}. Disponibilité actuelle à vérifier.</p><ul>{catalogue.offres.map((o,i)=><li key={i}><strong>{o.titre}</strong> · {o.lieu}</li>)}</ul></>}</section>
  </main>;
}
createRoot(document.getElementById('atelier')!).render(<Atelier/>);
