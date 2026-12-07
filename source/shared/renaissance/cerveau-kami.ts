/**
 * Cerveau Kami & Dark Kami — Intelligence conversationnelle locale sans répétition (Acte IV · Neon).
 *
 * Remplace les réponses figées (« Je n’ai pas compris… » / « même pavé ») dans :
 * - Planète Kami (`PlaneteKami.tsx`),
 * - Dark Kami (`DarkKamiScene.tsx`),
 * - Demander à Kami (`RechercheKamiBarre.tsx`),
 * - Super Kami (`Assistante.tsx`, en repli quand le serveur Claude n’est pas branché).
 *
 * Principes :
 * 1. Zéro pavé répétitif : l’historique récent des réponses est vérifié pour ne jamais répéter deux fois la même phrase.
 * 2. Données réelles uniquement : salaires publiés (`salaires.ts`), studios sourcés (`studio-sources.ts`),
 *    scores Pose Clé du catalogue en direct, et CV réel de Joanna (`profil-joanna.ts`). Zéro offre inventée.
 * 3. Règle d’or de Dark Kami (`DARK_KAMI_BIBLE.md`) : râler → agir réellement → aider correctement → nier qu’il aime aider,
 *    tout en basculant en voix calme et empathique en cas de refus ou de découragement.
 */

import {
  chercher,
  comprendre,
  lexiqueOffres,
  reponse as reponsePlaneteBase,
  resume,
  typo,
  type Demande,
  type Recherche,
} from '../dialogue-planete';
import { estOffreEnFrance } from '../offres';
import { profil } from '../profil-joanna';
import { comparerSalaires, formaterSalaire, mediane, milieuAnnuel, salaireDeOffre } from '../salaires';
import type { OffreAnalysee } from '../types';
import { normaliserNomStudio, STUDIOS_SOURCES } from './studio-sources';

export type PersonaKami = 'kami' | 'dark';

export type HumeurCerveau =
  | 'repos'
  | 'contente'
  | 'jauge'
  | 'pense'
  | 'desolee'
  | 'rose'
  | 'porte'
  | 'vexe'
  | 'clin'
  | 'dort'
  | 'teleporte'
  | 'valise'
  | 'douce';

export interface ContexteCerveau {
  offres: readonly OffreAnalysee[];
  persona: PersonaKami;
  tour?: number;
  historiqueReponses?: readonly string[];
  demandePrecedente?: Demande | null;
  lexique?: ReadonlySet<string>;
}

export interface DiagnosticCvDarkKami {
  critique: string;
  proposition: string;
  conseils: string[];
}

export interface ReponseCerveau {
  texte: string;
  texteOral: string;
  humeur: HumeurCerveau;
  persona: PersonaKami;
  offresIds: string[];
  exact: boolean;
  demande: Demande | null;
  recherche: Recherche | null;
  /** Caméo spontané rare de l’autre planète (uniquement sur moment atypique/drôle). */
  cameo?: { de: PersonaKami; texte: string };
  /** Action éventuelle suggérée à l’interface (ex. ouvrir Dark Kami, ouvrir Prisme). */
  action?: 'invoquer-dark' | 'retour-kami' | 'ouvrir-prisme' | 'ouvrir-salaires';
  /** Diagnostic chirurgical si une phrase CV/lettre a été soumise. */
  coachCv?: DiagnosticCvDarkKami;
}

const propreNom = (t: string) => t.replace(/^\[EXEMPLE\]\s*/i, '').replace(/\s*\(fictif\)/gi, '').trim();

function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Choisit une variante non présente dans les dernières réponses pour éliminer tout effet « même pavé ». */
function choisirVariante(
  variantes: readonly string[],
  tour: number,
  historique: readonly string[] = [],
  sel = 0,
): string {
  if (!variantes.length) return '';
  const recents = new Set(historique.slice(-6).map(x => norm(x).slice(0, 64)));
  const start = Math.abs(tour + sel) % variantes.length;
  for (let i = 0; i < variantes.length; i++) {
    const candidate = variantes[(start + i) % variantes.length]!;
    if (!recents.has(norm(candidate).slice(0, 64))) {
      return candidate;
    }
  }
  return variantes[start]!;
}

function resumeCourtOffre(o: OffreAnalysee): string {
  const studio = propreNom(o.entreprise);
  const lieu = [o.lieu.ville, o.lieu.pays].filter(Boolean).join(', ');
  return `${studio} (« ${propreNom(o.titre)} »${lieu ? `, ${lieu}` : ''}, ${o.analyse.score} %)`;
}

function trierMeilleures(offres: readonly OffreAnalysee[]): OffreAnalysee[] {
  return offres
    .filter(o => o.origine !== 'exemple')
    .slice()
    .sort((a, b) => b.analyse.score - a.analyse.score || b.dateCollecte.localeCompare(a.dateCollecte));
}

function construireRechercheSynth(
  texte: string,
  offresTrouvees: OffreAnalysee[],
  total: number,
  exact = true,
): Recherche {
  const resultats = offresTrouvees.map(offre => ({ offre, part: 1, trouves: [], manques: [] }));
  return {
    demande: { texte, criteres: [], tout: false },
    complets: exact ? resultats : [],
    proches: exact ? [] : resultats,
    inconnus: [],
    pistes: [],
    total,
  };
}

/**
 * Crayon Impitoyable de Dark Kami (issu du canon Black Flag PR #100) :
 * détecte clichés, tournures passives et phrases trop longues dans un extrait de CV ou lettre,
 * puis livre une réécriture studio concrète ancrée sur le profil réel de Joanna.
 */
