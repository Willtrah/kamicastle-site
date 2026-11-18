import { Fragment, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { EXEMPLES_CV, relireCV, type RelectureCV } from '../../../../shared/kami-soul/coach-cv';
import { Visage } from './Visage';
import type { Pose, Reaction } from './personnages';

type Decision = 'accepte' | 'refuse' | null;

function noteDuCoach(lecture: RelectureCV, decision: Decision): { texte: string; pose: Pose } {
  if (decision === 'accepte') return { texte: 'Voilà. Ta proposition est prête à copier. Oui, j’avais relu jusqu’au bout.', pose: 'clin' };
  if (decision === 'refuse') return { texte: 'D’accord. Ta phrase reste la tienne. J’ai rangé mon stylo.', pose: 'ecoute' };
  if (lecture.doublon) return { texte: '« '+lecture.doublon+' » ? Le deuxième est venu accompagner le premier ? Allez, un seul suffit.', pose: 'concentre' };
  if (lecture.corrections.some(c=>c.apres.includes('aidé') || c.apres.includes('contribué'))) return { texte:'Tu as travaillé en équipe. Ce petit mot-là, on le garde. Le reste peut voyager plus léger.', pose:'demi-sourire' };
  if (lecture.proposition) return { texte: 'Cette tournure fait le tour de ma planète. Bon. Mets plutôt ça.', pose: 'concentre' };
  if (lecture.question) return { texte: 'Même avec mes deux yeux ouverts, je ne vois pas la tâche. Donne-moi un détail vrai.', pose: 'ecoute' };
  return { texte: 'Hm. Ma règle n’a rien trouvé à corriger. Je range mon crayon.', pose: 'repos' };
}

export interface Crayon { ouvrir: (phrase?:string)=>void }
export function CoachCV({ reagir, ref }: { reagir: (r: Reaction) => void; ref?:Ref<Crayon> }) {
  const [extrait, setExtrait] = useState('');
  const [lecture, setLecture] = useState<RelectureCV | null>(null);
  const [decision, setDecision] = useState<Decision>(null);
  const [copie, setCopie] = useState('');
  const entree = useRef<HTMLTextAreaElement>(null);
  const sortie = useRef<HTMLTextAreaElement>(null);
  const version = useRef(0);
  const note = lecture && noteDuCoach(lecture, decision);

  useImperativeHandle(ref,()=>({ouvrir(phrase) {
    if (phrase) { editer(phrase); montrer(relireCV(phrase),null); }
    entree.current?.focus();
  }}));
  function editer(texte: string) {
    version.current++;
    setExtrait(texte); setLecture(null); setDecision(null); setCopie('');
  }
  function montrer(resultat: RelectureCV, choix: Decision) {
    version.current++;
    setLecture(resultat); setDecision(choix); setCopie('');
    const { texte, pose } = noteDuCoach(resultat, choix);
    const poses = !choix && resultat.proposition ?
      [{ pose, ms: 900 }, { pose: 'clin' as const, ms: 650 }, { pose: 'ecoute' as const }] :
      [{ pose, ms: 900 }, { pose: 'repos' as const }];
    reagir({ texte, poses, scene:'crayon', immobile:pose });
  }
  async function copier() {
    if (!lecture?.proposition) return;
    const revision = version.current;
    try {
      await navigator.clipboard.writeText(lecture.proposition);
      if (revision === version.current) setCopie('Proposition copiée.');
    } catch {
      if (revision !== version.current) return;
      sortie.current?.focus(); sortie.current?.select();
      setCopie('Texte sélectionné. Utilise la commande Copier de ton appareil.');
    }
  }
  function effacer() {
    editer(''); entree.current?.focus();
    reagir({ texte: 'Le brouillon est effacé. Mon crayon aussi sait se taire.', poses: [{ pose: 'repos' }] });
  }
  return <section className="bf-coach" aria-labelledby="bf-titre-cv">
    <header><h2 id="bf-titre-cv">Le crayon de Dark Kami</h2><p>Les règles de relecture fonctionnent sur ton appareil. Copie la version qui te plaît. Quitter Dark Kami ou actualiser la page efface l’extrait.</p></header>
    <div className="bf-exemples"><label>Essayer un exemple<select defaultValue="" onChange={e=>{const ex=EXEMPLES_CV.find(x=>x.nom===e.target.value);if(ex){editer(ex.texte);entree.current?.focus();}e.currentTarget.value='';}}>
      <option value="">Choisir un exemple fictif</option>{EXEMPLES_CV.map(e=><option key={e.nom}>{e.nom}</option>)}
    </select></label></div>
    <label htmlFor="bf-extrait">Ton extrait</label>
    <textarea id="bf-extrait" ref={entree} value={extrait} onChange={e=>editer(e.target.value)} maxLength={900} rows={3} placeholder="Une phrase de ton brouillon…"/>
    <div className="bf-outils-cv"><button className="bf-action" disabled={!extrait.trim()} onClick={()=>montrer(relireCV(extrait),null)}>Relire la phrase</button>
      {extrait && <button className="bf-effacer" onClick={effacer}>Effacer l’extrait</button>}</div>
    {lecture && note && <section className="bf-correction" aria-label="Relecture de la phrase">
      <div className={'bf-note-coach'+(lecture.doublon && !decision?' bf-gros-plan':'')}><span aria-hidden="true">
        <Visage qui="dark" pose={note.pose} mobile={false} cadrage={lecture.doublon && !decision?'regard':'planete'}/></span><p>{note.texte}</p></div>
      {lecture.proposition && <div className="bf-comparer">
        <div><h3>Avant</h3><p className="bf-marques">{lecture.corrections.map((c,i)=><Fragment key={c.debut}>
          {lecture.original.slice(i ? lecture.corrections[i-1]!.fin : 0,c.debut)}<mark>{lecture.original.slice(c.debut,c.fin)}</mark>
        </Fragment>)}{lecture.original.slice(lecture.corrections.at(-1)?.fin ?? 0)}</p></div>
        <div><label htmlFor="bf-apres">Proposition</label><textarea id="bf-apres" ref={sortie} readOnly rows={3} value={lecture.proposition}/></div>
      </div>}
      {lecture.explications.length>0 && <ul>{lecture.explications.map(raison=><li key={raison}>{raison}</li>)}</ul>}
      {lecture.question && <p>{lecture.question}</p>}
      {!lecture.question && !lecture.proposition && <p>Aucune reformulation suggérée par les règles actuelles.</p>}
      {lecture.proposition && <div className="bf-decisions">
        {decision!=='accepte' && <button onClick={()=>montrer(lecture,'accepte')}>Accepter pour mon brouillon</button>}
        {decision!=='refuse' && <button onClick={()=>montrer(lecture,'refuse')}>Garder ma phrase initiale</button>}
        {decision!=='refuse' && <button onClick={()=>void copier()}>Copier la proposition</button>}
      </div>}
      <p role="status">{copie || (decision==='accepte'?'Proposition retenue pour ce brouillon. Le fichier CV original reste intact.':decision==='refuse'?'Phrase initiale conservée.':'')}</p>
    </section>}
  </section>;
}
