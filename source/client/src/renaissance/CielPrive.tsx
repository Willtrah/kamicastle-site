import { useEffect, useRef, useState } from 'react';
import './ciel-prive.css';

const cle = 'kami-dessin-celeste-v1';
type Mobile = { png: string; droite: boolean };

function lire(): Mobile | null {
  try {
    const m = JSON.parse(localStorage.getItem(cle) || 'null');
    if (typeof m?.droite === 'boolean' && typeof m.png === 'string' &&
        m.png.length < 400000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(m.png)) return m;
  } catch { /* Le stockage peut être désactivé. */ }
  return null;
}

function Ornement({ mobile }: { mobile: Mobile }) {
  return <span className="ciel-fil" data-droite={mobile.droite}>
    <img alt="" src={mobile.png} />
  </span>;
}

// Deux exemplaires peuvent être montés, car la table conserve son brouillon en arrière-plan.
export function CielPrive({ dessiner }: { dessiner?: () => string | null }) {
  const [present, actualiser] = useState(lire);
  const [apercu, preparer] = useState<Mobile | null>(null);
  const [erreur, signaler] = useState('');
  const [info, informer] = useState('');
  const boite = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const relire = () => actualiser(lire());
    addEventListener(cle, relire);
    addEventListener('storage', relire);
    return () => { removeEventListener(cle, relire); removeEventListener('storage', relire); };
  }, []);
  const ouvrir = (nouveau: boolean) => {
    signaler('');
    informer('');
    try {
      const png = nouveau ? dessiner?.() : present?.png;
      if (!png) { informer('Trace un dessin sur la feuille avant de le suspendre.'); return; }
      preparer({ png, droite: present?.droite ?? false });
      boite.current?.showModal();
    } catch { informer('Aperçu indisponible. Le dessin reste sur la table.'); }
  };
  const changer = (valeur: Mobile | null) => {
    try {
      if (valeur) localStorage.setItem(cle, JSON.stringify(valeur));
      else localStorage.removeItem(cle);
    } catch { signaler('Stockage local indisponible. Le ciel reste inchangé.'); return; }
    dispatchEvent(new Event(cle));
    boite.current?.close();
    informer(valeur ? 'Dessin suspendu dans le ciel du château sur cet appareil.' : 'Dessin retiré du ciel.');
  };
  if (!dessiner && !present) return null;
  return <>
    {dessiner ? <div className="ciel-atelier">
      <button type="button" onClick={() => ouvrir(true)}>✧ Suspendre au château</button>
      {present && <button type="button" onClick={() => ouvrir(false)}>Mon ciel</button>}
      <span role="status">{info}</span>
    </div> : present && <button type="button" aria-label="Déplacer ou retirer mon dessin du ciel"
      data-droite={present.droite} className="ciel-suspendu" onClick={() => ouvrir(false)}>
      <Ornement mobile={present} />
    </button>}
    <dialog ref={boite} className="ciel-reglage" aria-label="Mon ciel" onClose={() => preparer(null)}
      onKeyDown={e => { if(e.key === 'Escape') e.stopPropagation(); }}>
      {apercu && <>
        <div className="ciel-essai"><Ornement mobile={apercu}/></div>
        <h3>Mon ciel</h3>
        <p>Une copie dorée du trait sera visible à l’accueil sur cet appareil. Le film reste intact et doit être enregistré séparément.</p>
        <div>{[false, true].map(droite => <button key={String(droite)} type="button"
          aria-pressed={apercu.droite === droite} onClick={() => preparer({ ...apercu, droite })}>
          {droite ? 'À droite' : 'À gauche'}</button>)}</div>
        <div>
          <button type="button" className="ciel-fixer" onClick={() => changer(apercu)}>
            {present && present.png !== apercu.png ? 'Remplacer le dessin' : 'Fixer dans le ciel'}
          </button>
          {present && <button type="button" onClick={() => changer(null)}>Retirer du ciel</button>}
          <button type="button" onClick={() => boite.current?.close()}>Annuler</button>
        </div>
        {erreur && <p role="alert">{erreur}</p>}
      </>}
    </dialog>
  </>;
}
