import type { OffreAnalysee as Offre } from '../../../shared/types';
import type { Planete } from '../../../shared/renaissance/dialogue-planetes';

export type Lien = { href: string; nom: string };
export type ReponseGuide = { texte: string; liens: Lien[] };
const normalise = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export const catalogueActif = (o: Offre) =>
  o.origine === 'reelle' || (o.origine === 'import_manuel' && o.id.startsWith('eclaireur-'));
export function correspond(o: Offre, metier: Offre['analyse']['specialites'][number]) {
  const cible = {
    layout_posing: /\b(layout|posing|storyboard|story artist|board artist|character design)\b/,
    video_mapping:
      /\b(mapping|projection|resolume|watchout|videoprojection|media server|modul8|touchdesigner)\b/,
    cut_out_2d: /\b(cut out|cutout|toon boom|harmony|moho|animat\w* 2d|2d animat\w*)\b/,
  }[metier];
  return o.analyse.specialites.includes(metier) && cible.test(normalise(o.titre + ' ' + o.description));
}
const destinations: [RegExp, string, string, string][] = [
  [
    /\bprofil\b/,
    'profil',
    'Profil',
    'Le profil sert à calculer les scores. Tu peux examiner les critères sur ton appareil.',
  ],
  [
    /contacts?|coordonnees/,
    'contacts',
    'Contacts',
    'Les coordonnées affichées viennent des fiches. Tu gardes la main sur chaque prise de contact.',
  ],
  [
    /ajouter une annonce|importer une offre/,
    'ajouter',
    'Ajouter une annonce',
    'Ouvre Annonce pour conserver une piste sur ton appareil.',
  ],
  [
    /prospecteur|ninja|agent ia|collecte|api |sources?/,
    'offres/prospecteur',
    'Prospecteur',
    'La veille rassemble les annonces. Le Prospecteur cherche aussi des pistes sur les pages de studios. Tu peux examiner les sources et garder les annonces qui t’intéressent.',
  ],
  [
    /emeraude|bibliotheque|genesis|avatar/,
    'emeraude',
    'Chambre d’Émeraude',
    'Dans la Chambre d’Émeraude, touche le sol pour marcher. Tu peux aussi utiliser les flèches du clavier pour explorer la bibliothèque.',
  ],
  [
    /\bchambre\b|courrier/,
    'chambre',
    'Chambre privée',
    'La Chambre rassemble tes outils privés. Je peux te montrer son entrée. Son contenu reste privé.',
  ],
  [
    /atelier|portfolio|\bcv\b|galerie/,
    'atelier',
    'Atelier',
    'L’Atelier est ton espace de création. Tu y retrouves tes outils pour préparer et présenter ton travail.',
  ],
  [
    /salaire|remuneration/,
    'salaires',
    'Salaires',
    'Ce tableau rassemble les rémunérations publiées. Un montant absent reste inconnu.',
  ],
  [
    /fusion|nexus|joute|dimensions?|chateau|super kami/,
    'today',
    'Château',
    'Au château, choisis Nexus puis une planète. Touche « Discussion » pour lui parler. Pour réunir les deux planètes en Super Kami, garde le doigt sur « Maintenir pour fusionner ».',
  ],
  [
    /\bcode (?:du|de|source)|acces au code|acces a tout le code/,
    'today',
    'Château',
    'Je connais les salles et je peux consulter les annonces ici. Je ne peux pas lire le code du serveur ni ses secrets. Quelle partie veux-tu explorer ?',
  ],
];
export const fiche = (o: Offre): Lien => ({
  href: '#offre/' + encodeURIComponent(o.id),
  nom: [o.titre, o.entreprise, o.lieu.ville || o.lieu.pays, o.analyse.score + ' %']
    .filter(Boolean)
    .join(' · '),
});
export function guide(planete: Planete, catalogue: () => readonly Offre[]) {
  let liste: Offre[] = [],
    debut = 0,
    sujet = false;
  return (message: string): ReponseGuide | undefined => {
    const q = normalise(message),
      dark = planete === 'dark';
    if (/^((je |on )?(te )?test(e|er)?|je te mets a l essai)$/.test(q))
      return {
        texte: dark
          ? 'Alors je vais tâcher de rester éveillé. Tu commences par quoi ?'
          : 'Vas-y ! On peut commencer par une question sur le château.',
        liens: [],
      };
    if (/^(yo|salut|hey|bonjour|coucou)$/.test(q))
      return {
        texte: dark
          ? 'Yo ! Tu tombes bien, je sortais de ma fausse sieste.'
          : 'Coucou ! Tu viens papoter ou faire un tour dans le château ?',
        liens: [],
      };

    if (/^(calme toi|du calme|doucement|sois sympa|tu es mechant|t es mechant)\b/.test(q))
      return {
        texte: dark ? 'Pardon, j’ai été trop sec. Je baisse d’un ton.' : 'Pardon. On prend le temps.',
        liens: [],
      };
    if (/\b(?:raconte|invente|imagine|ecris|dessine|poeme|histoire)\b/.test(q) && !/\boffres?\b/.test(q)) {
      sujet = false;
      return;
    }
    if (/^(?:je vais te (?:debrancher|couper)|au revoir|bye|a plus)\b/.test(q))
      return { texte: dark ? 'À plus. Je reprends ma sieste.' : 'À bientôt !', liens: [] };
    const suite =
      sujet &&
      /^(et |plutot |les autres|la suite|encore|plus |suivant|d autres|compare|la premiere|la deuxieme|le premier|la seconde|pourquoi|celle|details|decris|montre moi|la derniere)/.test(
        q,
      );
    const repere = destinations.find(([re]) => re.test(q));
    const demande =
      /\b(offres?|postes?|emplois?|boulot|annonces?|jobs?|recrute|recrutent|embauche|travailler|ankama|cut out|layout|posing|mapping)\b/.test(
        q,
      );
    if (repere && (!demande || ['offres/prospecteur', 'ajouter', 'contacts'].includes(repere[1]))) {
      sujet = false;
      return { texte: repere[3], liens: [{ href: '#' + repere[1], nom: repere[2] }] };
    }
    if (!demande && !suite) {
      sujet = false;
      if (/\b(site|kamicastle|kami castle|rubriques|fonctionnalites|sais faire)\b/.test(q))
        return {
          texte: dark
            ? 'Je veille sur le château. Je peux fouiller les offres, comparer deux pistes ou te guider vers une salle. Tu veux commencer où ?'
            : 'Je peux te faire visiter le château ou chercher une offre avec toi. Voici mes premières escales.',
          liens: [
            ...destinations.slice(0, 8).map(([, id, nom]) => ({ href: '#' + id, nom })),
            { href: '#offres', nom: 'Offres' },
            { href: '#today', nom: 'Château' },
          ],
        };
      return;
    }
    const lien = { href: '#offres', nom: 'Toutes les offres' };
    const actives = catalogue().filter(catalogueActif);
    if (!actives.length)
      return {
        texte: 'Je n’ai pas encore de fiche réelle à te montrer. Vérifie la veille ici.',
        liens: [lien],
      };
    if (
      suite &&
      liste.length &&
      /compare|premier|deuxieme|seconde|pourquoi|celle|details|decris|derniere/.test(q)
    ) {
      const choix = q.includes('compare')
        ? liste.slice(debut, debut + 2)
        : liste.slice(
            debut + (/deuxieme|seconde/.test(q) ? 1 : 0),
            debut + (/deuxieme|seconde/.test(q) ? 2 : 1),
          );
      return {
        texte: choix.length
          ? choix
              .map(
                (o) =>
                  o.entreprise +
                  ' · ' +
                  o.titre +
                  ' — ' +
                  o.analyse.score +
                  ' %\n' +
                  o.description.replace(/\s+/g, ' ').slice(0, 215) +
                  '…',
              )
              .join('\n\n')
          : 'Je n’ai pas de deuxième fiche dans cette sélection.',
        liens: choix.map(fiche),
      };
    }
    if (suite && /les autres|la suite|encore|suivant|d autres/.test(q)) {
      if (debut + 3 >= liste.length)
        return {
          texte: 'On a fait le tour de cette sélection. Tu veux élargir la recherche ?',
          liens: [lien],
        };
      debut += 3;
    } else {
      debut = 0;
      sujet = true;
      const spec = /mapping/.test(q)
        ? 'video_mapping'
        : /layout|posing/.test(q)
          ? 'layout_posing'
          : /cut out|cutout|animation 2d/.test(q)
            ? 'cut_out_2d'
            : undefined;
      const mots = q
        .split(' ')
        .filter(
          (x) =>
            x.length > 2 &&
            !/^(les|des|qui|moi|une|pour|est|sur|voir|offres?|peux|dans|plus|quelles|quelle|donne|par|chez|ville|aux|avec|cherche|mes|ton|mon|meilleures|montre|jobs?|annonces?|postes?)$/.test(
              x,
            ),
        );
      const nomme = (v: string | null) => {
        const s = normalise(v || '');
        return s.length > 2 && (' ' + q + ' ').includes(' ' + s + ' ');
      };
      const villes = new Set(
        actives.filter((o) => nomme(o.lieu.ville) || nomme(o.lieu.pays)).map((o) => o.id),
      );
      const studios = new Set(actives.filter((o) => nomme(o.entreprise)).map((o) => o.entreprise));
      const inconnu = q.match(/\b(?:a|en) ([a-z0-9 ]+)$/)?.[1];

      const distance = /teletravail|remote|distance/.test(q);
      const cible = q.match(/(?:chez|studio|pour le studio) ([a-z0-9 ]+)/)?.[1];
      const tri = (o: Offre) =>
        normalise(o.titre + ' ' + o.entreprise)
          .split(' ')
          .filter((m) => mots.includes(m)).length;
      liste = actives
        .filter(
          (o) =>
            (!spec || correspond(o, spec)) &&
            (!distance || /teletravail|remote|distance/.test(normalise(o.titre + ' ' + o.description))) &&
            (villes.size
              ? villes.has(o.id)
              : !inconnu ||
                /^(2d|cut|layout|animation|posing|video|mapping|teletravail|europe|distance|jour|voir|me |pourvoir)/.test(
                  inconnu,
                )) &&
            (!studios.size || studios.has(o.entreprise)) &&
            (!/ankama/.test(q) || /ankama/i.test(o.entreprise)) &&
            (!cible || studios.size || normalise(o.entreprise).includes(cible)),
        )
        .sort((a, b) =>
          /recent|derniere/.test(q)
            ? (b.datePublication || '').localeCompare(a.datePublication || '')
            : tri(b) - tri(a) || b.analyse.score - a.analyse.score,
        );
    }
    if (!liste.length)
      return {
        texte:
          'Je ne trouve aucune fiche qui corresponde dans le catalogue actif. Je peux élargir à un autre studio ou métier.',
        liens: [lien],
      };
    const extrait = liste.slice(debut, debut + 3);
    return {
      texte:
        (dark ? 'J’ai ouvert la Vigie. ' : 'Oui, je vois la Vigie ! ') +
        liste.length +
        ' fiche' +
        (liste.length > 1 ? 's' : '') +
        ' dans cette sélection. ' +
        (extrait.length > 1
          ? 'Dis « compare les deux premières » ou ouvre une fiche.'
          : 'Voici la piste que j’ai trouvée.'),
      liens: [...extrait.map(fiche), lien],
    };
  };
}
