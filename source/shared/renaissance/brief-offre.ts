/**
 * Pont pur entre l'analyse studio/offre et le contrat v1 (shared/renaissance/brief.ts).
 * Assure que tout brief généré depuis une annonce valide strictement `briefV1Schema`.
 */
import type { OffreAnalysee } from '../types';
import type { StudioAdn } from '../studios-adn';
import { briefV1Schema, identifiantFil, lienOffre, type BriefV1 } from './brief';

export type OutilAtelier = BriefV1['outil'];

export function slugifierIdentifiantFil(valeur: string, fallback = 'fil'): string {
  const clean = valeur
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9_-]+/g, '-')
    .replace(/^[^A-Za-z0-9]+/, '')
    .replace(/-+/g, '-')
    .slice(0, 128);
  return identifiantFil.safeParse(clean).success ? clean : fallback;
}

export function assainirLibellePedagogique(texte: string, max: number, fallback = 'Exercice fictif'): string {
  const norm = texte
    .normalize('NFKC')
    .replace(/[<>@\\]/g, ' ')
    .replace(/(?<!\b\d{1,2})\/(?!\d{1,2}\b)/g, ' ou ')
    .replace(/\b(?:mailto|tel|file|https?|data|blob):/gi, '')
    .replace(/([\p{L}\d_-])\.([\p{L}]{2,})/gu, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();
  return norm || fallback;
}

export function construireBriefV1DepuisOffre(
  offre: Pick<OffreAnalysee, 'id' | 'titre' | 'entreprise'>,
  adn: StudioAdn,
  outilForce?: OutilAtelier,
): BriefV1 {
  const outil: OutilAtelier = outilForce ?? adn.exerciceVirtuo.outil;
  const offreId = identifiantFil.safeParse(offre.id).success
    ? offre.id
    : slugifierIdentifiantFil(offre.id, 'offre-demo');
  const briefId = slugifierIdentifiantFil(`brief-${offreId}-${outil}`, 'brief-atelier');
  const titrePreset = assainirLibellePedagogique(
    adn.exerciceVirtuo.titre,
    140,
    'Exercice fictif d’atelier',
  );
  const objectif = assainirLibellePedagogique(
    adn.exerciceVirtuo.objectif,
    320,
    'Exercice fictif pédagogique sans brief interne du studio.',
  );
  const studio = assainirLibellePedagogique(adn.nomStudio, 100, 'Studio');
  const dureeMinutes = Number.parseInt(adn.exerciceVirtuo.duree, 10) || 30;
  const aujourdhui = '2026-12-02';

  const provenance: BriefV1['provenance'] =
    adn.identifie && adn.niveauPreuve === 'source_publique'
      ? {
          type: 'source-verifiee',
          date: adn.sourcesPubliques[0]?.date ?? aujourdhui,
          sourceRef: slugifierIdentifiantFil(adn.cleStudio, 'studio'),
        }
      : adn.identifie
        ? { type: 'preset-pedagogique', date: aujourdhui, presetVersion: 1 }
        : { type: 'deduction', date: aujourdhui };

  const prefixeEtape = slugifierIdentifiantFil(adn.cleStudio, 'etape');
  const etapes = adn.exerciceVirtuo.etapes.map((libelle, i) => ({
    id: `${prefixeEtape}-${i + 1}`,
    libelle: assainirLibellePedagogique(libelle, 240, `Étape ${i + 1}`),
  }));

  return briefV1Schema.parse({
    version: 1,
    id: briefId,
    offreId,
    titre: titrePreset,
    objectif,
    studio,
    dureeMinutes,
    outil,
    etapes,
    provenance,
  });
}

export function construireLienAtelierSession(sessionId: string, outil: OutilAtelier): string {
  return `#atelier/${outil}?session=${encodeURIComponent(sessionId)}`;
}

export function construireLienRetourBrief(brief: BriefV1, offreExiste: boolean): string {
  return offreExiste ? lienOffre(brief) : '#offres';
}

export function analyserSousRouteAtelier(sousRouteRaw: string): {
  onglet: string;
  sessionId: string | null;
  offreId: string | null;
} {
  const [ongletBrut = '', query = ''] = sousRouteRaw.split('?');
  const onglet = ongletBrut.trim();
  if (!query) return { onglet, sessionId: null, offreId: null };
  const params = new URLSearchParams(query);
  const s = params.get('session');
  const o = params.get('offre');
  return {
    onglet,
    sessionId: s && s.trim() ? s.trim() : null,
    offreId: o && o.trim() ? o.trim() : null,
  };
}
