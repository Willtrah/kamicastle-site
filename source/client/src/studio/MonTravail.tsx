import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useStudio } from './Studio';
import { demanderCoaching } from './api';
import { exporterDossier, type AnalyseTravail } from './coachingModel';
import './mon-travail.css';

type Reference = { apercu: string; data: string };
type Resultat = { analyse: AnalyseTravail; modele: string; cout: number; brief: string; logiciel: string; ips: number; contraintes: string };
const ERREURS: Record<string, string> = {
  non_configure: 'Le raisonnement avancé doit être activé dans La clé.', cle: 'Rouvre la chambre pour continuer.', cle_refusee: 'La clé du service IA est refusée. Vérifie-la dans La clé.',
  accord: 'Confirme ce que tu acceptes d’envoyer.', brief: 'Précise ta consigne et sa cadence.', image: 'Cette référence n’a pas pu être utilisée. Essaie une autre image.',
  plafond: 'Le quota quotidien du site est atteint.', patience: 'Le quota horaire est atteint. Réessaie plus tard.', occupe: 'Le service IA est occupé. Ton dossier reste ici.',
  reponse: 'La réponse est incomplète. Aucun changement n’a été appliqué à ton travail.', reseau: 'La connexion n’a pas abouti. Ton dossier reste ici.', delai: 'L’attente est arrêtée. Une analyse déjà commencée peut rester facturée.',
};

/** Réencodage local : pas d'URL distante, pas de métadonnées EXIF transmises. */
async function preparerReference(fichier: File): Promise<Reference> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(fichier.type) || fichier.size > 8_000_000) throw new Error('Choisis une image JPEG, PNG ou WebP de moins de 8 Mo.');
  const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  try {
    const canvas = document.createElement('canvas');
    let facteur = Math.min(1, 1280 / Math.max(image.width, image.height));
    for (let essai = 0; essai < 5; essai++) {
      canvas.width = Math.max(1, Math.round(image.width * facteur)); canvas.height = Math.max(1, Math.round(image.height * facteur));
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('L’aperçu est indisponible sur ce navigateur.');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const apercu = canvas.toDataURL('image/jpeg', .72);
      const data = apercu.split(',')[1] ?? '';
      if (apercu.startsWith('data:image/jpeg;base64,') && data.length > 0 && data.length <= 240000) return { apercu, data };
      facteur *= .7;
    }
    throw new Error('Cette référence est trop détaillée pour cet envoi. Choisis un cadrage plus petit.');
  } finally { image.close(); }
}

