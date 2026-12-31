import { lignes, type Camp } from './repliques';

const derniere = new Map<string, string>();

// La réplique reste lisible et le portrait réagit, sans requête audio ni synthèse vocale.
export function repliqueNexus(qui: Camp, moment: 'choix' | 'fusion', fin: () => void) {
  const cle = qui + moment;
  const variantes = lignes().filter(
    l => l.camp === qui && l.moment === moment && l.texte !== derniere.get(cle),
  );
  const { texte } = variantes[Math.floor(Math.random() * variantes.length)]!;
  derniere.set(cle, texte);
  const minuterie = setTimeout(fin, Math.max(2100, Math.min(5300, 900 + texte.length * 51)));
  return { texte, arreter: () => clearTimeout(minuterie) };
}
