import { LIBELLE_CONTRAT, type OffreAnalysee } from '../../../shared/types';

/**
 * Le brouillon sous calque (BÊTA, idée I19 du carnet d'inspiration).
 * On ne rédige rien : on repère dans l'offre ce qu'une candidature devrait toucher
 * (studio, poste, logiciels, lieu, contrat) et on regarde si le brouillon en parle déjà.
 * Correspondance par mots et synonymes, sans IA ; la case « j'y réponds » l'emporte toujours.
 */

export type GenreExigence = 'studio' | 'poste' | 'logiciel' | 'lieu' | 'contrat';

export interface Exigence {
  id: string;
  genre: GenreExigence;
  /** Ce qui s'affiche dans la marge. */
  libelle: string;
  /** Mots qui, trouvés dans le brouillon, comptent comme une réponse. */
  reponses: string[];
  /** Mots à faire briller dans l'annonce. */
  reperes: string[];
  /** Logiciel demandé mais absent du profil : le citer mérite vérification. */
  horsProfil?: boolean;
}

/** Synonymes simples, à compléter au besoin (clé et valeurs en minuscules, sans accents). */
export const SYNONYMES: Record<string, string[]> = {
  'toon boom harmony': ['harmony', 'toon boom'],
  'harmony': ['toon boom harmony', 'toon boom'],
  'after effects': ['after effect'],
  'tvpaint': ['tv paint'],
  'blender': [],
  'moho': ['anime studio'],
  'storyboard pro': ['storyboard'],
  'cdi': ['contrat a duree indeterminee', 'duree indeterminee', 'permanent', 'full time'],
  'cdd': ['contrat a duree determinee', 'duree determinee', 'fixed term', 'temporary'],
  'cddu': ['intermittent', 'intermittence', 'cdd d usage'],
  'freelance': ['independante', 'free lance', 'mission', 'contractor', 'freelancer'],
  'stage': ['stagiaire'],
  'alternance': ['alternante', 'apprentissage'],
};

export const normaliser = (s: string) =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim();

/** Le mot (ou groupe de mots) apparaît-il entier dans le texte ? */
export function contient(texte: string, mot: string) {
  const t = ` ${normaliser(texte)} `;
  const m = normaliser(mot);
  return m.length > 0 && t.includes(` ${m} `);
}

/** « A, B et C. » → [A, B, C] (format de `listeLisible` côté score). */
export function decouperListe(s: string) {
  return s.replace(/\.$/, '').split(/,\s*|\s+et\s+/).map(x => x.trim()).filter(Boolean);
}

const sansExemple = (s: string) => s.replace(/^\[EXEMPLE\]\s*/, '').replace(/\s*\(fictif\)\s*$/, '');
/** Intitulé sans ses précisions entre parenthèses ou crochets (« (Remote) », « [European Union] »). */
export const posteNet = (titre: string) => sansExemple(titre).replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/\s+/g, ' ').trim();
const avecSynonymes = (mot: string) => [mot, ...(SYNONYMES[normaliser(mot)] ?? [])];

/** Mots porteurs d'un intitulé de poste (on laisse les petits mots et le genre de côté). */
const VIDES = new Set(['h', 'f', 'h f', 'f h', 'x', 'de', 'du', 'des', 'la', 'le', 'les', 'en', 'et', 'a', 'au', 'pour', 'the', 'and', 'of', 'for', 'rice', 'euse', 'trice', 'e', 'senior', 'junior', 'lead', 'confirme', 'confirmee']);
export function motsDuPoste(titre: string) {
  return normaliser(posteNet(titre))
    .split(' ')
    .filter(m => m.length > 2 && !VIDES.has(m) && !/^\d+$/.test(m));
}

