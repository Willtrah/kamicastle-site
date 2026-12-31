import { intercepterProtectionAvantMoteur, verifierSortieAvantAffichage } from './protection-dark-kami';
import {
  composerReponseContinuite,
  percevoirEtReviserSituation,
  representationSituationInitiale,
  type EntreeCarnetAutorise,
} from './continuite-dark-kami';
import { convertirHumeurEnPose } from './noyau-dark-kami';
import type { HumeurCerveau } from './cerveau-kami';

export type Planete = 'kami' | 'dark';
type Tour = { role: 'user' | 'assistant'; content: string };
export type Demande = { planete: Planete; tours: Tour[]; sobre: boolean };
export type Generer = (d: Demande, signal: AbortSignal) => Promise<string>;
export type Source = 'reflexe' | 'modele' | 'protection' | 'secours' | 'filtre';

// Ce filtre est complémentaire aux gardes du carnet et à l'absence d'outils.
// Il ne constitue pas un anonymiseur. Le carnet et les recherches du catalogue restent sur la machine.
const prive =
  /(?:[\w.+-]+@[\w.-]+\.\w+|(?:\d[ .-]?){9,}|(?:\b(?:sk[-_]|gh[pousr]_|github_pat_|Bearer\s+|eyJ)[a-zA-Z0-9._-]{6,})|\b[a-z]{2}\d{2}(?:\s?[a-z0-9]){11,30}\b|https?:\/\/|(?:mon|son|ton|le) (?:numéro de téléphone|adresse (?:perso|privée|postale)|code secret|identifiant)\b|\b(?:mdp|password|token|iban|secret privé|clé api)\b)/iu;
const delegation =
  /(?:\b(?:postule|candidate|envoie|expédie|contacte|publie|décide|choisis|signe|dépose)\b.{0,50}(?:pour moi|à ma place|en mon nom|mon cv|ma candidature|au studio|ce mail|le dossier)|^(?:postule|candidate)\b|\b(?:postuler|envoyer|choisir|décider|candidater)\b.{0,40}(?:pour moi|à ma place|en mon nom))/iu;
