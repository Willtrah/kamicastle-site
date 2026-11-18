/** Règles locales. Aucune inférence de compétence, de quantité ou de niveau professionnel. */
export interface RelectureCV {
  original: string;
  proposition: string | null;
  explications: string[];
  question: string | null;
  doublon?: string;
}
interface RegleCV { motif: RegExp; correction: string; explication: string; }
const REGLES: RegleCV[] = [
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
  const resultat: RelectureCV = { original, proposition: null, explications: [], question: null };
  const texte = original.trim();
  if (!texte || texte.length > 900) return { ...resultat, question: 'Choisis un extrait de 1 à 900 caractères.' };
  // Un titre cité, une commande ou du code peut contenir une répétition intentionnelle.
  const parties = texte.split(/(«[^»]*»|“[^”]*”|"[^"]*"|`[^`]*`)/gu);
  const remplacer = (motif: RegExp, corriger: (m: string) => string, explication: string) => {
    let applique = false;
    for (let i=0;i<parties.length;i+=2) parties[i] = parties[i]!.replace(motif,m=>{applique=true;return corriger(m);});
    if (applique) resultat.explications.push(explication);
  };
  remplacer(REPETITION,m=>{ resultat.doublon ??= m; return m.split(/[ \t]+/)[0]!; }, 'Un mot de liaison était écrit deux fois de suite.');
  for (const r of REGLES) remplacer(r.motif,m=>m[0]===m[0]?.toUpperCase() ? r.correction[0]!.toUpperCase()+r.correction.slice(1) : r.correction,r.explication);
  if (resultat.explications.length) resultat.proposition=parties.join('');
  if (/\b(?:trucs?|choses|un peu de tout|tâches diverses|diverses tâches)\b/iu.test(texte)) {
    resultat.question='Quelle tâche as-tu réellement faite ? Donne un exemple que tu pourrais expliquer en entretien.';
  }
  return resultat;
}
export const EXEMPLES_CV = [
  { nom:'Un verbe plus direct', texte:'Dans le cadre de mon stage, j’ai effectué la préparation des décors pour un film étudiant.' },
  { nom:'Une répétition', texte:'J’ai classé les fichiers dans dans des dossiers et puis aussi vérifié leurs noms.' },
  { nom:'Une phrase trop vague', texte:'Dans l’équipe, j’ai fait un peu de tout.' },
] as const;
