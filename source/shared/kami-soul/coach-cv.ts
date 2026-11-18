/** Règles locales. Aucune inférence de compétence, de quantité ou de niveau professionnel. */
export interface RelectureCV {
  original: string;
  proposition: string | null;
  explications: string[];
  question: string | null;
  doublon?: string;
  corrections: CorrectionCV[];
}
export interface CorrectionCV {
  debut: number; fin: number; avant: string; apres: string; raison: string;
}
interface RegleCV { motif: RegExp; correction: string; explication: string; }
const REGLES: RegleCV[] = [
  { motif: /\bj['’]ai (?:effectué|réalisé) le classement des\b/gi, correction: 'j’ai classé les', explication: '« Classé » nomme directement la tâche réalisée.' },
  { motif: /\bj['’]ai procédé à la vérification des\b/gi, correction: 'j’ai vérifié les', explication: '« Vérifié » conserve l’action et les éléments vérifiés.' },
  { motif: /\bj['’]ai apporté ma contribution à la préparation des\b/gi, correction: 'j’ai contribué à préparer les', explication: 'Le rôle de contribution reste explicite.' },
  { motif: /\bj['’]ai aidé à la préparation des\b/gi, correction: 'j’ai aidé à préparer les', explication: 'Le mot « aidé » garde la responsabilité telle que tu l’as décrite.' },
  { motif: /\bafin de pouvoir\b/gi, correction: 'pour pouvoir', explication: 'La possibilité et le but restent exprimés avec moins de mots.' },
  { motif: /\bau cours de cette période\b/gi, correction: 'pendant cette période', explication: 'La période reste la même.' },
  { motif: /\bdans le cadre de mon stage\b/gi, correction: 'pendant mon stage', explication: '« Pendant mon stage » situe directement l’action.' },
  { motif: /\bdans le but de\b/gi, correction: 'pour', explication: '« Pour » exprime le même objectif en un mot.' },
  { motif: /\bau niveau de la mise en page\b/gi, correction: 'pour la mise en page', explication: 'Le lien avec la mise en page devient explicite.' },
  { motif: /\bj['’]ai (?:effectué|fait) la préparation des\b/gi, correction: 'j’ai préparé les', explication: 'Le verbe « préparer » remplace la tournure « effectuer la préparation ».' },
  { motif: /\bj['’]ai (?:effectué|fait) la vérification des\b/gi, correction: 'j’ai vérifié les', explication: 'Le verbe « vérifier » décrit directement la tâche citée.' },
  { motif: /\bj['’]ai (?:effectué|fait) la mise à jour des\b/gi, correction: 'j’ai mis à jour les', explication: '« Mis à jour » garde l’action et son objet.' },
  { motif: /\b(?:et puis aussi|et également aussi)\b/gi, correction: 'et', explication: 'Une seule liaison suffit entre les deux éléments.' },
];
const REPETITION = /\b(de|dans|avec|pour|les|des|du|sur|le|la)([ \t]+)\1\b/gi;
export function relireCV(original: string): RelectureCV {
  const resultat: RelectureCV = { original, proposition:null, explications:[], question:null, corrections:[] };
  if (!original.trim() || original.length > 900) return { ...resultat, question:'Choisis un extrait de 1 à 900 caractères.' };
  const candidats: CorrectionCV[] = [];
  // Conserver les titres, y compris une citation encore ouverte pendant la saisie.
  const citations = /«[^»]*(?:»|$)|“[^”]*(?:”|$)|"[^"]*(?:"|$)|`[^`]*(?:`|$)/gu;
  const reserves = [...original.matchAll(citations)].map(m=>[m.index,m.index+m[0].length] as const);
  function proposer(debut:number, avant:string, apres:string, raison:string) {
    const fin = debut + avant.length;
    if (!reserves.some(([a,b])=>debut<b && fin>a)) candidats.push({debut,fin,avant,apres,raison});
  }
  for (const m of original.matchAll(REPETITION)) {
    const mots = m[0].split(/[ \t]+/);
    // Dans « de De Gaulle », le second « De » peut appartenir au nom.
    if (mots[1] !== mots[1]!.toLocaleLowerCase('fr')) continue;
    proposer(m.index,m[0],mots[0]!, 'Un mot de liaison était écrit deux fois de suite.');
  }
  for (const regle of REGLES) {
    for (const m of original.matchAll(regle.motif)) {
      const apres = m[0][0] === m[0][0]!.toUpperCase() ? regle.correction[0]!.toUpperCase()+regle.correction.slice(1) : regle.correction;
      proposer(m.index,m[0],apres,regle.explication);
    }
  }
  candidats.sort((a,b)=>a.debut-b.debut || b.fin-a.fin);
  let position=0, proposition='';
  for (const c of candidats) {
    if (c.debut < position) continue;
    resultat.corrections.push(c);
    proposition += original.slice(position,c.debut) + c.apres;
    position=c.fin;
    if (c.raison.startsWith('Un mot de liaison')) resultat.doublon ??= c.avant;
    if (!resultat.explications.includes(c.raison)) resultat.explications.push(c.raison);
  }
  if (resultat.corrections.length) resultat.proposition=proposition+original.slice(position);
  const horsCitations = original.replace(citations, ' ');
  if (/\b(?:trucs?|choses|un peu de tout|tâches diverses|diverses tâches)\b/iu.test(horsCitations)) {
    resultat.question='Quelle tâche as-tu réellement faite ? Donne un exemple que tu pourrais expliquer en entretien.';
  } else if (/\b(?:je suis (?:très )?(?:polyvalent[e]?|motivé[e]?)|excellent relationnel)\b/iu.test(horsCitations)) {
    resultat.question='Quelle situation vécue montre cette qualité ? Tu peux décrire ton geste et le contexte, même sans chiffre.';
  }
  return resultat;
}
export const EXEMPLES_CV = [
  { nom:'Un verbe plus direct', texte:'Dans le cadre de mon stage, j’ai effectué la préparation des décors pour un film étudiant.' },
  { nom:'Un rôle en équipe', texte:'Au cours de cette période, j’ai aidé à la préparation des 12 décors avec la cheffe de projet.' },
  { nom:'Une répétition', texte:'J’ai classé les fichiers dans dans des dossiers et puis aussi vérifié leurs noms.' },
  { nom:'Une phrase trop vague', texte:'Dans l’équipe, j’ai fait un peu de tout.' },
] as const;
