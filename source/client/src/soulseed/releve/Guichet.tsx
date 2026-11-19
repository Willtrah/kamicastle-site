import { useEffect, useId, useRef, useState } from 'react';
import { lireCatalogue } from '../lectures';
import { offresFichierSchema } from '../../../../shared/types';
import { projeterOffres } from './catalogue';
import { disponible, executer, type Passage, type Resultat } from './execution';
import { lireRegistre } from './registre-actuel';
import { erreurPublique, LIMITE_RECU, type Domaine, type Lot } from './protocole';
import { lireRepere, oublierRepere, sauverRepere } from './repere';
import repere101 from './repere-101.json';
import './releve.css';

export type Capsule = { blob: string; lot: Lot };
type Props = { site?: boolean; capsule?: Capsule };
const titres = { registre: 'Registre', offres: 'Offres' };
const horloge = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const legende = {
  indexe: 'L’indexeur a envoyé le reçu sur le canal.',
  recu: 'Le comparateur a reçu le message du canal.',
  verifie: 'Le second calcul concorde. Les deux workers sont arrêtés.',
};
function telecharger(texte: string, domaine: Domaine) {
  const url = URL.createObjectURL(new Blob([texte], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'SoulSeed-recu-' + domaine + '.json';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
type Choix = 'historique' | 'local' | 'importe' | 'aucun';
function Bureau({ domaine, site, capsule }: Props & { domaine: Domaine }) {
  const [local, setLocal] = useState(() => lireRepere(domaine));
  const [choix, setChoix] = useState<Choix>(() => local.texte ? 'local' : domaine === 'registre' ? 'historique' : 'aucun');
  const [lotExterne, setLotExterne] = useState<Lot | null>(null), [importe, setImporte] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false), [avis, setAvis] = useState(local.avis ?? ''), [erreur, setErreur] = useState('');
  const [passages, setPassages] = useState<Passage[]>([]), [resultat, setResultat] = useState<Resultat | null>(null);
  const [noms, setNoms] = useState(new Map<string, string>()), [reference, setReference] = useState('');
  const controle = useRef<AbortController | null>(null), vivant = useRef(true);
  const fichierRecu = useRef<HTMLInputElement>(null), fichierOffres = useRef<HTMLInputElement>(null);
  const ident = useId(), capable = disponible();
  useEffect(() => {
    vivant.current = true;
    return () => { vivant.current = false; controle.current?.abort(); };
  }, []);
  const precedentDefaut = domaine === 'registre' ? 'historique' : 'aucun';
  const origine = domaine === 'registre' ? 'Registre embarqué dans cette version' : lotExterne ? 'Publication ouverte depuis un fichier' :
    site ? 'Publication du site · data/offres.json' : capsule ? 'Publication embarquée · data/offres.json' : 'Aucune publication ouverte';
  function nouvelleLecture() { setResultat(null); setPassages([]); setErreur(''); setAvis(''); }
  async function importFichier(f: File | undefined, type: 'recu' | 'offres') {
    if (!f || controle.current) return;
    nouvelleLecture();
    if (type === 'recu') { setImporte(null); setChoix(precedentDefaut); }
    else setLotExterne(null);
    if (f.size > (type === 'recu' ? LIMITE_RECU : 4_000_000)) { setErreur('Le fichier dépasse la limite de lecture.'); return; }
    const c = new AbortController(); controle.current = c; setOccupe(true);
    try {
      const texte = await f.text();
      if (type === 'recu') {
        JSON.parse(texte);
        if (!c.signal.aborted) { setImporte(texte); setChoix('importe'); setAvis('Reçu ouvert. La relève vérifiera son empreinte.'); }
      } else {
        const valide = offresFichierSchema.safeParse(JSON.parse(texte));
        if (!valide.success) throw Error('Le fichier ne respecte pas le format du catalogue Kami.');
        const lot = await projeterOffres(valide.data);
        if (!c.signal.aborted) { setLotExterne(lot); setAvis('Publication prête. Seuls les champs publics retenus seront comparés.'); }
      }
    } catch (e) {
      if (!c.signal.aborted) setErreur(e instanceof SyntaxError ? 'Le fichier ne contient pas un JSON lisible.' : erreurPublique(e));
    } finally {
      if (vivant.current && controle.current === c) { controle.current = null; setOccupe(false); }
    }
  }
  async function lancer() {
    if (controle.current || !capable) return;
    nouvelleLecture();
    const c = new AbortController(); controle.current = c; setOccupe(true);
    try {
      let avant: unknown = null, ref = 'Première lecture';
      if (choix === 'historique') { avant = repere101; ref = 'PR #101 · 92e2c933'; }
      if (choix === 'local' || choix === 'importe') {
        const texte = choix === 'local' ? lireRepere(domaine).texte : importe;
        if (!texte) throw Error('Ce repère est indisponible. Choisis une autre référence.');
        avant = JSON.parse(texte); ref = choix === 'local' ? 'Repère conservé sur cet appareil' : 'Reçu fourni par fichier';
      }
      let lot: Lot;
      if (domaine === 'registre') lot = await lireRegistre();
      else if (lotExterne) lot = lotExterne;
      else if (site) lot = await projeterOffres(await lireCatalogue(c.signal));
      else if (capsule) lot = capsule.lot;
      else throw Error('Ouvre un fichier offres.json pour effectuer la relève.');
      const fini = await executer(lot, avant, c.signal, passage => {
        if (!c.signal.aborted) setPassages(p => [...p, passage]);
      });
      if (!c.signal.aborted) {
        setNoms(new Map(lot.fiches.map(f => [f.cle, domaine === 'offres' ? f.champs.slice(0, 3).filter(Boolean).join(' · ') : f.champs[0]!])));
        setReference(ref); setResultat(fini);
      }
    } catch (e) {
      if (vivant.current) setErreur(c.signal.aborted ? 'Relève interrompue.' : erreurPublique(e));
    } finally {
      if (vivant.current && controle.current === c) { controle.current = null; setOccupe(false); }
    }
  }
  function conserver() {
    if (!resultat) return;
    try {
      sauverRepere(resultat.recu); setLocal(lireRepere(domaine)); setChoix('local'); setAvis('Repère conservé pour la prochaine relève.');
    } catch { setAvis('Stockage indisponible. Tu peux exporter le reçu.'); }
  }
  function oublier() {
    try {
      oublierRepere(domaine); setLocal({ texte: null }); setChoix(precedentDefaut); nouvelleLecture();
      setImporte(null); setAvis('Repère local effacé.'); 
    } catch { setAvis('Le navigateur a bloqué la suppression.'); }
  }
  return <div className="rv-bureau">
    <div className="rv-origine"><span>Source de la lecture</span><strong>{origine}</strong>
      {domaine === 'offres' && <div className="rv-liens"><button disabled={occupe} onClick={() => fichierOffres.current?.click()}>Ouvrir un catalogue…</button>
        {lotExterne && <button disabled={occupe} onClick={() => { setLotExterne(null); nouvelleLecture(); }}>Revenir à la source initiale</button>}</div>}</div>
    <input hidden type="file" accept=".json,application/json" ref={fichierOffres} aria-label="Fichier catalogue" onChange={e => { void importFichier(e.target.files?.[0], 'offres'); e.target.value = ''; }}/>
    <div className="rv-repere"><label htmlFor={ident}>Comparer avec</label><select id={ident} value={choix} disabled={occupe} onChange={e => { setChoix(e.target.value as Choix); nouvelleLecture(); }}>
      {domaine === 'registre' && <option value="historique">Le registre de la PR #101</option>}
      {local.texte && <option value="local">Mon repère conservé</option>}
      {importe && <option value="importe">Le reçu importé</option>}
      <option value="aucun">Aucun repère · première lecture</option></select>
      <div className="rv-liens"><button disabled={occupe} onClick={() => fichierRecu.current?.click()}>Importer un reçu…</button>
        {local.texte && <button disabled={occupe} onClick={oublier}>Oublier le repère</button>}</div>
      <input hidden type="file" accept=".json,application/json" ref={fichierRecu} aria-label="Fichier reçu" onChange={e => { void importFichier(e.target.files?.[0], 'recu'); e.target.value = ''; }}/></div>
    <button className="rv-action" disabled={!capable || occupe || (domaine === 'offres' && !site && !capsule && !lotExterne)} onClick={() => void lancer()}>Lancer la relève <span aria-hidden="true">↗</span></button>
    {occupe && <button className="rv-annuler" onClick={() => controle.current?.abort()}>Interrompre</button>}
    {!capable && <p role="status">Ce navigateur ne fournit pas les capacités locales requises. Essaie d’ouvrir le fichier téléchargé dans Chrome.</p>}
    <div className="rv-status" role="status">{occupe ? 'Lecture en cours…' : erreur || avis || (resultat ? 'Relève vérifiée.' : '')}</div>
    {resultat && <section className="rv-recu" aria-label="Reçu vérifié"><div className="rv-recu-titre"><span className="rv-sceau" aria-hidden="true">✓</span><div><small>Reçu vérifié</small><h3>{resultat.recu.lignes.length} {domaine === 'offres' ? 'annonces' : 'entrées'} contrôlées</h3></div></div>
      <p>{reference}{domaine === 'offres' && ' · Publication du ' + new Date(resultat.recu.edition).toLocaleDateString('fr-FR')}</p>
      {resultat.ecarts ? <><dl className="rv-compteurs">{([['Ajouts', resultat.ecarts.ajouts.length], ['Modifications', resultat.ecarts.changements.length], ['Retraits', resultat.ecarts.retraits.length], ['Identiques', resultat.ecarts.stables]] as const).map(([lab, num]) => <div key={lab}><dt>{lab}</dt><dd>{num}</dd></div>)}</dl>
        {([['Ajouts', resultat.ecarts.ajouts], ['Modifications', resultat.ecarts.changements], ['Retraits', resultat.ecarts.retraits]] as const).map(([titre, cles]) =>
          cles.length > 0 && <details key={titre} open={domaine === 'registre'}><summary>{titre} ({cles.length})</summary><ul>{cles.map(c => <li key={c}>{noms.get(c) ?? (c.startsWith('offre:') ? 'Référence ' + c.slice(6, 18) : c)}</li>)}</ul></details>)}
        {domaine === 'offres' && resultat.ecarts.retraits.length > 0 && <p>Un retrait signale une absence de cette publication. Le statut du recrutement reste inconnu.</p>}</> : <p>Première lecture. Conserve le reçu pour connaître les changements lors du prochain passage.</p>}
      <details><summary>Origine et empreinte</summary><dl className="rv-preuve"><dt>Source</dt><dd>{origine}</dd>
        {domaine === 'offres' && capsule && !site && !lotExterne && <><dt>Fichier Git de la publication</dt><dd><code>{capsule.blob}</code></dd></>}
        <dt>{domaine === 'registre' ? 'Fichier Git du registre' : 'Date déclarée par la publication'}</dt><dd><code>{resultat.recu.edition}</code></dd>
        <dt>Empreinte SHA-256 du reçu</dt><dd><code>{resultat.recu.sceau}</code></dd><dt>Opération locale</dt><dd><code>{resultat.id}</code></dd></dl>
        <p>Une empreinte permet de vérifier le contenu. L’identité de l’auteur d’un fichier importé reste à confirmer.</p></details>
      <div className="rv-outils"><button onClick={conserver}>Conserver le repère</button><button onClick={() => telecharger(JSON.stringify(resultat.recu, null, 2), domaine)}>Exporter le reçu</button></div>
      <small>Conservation sur cet appareil pendant 30 jours. Effacement à la prochaine ouverture après expiration. L’export contient les identifiants techniques et empreintes.</small>
    </section>}
    {passages.length > 0 && <details className="rv-traces"><summary>Journal du canal · {passages.length} observations</summary><ol>{passages.map(p => <li key={p.type}><time>{horloge.format(p.heure)}</time> {legende[p.type]}</li>)}</ol><small>Heures de réception dans cet onglet · opération {passages[0]!.operation.slice(0, 8)}</small></details>}
  </div>;
}
export default function Guichet(props: Props) {
  const [domaine, setDomaine] = useState<Domaine>('registre');
  return <section className="rv" aria-label="Bureau de relève"><header className="rv-entete"><div className="rv-marque" aria-hidden="true"><i/><b/><i/></div>
    <p>SoulSeed / Bureau de passation</p><h2>La relève<span>.</span></h2>
    <p>Deux workers vérifient ce qui a changé depuis ton dernier passage.</p></header>
    <div className="rv-corps"><div className="rv-choix" role="group" aria-label="Source à comparer">{(['registre', 'offres'] as const).map(d =>
      <button key={d} aria-pressed={d === domaine} onClick={() => setDomaine(d)}>{titres[d]}</button>)}</div>
      <Bureau key={domaine} domaine={domaine} {...props}/></div></section>;
}
