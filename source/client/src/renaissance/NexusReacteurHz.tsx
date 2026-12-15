import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ecouterNexus,
  ecrireFusion,
  ecrireTeinteVisiteur,
  lireFusion,
  lireTeinteVisiteur,
  niveauFusion,
  nomFusion,
  reinitialiserFusionZero,
  type TeinteNexus,
} from '../nexus';
import './nexus-reacteur.css';

/**
 * Réacteur de Fusion Nexus Hz — contrôle tactile direct de la fréquence du Nexus
 * (0 Hz → Surcharge → Brèche quantique → Singularité 999 Hz → Transcendance → Big Bang absolu)
 * avec changement de teinte (Écarlate ↔ Cyan originel) et charge continue au maintien.
 */
export function NexusReacteurHz() {
  const [fusion, setFusion] = useState<number>(lireFusion);
  const [teinte, setTeinte] = useState<TeinteNexus>(() => lireTeinteVisiteur() ?? 'rouge');
  const [enCharge, setEnCharge] = useState(false);
  const timerCharge = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => {
      setFusion(lireFusion());
      setTeinte(lireTeinteVisiteur() ?? 'rouge');
    };
    return ecouterNexus(sync);
  }, []);

  const arreterCharge = useCallback(() => {
    setEnCharge(false);
    if (timerCharge.current !== null) {
      window.clearInterval(timerCharge.current);
      timerCharge.current = null;
    }
  }, []);

  useEffect(() => arreterCharge, [arreterCharge]);

  const pousser = useCallback((nouvelle: number) => {
    const val = Math.max(0, Math.round(nouvelle));
    ecrireFusion(val, true);
    setFusion(val);
  }, []);

  const demarrerCharge = () => {
    arreterCharge();
    setEnCharge(true);
    pousser(lireFusion() + 25);
    timerCharge.current = window.setInterval(() => {
      const courant = lireFusion();
      const pas = courant >= 10_000 ? Math.round(courant * 0.12) : courant >= 500 ? 120 : 35;
      pousser(courant + pas);
    }, 90);
  };

  const basculerTeinte = () => {
    const suivante: TeinteNexus = teinte === 'rouge' ? 'bleu' : 'rouge';
    ecrireTeinteVisiteur(suivante);
    setTeinte(suivante);
  };

  const hz = Math.round(fusion * 9.99);
  const niveau = niveauFusion(fusion);
  const jauge = Math.min(100, fusion <= 0 ? 0 : Math.round((Math.log10(fusion + 10) / 4.2) * 100));

  return (
    <section
      className="nx-reacteur"
      data-niveau={niveau}
      data-teinte={teinte}
      data-charge={enCharge}
      aria-label="Réacteur de Fusion Nexus Hz"
    >
      <div className="nx-reacteur-tete">
        <div className="nx-reacteur-meta">
          <span className="nx-reacteur-badge">⚡ FUSION NEXUS</span>
          <strong className="nx-reacteur-rang">{nomFusion(fusion)}</strong>
        </div>
        <div className="nx-reacteur-hz" aria-live="polite">
          <span>{hz.toLocaleString('fr-FR')}</span>
          <small>Hz</small>
        </div>
      </div>

      <div className="nx-reacteur-jauge" aria-hidden="true">
        <div className="nx-reacteur-barre" style={{ width: `${jauge}%` }} />
      </div>

      <div className="nx-reacteur-actions">
        <button
          type="button"
          className="nx-btn nx-btn-coeur"
          onPointerDown={demarrerCharge}
          onPointerUp={arreterCharge}
          onPointerLeave={arreterCharge}
          onPointerCancel={arreterCharge}
          onClick={() => {
            if (!enCharge) pousser(fusion + 50);
          }}
        >
          ⚡ Maintenir · Charger
        </button>
        <button type="button" className="nx-btn" onClick={() => pousser(fusion + 100)}>
          +1 000 Hz
        </button>
        <button type="button" className="nx-btn" onClick={() => pousser(Math.max(125, fusion * 2))}>
          ×2 Overdrive
        </button>
        <button type="button" className="nx-btn nx-btn-sing" onClick={() => pousser(Math.max(999, fusion + 999))}>
          🌌 Singularité
        </button>
        <button type="button" className="nx-btn" onClick={basculerTeinte} aria-label="Changer la teinte du Nexus">
          {teinte === 'rouge' ? '🔵 Cyan' : '🔴 Écarlate'}
        </button>
        <button
          type="button"
          className="nx-btn nx-btn-zero"
          onClick={() => {
            arreterCharge();
            reinitialiserFusionZero();
            setFusion(0);
          }}
        >
          ⟲ 0 Hz
        </button>
      </div>
    </section>
  );
}
