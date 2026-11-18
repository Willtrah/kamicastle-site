import { useEffect, useRef, useState } from 'react';
import { VILLES } from '../../../../collector/scoring/vocabulaire';
import { CONTRATS_CARNET, libelleFait, NOMS_PREFERENCES, type ClePreference } from '../../../../shared/kami-soul/dialogue-carnet';
import type { FaitMemoireKami } from '../../../../shared/kami-soul/memoire';
import { estProfilCarnet, PROFILS_CARNET, type ProfilCarnet, type useCarnetKami } from './useCarnetKami';
import './carnet-kami.css';

const VILLES_CARNET = [...new Set(VILLES.map(v => v.ville))].sort((a, b) => a.localeCompare(b, 'fr'));
const DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });
const VALEURS = { 'ville-recherche': VILLES_CARNET, 'contrat-recherche': CONTRATS_CARNET, 'style-dialogue': ['concis', 'detaille'] } as const;
function faitChoisi(cle: ClePreference, v: string): FaitMemoireKami {
  if (cle === 'style-dialogue') return { categorie: 'preference', cle, valeur: v === 'detaille' ? 'detaille' : 'concis' };
  if (cle === 'contrat-recherche') return { categorie: 'professionnel', cle, valeur: CONTRATS_CARNET.find(c => c === v) ?? 'CDI' };
  return { categorie: 'professionnel', cle, valeur: v };
}
type Carnet = ReturnType<typeof useCarnetKami>;
export type OubliCarnet = { id: string | null; revision: number };
export function CarnetKami({ profil, choisir, carnet, fermer, utiliser, oubli, demanderOubli }: {
  profil: ProfilCarnet | null; choisir: (p: ProfilCarnet | null) => void; carnet: Carnet;
  fermer: () => void; utiliser: () => void; oubli: OubliCarnet | null; demanderOubli: (o: OubliCarnet | null) => void;
}) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const [cle, setCle] = useState<ClePreference>('ville-recherche');
  const [valeur, setValeur] = useState('Paris');
  const [occupe, setOccupe] = useState(false);
  const retour = useRef(fermer); retour.current = fermer;
  useEffect(() => {
    const el = dialogue.current!;
    void carnet.lire();
    if (el.showModal) el.showModal(); else el.setAttribute('open', '');
    return () => { if (el.open) el.close?.(); };
  }, [carnet.lire]);
  const doc = carnet.doc, p = carnet.proposition;
  const [copie, setCopie] = useState<{ revision: number; json: string } | null>(null);
  const exportActuel = copie && copie.revision === doc?.revision ? copie.json : null;
  const [lien, setLien] = useState('');
  useEffect(() => {
    if (!exportActuel || !URL.createObjectURL) { setLien(''); return; }
    const url = URL.createObjectURL(new Blob([exportActuel], { type: 'application/json' }));
    setLien(url);
    return () => URL.revokeObjectURL(url);
  }, [exportActuel]);
  async function preparerExport() {
    if (!doc) return;
    const json = await carnet.exporter();
    if (json) setCopie({ revision: doc.revision, json });
  }
  function modifier(k: ClePreference, v?: string) {
    carnet.annuler(); demanderOubli(null); setCle(k); setValeur(v ?? VALEURS[k][0] ?? '');
  }
  async function agir(action: () => Promise<unknown>) {
    if (occupe) return;
    setOccupe(true); try { await action(); } finally { setOccupe(false); }
  }
  return <dialog ref={dialogue} className="carnet-kami" aria-labelledby="titre-carnet-kami" onCancel={e => { e.preventDefault(); retour.current(); }}>
    <header><h2 id="titre-carnet-kami">Mon carnet</h2><button type="button" onClick={fermer} aria-label="Fermer le carnet">Fermer</button></header>
    <p>Ce carnet reste dans ce navigateur. Sur un appareil partagé, les carnets peuvent être ouverts par les autres personnes.</p>
    <label>Carnet sur cet appareil<select value={profil ?? ''} onChange={e => choisir(estProfilCarnet(e.target.value) ? e.target.value : null)}>
      <option value="">Sans carnet</option>{PROFILS_CARNET.map((v, i) => <option key={v} value={v}>Carnet {i + 1}</option>)}
    </select></label>
    <p aria-live="polite">{carnet.statut}</p>
    {profil && !doc && <button onClick={() => void carnet.lire()}>Relire le carnet</button>}
    {doc && <><h3>Préférences enregistrées</h3>
      {doc.souvenirs.length ? <ul>{doc.souvenirs.map(s => <li key={s.id}>
        <strong>{libelleFait(s.fait)}</strong>
        <small>{s.source.type === 'message' ? 'Ton message · « ' + s.source.extrait + ' »' : s.source.type === 'choix' ? 'Ton choix dans ce carnet' : 'Ouverture de la fiche'} · {DATE.format(s.consentement.confirmeLe)}. Expire le {DATE.format(s.expireLe)}.</small>
        <div>{s.fait.cle !== 'fiche-consultee' && <button onClick={() => { if (s.fait.cle !== 'fiche-consultee') modifier(s.fait.cle, s.fait.valeur); dialogue.current?.querySelector<HTMLSelectElement>('#carnet-valeur')?.focus(); }}>Corriger</button>}
        <button onClick={() => { carnet.annuler(); demanderOubli({ id: s.id, revision: doc.revision }); }}>Oublier</button></div>
      </li>)}</ul> : <p>Aucune préférence enregistrée dans ce carnet.</p>}
      {!p && !oubli && <form onSubmit={e => { e.preventDefault(); void carnet.proposer(faitChoisi(cle, valeur), doc); }}>
        <label>Préférence à conserver<select value={cle} onChange={e => modifier(e.target.value as ClePreference)}>
          {Object.entries(NOMS_PREFERENCES).map(([k, nom]) => <option key={k} value={k}>{nom}</option>)}
        </select></label>
        <label>Valeur<select id="carnet-valeur" value={valeur} onChange={e => setValeur(e.target.value)}>
          {VALEURS[cle].map(v => <option key={v} value={v}>{v === 'concis' ? 'Réponses courtes' : v === 'detaille' ? 'Réponses détaillées' : v}</option>)}
        </select></label>
        <button type="submit">Vérifier avant d’enregistrer</button>
      </form>}
      {p && <section className="carnet-confirmation" aria-label="Confirmation de la préférence">
        <h3>{p.avant ? 'Remplacer cette préférence ?' : 'Garder cette préférence ?'}</h3>
        {p.avant && <p>Avant · {libelleFait(p.avant)}</p>}<strong>{libelleFait(p.fait)}</strong>
        <p>{p.extrait ? 'Ton message · « ' + p.extrait + ' »' : 'Source · ton choix dans ce carnet.'}</p>
        <button disabled={occupe} onClick={() => void agir(carnet.confirmer)}>Confirmer l’enregistrement</button>
        <button onClick={carnet.annuler}>Annuler</button>
      </section>}
      {oubli && <section className="carnet-confirmation" aria-label="Confirmation de l’oubli"><h3>{oubli.id ? 'Oublier cette préférence ?' : 'Vider ce carnet ?'}</h3>
        {doc.souvenirs.filter(s => s.id === oubli.id).map(s => <p key={s.id}>{libelleFait(s.fait)}</p>)}
        <button disabled={occupe} onClick={() => void agir(async () => { await carnet.oublier(oubli.id, oubli.revision); demanderOubli(null); })}>Confirmer l’oubli</button>
        <button onClick={() => demanderOubli(null)}>Annuler</button></section>}
      {doc.souvenirs.length > 0 && !p && !oubli && <footer><button onClick={utiliser}>Chercher avec mes préférences</button><button onClick={() => void agir(preparerExport)}>Exporter en JSON</button><button onClick={() => demanderOubli({ id: null, revision: doc.revision })}>Tout oublier</button></footer>}
      {exportActuel && !p && !oubli && <section className="carnet-export">
        <label>Copie JSON du carnet<textarea readOnly rows={4} value={exportActuel} /></label>
        {lien && <a href={lien} download={'kami-' + profil + '.json'}>Télécharger le fichier JSON</a>}
      </section>}
    </>}
  </dialog>;
}
