import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useStudio } from './Studio';
import './retouche-psd.css';

const SessionPSD = createContext<{ ouvrir: () => void; ouverte: boolean } | null>(null);
export function useSessionPSD() {
  const session = useContext(SessionPSD);
  if (!session) throw new Error('La session PSD doit être dans SessionPSDProvider.');
  return session;
}

/** Monté au-dessus des routes : réduire ou changer de rubrique ne détruit jamais l'iframe. */
export function SessionPSDProvider({ children }: { children: ReactNode }) {
  const { admin } = useStudio();
  const [ouverte, setOuverte] = useState(false);
  const [visible, setVisible] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [message, setMessage] = useState('');
  const espace = useRef<HTMLDivElement>(null);
  const boutonReduire = useRef<HTMLButtonElement>(null);
  const boutonReprendre = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!admin) { setOuverte(false); setVisible(false); setConfirmation(false); } }, [admin]);
  useEffect(() => {
    if (!ouverte || !admin) return;
    const prevenir = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', prevenir);
    return () => window.removeEventListener('beforeunload', prevenir);
  }, [ouverte, admin]);
  useEffect(() => {
    if (!ouverte) return;
    if (visible) boutonReduire.current?.focus(); else boutonReprendre.current?.focus();
  }, [visible, ouverte]);
  const agrandir = async () => {
    try {
      if (!espace.current?.requestFullscreen) throw new Error('indisponible');
      await espace.current.requestFullscreen();
    } catch { setMessage('Le plein écran n’est pas disponible sur ce navigateur.'); }
  };
  const reduire = async (): Promise<boolean> => {
    if (document.fullscreenElement === espace.current) {
      try { await document.exitFullscreen(); }
      catch { setMessage('Quitte le plein écran avant de réduire l’éditeur.'); return false; }
    }
    setVisible(false); return true;
  };
  const terminer = async () => {
    if (!await reduire()) return;
    setOuverte(false); setConfirmation(false); setMessage('');
  };
  return <SessionPSD.Provider value={{ ouverte: ouverte && admin, ouvrir: () => { if (admin) { setOuverte(true); setVisible(true); } } }}>
    {children}
    {admin && ouverte && <>
      {!visible && <button type="button" ref={boutonReprendre} className="session-psd-reprendre" onClick={() => setVisible(true)}>Reprendre mon PSD</button>}
      <div className="session-psd-fenetre" hidden={!visible} role="dialog" aria-modal="false" aria-label="Session Photopea" ref={espace}>
        <header><strong>Retouche PSD</strong><div className="session-psd-commandes">
          <button type="button" onClick={() => void agrandir()}>Plein écran</button>
          <button type="button" ref={boutonReduire} onClick={() => void reduire()}>Réduire et garder ouvert</button>
          <button type="button" onClick={() => setConfirmation(true)}>Fermer l’éditeur</button>
        </div></header>
        <p>Réduis l’éditeur pour changer de rubrique sans perdre tes documents. Télécharge ton PSD avant de fermer, de verrouiller la chambre ou de quitter le site.</p>
        {confirmation && <div className="retouche-psd-confirmation" role="group" aria-label="Fermer Photopea">
          <p>As-tu téléchargé ton travail ? Les documents ouverts ne seront pas conservés après fermeture.</p>
          <button type="button" onClick={() => void terminer()}>Fermer l’éditeur maintenant</button>
          <button type="button" onClick={() => setConfirmation(false)}>Continuer à travailler</button>
        </div>}
        <iframe src="https://www.photopea.com/" title="Photopea — retouche PSD et calques" sandbox="allow-scripts allow-same-origin allow-downloads allow-forms allow-modals" allow="fullscreen" allowFullScreen referrerPolicy="no-referrer" />
        <span role="status">{message}</span>
      </div>
    </>}
  </SessionPSD.Provider>;
}
