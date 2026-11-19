import { useId, useState, type CSSProperties } from 'react';
import { contraste, ENCRES, NOMS, PIGMENTS, type Expertise, type Proposition } from './decisions';
import './epreuve-dark-kami.css';

const nombre = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

export function EpreuveDarkKami({ esquisse, plan, pause }: {
  esquisse: Proposition;
  plan: Expertise;
  pause: boolean;
}) {
  const legende = useId();
  const [partDark, regler] = useState(50);
  const part = plan.corrige ? partDark : 100;
  const papier = {
    '--dk-papier': PIGMENTS[plan.pigment],
    '--dk-crayon': ENCRES[esquisse.encre],
    '--dk-encre': ENCRES[plan.encre],
    '--dk-part': part + '%',
  } as CSSProperties;
  return (
    <figure className="dk-epreuve" style={papier} data-pause={pause} aria-labelledby={legende}>
      <figcaption id={legende}>L’épreuve de Dark Kami</figcaption>
      <div className="dk-tirage" aria-hidden="true">
        <div className="dk-feuille">
          <span className="dk-impression dk-esquisse">Offres</span>
          <span className="dk-impression dk-tirage-final">Offres</span>
          {plan.corrige && <span className="dk-coupe" />}
        </div>
      </div>
      {plan.corrige ? (
        <>
          <label className="dk-reglage">
            <span>Comparer les encres</span>
            <input type="range" min="0" max="100" value={partDark}
              aria-valuetext={partDark + ' % de l’encre de Dark Kami'}
              onChange={e => regler(e.currentTarget.valueAsNumber)} />
          </label>
          <dl className="dk-mesures">
            <div><dt>Planète Kami</dt><dd>{NOMS[esquisse.encre]} · {nombre.format(contraste(esquisse.pigment, esquisse.encre))} : 1</dd></div>
            <div><dt>Dark Kami</dt><dd>{NOMS[plan.encre]} · {nombre.format(plan.contraste)} : 1</dd></div>
          </dl>
        </>
      ) : <p className="dk-accord-encre">Dark garde l’encre proposée. Contraste de {nombre.format(plan.contraste)} pour 1.</p>}
    </figure>
  );
}