export default function MonTravail({ ouvrirCle }: { ouvrirCle: () => void }) {
  const { avecCle, planete } = useStudio();
  const [brief, setBrief] = useState('');
  const [logiciel, setLogiciel] = useState('Toon Boom Harmony');
  const [contraintes, setContraintes] = useState('');
  const [ips, setIps] = useState(24);
  const [reference, setReference] = useState<Reference | null>(null);
  const [accord, setAccord] = useState(false);
  const [preparation, setPreparation] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [avance, setAvance] = useState<boolean | null>(null);
  const [message, setMessage] = useState('');
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const controle = useRef<AbortController | null>(null);
  const imageRevision = useRef(0);
  const vivant = useRef(true);
  useEffect(() => {
    vivant.current = true;
    void planete().then(r => { if (vivant.current && r.ok) setAvance(r.planete.actif); });
    return () => { vivant.current = false; imageRevision.current++; controle.current?.abort(); };
  }, [planete]);
  const choisirImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const fichier = e.currentTarget.files?.[0]; e.currentTarget.value = '';
    if (!fichier) return;
    const revision = ++imageRevision.current; setPreparation(true); setMessage('Préparation de la référence sur ton appareil…');
    try { const ref = await preparerReference(fichier); if (vivant.current && revision === imageRevision.current) { setReference(ref); setAccord(false); setMessage('Référence prête. Aucun envoi n’a encore été fait.'); } }
    catch (e) { if (vivant.current && revision === imageRevision.current) setMessage(e instanceof Error ? e.message : 'Impossible de préparer cette référence.'); }
    finally { if (vivant.current && revision === imageRevision.current) setPreparation(false); }
  };
  const analyser = async (e: FormEvent) => {
    e.preventDefault(); if (occupe || preparation || !accord || brief.trim().length < 10) return;
    const courant = new AbortController(); controle.current = courant; setOccupe(true); setMessage('Super Kami examine ton dossier…');
    const delai = window.setTimeout(() => courant.abort(), 110000);
    const demande = { brief, logiciel, contraintes, ips, accord, ...(reference ? { image: { type: 'image/jpeg' as const, data: reference.data } } : {}) };
    try {
      const r = await avecCle(cle => demanderCoaching(cle, demande, courant.signal));
      if (!vivant.current || controle.current !== courant) return;
      if (courant.signal.aborted) { setMessage(ERREURS.delai!); return; }
      if (r.ok) { setResultat({ ...r, brief, logiciel, ips, contraintes }); setMessage('Analyse prête. Les indications de timing sont des propositions à essayer.'); }
      else setMessage(ERREURS[r.err] ?? 'Le service ne répond pas pour le moment. Ton dossier reste ici.');
    } catch { if (vivant.current) setMessage(ERREURS.reseau!); }
    finally { window.clearTimeout(delai); if (controle.current === courant) { controle.current = null; if (vivant.current) setOccupe(false); } }
  };
  const telecharger = () => {
    if (!resultat) return;
    const url = URL.createObjectURL(new Blob([exporterDossier(resultat.brief, resultat.logiciel, resultat.ips, resultat.analyse, resultat.contraintes)], { type: 'text/markdown;charset=utf-8' }));
    const lien = document.createElement('a'); lien.href = url; lien.download = 'kami-mon-travail.md'; lien.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <section className="mon-travail" aria-labelledby="travail-titre">
    <header><p className="muted">Conseil de production</p><h2 id="travail-titre">Un plan à faire avancer.</h2><p>Montre une pose, explique ton intention. Super Kami te propose une méthode, des points de contrôle et un timing à essayer.</p></header>
    {avance === false && <div className="travail-configuration"><p>Active le raisonnement avancé pour analyser un dossier.</p><button type="button" className="btn" onClick={ouvrirCle}>Ouvrir La clé</button></div>}
    <form onSubmit={e => void analyser(e)}>
      <label>Ce que tu veux réaliser<textarea value={brief} minLength={10} maxLength={3000} required rows={5} disabled={occupe} onChange={e => setBrief(e.target.value)} placeholder="Le personnage doit se retourner, hésiter puis tendre le bras. Aide-moi à trouver les poses et le rythme." /></label>
      <div className="travail-parametres"><label>Logiciel et version<input value={logiciel} maxLength={120} disabled={occupe} onChange={e => setLogiciel(e.target.value)} /></label>
        <label>Cadence<select value={ips} disabled={occupe} onChange={e => setIps(Number(e.target.value))}>{[6, 12, 24, 25, 30, 60].map(f => <option key={f} value={f}>{f} images/s</option>)}</select></label></div>
      <label>Contraintes et livraison<textarea value={contraintes} maxLength={1200} rows={3} disabled={occupe} onChange={e => setContraintes(e.target.value)} placeholder="Durée du plan, éléments imposés, blocage actuel, échéance…" /></label>
      <div className="travail-reference"><label>Une référence autorisée, si tu en as une<input type="file" accept="image/jpeg,image/png,image/webp" disabled={occupe || preparation} onChange={e => void choisirImage(e)} /></label>
        {reference && <><img src={reference.apercu} alt="Référence sélectionnée pour le dossier" /><button type="button" className="btn" disabled={occupe || preparation} onClick={() => { imageRevision.current++; setReference(null); setAccord(false); }}>Retirer la référence</button></>}
        <p>Une image fixe permet d’examiner une pose, pas de juger tout un mouvement. La référence est préparée localement et n’est envoyée qu’au clic d’analyse.</p></div>
      <label className="travail-accord"><input type="checkbox" checked={accord} disabled={occupe} onChange={e => setAccord(e.target.checked)} /> J’autorise l’envoi de cette consigne{reference ? ' et de cette référence' : ''} à Anthropic. J’ai les droits nécessaires pour les partager.</label>
      <p className="travail-facturation">L’analyse utilise l’API Anthropic, facturée à l’usage, avec les quotas du site. Le dossier n’est pas enregistré automatiquement : télécharge les conseils pour les conserver.</p>
      <div className="travail-actions"><button type="submit" className="btn primary" disabled={occupe || preparation || !accord || brief.trim().length < 10 || avance === false}>{occupe ? 'Analyse en cours…' : 'Analyser avec Super Kami'}</button>
        {occupe && <button type="button" className="btn" onClick={() => controle.current?.abort()}>Arrêter l’attente</button>}</div>
      {occupe && <p>Arrêter l’attente ne garantit pas l’annulation d’une analyse déjà facturée.</p>}
    </form>
    <p role="status" aria-live="polite">{message}</p>
    {resultat && <article className="travail-resultat" aria-label="Conseils sur le dossier envoyé">
      <header><h3>{resultat.analyse.objectif}</h3><p>{resultat.modele} · coût calculé avec les tarifs du site : {resultat.cout.toLocaleString('fr-FR', { maximumFractionDigits: 4 })} USD</p><button type="button" className="btn" onClick={telecharger}>Télécharger les conseils</button></header>
      <details><summary>Le dossier analysé</summary><p>{resultat.brief}</p><p>{resultat.logiciel} · {resultat.ips} images/s</p><p>{resultat.contraintes}</p></details>
      <h4>Ce que la référence permet d’observer</h4><ul>{resultat.analyse.observations.map((o, i) => <li key={i}>{o.fait}{o.incertitude && <small>À confirmer : {o.incertitude}</small>}</li>)}</ul>
      <h4>Les étapes à essayer</h4><ol>{resultat.analyse.etapes.map((e, i) => <li key={i}><strong>{e.action}</strong><p>{e.resultat}</p></li>)}</ol>
      {resultat.analyse.timing.length > 0 && <><h4>Timing proposé</h4><div className="travail-timing"><table><thead><tr><th>Images</th><th>Pose</th><th>Intention</th></tr></thead><tbody>{resultat.analyse.timing.map((t, i) => <tr key={i}><td>{t.debut}–{t.fin}</td><td>{t.pose}</td><td>{t.note}</td></tr>)}</tbody></table></div></>}
      <h4>Contrôles de livraison</h4><ul>{resultat.analyse.controles.map((c, i) => <li key={i}>{c}</li>)}</ul>
      <h4>Limites de cette analyse</h4><ul>{resultat.analyse.limites.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </article>}
  </section>;
}
