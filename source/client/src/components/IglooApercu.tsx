import './igloo-apercu.css';

export function IglooApercu({ ouvrir3D }: { ouvrir3D: () => void }) {
  return (
    <section className="igloo-apercu" aria-label="L’igloo des offres">
      <svg viewBox="0 0 280 130" aria-hidden="true" focusable="false">
        <path d="M24 112h234M47 110V101a83 83 0 0 1 166 0v9Z" fill="#244568" stroke="#a1e3ff" strokeWidth="2"/>
        <path d="M70 48h118M55 69h151M48 90h165M92 48v21m36-21v21m36-21v21M73 69v21m37-21v21m39-21v21m41-21v21M88 90v21m90-21v21"
          fill="none" stroke="#71b8dd" strokeWidth="1.5"/>
        <path d="M115 111V92a24 24 0 0 1 48 0v19Z" fill="#ffd89c" stroke="#bdeaff" strokeWidth="2"/>
        <path d="M30 40h12m-6-6v12m188-12h12m-6-6v12m-3 34h8m-4-4v8M143 8h8m-4-4v8" fill="none" stroke="#c3eaff" />
      </svg>
      <div>
        <h2>L’igloo des offres</h2>
        <button type="button" className="igloo-apercu-action" onClick={ouvrir3D}>Ouvrir l’igloo en 3D</button>
      </div>
    </section>
  );
}
