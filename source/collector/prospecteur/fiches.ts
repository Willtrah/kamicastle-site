import { offreSchema, type Offre } from '../../shared/types';
import { identifiantOffre } from '../../shared/offres';
import { detecterContrat, detecterLieu, detecterTeletravail, extraireContacts } from '../scoring/extraire';
import { normaliser } from '../scoring/normaliser';
import { specialites } from './lot';

export interface Carte {
  url: string;
  titre: string;
  studio: string;
  date: string;
  lieu: string;
  pays: string;
  tags: string;
  texte: string;
  nom: string;
}
const mois = 'janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre'.split(
  ' ',
);
export function jour(texte: string) {
  const match = normaliser(texte).match(/\b(\d{1,2}) ([a-z]+) (\d{4})\b/);
  if (!match) return '';
  const [, j, m, a] = match;
  const date = new Date(Date.UTC(Number(a), mois.indexOf(m!), Number(j)));
  return date.getUTCMonth() === mois.indexOf(m!) ? date.toISOString().slice(0, 10) : '';
}

const europe = new Set(
  'AL AD AT BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME NL MK NO PL PT RO SM RS SK SI ES SE CH UA GB'.split(
    ' ',
  ),
);
function lieuEurope(c: Carte): Offre['lieu'] | null {
  const zone = normaliser(c.pays || c.lieu);
  const local = detecterLieu(zone);
  const code =
    local.codePays ||
    (
      { luxembourg: 'LU', belgique: 'BE', france: 'FR', spain: 'ES', 'united kingdom': 'GB' } as Record<
        string,
        string
      >
    )[zone] ||
    null;
  if (!code || !europe.has(code)) return null;
  return {
    codePays: code,
    pays: local.pays || c.pays || null,
    ville: c.lieu && normaliser(c.lieu) !== normaliser(c.pays) ? c.lieu : local.ville,
  };
}

export function cible(titre: string) {
  const n = normaliser(titre);
  if (
    /\b3d\b|producteur|production|engineer|developer|marketing|programmeur|composit|stop motion|technical animator|manager|chef de projet|motion capture|motion designer/.test(
      n,
    )
  )
    return null;
  if (/mapping|projection|regi\w+ video|technicien\w* video/.test(n))
    return { proche: specialites[2], annexe: false };
  if (/storyboard|character design|design.*personnage|layout|posing/.test(n))
    return { proche: specialites[1], annexe: !/layout|posing/.test(n) };
  if (/animat|cut out|rigg/.test(n))
    return { proche: specialites[0], annexe: /\bfx\b/.test(n) || !/\b2d\b|cut out/.test(n) };
  return null;
}

export function preparer(c: Carte, maintenant: string) {
  const sujet = cible(c.titre);
  if (
    !sujet ||
    !c.studio ||
    !c.date ||
    !c.texte.trim() ||
    c.date > maintenant.slice(0, 10) ||
    !(Date.parse(maintenant) - Date.parse(c.date) < 60 * 86400000)
  )
    return null;
  const lieu = lieuEurope(c);
  if (!lieu) return null;
  const jobo = c.nom === 'Jobotropo';
  // Extrait de référence uniquement. Aucune coordonnée du bloc réservé aux membres.
  const ref = c.texte
    .normalize('NFKC')
    .replace(/https?:\/\/\S+|\S+@\S+|(?:\d[. -]?){8,}/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 24)
    .join(' ');
  const post = c.tags + ' ' + c.texte;
  const o = offreSchema.safeParse({
    id: 'eclaireur-' + identifiantOffre(c.url),
    origine: 'reelle',
    titre: c.titre,
    entreprise: c.studio,
    lieu,
    teletravail: detecterTeletravail([c.tags,c.titre,c.lieu,c.pays].join(' ')),
    contrat: detecterContrat(post),
    datePublication: c.date,
    dateCollecte: maintenant,
    description: [c.tags, ref + '…'].filter(Boolean).join('\n'),
    urlOrigine: c.url,
    sources: [{ sourceId: 'prospecteur', nom: 'Agent Ninja · ' + c.nom, url: c.url, vuLe: maintenant }],
    contacts: jobo
      ? []
      : extraireContacts(c.texte).filter(
          (k) =>
            k.type === 'email' && /^(jobs?|recrutement|careers?|hr|recruiting|talent|info)@/i.test(k.valeur),
        ),
    contactsNote: jobo
      ? 'Coordonnées réservées aux membres. Voir la fiche publique.'
      : 'Vérifier sur la page du studio.',
  });
  return o.success ? { offre: o.data, ...sujet } : null;
}
