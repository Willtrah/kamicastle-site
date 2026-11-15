import type { Porte, PorteId } from './chateau3d/types';
import './chateau-papier.css';

/**
 * Le château pop-up dessiné en SVG : repli de la scène 3D (chargement, pas de WebGL, mouvement réduit).
 * Les portes du dessin répondent au pointeur ; le clavier passe par la réglette de l'accueil,
 * qui porte les vrais boutons. Le dessin est donc décoratif pour les lecteurs d'écran.
 */
interface PorteDessin {
  /** Arche de la porte (chemin SVG). */
  d: string;
  /** Lueur de la porte : centre. */
  x: number;
  y: number;
}

const DESSIN: Record<PorteId, PorteDessin> = {
  vigie: { d: 'M74 268v-30q11-12 22 0v30z', x: 85, y: 252 },
  atelier: { d: 'M146 270v-34q12-13 24 0v34z', x: 158, y: 252 },
  observatoire: { d: 'M249 146v-18q11-12 22 0v18z', x: 260, y: 136 },
  pont: { d: 'M238 276v-46q22-22 44 0v46z', x: 260, y: 246 },
  mur: { d: 'M350 270v-34q12-13 24 0v34z', x: 362, y: 252 },
  chambre: { d: 'M424 268v-30q11-12 22 0v30z', x: 435, y: 252 },
};

export interface ChateauPapierProps {
  portes: Porte[];
  active: PorteId | null;
  onActive(id: PorteId | null): void;
  onOuvrir(id: PorteId): void;
}

export function ChateauPapier({ portes, active, onActive, onOuvrir }: ChateauPapierProps) {
  return (
    <div className="chateau-papier" data-porte={active ?? undefined}>
      <svg className="chateau-svg" viewBox="0 0 520 340" aria-hidden="true" focusable="false">
        {/* Halo de la table lumineuse sous le pop-up */}
        <ellipse className="cp-halo" cx="260" cy="290" rx="236" ry="46"/>
        {/* Socle en carton plié */}
        <path className="cp-kraft" d="M30 292 260 322l230-30-52-20-178 14-178-14z"/>
        <path className="cp-papier-2" d="M82 272 260 286l178-14-178-10z"/>
        {/* Traits de construction au crayon bleu */}
        <path className="cp-crayon" d="M40 286h440M260 18v300"/>

        {/* La vigie : tour de guet à lanterne */}
        <path className="cp-papier" d="M66 270V118h38v152z"/>
        <path className="cp-papier-2" d="M66 118h38v10H66z"/>
        <path className="cp-lanterne" d="M72 92h26v26H72z"/>
        <path className="cp-trait" d="M85 92v26M72 105h26"/>
        <path className="cp-toit" d="m62 92 23-34 23 34z"/>
        <path className="cp-fanion" d="M85 58V40l14 5-14 5"/>

        {/* L'atelier : aile à grande verrière éclairée */}
        <path className="cp-papier" d="M108 272V170h86v102z"/>
        <path className="cp-toit" d="m104 170 47-30 47 30z"/>
        <path className="cp-verriere" d="M118 182h66v40h-66z"/>
        <path className="cp-trait" d="M140 182v40M162 182v40M118 202h66"/>

        {/* Le donjon, la coupole de l'observatoire et sa planète */}
        <path className="cp-papier" d="M214 286V108h92v178z"/>
        <path className="cp-papier-2" d="M214 108h92v12h-92z"/>
        <path className="cp-coupole" d="M224 108q36-62 72 0z"/>
        <path className="cp-trait" d="M260 108V68"/>
        <circle className="cp-planete" cx="318" cy="56" r="11"/>
        <ellipse className="cp-anneau" cx="318" cy="56" rx="19" ry="5"/>
        <path className="cp-trait" d="M230 160h14v22h-14zM276 160h14v22h-14z"/>

        {/* Le mur : grande façade et petit projecteur */}
        <path className="cp-papier" d="M326 272V158h86v114z"/>
        <path className="cp-papier-2" d="M326 158h86v10h-86z"/>
        <path className="cp-ecran" d="M336 176h66v42h-66z"/>
        <path className="cp-faisceau" d="m372 300-36-82h66z"/>
        <path className="cp-projecteur" d="M362 296h20v10h-20z"/>

        {/* La chambre : tourelle à serrure */}
        <path className="cp-papier" d="M416 270V128h38v142z"/>
        <path className="cp-toit" d="m410 128 25-40 25 40z"/>
        <path className="cp-trait" d="M428 150h14v18h-14z"/>

        {/* Les portes découpées */}
        {portes.map(porte => {
          const dessin = DESSIN[porte.id];
          return (
            <g key={porte.id} className={`cp-porte${active === porte.id ? ' est-active' : ''}`} data-id={porte.id}
              onClick={() => onOuvrir(porte.id)}
              onPointerEnter={() => onActive(porte.id)}
              onPointerLeave={() => onActive(null)}>
              <path className="cp-porte-cadre" d={dessin.d}/>
              <circle className="cp-porte-lueur" cx={dessin.x} cy={dessin.y} r="3.5"/>
              {porte.id === 'chambre' && <path className="cp-serrure" d="M435 246a3 3 0 1 1 0 .1l2 9h-4z"/>}
            </g>
          );
        })}
        {/* Le pont-levis abaissé */}
        <path className="cp-pont" d="M240 276h40l12 26h-64z"/>

        {/* Le pantin de Kami marche vers la porte choisie */}
        <g className="cp-pantin">
          <ellipse className="cp-ombre" cx="260" cy="314" rx="11" ry="3.5"/>
          <path className="cp-collant" d="M256 298l-2 14M264 298l2 14"/>
          <path className="cp-botte" d="M251 310h6v4h-6zM263 310h6v4h-6z"/>
          <path className="cp-short" d="M253 291h14v8h-14z"/>
          <path className="cp-haut" d="M254 291h12l-2-11h-8z"/>
          <path className="cp-bras" d="M256 282l-4 9M264 282l4 8"/>
          <circle className="cp-tete" cx="260" cy="273" r="6"/>
          <path className="cp-cheveux" d="M254 272q6-9 12 0q-2-5-6-5t-6 5z"/>
          <path className="cp-ruban" d="M265 268l4-3v5z"/>
        </g>
      </svg>
    </div>
  );
}

export default ChateauPapier;