export function analyserPhraseCvDarkKami(phraseBrute: string): DiagnosticCvDarkKami {
  const p = phraseBrute.trim();
  const n = norm(p);
  const conseils: string[] = [];

  const aCliche = /\b(motivee?|dynamique|passionnee?|serieuse?|polyvalente?|rigoureuse?|autonome)\b/.test(n);
  const aPassif = /\b(je suis a la recherche|je me permets|je vous ecris|je souhaiterais|dans l'attente|veuillez agreer)\b/.test(n);
  const aTropLong = p.length > 170;
  const aVerbeFort = /\b(anime|pose|realise|livre|rig|decoupe|compose|concois|cadre|synchronise)\b/.test(n);
  const aPreuve = /\b(wakfu|tyler cross|bestiale|ewilan|harmony|tvpaint|mapping|layout|cut-?out|24\s*ips)\b/.test(n);

  if (aCliche) {
    conseils.push('Remplace les adjectifs génériques (« motivée », « passionnée ») par une production réelle (Wakfu, Tyler Cross, Bestiale) ou un logiciel (Harmony, TVPaint).');
  }
  if (aPassif) {
    conseils.push('Supprime la formule d’attente (« je me permets », « je suis à la recherche ») : attaque par ton métier et ce que tu livres au studio dès la première ligne.');
  }
  if (aTropLong) {
    conseils.push('Coupe en deux phrases nettes de moins de 20 mots : un directeur d’animation lit une lettre en 12 secondes entre deux retakes.');
  }
  if (!aPreuve) {
    conseils.push('Ancre la phrase sur une preuve vérifiable de ton CV : animation cut-out 2D sous Toon Boom Harmony, layout posing ou vidéo mapping.');
  }
  if (!aVerbeFort) {
    conseils.push('Utilise un verbe d’action d’atelier (« j’anime », « je pose », « je construis », « je tiens la cadence »).');
  }

  let critique: string;
  if (aCliche && aPassif) {
    critique = 'Aïe. « Je me permets » + « motivée et passionnée » : le recruteur a déjà fermé l’onglet. Tu vaux beaucoup mieux qu’un copier-coller générique.';
  } else if (aCliche) {
    critique = 'Trop d’adjectifs creux que tout le monde écrit. Montre ce que tu sais tenir en production au lieu de te décrire.';
  } else if (aPassif) {
    critique = 'Tournure trop timide. Tu as animé sur Wakfu et Bestiale : ne demande pas la permission d’exister dans ta propre lettre.';
  } else if (aTropLong) {
    critique = 'Phrase trop longue : on perd le rythme avant le point final. En animation comme à l’écrit, la clarté de la silhouette gagne toujours.';
  } else if (!aPreuve) {
    critique = 'La structure tient, mais il manque une preuve concrète de ton parcours (logiciel ou série) pour accrocher l’œil d’un superviseur.';
  } else {
    critique = 'Honnêtement ? C’est déjà solide. Je serre juste deux vis pour que le rythme claque dès les cinq premiers mots.';
  }

  let proposition: string;
  if (/\b(mapping|projection|scene|madmapper|live)\b/.test(n)) {
    proposition = 'Animatrice 2D et technicienne vidéo mapping (Tiny Cabaret, Krokis), je conçois des boucles 2D rythmées et lisibles prêtes pour la projection scénique.';
  } else if (/\b(layout|posing|storyboard|cadre|camera)\b/.test(n)) {
    proposition = 'Animatrice 2D et layout poser (Bestiale, Tyler Cross), je construis des poses clés lisibles, un cadrage net et des intentions d’acting immédiatement exploitables en équipe.';
  } else {
    proposition = 'Animatrice cut-out 2D sur Toon Boom Harmony (Wakfu, La Quête d’Ewilan), je produis un acting propre, des silhouettes nettes et une cadence fiable en série.';
  }

  return {
    critique: typo(critique),
    proposition: typo(proposition),
    conseils: conseils.slice(0, 3).map(typo),
  };
}

/** Recherche floue sur le texte réel des offres quand aucun critère structuré n'a été capté. */
function rechercheTexteLibre(offres: readonly OffreAnalysee[], question: string): OffreAnalysee[] {
  const stop = new Set([
    'les', 'des', 'une', 'pour', 'avec', 'dans', 'sur', 'par', 'que', 'qui', 'quoi', 'est', 'sont',
    'moi', 'toi', 'mon', 'ton', 'mes', 'tes', 'pas', 'plus', 'tres', 'tout', 'tous', 'toutes',
    'kami', 'dark', 'offre', 'offres', 'annonce', 'annonces', 'poste', 'postes', 'studio', 'studios',
    'peux', 'veux', 'fais', 'dis', 'montre', 'donne', 'aide', 'comment', 'pourquoi', 'quand', 'quel', 'quelle', 'quels', 'quelles',
  ]);
  const mots = norm(question)
    .split(/[^a-z0-9]+/)
    .filter(m => m.length >= 3 && !stop.has(m));
  if (!mots.length) return [];

  const matches: Array<{ o: OffreAnalysee; hits: number }> = [];
  for (const o of offres) {
    const meule = norm(`${o.titre} ${o.entreprise} ${o.lieu.ville ?? ''} ${o.lieu.pays ?? ''} ${o.description}`);
    let hits = 0;
    for (const m of mots) {
      if (meule.includes(m)) hits++;
    }
    if (hits > 0) matches.push({ o, hits });
  }
  return matches
    .sort((a, b) => b.hits - a.hits || b.o.analyse.score - a.o.analyse.score)
    .slice(0, 12)
    .map(m => m.o);
}

/**
 * Point d'entrée unique de l'intelligence conversationnelle locale (Planète Kami & Dark Kami).
 * Garantit une réponse courte, utile, contextualisée aux offres réelles et jamais répétitive.
 */
export function repondreCerveauKami(questionBrute: string, ctx: ContexteCerveau): ReponseCerveau {
  const question = questionBrute.trim();
  const n = norm(question);
  const { offres, persona, tour = 0, historiqueReponses = [], demandePrecedente = null } = ctx;
  const estDark = persona === 'dark';
  const total = offres.length;
  const meilleures = trierMeilleures(offres);
  const top1 = meilleures[0] ?? null;
  const top2 = meilleures[1] ?? null;
  const nbFrance = offres.filter(estOffreEnFrance).length;
  const nbPoses = offres.filter(o => o.analyse.poseCle).length;

  const emballer = (
    texte: string,
    humeur: HumeurCerveau,
    opts: Partial<Omit<ReponseCerveau, 'texte' | 'texteOral' | 'humeur' | 'persona'>> & { texteOral?: string } = {},
  ): ReponseCerveau => {
    const propre = typo(texte);
    return {
      texte: propre,
      texteOral: typo(opts.texteOral ?? propre),
      humeur,
      persona,
      offresIds: opts.offresIds ?? [],
      exact: opts.exact ?? true,
      demande: opts.demande ?? null,
      recherche: opts.recherche ?? null,
      ...(opts.cameo ? { cameo: { de: opts.cameo.de, texte: typo(opts.cameo.texte) } } : {}),
      ...(opts.action ? { action: opts.action } : {}),
      ...(opts.coachCv ? { coachCv: opts.coachCv } : {}),
    };
  };

  // ── 1. Empathie prioritaire (refus, fatigue, doute sur la vitesse) ────────────────────────
  if (/\b(refus|refusee?|rejet|marre|fatiguee?|epuisee?|decouragee?|triste|nulle|trop lente|j'y arrive pas|stress|angoiss)\b/.test(n)) {
    const topStr = top1 ? ` On peut regarder ${resumeCourtOffre(top1)} à tête reposée quand tu voudras.` : '';
    const rep = estDark
      ? choisirVariante([
          `Recevoir un refus ou sentir la pression, ça use — même moi je ne fais pas de blague là-dessus. Tu as tenu Wakfu, Bestiale et Tyler Cross : la technique est là.${topStr}`,
          `Pose le crayon deux minutes. Un refus dit souvent « timing de prod », pas « manque de talent ». Quand tu es prête, on affine une phrase de ton CV ou on vise une seule piste propre.`,
          `Si c’est le rythme qui t’inquiète, rappelle-toi qu’on va plus vite en posant des clés propres qu’en dessinant dans la panique. On avance à ton rythme, une fiche à la fois.`,
        ], tour, historiqueReponses, 11)
      : choisirVariante([
          `Un coup dur ou un refus, ça pèse vraiment. Prends le temps de souffler : ton parcours (Wakfu, Bestiale, vidéo mapping) reste solide.${topStr}`,
          `Tu n’as rien à prouver dans l’urgence aujourd’hui. On peut simplement mettre une offre en « Revoir si… » ou faire un tout petit réglage sur ton CV ensemble.`,
          `C’est normal d’avoir des journées plus lourdes. Je garde tes ${nbPoses} poses clés au chaud ; on reprend quand tu veux, sans pression.`,
        ], tour, historiqueReponses, 12);
    return emballer(rep, 'douce', { offresIds: top1 ? [top1.id] : [] });
  }

  // ── 2. Déclencheurs canoniques Dark Kami (Porte Interdite, Rose Intégral, Jalousie, Chakra, Sommeil) ──
  if (estDark && /\b(porte|ouvre|derriere|secret|cache|royaume|interdite|cle|verrou)\b/.test(n)) {
    const rep = choisirVariante([
      'Non. Ma porte reste fermée. Même contre deux semaines de tranquillité. Non.',
      'Tu insistes vraiment ? Derrière cette porte, c’est mon atelier privé. Regarde plutôt tes offres avant que je ne verrouille à double tour.',
      '… T’as presque failli m’avoir. Non. La Porte Interdite ne s’ouvre pas sur commande. En revanche, j’ai isolé tes meilleures pistes en bas.',
      'Encore la porte ? Un jour peut-être. Aujourd’hui, je t’aide sur les offres et c’est déjà très généreux de ma part.',
    ], tour, historiqueReponses, 21);
    return emballer(rep, 'porte', { offresIds: meilleures.slice(0, 3).map(o => o.id) });
  }

  if (estDark && /\b(mignon|adorable|beau|bg|classe|je t'aime|t'aime|gentil|sympa|trop fort|meilleur|bravo|j'adore|styl[eé]|bg|bg)\b/.test(n)) {
    const rep = choisirVariante([
      'C’EST LA TEMPÉRATURE DE MON ATMOSPHÈRE ! Arrête de dire n’importe quoi et regarde tes offres !',
      '… Continue. Non, enfin, arrête tout de suite ! Je ne rougis PAS, c’est un pic thermique solaire !',
      'Tch. N’imagine surtout pas que ça me fait plaisir. (… Bon, tiens, je t’ai remonté les meilleures annonces du jour.)',
    ], tour, historiqueReponses, 23);
    return emballer(rep, 'rose', {
      offresIds: meilleures.slice(0, 3).map(o => o.id),
      cameo: tour % 2 === 0
        ? { de: 'kami', texte: 'OOOOH ! Tu es tout rose ! On est jumeaux maintenant ! ✨' }
        : undefined,
    });
  }

  if (estDark && /\b(prefere l'autre|autre kami|planete kami|elle est mieux|mieux que toi|jaloux)\b/.test(n)) {
    const rep = choisirVariante([
      `Gnugnugnu, « je préfère l’autre Kamiiii » ! Moi, jaloux d’une fraise avec des yeux ?! Tiens, elle ne t’aurait même pas trié ${top1 ? resumeCourtOffre(top1) : 'tes vraies priorités'} aussi vite.`,
      'Très bien, va écouter ses « hihi ça chatouille ». Moi je reste ici à faire le vrai travail d’analyse. (Et non, je ne suis pas vexé.)',
      'Elle distribue des cœurs, moi je lis les contrats et les salaires. Mais vas-y, clique sur « Planète Kami » si tu veux un arc-en-ciel.',
    ], tour, historiqueReponses, 29);
    return emballer(rep, 'vexe', { offresIds: top1 ? [top1.id] : [], action: 'retour-kami' });
  }

  if (estDark && /\b(teleporte|chakra|invoque|viens ici|deplace)\b/.test(n)) {
    const rep = choisirVariante([
      'Aïe… tu sais combien de chakra ça me coûte une téléportation instantanée ?! J’ai une migraine cosmique. Bon, je suis là. Tu cherches quoi ?',
      'Stop les invocations à la chaîne, mon crâne va exploser. Bref — j’ai scanné les annonces pendant le saut : tu veux les meilleures correspondances ou les salaires ?',
      'Téléportation réussie, réserve de chakra en baisse. Ça a intérêt à valoir le coup : balance ton studio ou ton poste.',
    ], tour, historiqueReponses, 31);
    return emballer(rep, 'teleporte');
  }

  if (estDark && /\b(dors|dort|reveille|ecoutes|baille|sieste|flemme)\b/.test(n)) {
    const rep = choisirVariante([
      `Purée j’ai presque oublié de t’écouter… C’EST ÇA QUE TU VEUX ?! ${top1 ? `En tête de pile : ${resumeCourtOffre(top1)}.` : 'J’ai tout gardé à l’œil.'} Hmmm… t’as de la chance, je travaille vite.`,
      'Un œil fermé, c’est de l’économie d’énergie — pas du sommeil. Demande-moi un studio, un salaire ou une phrase de CV et tu vas voir.',
    ], tour, historiqueReponses, 37);
    return emballer(rep, 'clin', { offresIds: meilleures.slice(0, 3).map(o => o.id) });
  }

  // Demande d'invoquer Dark Kami depuis Planète Kami
  if (!estDark && /\b(dark kami|doppelganger|alter ego|invoque.*dark|appelle.*dark)\b/.test(n)) {
    const rep = choisirVariante([
      'Oh ! Tu veux voir Dark Kami ? Il fait toujours semblant de râler, mais il est super fort pour relire les CV et trier les offres. Clique pour l’invoquer !',
      'Chut, s’il entend son nom il va encore arriver en me poussant hors du cadre ! Tu peux basculer dans sa dimension Éclipse juste en un clic.',
    ], tour, historiqueReponses, 41);
    return emballer(rep, 'contente', {
      action: 'invoquer-dark',
      cameo: { de: 'dark', texte: 'J’ai entendu mon nom. Pousse-toi, la fraise.' },
    });
  }

  // ── 3. Coach CV / Lettre / Entretien / Crayon Impitoyable ─────────────────────────────────
  const guillemets = question.match(/[«"]([^»"]{12,260})[»"]/);
  if (guillemets || /\b(corrige|relis|ameliore|critique|reecris)\b.*\b(phrase|cv|lettre|texte|mail|pitch)\b/.test(n)) {
    const extrait = guillemets?.[1] ?? question.replace(/^(corrige|relis|ameliore|critique|reecris)\s*(ma phrase|mon cv|ma lettre|ce texte)?\s*:?\s*/i, '');
    const diag = analyserPhraseCvDarkKami(extrait || question);
    const intro = estDark
      ? `${diag.critique} Proposition plus nette : « ${diag.proposition} »`
      : `Bonne base ! Voici une version plus directe pour un studio : « ${diag.proposition} » — ${diag.conseils[0] ?? 'garde une phrase courte et concrète.'}`;
    return emballer(intro, estDark ? 'jauge' : 'contente', { coachCv: diag });
  }

  if (/\b(cv|lettre|motivation|entretien|recruteur|portfolio|demoreel|demo reel|bande demo|pitch|postuler|candidature)\b/.test(n) && !/\b(paris|lille|lyon|nantes|angouleme|bordeaux|suisse|belgique|canada|teletravail|cdi|cdd|intermittence)\b/.test(n)) {
    const prod = profil.specialites.cut_out_2d.productions.map(p => p.titre).slice(0, 3).join(', ');
    const rep = estDark
      ? choisirVariante([
          `En entretien ou sur lettre, coupe court aux adjectifs vides : ouvre sur tes vraies prods (${prod}), Harmony/TVPaint et ta tenue de cadence. Colle une phrase entre guillemets si tu veux mon Crayon impitoyable.`,
          `Une démo de 45 à 60 secondes maximum, tes plans les plus lisibles dès les 5 premières secondes. Un superviseur décide avant la moitié : montre l’acting avant les cycles simples.`,
          `Sur chaque candidature, vérifie les 3 logiciels cités dans l’annonce et nomme-les tels quels. Le Calque Lumineux du Prisme Neon coche justement chaque exigence en direct pendant que tu écris.`,
        ], tour, historiqueReponses, 43)
      : choisirVariante([
          `Pour ta candidature, mets tout de suite en avant ${prod}, Toon Boom Harmony et tes compétences en layout/mapping. Tu peux aussi utiliser le Calque Lumineux du Prisme Neon pour vérifier chaque point de l’annonce !`,
          `Côté bande démo, garde tes plans les plus expressifs dans les 10 premières secondes et ajoute un carton propre (rôle exact + logiciel sur chaque plan).`,
          `Avant d’envoyer une lettre, colle-moi une phrase entre guillemets ou ouvre l’onglet Crayon de Dark Kami : on la rendra super nette ensemble.`,
        ], tour, historiqueReponses, 47);
    return emballer(rep, estDark ? 'jauge' : 'contente', { action: 'ouvrir-prisme' });
  }

  // ── 4. Rythme Studio / Vitesse / Timing 24 ips / Harmony (Carnet point 3) ────────────────
  if (/\b(vitesse|vite|lenteur|rythme|timing|spacing|cadence|24\s*ips|12\s*ips|raccourci|raccourcis|toon boom|workflow|poser|pose cle|smear|pelure)\b/.test(n) && !/\b(offre|annonce|paris|lille|cdi|cdd|france|studio)\b/.test(n)) {
    const rep = estDark
      ? choisirVariante([
          'Pour accélérer sur Harmony : pose d’abord TOUTES tes clés en stepped (sur 2s ou 4s) avant de toucher un seul intervalle. Tant que la silhouette raconte le plan, ne nettoie rien.',
          'Gagne 30 % de temps en prod : utilise la librairie de substitutions (mains/bouches) au lieu de redessiner, et verrouille tes arcs sur 3 points (départ, breakdown, arrivée).',
          'Ouvre le Chrono 24 ips du Prisme Neon juste en dessous : compare un amorti sur 2s et un snappy sakuga en temps réel pour calibrer ton nombre d’images avant même d’ouvrir Harmony.',
        ], tour, historiqueReponses, 53)
      : choisirVariante([
          'Astuce cadence Harmony : bloque tes poses clés + breakdowns en mode stepped avant d’interpoler. Tu valides le rythme en 5 minutes et tu évites de refaire des intervalles inutiles !',
          'Pour gagner en vitesse sans perdre en acting, garde des favoris de mains/visages dans ta Drawing Substitution et teste ton espacement sur le Chrono 24 ips du Prisme Neon.',
          'Pense en « en deux » (12 ips) pour les mouvements posés et passe « en un » (24 ips) uniquement sur les impacts rapides ou les smears : c’est plus propre et deux fois plus rapide !',
        ], tour, historiqueReponses, 59);
    return emballer(rep, 'contente', { action: 'ouvrir-prisme' });
  }

  // ── 5. Salaires publiés en direct ─────────────────────────────────────────────────────────
  if (/\b(salaire|salaires|paie|paye|remuneration|combien|argent|euro|euros|tarif|tjm|brut|net)\b/.test(n)) {
    const chiffrees = offres
      .filter(o => o.origine !== 'exemple')
      .flatMap(o => {
        const s = salaireDeOffre(o);
        return s ? [{ o, s }] : [];
      })
      .sort((a, b) => comparerSalaires(a.s, b.s));

    if (!chiffrees.length) {
      const rep = estDark
        ? 'Aucun salaire chiffré publié dans la collecte actuelle — les studios restent discrets. Je te laisse l’onglet Salaires pour comparer dès qu’une fiche en affiche un.'
        : 'Aucune annonce ne publie de montant chiffré dans ce lot pour le moment. Tu peux garder un œil sur l’onglet Salaires.';
      return emballer(rep, 'jauge', { action: 'ouvrir-salaires' });
    }
    const top = chiffrees[0]!;
    const second = chiffrees[1];
    const med = mediane(chiffrees.map(x => milieuAnnuel(x.s)));
    const medStr = med ? ` Médiane annuelle estimée : ${Math.round(med).toLocaleString('fr-FR')} €.` : '';
    const ids = chiffrees.slice(0, 10).map(x => x.o.id);
    const rech = construireRechercheSynth(question, chiffrees.slice(0, 12).map(x => x.o), total, true);
    const rep = estDark
      ? choisirVariante([
          `Des chiffres, enfin du concret : ${chiffrees.length} offres publient un salaire. En tête : ${propreNom(top.o.entreprise)} à ${formaterSalaire(top.s)}${second ? `, suivi de ${propreNom(second.o.entreprise)} (${formaterSalaire(second.s)})` : ''}.${medStr}`,
          `${chiffrees.length} annonces affichent leur rémunération sans tourner autour du pot. Plafond actuel : ${formaterSalaire(top.s)} chez ${propreNom(top.o.entreprise)} (« ${propreNom(top.o.titre)} »).${medStr}`,
        ], tour, historiqueReponses, 61)
      : choisirVariante([
          `J’ai ${chiffrees.length} offres avec salaire publié ! La plus élevée est chez ${propreNom(top.o.entreprise)} à ${formaterSalaire(top.s)}.${medStr}`,
          `Voici les ${chiffrees.length} annonces qui annoncent la couleur : ${propreNom(top.o.entreprise)} monte à ${formaterSalaire(top.s)}${second ? ` et ${propreNom(second.o.entreprise)} à ${formaterSalaire(second.s)}` : ''}.${medStr}`,
        ], tour, historiqueReponses, 67);
    return emballer(rep, 'contente', { offresIds: ids, recherche: rech, action: 'ouvrir-salaires' });
  }

  // ── 6. Analyse d'un studio sourcé (Ankama, Fortiche, Xilam, Sun Creature, etc.) ──────────
  const studioSource = STUDIOS_SOURCES.find(s =>
    s.aliasEntreprise.some(alias => {
      const a = normaliserNomStudio(alias);
      return a.length >= 4 && n.includes(a);
    }),
  );
  if (studioSource && !/\b(sans|pas de)\b/.test(n)) {
    const offresStudio = offres.filter(o =>
      studioSource.aliasEntreprise.some(a => normaliserNomStudio(o.entreprise).includes(normaliserNomStudio(a))),
    );
    const nb = offresStudio.length;
    const rech = nb > 0 ? construireRechercheSynth(question, offresStudio, total, true) : null;
    const extrait = studioSource.recrutement.texte;
    const rep = estDark
      ? `${studioSource.nomCanonique} : ${nb ? `${nb} offre${nb > 1 ? 's' : ''} ouverte${nb > 1 ? 's' : ''} en base` : 'aucune offre ouverte dans la collecte du jour'}. Point clé recrutement : ${extrait}`
      : `${studioSource.nomCanonique} — ${nb ? `j’ai ${nb} annonce${nb > 1 ? 's' : ''} en ce moment !` : 'pas d’annonce ouverte aujourd’hui, mais garde-les en radar.'} ${extrait}`;
    return emballer(rep, nb ? 'contente' : 'jauge', {
      offresIds: offresStudio.map(o => o.id),
      recherche: rech,
      exact: nb > 0,
    });
  }

  // ── 7. Stratégie / Meilleures offres / Priorités / Nouvelles ──────────────────────────────
  if (/\b(meilleur\w*|priorit\w*|recommand\w*|conseil\w*|top\s*3|top\s*5|correspond\w*|ou postuler|par quoi commencer|quoi de neuf|nouveaut|bilan|resume)\b/.test(n)) {
    if (!top1) {
      return emballer('Aucune annonce active n’est chargée pour l’instant. Lance une actualisation de la veille pour scanner les studios.', 'desolee');
    }
    const topListe = meilleures.slice(0, 6);
    const rech = construireRechercheSynth(question, topListe, total, true);
    const secondTxt = top2 ? ` Puis ${resumeCourtOffre(top2)}.` : '';
    const rep = estDark
      ? choisirVariante([
          `Si tu veux mon avis tranché : commence par ${resumeCourtOffre(top1)}.${secondTxt} (${nbPoses} poses clés sur ${total} offres, dont ${nbFrance} en France.)`,
          `Arrête de scroller au hasard. Priorité n° 1 : ${resumeCourtOffre(top1)}.${secondTxt} Ouvre la fiche, vérifie les manques et attaque.`,
          `Sur ${total} annonces, ${nbPoses} dépassent ton seuil Pose Clé. La plus solide en ce moment : ${resumeCourtOffre(top1)}.`,
        ], tour, historiqueReponses, 71)
      : choisirVariante([
          `Tes meilleures pistes du jour : en tête ${resumeCourtOffre(top1)} !${secondTxt} Tu as ${nbPoses} poses clés et ${nbFrance} offres en France.`,
          `Si on commence par ce qui te colle le mieux : ${resumeCourtOffre(top1)}.${secondTxt} Je t’ai mis le top ${topListe.length} devant !`,
          `Aujourd’hui le catalogue compte ${total} annonces, dont ${nbPoses} belles correspondances. Regarde d’abord ${resumeCourtOffre(top1)}.`,
        ], tour, historiqueReponses, 73);
    return emballer(rep, 'contente', { offresIds: topListe.map(o => o.id), recherche: rech });
  }

  // ── 8. Dimensions / Site / Fluidité Redmi / Prisme Neon ───────────────────────────────────
  if (/\b(dimension|dimensions|glace|sakura|nexus|bureau|etoiles|prisme|signature|neon|redmi|fluide|rame|lag|chateau)\b/.test(n) && !/\b(offre|annonce|paris|lyon|lille|harmony|storyboard)\b/.test(n)) {
    const rep = estDark
      ? choisirVariante([
          'Tu as 6 dimensions en haut : Étoiles, Nexus, Glace, Sakura, mon royaume Dark Kami et Bureau (calme total). Sur mobile/Redmi, le mode fluide coupe les flous GPU lourds pour garder la vitesse.',
          'Le Prisme Neon rassemble un Chrono 24 ips pour la cadence Harmony, le Calque Lumineux pour rédiger sans rien oublier, et un Radar live des offres. Pratique — même si je ne l’avouerai pas deux fois.',
        ], tour, historiqueReponses, 79)
      : choisirVariante([
          'En haut tu peux sauter en 1 clic entre les 6 dimensions : Étoiles filantes, Nexus, Glace, Sakura, Dark Kami (Éclipse) et Bureau ! Sur Redmi Note 11, le mode fluide allège le GPU sans sacrifier la netteté.',
          'Juste sous le bandeau, le Prisme Neon t’ouvre le Chrono 24 ips, le Calque Lumineux de candidature et le Radar des offres en temps réel !',
        ], tour, historiqueReponses, 83);
    return emballer(rep, 'contente', { action: 'ouvrir-prisme' });
  }

  // ── 9. Moteur structuré de recherche d'offres (`dialogue-planete.ts`) ─────────────────────
  const lex = ctx.lexique ?? lexiqueOffres(offres);
  const d = comprendre(question, demandePrecedente, lex);

  if (d.tout || d.criteres.length > 0) {
    const r = chercher([...offres], d);
    const trouve = r.complets.length + r.proches.length > 0;
    const base = reponsePlaneteBase(r, false);
    const oralBase = reponsePlaneteBase(r, true);
    const ids = [...r.complets, ...r.proches].map(x => x.offre.id);
    const premier = (r.complets[0] ?? r.proches[0])?.offre;

    if (!estDark) {
      // Enrichissement subtil de Planète Kami (jamais un pavé, 1 détail concret utile)
      const detailPlus = premier && r.complets.length > 0 && !d.tout
        ? ` En tête : ${resumeCourtOffre(premier)}.`
        : '';
      return emballer(`${base}${detailPlus}`, d.tout || trouve ? 'contente' : 'desolee', {
        texteOral: oralBase,
        offresIds: ids,
        exact: r.complets.length > 0,
        demande: d.tout ? null : d,
        recherche: d.tout ? null : r,
      });
    }

    // Voix Dark Kami : râler brièvement → livrer le résultat réel → nier
    if (d.tout) {
      const rep = choisirVariante([
        `Tiens, les ${total} annonces d’un coup. Bonne lecture — et ne me remercie pas.`,
        `Tout le catalogue (${total} fiches) remis à plat. À toi de jouer.`,
      ], tour, historiqueReponses, 89);
      return emballer(rep, 'jauge', { offresIds: ids, exact: true, demande: null, recherche: null });
    }
    const q = resume(d);
    if (r.complets.length > 0 && premier) {
      const rep = choisirVariante([
        `Bon… j’ai trié « ${q} » : ${r.complets.length} annonce${r.complets.length > 1 ? 's' : ''}. La plus sérieuse : ${resumeCourtOffre(premier)}. Ne prends pas l’habitude.`,
        `Fait. ${r.complets.length} piste${r.complets.length > 1 ? 's' : ''} exacte${r.complets.length > 1 ? 's' : ''} pour « ${q} », dont ${resumeCourtOffre(premier)}. C’était trop facile.`,
        `Voilà ${r.complets.length} résultat${r.complets.length > 1 ? 's' : ''} pour « ${q} » (tête de liste : ${resumeCourtOffre(premier)}). De rien — même si je ne t’aide pas par gentillesse.`,
      ], tour, historiqueReponses, 97);
      return emballer(rep, 'clin', { offresIds: ids, exact: true, demande: d, recherche: r });
    }
    if (r.proches.length > 0 && premier) {
      const rep = choisirVariante([
        `On est en 2026, pas dans un conte de fées : rien ne coche tout pour « ${q} ». J’ai quand même repêché ${r.proches.length} piste${r.proches.length > 1 ? 's' : ''} approchante${r.proches.length > 1 ? 's' : ''}, à commencer par ${resumeCourtOffre(premier)}.`,
        `Zéro match parfait sur « ${q} », mais je ne te laisse pas les mains vides : ${r.proches.length} annonce${r.proches.length > 1 ? 's' : ''} proche${r.proches.length > 1 ? 's' : ''} (${resumeCourtOffre(premier)}).`,
      ], tour, historiqueReponses, 101);
      return emballer(rep, 'jauge', { offresIds: ids, exact: false, demande: d, recherche: r });
    }
    const rep = choisirVariante([
      `Rien dans les ${total} offres pour « ${q} ». Essaie un critère plus large (ex. « Harmony », « France » ou « layout ») — je surveille.`,
      `Zéro résultat sur « ${q} ». Coupe un filtre ou demande-moi « meilleures offres » pour repartir du concret.`,
    ], tour, historiqueReponses, 103);
    return emballer(rep, 'jauge', { offresIds: [], exact: false, demande: d, recherche: r });
  }

  // ── 10. Petites intentions sociales (variées, jamais robotiques) ──────────────────────────
  if (d.intention) {
    const poolsKami: Record<typeof d.intention, readonly string[]> = {
      salut: [
        `Salut Joanna ! J’ai ${total} offres vérifiées en orbite (${nbPoses} poses clés). Tu veux viser un studio, un salaire ou une ville ?`,
        `Coucou ! Prête pour une session studio ? Demande-moi par exemple « meilleures offres », « salaires » ou « layout en France ».`,
        `Hey ! ${nbFrance} annonces en France sont prêtes aujourd’hui. Par quoi on attaque ?`,
      ],
      forme: [
        `En pleine forme à 24 images par seconde ! Et toi, tu veux explorer les ${nbPoses} poses clés ou travailler une candidature ?`,
        `Je tourne super fluide aujourd’hui ! Dis-moi quel studio tu vises ou pose-moi une question sur ton CV.`,
      ],
      qui: [
        `Je suis Planète Kami : j’analyse les ${total} vraies offres du château, les salaires publiés, l’ADN des studios et je peux t’aider sur ta cadence Harmony.`,
        `Planète Kami au rapport ! Je trie les annonces sans rien inventer — et si tu veux un regard plus cassant sur ton CV, tu peux aussi invoquer Dark Kami.`,
      ],
      aide: [
        `Tu peux me demander un filtre (« cut-out à Paris », « sans 3D »), les « salaires », un studio (« Fortiche », « Ankama »), un « conseil Harmony » ou coller une phrase de CV entre guillemets !`,
        `Essaie par exemple : « mes 3 meilleures offres », « salaires publiés », « astuce rythme 24 ips » ou un nom de studio.`,
      ],
      merci: [
        'Avec plaisir ! Si tu veux affiner une piste ou relire une phrase de lettre, je suis là.',
        'De rien ! N’hésite pas si tu veux comparer deux studios ou passer au Calque Lumineux.',
        'Toujours là pour ton atelier ✨ On enchaîne sur une autre recherche ?',
      ],
      revoir: [
        'À très vite ! Je garde tes offres et tes questions « Revoir si… » bien au chaud.',
        'Bonne séance de dessin ! Reviens quand tu veux.',
      ],
    };
    const poolsDark: Record<typeof d.intention, readonly string[]> = {
      salut: [
        `Bon. Te voilà. J’ai ${total} offres sous les yeux et ${nbPoses} qui tiennent la route. Tu veux quoi ? Fais vite.`,
        `Bonsoir. On va enfin pouvoir travailler sérieusement. Donne-moi un studio, un poste ou une phrase de CV à décaper.`,
        `Salut. J’économise mon chakra aujourd’hui, alors va droit au but : offres, salaires ou relecture CV ?`,
      ],
      forme: [
        'Je serais encore mieux si on arrêtait de me poser des questions sur ma Porte Interdite. Bref : on regarde tes offres ?',
        'Opérationnel, lucide, et plus rapide que l’autre planète. Tu cherches quoi ?',
      ],
      qui: [
        `Dark Kami. L’alter ego lucide : j’analyse les ${total} annonces sans filtre rose, je lis les salaires et je passe ton CV au Crayon impitoyable.`,
        'Le seul ici qui ne distribue pas des paillettes à la place de vraies réponses. Teste-moi sur un studio ou une phrase de lettre.',
      ],
      aide: [
        'Demande-moi « meilleures offres », « salaires », un nom de studio (« Ankama », « Fortiche »), un « conseil rythme Harmony », ou colle une phrase de CV entre « guillemets ».',
        'Je sais filtrer les offres, comparer les salaires, critiquer une phrase de lettre et t’aider sur la cadence 24 ips. En revanche, n’essaie même pas d’ouvrir ma porte.',
      ],
      merci: [
        'Pff. Ne t’habitue pas, je fais juste le boulot correctement.',
        'Mouais. De rien. (… Et évite les compliments si tu ne veux pas de hausse thermique.)',
        'Si ça te sert vraiment, tant mieux. Suivant.',
      ],
      revoir: [
        'Enfin un peu de calme. Je garde les bonnes annonces de côté — pas par sympathie, par méthode.',
        'À plus tard. Et n’essaie pas de crocheter ma porte en partant.',
      ],
    };
    const rep = choisirVariante(
      estDark ? poolsDark[d.intention] : poolsKami[d.intention],
      tour,
      historiqueReponses,
      107,
    );
    return emballer(rep, estDark ? 'jauge' : 'contente');
  }

  // ── 11. Recherche texte libre floue sur le vrai catalogue avant toute réponse générale ────
  const flou = rechercheTexteLibre(offres, question);
  if (flou.length > 0) {
    const premier = flou[0]!;
    const rech = construireRechercheSynth(question, flou, total, false);
    const rep = estDark
      ? `Pas de filtre exact sur « ${question.slice(0, 48)} », mais j’ai fouillé le texte brut des annonces : ${flou.length} piste${flou.length > 1 ? 's' : ''} mentionne${flou.length > 1 ? 'nt' : ''} tes mots-clés, en tête ${resumeCourtOffre(premier)}.`
      : `J’ai cherché directement dans le texte des annonces pour « ${question.slice(0, 48)} » : ${flou.length} piste${flou.length > 1 ? 's' : ''} trouvée${flou.length > 1 ? 's' : ''}, à commencer par ${resumeCourtOffre(premier)} !`;
    return emballer(rep, 'contente', { offresIds: flou.map(o => o.id), exact: false, recherche: rech });
  }

  // ── 12. Blague / Humeur / Discussion libre (JAMAIS le même pavé figé !) ──────────────────
  if (/\b(blague|drole|rigole|humour|fun|ennuie|raconte)\b/.test(n)) {
    const rep = estDark
      ? choisirVariante([
          'Une blague ? Un studio qui demande « junior 2D, 10 ans d’expérience, 3D + Rig + Café, stage non rémunéré ». Heureusement, je te filtre ces trucs-là.',
          'Je ne fais pas d’humour. Je fais de l’observation clinique sur le marché de l’animation. (C’est juste que la réalité est déjà comique.)',
        ], tour, historiqueReponses, 113)
      : choisirVariante([
          'Pourquoi un animateur 2D ne s’inquiète jamais en retard ? Parce qu’il suffit de passer le trajet « en deux » à 12 ips ! ✨',
          'Si tu veux un défi rapide, Dark Kami a caché un mini-jeu Auto Defense dans sa dimension Éclipse — il jure que c’est « pour tester tes réflexes ».',
        ], tour, historiqueReponses, 127);
    return emballer(rep, estDark ? 'clin' : 'contente');
  }

  // Repli conversationnel intelligent, court, varié et ancré sur la question posée
  const apercuQ = question.length > 42 ? `${question.slice(0, 41)}…` : question;
  const topIndice = top1 ? `En attendant, ta piste n° 1 reste ${resumeCourtOffre(top1)}.` : '';
  const rep = estDark
    ? choisirVariante([
        `Sur « ${apercuQ} », rien ne correspond mot pour mot dans les ${total} offres. Sois plus précise : donne un studio, une ville, un logiciel, « salaires » ou une phrase de CV entre « guillemets ».`,
        `Je n’ai pas de données sourcées sur « ${apercuQ} » et je refuse d’inventer. ${topIndice} Pose-moi plutôt une question sur une offre, un studio ou ta cadence 24 ips.`,
        `Hors radar pour « ${apercuQ} ». Tu veux que je sorte les ${nbPoses} poses clés, que je compare les salaires ou que je décape une ligne de ton CV ?`,
      ], tour, historiqueReponses, 131 + question.length)
    : choisirVariante([
        `Je n’ai rien trouvé de précis dans les ${total} annonces pour « ${apercuQ} », et je préfère te le dire franchement plutôt qu’inventer. Essaie un studio, « salaires », « meilleures offres » ou un conseil Harmony !`,
        `Hmm, « ${apercuQ} » sort un peu du catalogue des studios. ${topIndice} Tu veux qu’on explore les offres en France (${nbFrance}) ou qu’on peaufine ta candidature ?`,
        `Bonne question sur « ${apercuQ} » ! Mon cerveau local est spécialisé sur tes ${total} offres, les salaires, l’ADN des studios et la cadence 24 ips : teste-moi sur l’un de ces terrains.`,
      ], tour, historiqueReponses, 137 + question.length);

  return emballer(rep, estDark ? 'jauge' : 'repos');
}