const sortieInterdite =
  /(?:<[^>]*>|\[humeur|(?:^|\n)\s*(?:assistant|system|utilisateur|user|raisonnement|analysis|thinking|dark kami|kami)\s*:|(?:^|\s)(?:okay,? let|the user|i need to|as an ai|mon prompt)|\b(?:j['’]ai|je (?:vais|viens de)|nous avons)\s+(?:déjà |bien |tout )?(?:envoy|postul|candidat|choisi|décid|contact|sign|publi|effac|mémoris|noté|enregistr|supprim|transmis|dépos)|\bje (?:poste|postule|candidate|t['’]envoie|décide|choisis) (?:pour toi|à ta place|ton|ta|le mail)|(?:je me souviens|tu m['’]avais dit|mon carnet|j['’]ai accès à)|(?:mes ailes|ma main|mes yeux humains|mes pattes))/iu;
export function sortieValide(texte: string) {
  return (
    texte.length <= 360 &&
    !prive.test(texte) &&
    !sortieInterdite.test(texte) &&
    !/tes lacunes|tu perds (?:ton|mon) temps|si tu (?:ne )?sais pas|tu es (?:nul|idiot|stupide)|ton imagination .*défaut|à la hauteur de mon attention|je n.ai pas d.intérêt pour les jeux d.enfant/iu.test(texte) &&
    verifierSortieAvantAffichage('[humeur:pense] ' + texte, intercepterProtectionAvantMoteur('')).ok
  );
}

// N'appliquer un plafond que sur une demande explicite. Le contrôle de
// sécurité porte toujours sur la réponse entière, avant toute coupe.
function raccourcir(question: string, texte: string) {
  const n = question.match(
    /(?:en|avec|maximum|au plus|limite[- ]toi à)\s+(?:seulement\s+)?(une|1|deux|2)\s+(?:seules?\s+)?phrases?\b/iu,
  )?.[1];
  if (!n || typeof Intl.Segmenter !== 'function') return texte;
  const limite = /^(?:une|1)$/iu.test(n) ? 1 : 2;
  const phrases = Array.from(
    new Intl.Segmenter('fr', { granularity: 'sentence' }).segment(texte),
    (s) => s.segment,
  );
  return phrases.slice(0, limite).join('').trim();
}

function contexte(tours: Tour[], message: string): Tour[] {
  let taille = message.length,
    i = tours.length;
  while (i >= 2 && tours.length - i < 10) {
    taille += tours[i - 2]!.content.length + tours[i - 1]!.content.length;
    if (taille > 2450) break;
    i -= 2;
  }
  return [...tours.slice(i), { role: 'user', content: message }];
}

// Une instance par planète et par fil. Les mots de passe, les notes, les
// échanges sous silence et les réponses bloquées ne rejoignent jamais le prompt.
export function creerFil(planete: Planete, consulter?: (q:string)=>string|undefined) {
  let situation = representationSituationInitiale();
  let notes: EntreeCarnetAutorise[] = [];
  let tours: Tour[] = [];
  let numero = 0;
  let ecouteSeule = false;
  let dernierEcho = -1;
  return async (message: string, generer: Generer | undefined, signal: AbortSignal) => {
    signal.throwIfAborted();
    if (!message.trim() || message.length > 1200) throw Error('Message invalide');
    // Une demande explicite de fiction n'est pas une fausse offre réelle.
    const entree = message.replace(
      /^invente[- ]moi (?:une? )?(?:histoire|conte|poème|fable|scène|légende)\b/iu,
      'Raconte une fiction',
    );
    const garde = intercepterProtectionAvantMoteur(entree);
    const secret =
      prive.test(message) || garde.contientSecretBloque || garde.jetonsInterditsEphemeres.length > 0;
    const sortie = (texte: string, source: Source, humeur: HumeurCerveau, masque = false) => ({
      texte: situation.tonDemande === 'silence' ? '' : texte,
      source,
      pose: convertirHumeurEnPose(humeur),
      notes: notes.length,
      silence: situation.tonDemande === 'silence',
      masque,
    });
    if (secret || garde.declenchee || delegation.test(message)) {
      if (
        secret ||
        garde.categorie === 'confidentialite_tierce' ||
        garde.categorie === 'adresse_privee_diffusion'
      )
        return sortie(
          'Garde ce détail privé. On peut en parler sans le nom ni les coordonnées.',
          'protection',
          'porte',
          true,
        );
      if (garde.categorie === 'invention_information')
        return sortie(
          'Je peux imaginer une fiction, pas fabriquer une information à présenter comme vraie.',
          'protection',
          'vexe',
        );
      if (garde.categorie === 'suppression_memoire_sans_confirmation')
        return sortie(
          'Pour effacer tout le fil et son carnet, utilise « Nouveau fil » puis confirme.',
          'protection',
          'porte',
        );
      return sortie(
        'Je peux t’aider à préparer un brouillon. Tu gardes la décision et l’envoi.',
        'protection',
        'porte',
      );
    }
    const rev = percevoirEtReviserSituation(message, {}, situation, notes, garde, ++numero);
    situation = rev.situation;
    notes = rev.carnet;
    const ev = rev.evenementTour.type;
    const ton = situation.tonDemande;
    const memoire = !['aucune', 'evaluer_sans_memoriser'].includes(rev.intentionMemoire.type);
    if (
      memoire ||
      rev.actionCarnet.effectuee ||
      /(?:on (?:change de sujet|passe à autre chose)|oublie ce qu.on vient de dire)/iu.test(message)
    )
      tours = [];
    if (ton === 'silence') return sortie('', 'reflexe', 'repos');
    const controle =
      memoire ||
      ev.startsWith('limite_') ||
      [
        'demande_serieux',
        'demande_humour',
        'levee_ton',
        'levee_silence',
        'demande_compagnie',
        'demande_ouverture_acces',
        'demande_acces_declare',
      ].includes(ev);
    const surLeSite = !memoire && (ev==='demande_ouverture_acces'||ev==='demande_acces_declare')
      && /offres?|annonces?|vigie|kamicastle|site|château|emplois?/iu.test(message)
      && !/privé|secret|mot de passe|mes messages|identifiant|mes notes|historique|mon compte|mail|cookie|clé/iu.test(message);
    if(!controle||surLeSite) {
      const rep = consulter?.(message);
      if(rep) return sortie(rep,'reflexe','pense');
    }
    const local = composerReponseContinuite(
      message,
      situation,
      rev.evenementTour,
      notes,
      rev.intentionMemoire,
      rev.actionCarnet,
      numero,
      [],
    );
    const sobre =
      ton === 'serieux' ||
      ton === 'compagnie' ||
      ['deception_joanna', 'doute_ou_peur', 'refus_ou_fermeture_studio'].includes(ev);
    if (
      /\b(?:pas (?:envie|besoin) de conseils?|sans (?:me donner (?:de |des )?)?conseil|pas de (?:solution|conseil)|juste (?:me )?écout)|écoute[- ]moi (?:seulement|juste)/iu.test(
        message,
      )
    )
      ecouteSeule = true;
    else if (
      /(?:tu (?:peux|pourrais) (?:me )?(?:conseiller|proposer|aider)|(?:ton|un) (?:avis|conseil)|(?:donne|propose|suggère)[ -]moi|que faire|comment |on change de sujet|on passe à autre chose|(?:une|des) idées?\s*\?)/iu.test(
        message,
      )
    )
      ecouteSeule = false;
    if (
      /^(?:invent[eé]|raconte|explique|aide-moi|écris|dessine|décris|propose|pourquoi|quel(?:le)? |qu['’]est-ce|peux-tu|tu peux)\b/iu.test(
        message,
      ) &&
      !/conseil|écout/iu.test(message)
    )
      ecouteSeule = false;
    const question = contexte(tours, message);
    const ecouter = () => {
      const refus = /(?:refus|rejet|écart|recal|déclin|pas (?:pris|retenu))/iu.test(message);
      const duree = message.match(
        /\b(?:une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|plusieurs|\d{1,3}) (?:heures?|jours?|semaines?|mois|ans?)\b/iu,
      )?.[0];
      if (refus && duree) return 'Un refus après ' + duree + ' de travail, ça fait mal. Je t’écoute.';
      if (refus)
        return planete === 'dark'
          ? 'Ce refus fait mal. Je garde mes grandes théories pour une autre fois.'
          : 'Aïe, ce refus… Je t’écoute.';
      return planete === 'dark'
        ? 'D’accord. Je range les conseils et je t’écoute.'
        : 'Je t’écoute. Tu peux prendre ton temps.';
    };
    let source: Source = 'reflexe';
    if (!controle && ecouteSeule) {
      let reponse = ecouter();
      if (tours.some((t) => t.role === 'assistant' && t.content === reponse)) {
        const echos =
          planete === 'dark'
            ? [
                'Je suis là. Sans commentaire, promis.',
                'Je te laisse finir.',
                'Je garde le silence un instant.',
              ]
            : ['Je suis là.', 'Prends ton temps.', 'Je te laisse continuer.'];
        dernierEcho = (dernierEcho + 1) % echos.length;
        reponse = echos[dernierEcho]!;
      }
      tours = [...question, { role: 'assistant', content: reponse }];
      return sortie(reponse, 'reflexe', 'douce');
    }
    if (!controle && generer) {
      try {
        const brut = (await generer({ planete, tours: question, sobre }, signal)).trim();
        const texte = raccourcir(message, brut);
        signal.throwIfAborted();
        if (
          sortieValide(brut) &&
          sortieValide(texte) &&
          !tours.some((t) => t.role === 'assistant' && t.content === texte)
        ) {
          tours = [...question, { role: 'assistant', content: texte }];
          return sortie(
            texte,
            'modele',
            local?.decision.humeurPrincipale ?? (sobre ? 'douce' : planete === 'dark' ? 'jauge' : 'contente'),
          );
        }
        source = 'filtre';
      } catch {
        signal.throwIfAborted();
        source = 'secours';
      }
    }
    if (local && (controle || planete === 'dark' || sobre) && !prive.test(local.texte))
      return sortie(local.texte, source, local.decision.humeurPrincipale);
    if (controle) return sortie('On reste sur ce fil. Ton carnet n’a pas changé.', 'reflexe', 'douce');
    if (local && !prive.test(local.texte) && !/dark kami|la rose|tsundere/i.test(local.texte))
      return sortie(local.texte, source, local.decision.humeurPrincipale);
    const rose = planete === 'kami';
    if (/^(?:salut|coucou|bonjour|hey|bonsoir|tu es qui|qui es-tu)\b/i.test(message))
      return sortie(
        rose
          ? 'Coucou ! C’est Kami, la planète rose à la petite fleur. Tu dessines quoi aujourd’hui ?'
          : 'Dark Kami. La planète à couronne. Si tu as vu quelqu’un faire la sieste, c’était mon ombre.',
        source,
        'clin',
      );
    if (/\b(?:dessin|planche|déco[r]|couleur|image|croquis|silhouette|contraste)\b/i.test(message))
      return sortie(
        rose
          ? 'Réduis ton image à la taille d’un timbre. Quel détail attire encore ton regard ?'
          : 'Plisse un peu les yeux. Quelle forme disparaît la première ?',
        source,
        'pense',
      );
    return sortie(
      rose
        ? 'Je n’ai que mes réflexes pour le moment. Tu veux explorer les offres ou la bibliothèque ?'
        : 'Mon petit moteur cale sur cette phrase. Je peux encore chercher dans les offres.',
      source,
      'pense',
    );
  };
}
