import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useStudio } from './Studio';
import { demanderCoaching } from './api';
import { conserverDossier, contexteRecent, empreinteReference, idTravail, lireDossier, lireDossiers, MAX_DOSSIER_JSON, MAX_ECHANGES, nouveauDossier, retirerDossier, serialiserDossier, type ContexteTravail, type DossierTravail, type ReferenceTravail } from './dossierTravail';
import ReferenceAnnotee from './ReferenceAnnotee';
import ConseilsTravail, { telechargerTravail } from './ConseilsTravail';
import './mon-travail.css';
import { useDossierTravail } from './DossierTravailProvider';

const ERREURS: Record<string, string> = {
  non_configure: 'Le raisonnement avancé doit être activé dans La clé.', cle: 'Rouvre la chambre pour continuer.', cle_refusee: 'La clé du service IA est refusée. Vérifie-la dans La clé.',
  accord: 'Confirme ce que tu acceptes d’envoyer.', brief: 'Précise ta consigne et sa cadence.', image: 'Cette référence n’a pas pu être utilisée. Essaie une autre image.', contexte: 'Le contexte transmis est invalide. Recharge la référence ou ouvre un nouveau dossier.',
  plafond: 'Le quota quotidien du site est atteint.', patience: 'Le quota horaire est atteint. Réessaie plus tard.', occupe: 'Le service IA est occupé. Ton dossier reste ici.',
  reponse: 'La réponse est incomplète. Aucun changement n’a été appliqué à ton travail.', reseau: 'La connexion n’a pas abouti. Ton dossier reste ici.', delai: 'L’attente est arrêtée. Une analyse déjà commencée peut rester facturée.',
};

async function preparerReference(fichier: File): Promise<ReferenceTravail> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(fichier.type) || fichier.size > 8_000_000) throw new Error('Choisis une image JPEG, PNG ou WebP de moins de 8 Mo.');
  const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  try {
    const canvas = document.createElement('canvas'); let facteur = Math.min(1, 1280 / Math.max(image.width, image.height));
    for (let essai = 0; essai < 5; essai++) {
      canvas.width = Math.max(1, Math.round(image.width * facteur)); canvas.height = Math.max(1, Math.round(image.height * facteur));
      const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('L’aperçu est indisponible sur ce navigateur.');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const apercu = canvas.toDataURL('image/jpeg', .72); const data = apercu.split(',')[1] ?? '';
      if (apercu.startsWith('data:image/jpeg;base64,') && data.length > 0 && data.length <= 240000) return { data, id: await empreinteReference(data) };
      facteur *= .7;
    }
    throw new Error('Cette référence est trop détaillée pour cet envoi. Choisis un cadrage plus petit.');
  } finally { image.close(); }
}

