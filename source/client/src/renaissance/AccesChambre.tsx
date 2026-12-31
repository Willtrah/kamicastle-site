import { Component, lazy, Suspense } from 'react';
import type { OffreAnalysee } from '../../../shared/types';
import './seuil-emeraude.css';

const Genesis = lazy(() => import('./Genesis'));

// Le sceau appartient à l'accueil. Il reste visible entre le téléchargement
// du module et la première image du moteur, y compris par lien direct.
function Sceau() {
  return (
    <svg viewBox="0 0 360 272" fill="none" stroke="currentColor" aria-hidden="true">
      <defs>
        <linearGradient id="seuil-or" x2="0" y2="1">
          <stop stopColor="#ffe5a7"/><stop offset="1" stopColor="#af834b"/>
        </linearGradient>
        <linearGradient id="seuil-verre" x2=".35" y2="1">
          <stop stopColor="#acffe5"/><stop offset=".48" stopColor="#22caaf"/><stop offset="1" stopColor="#074148"/>
        </linearGradient>
        <g id="seuil-aile">
          <path d="M58 218V133C58 79 156 72 180 8M66 218V137C66 83 157 78 180 22" opacity=".45"/>
          <path d="M28 228H135V180L120 170V148L102 142L84 148V193L68 178L48 199V220Z" fill="#06212c"/>
          <path d="M79 146Q98 114 102 89Q106 114 125 146Z" fill="#125055"/>
          <path d="M102 78V90M97 146L102 98L107 146M85 153H119M94 184V192M108 184V192M55 203H76"/>
          <path d="M89 172V164Q92 155 95 164V172M101 172V164Q104 155 107 164V172" stroke="#99ffe3" strokeWidth="2"/>
          <path d="M27 229H121M38 235H137M76 241H144M119 247H158" opacity=".65"/>
          <path d="M28 133L31 143L37 146L31 148L28 158L25 148L19 146L25 143Z" fill="#ffe5a7" stroke="none"/>
        </g>
      </defs>
      <g stroke="url(#seuil-or)" strokeWidth="1.25" strokeLinejoin="round">
        <circle cx="180" cy="149" r="115" strokeDasharray="1 7" opacity=".64"/>
        <circle cx="180" cy="149" r="99" opacity=".45"/>
        <circle className="seuil-orbite" cx="180" cy="149" r="107" strokeDasharray="54 114" strokeWidth="2"/>
        <use href="#seuil-aile"/><use href="#seuil-aile" transform="translate(360) scale(-1 1)"/>
        <path d="M129 225V143H231V225M123 143Q126 109 180 81Q234 109 237 143Z" fill="#07303a"/>
        <path d="M145 143Q147 103 180 81Q213 103 215 143M164 143L180 81L196 143M180 64V81M121 149H239"/>
        <path d="M143 223V161M150 223V161M210 223V161M217 223V161M118 228H242M132 234H228"/>
        <path d="M160 228V186Q160 174 180 159Q200 174 200 186V228Z" fill="#041320"/>
        <path d="M180 168L195 193L180 219L165 193Z" stroke="#77ffda" fill="url(#seuil-verre)"/>
        <path d="M180 168L174 192L195 193L180 219L174 192L165 193" stroke="#e1fff4" strokeWidth=".8"/>
        <path d="M180 44L186 58L180 69L174 58Z" fill="#fff1bc"/>
      </g>
    </svg>
  );
}

export function SeuilEmeraude({ echec = false }: { echec?: boolean }) {
  return (
    <section className="seuil-kami gen-poster" aria-label="Entrée de la Chambre">
      <a href="#today" aria-label="Retour au château">‹ Château</a>
      <Sceau />
      <div role={echec ? 'alert' : 'status'}>
        <span>La Chambre</span>
        <strong>d’Émeraude</strong>
        <p>{echec ? 'La Chambre n’a pas pu s’ouvrir.' : 'Ouverture des portes…'}</p>
      </div>
      {echec && <button type="button" onClick={() => location.reload()}>Réessayer</button>}
    </section>
  );
}

// Une erreur de téléchargement de la Chambre ne signifie pas que les
// données du catalogue sont incompatibles. Le château reste accessible.
export class AccesChambre extends Component<{offres: readonly OffreAnalysee[]}> {
  override state = { ouvert: false, echec: false };
  static getDerivedStateFromError() { return { echec: true }; }
  private ouvrir = () => this.setState({ ouvert: true });

  override render() {
    if (this.state.echec) return <SeuilEmeraude echec />;
    return <>
      {!this.state.ouvert && <SeuilEmeraude />}
      <Suspense fallback={null}>
        <Genesis offres={this.props.offres} surOuverture={this.ouvrir} />
      </Suspense>
    </>;
  }
}
