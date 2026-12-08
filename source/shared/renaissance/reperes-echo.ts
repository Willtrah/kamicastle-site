/**
 * Repères personnels de Joanna dans Écho Studio (Acte V · Carbon).
 *
 * Séparation stricte et explicite :
 * - Les blocs supérieurs d'Écho Studio portent ce que le studio publie ou l'hypothèse pédagogique de KAMI.
 * - Ce registre local (`kami-echo-reperes-v1`) garde uniquement les marquages et notes personnels de Joanna
 *   sur son appareil (aucun envoi réseau, aucune altération des données du studio).
 */

export const CLE_REPERES_ECHO = 'kami-echo-reperes-v1';

export type BaliseEchoId = 'demo' | 'table' | 'question' | 'pret';

export const BALISES_ECHO: ReadonlyArray<{ id: BaliseEchoId; libelle: string }> = [
  { id: 'demo', libelle: '★ À montrer dans ma démo' },
  { id: 'table', libelle: '✎ À pratiquer sur la Table' },
  { id: 'question', libelle: '? Question pour l’entretien' },
  { id: 'pret', libelle: '✓ Prête sur ce pipeline' },
];

export interface RepereEchoOffre {
  offreId: string;
  balises: BaliseEchoId[];
  etapesMarquees: number[];
  notePersonnelle: string;
  modifieLe: string;
}

export type RegistreReperesEcho = Record<string, RepereEchoOffre>;

const BALISES_VALIDES = new Set<string>(BALISES_ECHO.map(b => b.id));

export function repereEchoVide(offreId: string): RepereEchoOffre {
  return {
    offreId,
    balises: [],
    etapesMarquees: [],
    notePersonnelle: '',
    modifieLe: '',
  };
}

export function lireRegistreReperesEcho(stockage: Pick<Storage, 'getItem'> | null | undefined): RegistreReperesEcho {
  if (!stockage) return {};
  try {
    const brut = stockage.getItem(CLE_REPERES_ECHO);
    if (!brut) return {};
    const j: unknown = JSON.parse(brut);
    if (!j || typeof j !== 'object' || Array.isArray(j)) return {};
    const resultat: RegistreReperesEcho = {};
    for (const [cle, val] of Object.entries(j as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const v = val as Record<string, unknown>;
      const balises = Array.isArray(v.balises)
        ? v.balises.filter((b): b is BaliseEchoId => typeof b === 'string' && BALISES_VALIDES.has(b))
        : [];
      const etapesMarquees = Array.isArray(v.etapesMarquees)
        ? v.etapesMarquees.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 30)
        : [];
      const notePersonnelle = typeof v.notePersonnelle === 'string' ? v.notePersonnelle.slice(0, 400) : '';
      const modifieLe = typeof v.modifieLe === 'string' ? v.modifieLe : '';
      if (balises.length || etapesMarquees.length || notePersonnelle.trim()) {
        resultat[cle] = {
          offreId: cle,
          balises,
          etapesMarquees,
          notePersonnelle,
          modifieLe,
        };
      }
    }
    return resultat;
  } catch {
    return {};
  }
}

export function lireRepereEchoOffre(
  stockage: Pick<Storage, 'getItem'> | null | undefined,
  offreId: string,
): RepereEchoOffre {
  const reg = lireRegistreReperesEcho(stockage);
  return reg[offreId] ?? repereEchoVide(offreId);
}

export function enregistrerRepereEchoOffre(
  stockage: Pick<Storage, 'getItem' | 'setItem'> | null | undefined,
  repere: RepereEchoOffre,
): RepereEchoOffre {
  const propre: RepereEchoOffre = {
    offreId: repere.offreId,
    balises: Array.from(new Set(repere.balises)).filter(b => BALISES_VALIDES.has(b)),
    etapesMarquees: Array.from(new Set(repere.etapesMarquees)).filter(n => Number.isInteger(n) && n >= 0 && n < 30).sort((a, b) => a - b),
    notePersonnelle: repere.notePersonnelle.slice(0, 400),
    modifieLe: new Date().toISOString(),
  };
  if (!stockage) return propre;
  const reg = lireRegistreReperesEcho(stockage);
  if (!propre.balises.length && !propre.etapesMarquees.length && !propre.notePersonnelle.trim()) {
    delete reg[propre.offreId];
  } else {
    reg[propre.offreId] = propre;
  }
  stockage.setItem(CLE_REPERES_ECHO, JSON.stringify(reg));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('kami:reperes-echo'));
  }
  return propre;
}

export function basculerBaliseEcho(repere: RepereEchoOffre, balise: BaliseEchoId): RepereEchoOffre {
  const present = repere.balises.includes(balise);
  return {
    ...repere,
    balises: present ? repere.balises.filter(b => b !== balise) : [...repere.balises, balise],
  };
}

export function basculerEtapeEcho(repere: RepereEchoOffre, indexEtape: number): RepereEchoOffre {
  const present = repere.etapesMarquees.includes(indexEtape);
  return {
    ...repere,
    etapesMarquees: present
      ? repere.etapesMarquees.filter(i => i !== indexEtape)
      : [...repere.etapesMarquees, indexEtape],
  };
}