export function exigencesDe(offre: OffreAnalysee): Exigence[] {
  const liste: Exigence[] = [];
  const studio = sansExemple(offre.entreprise);
  liste.push({ id: 'studio', genre: 'studio', libelle: `Le studio : ${studio}`, reponses: [studio], reperes: [studio] });

  const mots = motsDuPoste(offre.titre);
  if (mots.length) {
    liste.push({ id: 'poste', genre: 'poste', libelle: `Le poste : ${posteNet(offre.titre)}`, reponses: mots, reperes: mots });
  }

  const critere = offre.analyse.criteres.find(c => c.cle === 'logiciels');
  const absents = new Set(offre.analyse.manques.filter(m => m.categorie === 'logiciel').map(m => normaliser(m.terme)));
  if (critere && !/^aucun/i.test(critere.demande)) {
    for (const nom of decouperListe(critere.demande)) {
      liste.push({
        id: `logiciel:${normaliser(nom)}`, genre: 'logiciel', libelle: nom,
        reponses: avecSynonymes(nom), reperes: avecSynonymes(nom), horsProfil: absents.has(normaliser(nom)),
      });
    }
  }

  const ville = offre.lieu.ville;
  if (ville) liste.push({ id: 'lieu', genre: 'lieu', libelle: `Le lieu : ${ville}`, reponses: [ville, 'demenager', 'demenagement', 'mobilite', 'teletravail', 'a distance'], reperes: [ville] });

  if (offre.contrat !== 'Inconnu') {
    const nom = offre.contrat;
    liste.push({ id: 'contrat', genre: 'contrat', libelle: `Le contrat : ${LIBELLE_CONTRAT[nom]}`, reponses: avecSynonymes(nom), reperes: avecSynonymes(nom) });
  }
  return liste;
}

/** Le brouillon répond-il à l'exigence ? (un seul mot porteur suffit pour le poste) */
export function repondA(exigence: Exigence, brouillon: string) {
  if (exigence.genre === 'poste') {
    // Racine commune : « animateur » répond à « animatrice », « layout » à « layouts ».
    const mots = normaliser(brouillon).split(' ');
    return exigence.reponses.some(r => { const racine = normaliser(r).slice(0, 6); return mots.some(m => m.startsWith(racine)); });
  }
  return exigence.reponses.some(r => contient(brouillon, r));
}

/** Logiciels hors profil que le brouillon cite : à vérifier, jamais bloquant. */
export function aVerifier(exigences: Exigence[], brouillon: string) {
  return exigences.filter(e => e.horsProfil && repondA(e, brouillon));
}

export interface Morceau { texte: string; exigence?: string }

/**
 * Découpe l'annonce en morceaux, en marquant chaque passage qui porte une exigence.
 * Les positions sont cherchées sur le texte normalisé caractère par caractère (même longueur que l'original
 * pour les lettres latines courantes), puis rapportées sur le texte d'origine.
 */
export function marquerAnnonce(texte: string, exigences: Exigence[]): Morceau[] {
  const plat = texte.normalize('NFD').replace(/\p{Diacritic}/gu, '');
  if (plat.length !== texte.length) return [{ texte }];
  const bas = plat.toLowerCase();
  const zones: { debut: number; fin: number; id: string }[] = [];
  for (const e of exigences) {
    for (const repere of e.reperes) {
      const m = normaliser(repere);
      if (m.length < 2) continue;
      const motif = new RegExp(`(^|[^\\p{L}\\p{N}])(${m.split(' ').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^\\p{L}\\p{N}]+')})(?=$|[^\\p{L}\\p{N}])`, 'gu');
      for (const r of bas.matchAll(motif)) {
        const debut = r.index! + r[1]!.length;
        zones.push({ debut, fin: debut + r[2]!.length, id: e.id });
      }
    }
  }
  zones.sort((a, b) => a.debut - b.debut || b.fin - a.fin);
  const morceaux: Morceau[] = [];
  let curseur = 0;
  for (const z of zones) {
    if (z.debut < curseur) continue;
    if (z.debut > curseur) morceaux.push({ texte: texte.slice(curseur, z.debut) });
    morceaux.push({ texte: texte.slice(z.debut, z.fin), exigence: z.id });
    curseur = z.fin;
  }
  if (curseur < texte.length) morceaux.push({ texte: texte.slice(curseur) });
  return morceaux;
}

const CLE = (offreId: string) => `kami-beta-calque:${offreId}`;
export function lireCoches(offreId: string): string[] {
  try { const v = JSON.parse(localStorage.getItem(CLE(offreId)) ?? '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return []; }
}
export function ecrireCoches(offreId: string, ids: string[]) {
  try { localStorage.setItem(CLE(offreId), JSON.stringify(ids)); return true; } catch { return false; }
}
