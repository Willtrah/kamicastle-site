import { useEffect, useRef, useState } from 'react';
import type { OffreAnalysee } from '../../../shared/types';
import { LettreDialogue } from './Lettre';
import { cleMemorisee, normaliserCle } from '../studio/api';
import './candidature.css';

export function ActionsCandidature({ offre }: { offre: OffreAnalysee }) {
  const [ouverte, ouvrir] = useState(false);
  return <section className="panel candidature-actions" aria-label="Préparer ma candidature">
    <div><strong>Cette offre t’intéresse ?</strong><p>Ta lettre et ta candidature, sans quitter cette fiche.</p></div>
    <button className="btn primary" onClick={() => ouvrir(true)}>Postuler</button>
    <button className="btn" onClick={() => ouvrir(true)}>Personnaliser ma lettre</button>
    {ouverte && <LettreDialogue offre={offre} onFermer={() => ouvrir(false)} />}
  </section>;
}

/** Le serveur recontrôle l’offre et le destinataire. Aucune adresse n’est devinée. */
export function EnvoiCandidature({ offre, texte }: { offre: OffreAnalysee; texte: string }) {
  const emails = offre.origine === 'reelle' ? [...new Set(offre.contacts.filter(c => c.type === 'email' && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(c.valeur)).map(c => c.valeur))] : [];
  const lien = offre.contacts.find(c => c.type === 'lien_candidature')?.valeur || offre.urlOrigine;
  const [email, setEmail] = useState(emails[0] || '');
  const [cle, setCle] = useState(() => cleMemorisee()?.cle || '');
  const [cv, setCv] = useState<File | null>(null);
  const [confirme, confirmer] = useState(false);
  const [etat, setEtat] = useState<'repos' | 'envoi' | 'envoye'>('repos');
  const [message, setMessage] = useState('');
  useEffect(() => confirmer(false), [texte]);
  const verrou = useRef(false);
  const identifiant = useRef(crypto.randomUUID());
  const envoyer = async () => {
    if (etat !== 'repos' || !confirme || verrou.current || !texte.trim() || !email || !cle) return;
    verrou.current = true; setEtat('envoi'); setMessage('');
    const data = new FormData();
    data.set('offre', offre.id); data.set('email', email); data.set('texte', texte);
    data.set('id', identifiant.current); data.set('confirme', 'oui');
    if (cv) data.set('cv', cv);
    try {
      const r = await fetch('/chambre/api.php?a=candidature', { method: 'POST', headers: { 'X-Kami-Cle': normaliserCle(cle) }, body: data });
      const j = await r.json() as { ok?: boolean; err?: string };
      if (!r.ok || !j.ok) throw new Error(j.err === 'cle' ? 'Clé de la chambre incorrecte.' : j.err === 'patience' || r.status === 429 ? 'Le créneau d’envoi suivant n’est pas encore disponible. Ton brouillon reste ici.' : j.err === 'destinataire' ? 'Ce contact n’est plus disponible dans l’offre active. Vérifie l’annonce d’origine.' : j.err === 'doublon' ? 'Une candidature est déjà enregistrée pour cette offre. Vérifie ton courrier avant une autre démarche.' : j.err === 'verification_requise' ? 'Un envoi est déjà enregistré. Vérifie ta boîte avant toute nouvelle tentative.' : j.err === 'cv' ? 'Choisis un PDF de 5 Mo maximum.' : 'Envoi non confirmé. Ton brouillon est conservé. Réessaie avec le même bouton.');
      window.dispatchEvent(new CustomEvent('kami:statut', { detail: { id: offre.id, statut: 'postule' } }));
      setEtat('envoye'); setMessage('Le serveur de messagerie a accepté ta candidature. Cela ne garantit pas sa réception : surveille les réponses et éventuels retours dans ta boîte.');
    } catch (e) { setEtat('repos'); setMessage(e instanceof Error ? e.message : 'Connexion interrompue. Envoi non confirmé.'); }
    finally { verrou.current = false; }
  };
  return <details className="candidature-envoi"><summary>Postuler avec cette lettre</summary>
    {!emails.length ? <><p>Aucune adresse de candidature publiée. Copie ta lettre puis complète le formulaire du recruteur.</p>{/^https?:\/\//.test(lien) && <a className="btn primary" href={lien} target="_blank" rel="noopener noreferrer">Ouvrir la candidature officielle ↗</a>}</> : <>
      <p>Expéditeur : <strong>Joanna Albert · joanna@kamicastle.art</strong></p>
      <fieldset disabled={etat !== 'repos'}>
        <label>Destinataire publié<select value={email} onChange={e => { setEmail(e.target.value); confirmer(false); }}>{emails.map(v => <option key={v}>{v}</option>)}</select></label>
        <label>CV en PDF (facultatif, 5 Mo maximum)<input type="file" accept="application/pdf,.pdf" onChange={e => { setCv(e.target.files?.[0] || null); confirmer(false); }} /></label>
        <label>Clé de ta chambre<input type="password" autoComplete="off" value={cle} onChange={e => setCle(e.target.value)} /></label>
        <p>Objet : Candidature — {offre.titre}</p>
        <label className="candidature-confirmation"><input type="checkbox" checked={confirme} onChange={e => confirmer(e.target.checked)} />J’ai relu le message, le destinataire et la pièce jointe. Je souhaite envoyer cette candidature.</label>
        <button className="btn primary" disabled={etat !== 'repos' || !confirme || !texte.trim() || !cle || !!(cv && cv.size > 5 * 1024 * 1024)} onClick={() => void envoyer()}>Envoyer ma candidature</button>
      </fieldset>
      <p role="status">{etat === 'envoi' ? 'Envoi en cours…' : message}</p>
    </>}
    <a href="https://server702.web-hosting.com:2096/" target="_blank" rel="noopener noreferrer">Ouvrir ma boîte Joanna ↗</a>
  </details>;
}

