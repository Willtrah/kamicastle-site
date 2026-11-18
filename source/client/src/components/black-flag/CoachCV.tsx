import { useRef, useState } from 'react';
import { EXEMPLES_CV, relireCV, type RelectureCV } from '../../../../shared/kami-soul/coach-cv';
import { Visage } from './Visage';
import type { Pose, Reaction } from './personnages';

export interface BrouillonCV { extrait: string; lecture: RelectureCV | null; decision: 'accepte' | 'refuse' | null; }
export const CV_VIDE: BrouillonCV = { extrait:'', lecture:null, decision:null };

export function CoachCV({ brouillon, modifier, reagir, pose, replique }: {
  brouillon: BrouillonCV; modifier: (b:BrouillonCV)=>void; reagir:(r:Reaction)=>void; pose:Pose; replique:string;
}) {
  const {extrait,lecture,decision}=brouillon;
  const [copie, setCopie]=useState('');
  const entree=useRef<HTMLTextAreaElement>(null);
  const sortie=useRef<HTMLTextAreaElement>(null);
  function editer(s:string) { modifier({extrait:s,lecture:null,decision:null});setCopie(''); }
  function analyser() {
    const r=relireCV(extrait);
    modifier({extrait,lecture:r,decision:null});setCopie('');
    const texte = r.proposition ? 'Cette tournure fait le tour de ma planète. Bon. Mets plutôt ça.'
      : r.question ? 'Même avec mes deux yeux ouverts, je ne vois pas la tâche. Donne-moi un détail vrai.'
      : 'Hm. Ma règle n’a rien trouvé à corriger. Je vais éviter de tripoter ta phrase pour faire joli.';
    reagir({texte,poses:r.proposition?[{pose:'concentre',ms:900},{pose:'clin',ms:650},{pose:'ecoute'}]:[{pose:'ecoute'}]});
  }
  function decider(accepte:boolean) {
    modifier({...brouillon,decision:accepte?'accepte':'refuse'});setCopie('');
    reagir({texte:accepte?'Voilà. Ta proposition est prête à copier. Oui, j’avais relu jusqu’au bout.':'D’accord. Ta phrase reste la tienne. J’ai rangé mon stylo.',poses:[{pose:accepte?'clin':'ecoute',ms:900},{pose:'repos'}]});
  }
  async function copier() {
    if (!lecture?.proposition) return;
    try { await navigator.clipboard.writeText(lecture.proposition); setCopie('Proposition copiée.'); }
    catch { sortie.current?.focus(); sortie.current?.select(); setCopie('Texte sélectionné. Utilise la commande Copier de ton appareil.'); }
  }
  return <section className="bf-coach" aria-labelledby="bf-titre-cv">
    <header><h2 id="bf-titre-cv">Le crayon de Dark Kami</h2><p>Colle une phrase de CV. La relecture utilise des règles sur ton appareil. Le brouillon dure le temps de cette ouverture.</p></header>
    <div className="bf-exemples"><label>Essayer un exemple<select defaultValue="" onChange={e=>{const ex=EXEMPLES_CV.find(x=>x.nom===e.target.value);if(ex){editer(ex.texte);entree.current?.focus();}e.currentTarget.value='';}}>
      <option value="">Choisir un exemple fictif</option>{EXEMPLES_CV.map(e=><option key={e.nom}>{e.nom}</option>)}
    </select></label></div>
    <label htmlFor="bf-extrait">Ton extrait</label>
    <textarea id="bf-extrait" ref={entree} value={extrait} onChange={e=>editer(e.target.value)} maxLength={900} rows={3} placeholder="Une phrase de ton brouillon…"/>
    <button className="bf-action" disabled={!extrait.trim()} onClick={analyser}>Relire la phrase</button>
    {lecture && <section className="bf-correction" aria-label="Relecture de la phrase">
      <div className="bf-note-coach"><span><Visage qui="dark" pose={pose} mobile={false}/></span><p>{replique}</p></div>
      {lecture.proposition && <div className="bf-comparer">
        <div><h3>Avant</h3><p>{lecture.original}</p></div>
        <div><label htmlFor="bf-apres">Proposition</label><textarea id="bf-apres" ref={sortie} readOnly rows={3} value={lecture.proposition}/></div>
      </div>}
      {lecture.explications.length>0 && <ul>{lecture.explications.map(raison=><li key={raison}>{raison}</li>)}</ul>}
      {lecture.question && <p>{lecture.question}</p>}
      {!lecture.question && !lecture.proposition && <p>Aucune reformulation suggérée par les règles actuelles.</p>}
      {lecture.proposition && <div className="bf-decisions">
        {decision!=='accepte' && <button onClick={()=>decider(true)}>Accepter pour mon brouillon</button>}
        {decision!=='refuse' && <button onClick={()=>decider(false)}>Garder ma phrase initiale</button>}
        {decision!=='refuse' && <button onClick={()=>void copier()}>Copier la proposition</button>}
      </div>}
      <p role="status">{copie || (decision==='accepte'?'Proposition retenue pour ce brouillon. Le fichier CV original reste intact.':decision==='refuse'?'Phrase initiale conservée.':'')}</p>
    </section>}
  </section>;
}
