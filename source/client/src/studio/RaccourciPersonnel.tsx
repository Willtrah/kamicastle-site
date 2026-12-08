import { useRef, useState, type FormEvent } from 'react';

const CLE = 'kami-raccourci-personnel-v1';

function adresseSaine(saisie: string): string | null {
  try {
    const url = new URL(saisie.trim());
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password || url.search || url.hash) return null;
    return url.href;
  } catch {
    return null;
  }
}

function lireRaccourci(): string | null {
  try {
    return adresseSaine(localStorage.getItem(CLE) ?? '');
  } catch {
    return null;
  }
}

export function RaccourciPersonnel() {
  const [adresse, setAdresse] = useState(lireRaccourci);
  const [saisie, setSaisie] = useState(adresse ?? '');
  const reglages = useRef<HTMLDetailsElement>(null);
  const [message, setMessage] = useState('');

  function enregistrer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const url = adresseSaine(saisie);
    if (!url) {
      setMessage('Entre une adresse HTTPS sans identifiants, paramètres ni fragment.');
      return;
    }
    try {
      localStorage.setItem(CLE, url);
      setAdresse(url);
      setSaisie(url);
      setMessage('Raccourci enregistré sur cet appareil.');
      if (reglages.current) reglages.current.open = false;
    } catch {
      setMessage('Le navigateur n’a pas pu enregistrer le raccourci.');
    }
  }

  function retirer() {
    try {
      localStorage.removeItem(CLE);
      setAdresse(null);
      setSaisie('');
      setMessage('Raccourci retiré de cet appareil.');
    } catch {
      setMessage('Le navigateur n’a pas pu retirer le raccourci.');
    }
  }

  return (
    <div style={{ padding: '0.75rem 1rem' }}>
      {adresse && (
        <a className="btn" href={adresse} target="_blank" rel="noopener noreferrer">
          Ouvrir mon site <span aria-hidden="true">↗</span>
        </a>
      )}
      <details ref={reglages}>
        <summary style={{ cursor: 'pointer' }}>Raccourci personnel</summary>
        <p>Cette adresse reste sur cet appareil. Le site s’ouvre dans un nouvel onglet.</p>
        <form onSubmit={enregistrer} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <label style={{ minWidth: 0 }}>Adresse du site
            <input type="url" inputMode="url" autoComplete="url" maxLength={1024} required
              value={saisie} onChange={e => { setSaisie(e.target.value); setMessage(''); }}
              placeholder="https://exemple.fr/" style={{ display: 'block', maxWidth: '100%' }} />
          </label>
          <button type="submit" className="btn">Enregistrer</button>
          {adresse && <button type="button" className="btn" onClick={retirer}>Retirer</button>}
        </form>
      </details>
      <span role="status">{message}</span>
    </div>
  );
}
