import { LIBELLE_TELETRAVAIL, type OffreAnalysee as Offre, type Statut } from '../../../shared/types';
import type { Planete } from '../../../shared/renaissance/dialogue-planetes';
import { reconnaitreStudioParEntreprise } from '../../../shared/renaissance/studio-sources';

export type Lien = { href: string; nom: string; detail?: string };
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
    /prospecteur|mission ninja|ninja|agent ia|collecte|api |sources?/,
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
// Les deux conseillers travaillent sur le score déjà calculé sur l'appareil.
// Ni CV, ni coordonnées, ni historique de candidature dans le contexte du modèle.
type Suivi = Readonly<Record<string, Statut>>;
const disponible = (o: Offre, suivi: Suivi) =>
  !['ecartee', 'postule', 'reponse'].includes(suivi[o.id] ?? '') && !o.analyse.plafond;
const dateOffre = (o: Offre) => o.datePublication || o.dateCollecte || '';
const annonce = (o: Offre) => {
  const date = dateOffre(o).slice(0, 10).split('-').reverse().join('/');
  return [
    o.contrat && o.contrat !== 'Inconnu' ? o.contrat : '',
    LIBELLE_TELETRAVAIL[o.teletravail],
    o.sources?.[0]?.nom,
    date && (o.datePublication ? 'publié le ' : 'repéré le ') + date,
  ].filter(Boolean).join(' · ');
};
function conseil(o: Offre, dark: boolean): Lien {
  const point = o.analyse.manques?.[0];
  const atouts = o.analyse.pointsForts?.slice(0, 2).join(' · ');
  const avis = dark
    ? point
      ? 'À vérifier avant de répondre — ' + point.terme
      : o.teletravail === 'inconnu'
        ? 'Demande combien de jours de présence sont attendus.'
        : 'Vérifie sur l’annonce si les candidatures sont encore ouvertes.'
    : atouts ? 'En commun avec ton profil — ' + atouts : 'Ouvre le détail du score pour vérifier le rapprochement.';
  return { ...fiche(o), detail: [annonce(o), avis].filter(Boolean).join('\n') };
}
export function guide(planete: Planete, catalogue: () => readonly Offre[], suivi: () => Suivi = () => ({})) {
  let liste: Offre[] = [],
    debut = 0,
    sujet = false,
    conseils = false;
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
    if (/\b(ton role|ta mission|a quoi tu sers|a quoi sers tu)\b/.test(q)) return {
      texte: dark
        ? 'Je compare tes pistes deux par deux. Je regarde le score, les conditions et les points à vérifier avant de répondre.'
        : 'Je cherche les annonces qui correspondent à ton profil. Je te montre les points communs et tu choisis quoi ouvrir.',
      liens: [{ href: '#offres', nom: 'Explorer les offres' }],
    };
    const suite =
      sujet &&
      /^(et |plutot |les autres|la suite|encore|plus |suivant|d autres|compare|la premiere|la deuxieme|le premier|la seconde|pourquoi|celle|details|decris|montre moi|la derniere)/.test(
        q,
      );
    if (/pingouin|manchot|couronne du roi/.test(q))return {
      texte:'Ouvre Glace dans la Chambre. Le Roi vient à ta rencontre. Tu peux le laisser passer, refuser ou accepter son tour de piste. Après une victoire, sa couronne est dans les outils.',
      liens:[{href:'#emeraude',nom:'Chambre d’Émeraude'}],
    };
    if (/candidatures?/.test(q)&&/comment|fonctionne|lot|validation|automatique/.test(q))return {
      texte:'Tu choisis les candidatures et tu valides le lot. Super Kami les envoie ensuite automatiquement une par une avec la progression. Ce message ne déclenche aucun envoi.',
      liens:[{href:'#offres',nom:'Examiner les offres'}],
    };
    const similaires = /\b(?:autres studios|studios similaires|entreprises similaires)\b/.test(q);
    const selection = similaires || /\b(mes meilleures pistes|comparer mes pistes|quelles pistes pour moi|conseille moi une offre|recommande moi une offre)\b/.test(q)
      || /\b(offres?|postes?|annonces?)\b/.test(q) && /\b(pour moi|mon profil|mon cv|me correspondent)\b/.test(q);
    const entreprise = /\b(entreprises?|ankama)\b|^(?:chez|studio) /.test(q);
    const repere = destinations.find(([re]) => re.test(q));
    const demande =
      selection || entreprise || /\b(offres?|postes?|emplois?|vigie|dispos?|boulot|annonces?|jobs?|recrute|recrutent|embauche|travailler|cut out|layout|posing|mapping)\b/.test(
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
    if (!actives.length) {
      liste=[];debut=0;sujet=false;
      return {
        texte: 'Je n’ai pas encore de fiche réelle à te montrer. Vérifie la veille ici.',
        liens: [lien],
      };
    }
    if (suite && liste.length) {
      const statuts = suivi();
      const actuelles=new Map(actives.filter(o=>!conseils || disponible(o,statuts)).map(o=>[o.id,o]));
      liste=liste.flatMap(o=>actuelles.get(o.id)??[]);
      debut=Math.min(debut,Math.max(0,liste.length-1));
    }
    if (
      suite &&
      liste.length &&
      /compare|premier|deuxieme|seconde|pourquoi|celle|details|decris|derniere/.test(q)
    ) {
      const choix = q.includes('compare')
        ? liste.slice(debut, debut + 2)
        : liste.slice(
            /derniere/.test(q)?liste.length-1:debut + (/deuxieme|seconde/.test(q) ? 1 : 0),
            /derniere/.test(q)?liste.length:debut + (/deuxieme|seconde/.test(q) ? 2 : 1),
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
        liens: choix.map(o => conseil(o, dark)),
      };
    }
    if (suite && /les autres|la suite|encore|suivant|d autres/.test(q)) {
      const taille = conseils && dark ? 2 : 3;
      if (debut + taille >= liste.length)
        return {
          texte: 'On a fait le tour de cette sélection. Tu veux élargir la recherche ?',
          liens: [lien],
        };
      debut += taille;
    } else {
      debut = 0;
      sujet = true;
      conseils = selection;
      const statuts = suivi();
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
            !/^(site|acces|toutes|tous|tout|catalogue|voir|vigie|sais|connais|combien|dispo|teletravail|les|des|qui|moi|une|pour|est|sur|voir|offres?|peux|dans|plus|quelles|quelle|donne|par|chez|ville|aux|avec|cherche|mes|ton|mon|meilleures|montre|jobs?|annonces?|postes?)$/.test(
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
      const studios = new Set(actives.filter((o) => nomme(o.entreprise)
        && !/^(?:studio|entreprise)$/.test(normalise(o.entreprise))).map((o) => o.entreprise));
      const inconnu = q.replace(/\bacces a (?:toutes? )?(?:les?|la|des?|mon|ma|mes|ton|ta|tes) /g,'').match(/\b(?:a|en) ([a-z0-9 ]+)$/)?.[1];

      const distance = /teletravail|remote|distance/.test(q);
      const cible = q.match(/\b(?:chez|studio|entreprise) ([a-z0-9 ]+)/)?.[1];
      const exacte = cible && actives.some(o => normalise(o.entreprise) === cible);
      const ankama = !similaires && /\bankama\b/.test(q);
      const tri = (o: Offre) =>
        normalise(o.titre + ' ' + o.entreprise)
          .split(' ')
          .filter((m) => mots.includes(m)).length;
      liste = actives
        .filter(
          (o) =>
            (!conseils || disponible(o,statuts)) &&
            (!spec || correspond(o, spec)) &&
            (!distance || o.teletravail === 'total' || (o.teletravail==='hybride'&&!/100|total|integral/.test(q))) &&
            (villes.size
              ? villes.has(o.id)
              : !inconnu ||
                /^(2d|cut|layout|animation|posing|video|mapping|teletravail|europe|distance|jour|voir|me |pourvoir)/.test(
                  inconnu,
                )) &&
            (similaires
              ? reconnaitreStudioParEntreprise(o.entreprise)?.id !== 'ankama'
                && !/^(?:|inconnu|non precise|employeur non precise|confidentiel)$/.test(normalise(o.entreprise))
                && (correspond(o,'cut_out_2d') || correspond(o,'layout_posing'))
              : ankama
              ? reconnaitreStudioParEntreprise(o.entreprise)?.id === 'ankama'
              : exacte ? normalise(o.entreprise) === cible
              : studios.size ? studios.has(o.entreprise)
                : !cible || (' ' + normalise(o.entreprise) + ' ').includes(' ' + cible + ' ')),
        )
        .sort((a, b) =>
          conseils
            ? b.analyse.score - a.analyse.score || dateOffre(b).localeCompare(dateOffre(a))
            : /recent|derniere/.test(q)
            ? (b.datePublication || '').localeCompare(a.datePublication || '')
            : tri(b) - tri(a) || b.analyse.score - a.analyse.score,
        );
      if(similaires) {
        const vus=new Set<string>();
        liste=liste.filter(o=>{
          const cle=reconnaitreStudioParEntreprise(o.entreprise)?.id ?? normalise(o.entreprise);
          if(vus.has(cle)) return false;
          vus.add(cle);
          return true;
        });
      }
    }
    if (!liste.length && !similaires && /\bankama\b/.test(q))
      return {
        texte: 'Aucune fiche correspondante dans cette sélection pour Ankama ou MadLab. Je peux aussi te montrer les archives du château.',
        liens: [{ href: '#offres/historique', nom: 'Consulter les archives' }, lien],
      };
    if (!liste.length)
      return {
        texte:
          'Je ne trouve aucune fiche qui corresponde dans le catalogue actif. Je peux élargir à un autre studio ou métier.',
        liens: [lien],
      };
    const extrait = liste.slice(debut, debut + (conseils && dark ? 2 : 3));
    const premiere=extrait[0]!;
    if (conseils) {
      const seconde = extrait[1];
      const ecart = seconde && premiere.analyse.score - seconde.analyse.score;
      const lecture = dark
        ? !seconde
          ? 'Une seule piste ici. Voilà ce que je vérifierais avant de répondre.'
          : ecart === 0
            ? 'Égalité au score. Je regarderais les conditions de travail pour les départager.'
            : 'La première a ' + ecart + (ecart === 1 ? ' point' : ' points') + ' d’avance. Je regarderais aussi ces détails.'
        : 'J’ai classé ces pistes selon ton profil. À score égal, la plus récente passe devant.';
      return {
        texte: (similaires ? 'Animation 2D et layout, une offre par autre entreprise. ' : '') + lecture + (debut + extrait.length < liste.length ? ' Écris « la suite » pour continuer.' : ''),
        liens: [...extrait.map(o => conseil(o,dark)), lien],
      };
    }
    if(/combien|acces|dispo|vigie/.test(q))return {
      texte:(dark?'J’ai vérifié la Vigie. ':'Je vois la Vigie. ')+liste.length+
        (liste.length>1?' fiches':' fiche')+(liste.length===actives.length?' chargées sur cet appareil':' dans cette sélection sur '+actives.length)+
        '. En tête, '+premiere.titre+' · '+premiere.analyse.score+' %. Ouvre la fiche pour vérifier sa source.',
      liens:[...extrait.map(fiche),lien],
    };
    return {
      texte:
        (/\bankama\b/.test(q) ? 'Ankama et MadLab · ' : dark ? 'J’ai ouvert la Vigie. ' : 'Voici ce que j’ai trouvé. ') +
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