export default function MonTravail({ ouvrirCle }: { ouvrirCle: () => void }) {
  const { avecCle, planete } = useStudio();
  const { dossier, setDossier, nonEnregistre, setNonEnregistre } = useDossierTravail();
  const [locaux, setLocaux] = useState<DossierTravail[]>([]);
  const [inclureReference, setInclureReference] = useState(false);
  const [accord, setAccord] = useState(false);
  const [preparation, setPreparation] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [avance, setAvance] = useState<boolean | null>(null);
  const [message, setMessage] = useState('');
  const [aOuvrir, setAOuvrir] = useState<DossierTravail | null>(null);
  const [aRetirer, setARetirer] = useState<string | null>(null);
  const fichierDossier = useRef<HTMLInputElement>(null);
  const controle = useRef<AbortController | null>(null);
  const revision = useRef(0); const vivant = useRef(true);
  const contexte = dossier.contexte; const reference = dossier.reference; const question = dossier.question;
  const bloque = occupe || preparation;
  useEffect(() => {
    vivant.current = true;
    void planete().then(r => { if (vivant.current && r.ok) setAvance(r.planete.actif); });
    try { setLocaux(lireDossiers(localStorage)); } catch { setMessage('Les dossiers locaux sont indisponibles ou illisibles. Aucun fichier n’a été remplacé.'); }
    return () => { vivant.current = false; revision.current++; controle.current?.abort(); };
  }, [planete]);
  const modifier = (patch: Partial<DossierTravail>) => { setDossier(d => ({ ...d, ...patch, maj: new Date().toISOString() })); setNonEnregistre(true); };
  const modifierContexte = (patch: Partial<ContexteTravail>) => { setDossier(d => ({ ...d, contexte: { ...d.contexte, ...patch }, maj: new Date().toISOString() })); setNonEnregistre(true); };
  const choisirImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const fichier = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (!fichier) return;
    const n = ++revision.current; setPreparation(true); setMessage('Préparation de la référence sur ton appareil…');
    try {
      const ref = await preparerReference(fichier);
      if (vivant.current && n === revision.current) {
        modifier({ reference: ref, referenceId: ref.id, reperes: dossier.referenceId === ref.id ? dossier.reperes : [] });
        setAccord(false); setMessage('Référence prête. Les anciens conseils restent dans le dossier ; seuls les repères de cette référence sont actifs.');
      }
    } catch (e) { if (vivant.current && n === revision.current) setMessage(e instanceof Error ? e.message : 'Impossible de préparer cette référence.'); }
    finally { if (vivant.current && n === revision.current) setPreparation(false); }
  };
  const proposerOuverture = async (d: DossierTravail) => {
    const n = ++revision.current; setPreparation(true);
    try {
      if (d.reference && await empreinteReference(d.reference.data) !== d.reference.id) throw new Error('La référence de ce dossier est altérée. Le travail affiché reste intact.');
      if (vivant.current && n === revision.current) setAOuvrir(d);
    } catch (e) { if (vivant.current && n === revision.current) setMessage(e instanceof Error ? e.message : 'Ce dossier ne peut pas être ouvert.'); }
    finally { if (vivant.current && n === revision.current) setPreparation(false); }
  };
  const importer = async (e: ChangeEvent<HTMLInputElement>) => {
    const fichier = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (!fichier || bloque) return;
    setPreparation(true);
    try {
      if (fichier.size > MAX_DOSSIER_JSON * 2) throw new Error('Le fichier est trop volumineux.');
      const d = lireDossier(await fichier.text()); if (!d) throw new Error('Ce fichier n’est pas un dossier de travail Kami valide. Le travail affiché reste intact.');
      if (vivant.current) await proposerOuverture(d);
    } catch (e) { if (vivant.current) setMessage(e instanceof Error ? e.message : 'Impossible de lire ce dossier.'); }
    finally { if (vivant.current) setPreparation(false); }
  };
  const enregistrer = () => {
    try { setLocaux(conserverDossier(localStorage, dossier, inclureReference)); setNonEnregistre(false); setMessage(inclureReference && reference ? 'Dossier et référence conservés sur cet appareil.' : 'Dossier conservé sans image. Recharge la référence à la reprise si nécessaire.'); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Le stockage est indisponible ou plein. Télécharge le dossier JSON.'); }
  };
  const exporter = () => {
    try { telechargerTravail(serialiserDossier(dossier, inclureReference), 'kami-dossier-travail.json', 'application/json'); setMessage('Dossier téléchargé. Le JSON peut être rouvert sur un autre appareil ; ce n’est pas une sauvegarde serveur.'); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Impossible de préparer ce dossier.'); }
  };
  const analyser = async (e: FormEvent) => {
    e.preventDefault(); if (bloque || !accord || contexte.brief.trim().length < 10 || dossier.echanges.length >= MAX_ECHANGES) return;
    if (dossier.echanges.length > 0 && question.trim().length < 3) return;
    const courant = new AbortController(); controle.current = courant; setOccupe(true); setMessage('Super Kami examine ton dossier…');
    const delai = window.setTimeout(() => courant.abort(), 110000);
    const demande = question.trim() || 'Analyser ce dossier et proposer une méthode.';
    const points = reference ? dossier.reperes.map(p => ({ ...p })) : [];
    const instantane = { ...contexte };
    try {
      const r = await avecCle(cle => demanderCoaching(cle, { ...instantane, accord, question: demande, historique: contexteRecent(dossier), reperes: points, ...(reference ? { image: { type: 'image/jpeg' as const, data: reference.data, id: reference.id } } : {}) }, courant.signal));
      if (!vivant.current || controle.current !== courant) return;
      if (courant.signal.aborted) { setMessage(ERREURS.delai!); return; }
      if (r.ok) {
        const tour = { id: idTravail(), question: demande, contexte: instantane, referenceId: reference?.id ?? null, reperes: points, analyse: r.analyse, modele: r.modele, cout: r.cout };
        setDossier(d => ({ ...d, echanges: [...d.echanges, tour], question: '', maj: new Date().toISOString() })); setNonEnregistre(true);
        setMessage('Réponse ajoutée au dossier. Tu peux demander une précision, puis enregistrer ou télécharger la conversation.');
      } else setMessage(ERREURS[r.err] ?? 'Le service ne répond pas. Ton dossier reste ici.');
    } catch { if (vivant.current) setMessage(ERREURS.reseau!); }
    finally { window.clearTimeout(delai); if (controle.current === courant) { controle.current = null; if (vivant.current) setOccupe(false); } }
  };
  return <section className="mon-travail" aria-labelledby="travail-titre">
    <header><p className="muted">Conseil de production</p><h2 id="travail-titre">Un plan à faire avancer.</h2><p>Garde tes références, repère les détails et fais évoluer ton plan avec Super Kami.</p></header>
    <section className="travail-dossiers" aria-label="Dossiers de travail">
      <label>Nom du dossier<input value={dossier.titre} maxLength={80} disabled={bloque} onChange={e => modifier({ titre: e.target.value })} /></label>
      <p>{nonEnregistre ? 'Modifications non enregistrées' : 'Dossier prêt'} · {dossier.echanges.length} échange{dossier.echanges.length > 1 ? 's' : ''}</p>
      <label className="travail-accord"><input type="checkbox" checked={inclureReference} disabled={bloque || !reference} onChange={e => setInclureReference(e.target.checked)} /> Inclure la référence dans la sauvegarde et le fichier JSON</label>
      <p>Le brouillon reste ouvert quand tu changes de rubrique. Enregistre-le avant de quitter le site ou de verrouiller la chambre. Sans l’option image, celle-ci devra être rechargée. Les dossiers locaux restent dans ce navigateur, sans chiffrement ; évite un appareil partagé. Rien n’est enregistré à chaque frappe.</p>
      <div className="travail-actions"><button type="button" className="btn" disabled={bloque} onClick={enregistrer}>Enregistrer sur cet appareil</button><button type="button" className="btn" disabled={bloque} onClick={exporter}>Télécharger le dossier JSON</button>
        <button type="button" className="btn" disabled={bloque} onClick={() => fichierDossier.current?.click()}>Ouvrir un dossier JSON</button><button type="button" className="btn" disabled={bloque} onClick={() => setAOuvrir(nouveauDossier())}>Nouveau dossier</button></div>
      <input ref={fichierDossier} type="file" accept=".json,application/json" hidden disabled={bloque} onChange={e => void importer(e)} />
      {locaux.length > 0 && <details><summary>Dossiers enregistrés sur cet appareil ({locaux.length})</summary><ul>{locaux.map(d => <li key={d.id}><strong>{d.titre || 'Sans titre'}</strong><span>{d.echanges.length} échange(s){d.reference ? ' · avec image' : ' · sans image'}</span>
        <button type="button" className="btn" disabled={bloque} onClick={() => void proposerOuverture(d)}>Reprendre {d.titre || 'ce dossier'}</button><button type="button" className="btn" disabled={bloque} onClick={() => setARetirer(d.id)}>Retirer {d.titre || 'ce dossier'} de cet appareil</button></li>)}</ul></details>}
      {aOuvrir && <div className="travail-confirmation" role="group" aria-label="Remplacer le dossier affiché"><p>Ouvrir « {aOuvrir.titre} » ? Enregistre le travail affiché avant de le remplacer s’il contient des changements à garder.</p>
        <button type="button" className="btn" disabled={bloque} onClick={() => { setDossier(aOuvrir); setAOuvrir(null); setAccord(false); setInclureReference(false); setNonEnregistre(false); setMessage('Dossier ouvert. Aucun envoi à l’IA n’a été effectué.'); }}>Ouvrir ce dossier</button><button type="button" className="btn" onClick={() => setAOuvrir(null)}>Garder le dossier affiché</button></div>}
      {aRetirer && <div className="travail-confirmation" role="group" aria-label="Retirer un dossier local"><p>Retirer cette copie locale ? Les fichiers déjà téléchargés resteront disponibles.</p>
        <button type="button" className="btn" onClick={() => { try { setLocaux(retirerDossier(localStorage, aRetirer)); setARetirer(null); setMessage('Copie locale retirée. Le dossier affiché n’a pas été effacé.'); } catch { setMessage('Impossible de retirer cette copie locale.'); } }}>Retirer cette copie locale</button><button type="button" className="btn" onClick={() => setARetirer(null)}>La conserver</button></div>}
    </section>
    {avance === false && <div className="travail-configuration"><p>Active le raisonnement avancé pour analyser un dossier.</p><button type="button" className="btn" onClick={ouvrirCle}>Ouvrir La clé</button></div>}
    <form onSubmit={e => void analyser(e)}>
      <label>Ce que tu veux réaliser<textarea value={contexte.brief} minLength={10} maxLength={3000} required rows={5} disabled={bloque} onChange={e => modifierContexte({ brief: e.target.value })} placeholder="Le personnage doit se retourner, hésiter puis tendre le bras." /></label>
      <div className="travail-parametres"><label>Logiciel et version<input value={contexte.logiciel} maxLength={120} disabled={bloque} onChange={e => modifierContexte({ logiciel: e.target.value })} /></label><label>Cadence<select value={contexte.ips} disabled={bloque} onChange={e => modifierContexte({ ips: Number(e.target.value) })}>{[6, 12, 24, 25, 30, 60].map(f => <option key={f} value={f}>{f} images/s</option>)}</select></label></div>
      <label>Contraintes et livraison<textarea value={contexte.contraintes} maxLength={1200} rows={3} disabled={bloque} onChange={e => modifierContexte({ contraintes: e.target.value })} placeholder="Durée, éléments imposés, blocage actuel, échéance…" /></label>
      <div className="travail-reference"><label>Une référence autorisée, si tu en as une<input type="file" accept="image/jpeg,image/png,image/webp" disabled={bloque} onChange={e => void choisirImage(e)} /></label>
        {reference ? <><ReferenceAnnotee reference={reference} reperes={dossier.reperes} disabled={bloque} onChange={reperes => modifier({ reperes })} /><button type="button" className="btn" disabled={bloque} onClick={() => { revision.current++; modifier({ reference: undefined, referenceId: null, reperes: [] }); setAccord(false); }}>Retirer la référence active</button></>
          : dossier.referenceId && <p>La référence de ce dossier n’a pas été conservée. Recharge-la pour retrouver ses repères ; sans elle, l’analyse porte uniquement sur le texte.</p>}
        <p>Une image fixe permet d’examiner une pose, pas de juger tout un mouvement. Les anciens repères restent dans leurs échanges ; ils ne se placent pas sur une nouvelle image.</p></div>
      <label>{dossier.echanges.length ? 'Ta prochaine question' : 'Une question précise, si tu en as une'}<textarea value={question} maxLength={1200} rows={3} disabled={bloque} onChange={e => modifier({ question: e.target.value })} placeholder="Le timing proposé est trop lent : comment garder l’hésitation en 18 images ?" /></label>
      <label className="travail-accord"><input type="checkbox" checked={accord} disabled={bloque} onChange={e => setAccord(e.target.checked)} /> J’autorise l’envoi de cette consigne, du contexte récent{reference ? ', de la référence et de ses repères' : ''} à Anthropic. J’ai les droits nécessaires pour les partager.</label>
      <p className="travail-facturation">L’API Anthropic est facturée à l’usage, avec les quotas du site. Les trois derniers échanges liés à la référence effectivement jointe servent de contexte. Les autres restent consultables dans le dossier.</p>
      {dossier.echanges.length >= MAX_ECHANGES && <p>Ce dossier contient douze échanges. Télécharge-le et ouvre un nouveau dossier pour continuer ; les échanges ne sont pas supprimés automatiquement.</p>}
      <div className="travail-actions"><button type="submit" className="btn primary" disabled={bloque || !accord || contexte.brief.trim().length < 10 || avance === false || dossier.echanges.length >= MAX_ECHANGES || (dossier.echanges.length > 0 && question.trim().length < 3)}>{occupe ? 'Analyse en cours…' : dossier.echanges.length ? 'Envoyer la question à Super Kami' : 'Analyser avec Super Kami'}</button>
        {occupe && <button type="button" className="btn" onClick={() => controle.current?.abort()}>Arrêter l’attente</button>}</div>
      {occupe && <p>Arrêter l’attente ne garantit pas l’annulation d’une analyse déjà facturée.</p>}
    </form>
    <p role="status" aria-live="polite">{message}</p>
    {dossier.echanges.map((e, i) => <ConseilsTravail key={e.id} echange={e} numero={i + 1} courant={i === dossier.echanges.length - 1} />)}
  </section>;
}
