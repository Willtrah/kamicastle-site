export interface AnalyseTravail {
  objectif: string;
  observations: { fait: string; incertitude: string }[];
  etapes: { action: string; resultat: string }[];
  timing: { pose: string; debut: number; fin: number; note: string }[];
  controles: string[];
  limites: string[];
}
export interface DemandeCoaching {
  brief: string; logiciel: string; contraintes: string; ips: number; accord: boolean;
  question?: string;
  historique?: { question: string; conseil: string; referenceId: string | null }[];
  reperes?: { id: string; x: number; y: number; texte: string }[];
  image?: { type: 'image/jpeg'; data: string; id?: string };
}
export function analyseValide(v: unknown): v is AnalyseTravail {
  if (!v || typeof v !== 'object') return false;
  const a = v as Record<string, unknown>;
  const objets = (x: unknown, champs: string[]) => Array.isArray(x) && x.length <= 12 && x.every(o => o && typeof o === 'object' && champs.every(c => typeof o[c] === 'string' && o[c].length <= 900));
  const textes = (x: unknown) => Array.isArray(x) && x.length <= 12 && x.every(s => typeof s === 'string' && s.length <= 600);
  return typeof a.objectif === 'string' && a.objectif.trim().length > 0 && a.objectif.length <= 800 && objets(a.observations, ['fait', 'incertitude']) && objets(a.etapes, ['action', 'resultat']) && (a.etapes as unknown[]).length > 0
    && objets(a.timing, ['pose', 'note']) && (a.timing as Record<string, unknown>[]).every(t => Number.isInteger(t.debut) && Number.isInteger(t.fin) && Number(t.debut) >= 1 && Number(t.fin) >= Number(t.debut) && Number(t.fin) <= 14400)
    && textes(a.controles) && textes(a.limites);
}

/** Copie autonome du dossier sans fichier de référence ou clé. */
export function exporterDossier(brief: string, logiciel: string, ips: number, analyse: AnalyseTravail, contraintes = ''): string {
  return [`# Mon travail — ${logiciel || 'Animation'}`, '', brief, '', `Cadence : ${ips} images/s`, '', '## Contraintes', contraintes, '', '## Objectif', analyse.objectif,
    '', '## Observations', ...analyse.observations.map(o => `- ${o.fait}${o.incertitude ? ` (À confirmer : ${o.incertitude})` : ''}`),
    '', '## Étapes', ...analyse.etapes.map((e, i) => `${i + 1}. ${e.action}\n   Résultat attendu : ${e.resultat}`),
    '', '## Timing proposé', ...analyse.timing.map(t => `- Images ${t.debut}–${t.fin} : ${t.pose}. ${t.note}`),
    '', '## Contrôles', ...analyse.controles.map(c => `- ${c}`), '', '## Limites', ...analyse.limites.map(l => `- ${l}`)].join('\n');
}
