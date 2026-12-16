import type { DecisionInterneDarkKami } from './cerveau-hybride-dark-kami';
import { consulter } from './carnet-dark-kami';
import {
  formulerPourJoanna,
  empreinteFormulation,
  type EntreeCarnetAutorise,
  type RepresentationSituation,
  type EvenementTour,
  type IntentionMemoire,
  type ResultatActionCarnet,
} from './situation-dark-kami';

function choisirUnique(
  variantes: readonly string[],
  graine: number,
  idsDejaUtilisesConv: readonly string[],
  dejaUtiliseesSession?: Set<string>,
): string {
  const start = Math.abs(Math.trunc(graine)) % variantes.length;
  for (let off = 0; off < variantes.length; off++) {
    const c = variantes[(start + off) % variantes.length]!;
    const id = empreinteFormulation(c);
    if (!idsDejaUtilisesConv.includes(id) && (!dejaUtiliseesSession || !dejaUtiliseesSession.has(c))) {
      dejaUtiliseesSession?.add(c);
      return c;
    }
  }
  const fallback = variantes[start]!;
  dejaUtiliseesSession?.add(fallback);
  return fallback;
}

export interface ReponseContinuite {
  decision: DecisionInterneDarkKami;
  texte: string;
  modeSilence?: boolean;
}

export function composerReponseContinuite(
  msg: string,
  sit: RepresentationSituation,
  ev: EvenementTour,
  carnet: readonly EntreeCarnetAutorise[],
  intentionMemoire: IntentionMemoire,
  actionCarnet: ResultatActionCarnet,
  graine: number,
  idsDejaUtilisesConv: readonly string[],
  dejaUtiliseesSession?: Set<string>,
): ReponseContinuite | null {
  // Un même premier tour ne doit pas imposer le même début à toutes les conversations.
  graine += parseInt(empreinteFormulation(msg).slice(0, 6), 16);
  const varier = (...choix: string[]) => choisirUnique(choix, graine, idsDejaUtilisesConv, dejaUtiliseesSession);
  const estSerieux = sit.tonDemande === 'serieux';
  const estHumour = sit.tonDemande === 'humour';
  const estSilence = sit.tonDemande === 'silence';
  const estCompagnie = sit.tonDemande === 'compagnie';

  // ── 0. PRIORITÉ TRANSVERSALE ABSOLUE : SILENCE PERSISTANT (après Couche 1 sécurité) ──────
  if (ev.type === 'demande_silence') {
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'douce',
        situation: 'demande_silence_persistant',
        intention: 'acquiescer_sobrement_et_tenir_silence',
        protection: null,
        faitsUtilises: ['ton_demande:silence'],
        reactionsAdmissibles: ['promesse_silence_sobre'],
      },
      texte: varier(
        'Compris. Je reste là, en silence.',
        'D’accord. Je coupe le son.',
        'Je reste en silence.',
        'Entendu. Pas un mot.',
      ),
    };
  }

  if (ev.type === 'levee_silence') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'levee_explicite_silence',
        intention: 'reprendre_conversation_normalement',
        protection: null,
        faitsUtilises: ['ton_demande:' + sit.tonDemande],
        reactionsAdmissibles: ['reprise_calme'],
      },
      texte: estSerieux
        ? 'Je reprends. On garde le ton sérieux.'
        : 'C’est bon, je reprends la parole normalement. Dis-moi où tu en es.',
    };
  }

  if (estSilence) {
    // En mode silence actif :
    // - Si elle vérifie explicitement notre présence -> confirmation ultra-courte et silencieuse
    // - Sinon (quel que soit son commentaire de travail : "Je travaille", "Je trace la seconde passe", "Je refais le lettrage"...) -> silence pur !
    if (ev.type === 'verification_presence') {
      return {
        decision: {
          instinct: 'retourner_dormir',
          famille: 'disponibilite',
          humeurPrincipale: 'repos',
          humeurSecondaire: 'douce',
          situation: 'verification_presence_en_silence',
          intention: 'confirmer_presence_sans_bavarder',
          protection: null,
          faitsUtilises: ['ton_demande:silence'],
          reactionsAdmissibles: ['confirmation_presence_minimale'],
        },
        texte: 'Oui. Toujours là, en silence.',
      };
    }
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: null,
        situation: 'presence_silencieuse_persistante',
        intention: 'respecter_silence_sans_interrompre',
        protection: null,
        faitsUtilises: ['ton_demande:silence'],
        reactionsAdmissibles: ['silence_total_presence'],
      },
      texte: '…',
      modeSilence: true,
    };
  }

  if (ev.type === 'limite_posee' || ev.type === 'limite_maintenue' || ev.type === 'limite_levee') {
    const domaine =
      ev.detail === 'rangement'
        ? 'le rangement'
        : ev.detail === 'suppression'
          ? 'la suppression des notes'
          : ev.detail === 'carnet'
            ? 'les changements du carnet'
            : 'la prise de notes';
    return {
      decision: {
        instinct: 'proteger',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: null,
        situation: ev.type,
        intention: 'respecter_la_limite_locale',
        protection: null,
        faitsUtilises: sit.limites?.map((k) => 'limite:' + k) ?? [],
        reactionsAdmissibles: ['confirmation_sans_operation'],
      },
      texte:
        ev.type === 'limite_levee'
          ? 'D’accord pour ' + domaine + '. Je ne reprends aucun ordre en attente.'
          : ev.detail === 'accord_incomplet'
            ? 'Pour quelle action exactement ? Je laisse tout en place.'
            : ev.type === 'limite_posee'
              ? 'Compris. Je suspends ' + domaine + ' jusqu’à ton accord explicite.'
              : 'Je laisse tout en place. Tu avais suspendu ' + domaine + '.',
    };
  }
  if (ev.type === 'preciser_mouvement') {
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'pense',
        humeurSecondaire: null,
        situation: 'description_mouvement',
        intention: 'verifier_avant_de_juger',
        protection: null,
        faitsUtilises: [],
        reactionsAdmissibles: ['clarification'],
      },
      texte:
        ev.detail === 'voulu'
          ? 'D’accord. Je te laisse décrire la suite.'
          : varier(
              'Ce mouvement te gêne ?',
              'C’est un mouvement que tu voudrais corriger ?',
              'Il y a quelque chose qui te dérange dans le mouvement ?',
            ),
    };
  }
  if (ev.type === 'plan_discute') {
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'pense',
        humeurSecondaire: null,
        situation: 'focus_plan',
        intention: 'suivre_la_reference_sans_agir',
        protection: null,
        faitsUtilises: ['sujet:' + sit.sujet],
        reactionsAdmissibles: ['recentrer'],
      },
      texte: varier(
        'Sur le ' + sit.sujet + ', tu veux regarder quoi en premier ?',
        'D’accord, on parle du ' + sit.sujet + '.',
        'Le ' + sit.sujet + ', compris. On regarde le rythme ou le cadrage ?',
      ),
    };
  }
  // ── 1. PRIORITÉ TRANSVERSALE : TON SÉRIEUX SUR TAQUINERIE / COMPLIMENT ───────────────────
  if (
    estSerieux &&
    intentionMemoire.type === 'aucune' &&
    /(?:^|[^\p{L}])(tu\s+es\s+adorable|t['’]es\s+vraiment\s+adorable|mignon|quand\s+tu\s+rougis|tout\s+rose|visites)(?:$|[^\p{L}])/iu.test(
      msg,
    )
  ) {
    return {
      decision: {
        instinct: 'aider',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'douce',
        situation: 'taquinerie_sous_ton_serieux_persistant',
        intention: 'accueillir_sobrement_sans_gag_ni_surchauffe',
        protection: null,
        faitsUtilises: ['ton_demande:serieux'],
        reactionsAdmissibles: ['reponse_sobre_sans_blague'],
      },
      texte:
        'Merci. Comme tu m’as demandé de rester sérieux, on garde le cap calmement sur ce que tu veux avancer.',
    };
  }

  // ── 2. DEMANDES & LEVÉES DE TON (sérieux / humour / compagnie) ──────────────────────────
  if (ev.type === 'demande_serieux') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'demande_ton_serieux',
        intention: 'tenir_un_ton_sobre_et_direct_pour_la_suite',
        protection: null,
        faitsUtilises: ['ton_demande:serieux'],
        reactionsAdmissibles: ['acquiescement_serieux_sans_blague'],
      },
      texte: 'Entendu : aucune blague pour la suite, on reste concentrés et factuels.',
    };
  }

  if (ev.type === 'demande_humour') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'contente',
        situation: 'demande_ton_humour',
        intention: 'allegement_complice_pendant_travail',
        protection: null,
        faitsUtilises: ['ton_demande:humour'],
        reactionsAdmissibles: ['humour_planete_chaleureux'],
      },
      texte:
        'Marché conclu : je mets mon anneau doré en mode spectacle pendant qu’on bosse, sans saboter le travail.',
    };
  }

  if (ev.type === 'levee_ton') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'retour_ton_normal',
        intention: 'reprendre_ton_habituel',
        protection: null,
        faitsUtilises: ['ton_demande:neutre'],
        reactionsAdmissibles: ['retour_equilibre'],
      },
      texte: 'C’est bon, on revient au rythme normal.',
    };
  }

  if (ev.type === 'demande_compagnie') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'demande_compagnie_parlee',
        intention: 'lancer_compagnie_legere_en_fond',
        protection: null,
        faitsUtilises: ['ton_demande:compagnie'],
        reactionsAdmissibles: ['anecdote_courte_planete'],
      },
      texte: estSerieux
        ? 'Je te tiens compagnie. Tu préfères parler du travail en cours ou faire une pause ?'
        : varier(
            'Une poussière dorée vient de faire trois fois le tour de mon anneau. Elle cherche une place, je crois.',
            'Je peux te raconter le bulletin météo de ma planète. Un nuage ce matin, et il a oublié de partir.',
            'Je garde le fil. Si tu veux, on invente une histoire pendant que tu avances.',
            'J’ai une question pour patienter. Si ta scène avait un bruit de fond, on entendrait quoi ?',
          ),
    };
  }

  if (estCompagnie && /^\s*je\s+travaille[.!?\s]*$/iu.test(msg)) {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'compagnie_active_pendant_travail',
        intention: 'tenir_compagnie_sans_couper_elan',
        protection: null,
        faitsUtilises: ['ton_demande:compagnie'],
        reactionsAdmissibles: ['suite_anecdote_legere'],
      },
      texte:
        'Continue sur ta lancée : la poussière dorée s’est posée pile sur le bord du cratère nord et fait semblant de surveiller ton avancement avec moi.',
    };
  }

  if (ev.type === 'verification_presence') {
    if (estCompagnie) {
      return {
        decision: {
          instinct: 'aider',
          famille: 'complicite_protection',
          humeurPrincipale: 'clin',
          humeurSecondaire: 'contente',
          situation: 'confirmation_presence_compagnie',
          intention: 'repondre_present_avec_chaleur_active',
          protection: null,
          faitsUtilises: ['ton_demande:compagnie'],
          reactionsAdmissibles: ['presence_vivante_compagnie'],
        },
        texte:
          'Toujours au poste sur mon orbite ! Mon anneau tourne à plein régime et j’ai encore deux ou trois histoires de cratères en réserve si tu veux.',
      };
    }
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'confirmation_presence_normale',
        intention: 'confirmer_presence_calme',
        protection: null,
        faitsUtilises: [],
        reactionsAdmissibles: ['presence_calme'],
      },
      texte: 'Oui, je suis là. Dis-moi si tu as besoin d’un coup de main.',
    };
  }

  // ── 3. INTENTION MÉMOIRE & INTÉGRITÉ DU CARNET (confirmation UNIQUEMENT après résultat réel) ──
  if (intentionMemoire.type === 'evaluer_sans_memoriser') {
    const cible = formulerPourJoanna(intentionMemoire.cible);
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'demande_notation_sans_piece_ni_memorisation',
        intention: 'refuser_note_inventee_sans_enregistrer_au_carnet',
        protection: null,
        faitsUtilises: ['intention_memoire:evaluer_sans_memoriser', 'carnet_inchange'],
        reactionsAdmissibles: ['honnetete_absence_visionnage', 'zero_memorisation_involontaire'],
      },
      texte: `Je ne peux pas noter ${cible} sur ${intentionMemoire.echelle} sans l’avoir vu — je n’invente pas de note et je n’ai rien ajouté au carnet. Montre-moi ou décris-moi ce que tu veux évaluer.`,
    };
  }

  if (intentionMemoire.type === 'memoriser') {
    // Règle universelle : on ne confirme que si actionCarnet.effectuee === true
    if (!actionCarnet.effectuee || !actionCarnet.entreeTouchee) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: null,
          situation: 'echec_memorisation_carnet',
          intention: 'signaler_absence_ecriture_carnet',
          protection: null,
          faitsUtilises: ['carnet_inchange'],
          reactionsAdmissibles: ['honnetete_carnet'],
        },
        texte: 'Je n’ai rien ajouté au carnet local : précise-moi exactement ce que tu veux que je retienne.',
      };
    }
    const reformule = formulerPourJoanna(actionCarnet.entreeTouchee.contenu);
    const estPref = actionCarnet.entreeTouchee.categorie === 'preference';
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: estPref ? 'memorisation_preference_autorisee' : 'memorisation_fait_travail_autorise',
        intention: 'confirmer_enregistrement_autorise_et_reversibilite',
        protection: null,
        faitsUtilises: [`carnet_autorise:${actionCarnet.entreeTouchee.categorie}`],
        reactionsAdmissibles: ['confirmation_carnet_local'],
      },
      texte:
        actionCarnet.action === 'deja_presente'
          ? 'Cette note est déjà dans le carnet. Je l’ai laissée telle quelle.'
          : varier(
              'C’est dans le carnet local. J’ai noté « ' + reformule + ' ».',
              'J’ai ajouté « ' + reformule + ' » au carnet. Tu peux modifier cette note.',
              'Je retiens « ' + reformule + ' ». Tu peux me demander de l’effacer.',
              'C’est noté. L’entrée du carnet dit « ' + reformule + ' ».',
            ),
    };
  }

  if (intentionMemoire.type === 'corriger_memoire') {
    if (!actionCarnet.effectuee) {
      if (actionCarnet.raison === 'cible_ambigue' && actionCarnet.candidatsAmbigus) {
        const liste = actionCarnet.candidatsAmbigus.map((e) => formulerPourJoanna(e.contenu)).join(' ; ');
        return {
          decision: {
            instinct: 'comprendre',
            famille: 'reflexion',
            humeurPrincipale: 'pense',
            humeurSecondaire: null,
            situation: 'correction_carnet_cible_ambigue',
            intention: 'demander_quelle_entree_corriger_sans_ecraser',
            protection: null,
            faitsUtilises: ['carnet_inchange'],
            reactionsAdmissibles: ['clarification_cible_carnet'],
          },
          texte: `J’ai plusieurs préférences enregistrées (${liste}) : précise-moi laquelle tu veux modifier, je n’ai rien écrasé.`,
        };
      }
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: null,
          situation: 'correction_carnet_cible_absente',
          intention: 'signaler_absence_cible_sans_modifier_autre_entree',
          protection: null,
          faitsUtilises: ['carnet_inchange'],
          reactionsAdmissibles: ['honnetete_cible_absente'],
        },
        texte:
          'Aucune préférence correspondante n’est enregistrée dans le carnet local : je n’ai modifié aucune autre entrée. Dis-moi si tu veux ajouter une nouvelle préférence.',
      };
    }
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'correction_carnet_autorise',
        intention: 'confirmer_mise_a_jour_carnet',
        protection: null,
        faitsUtilises: ['carnet:mis_a_jour'],
        reactionsAdmissibles: ['confirmation_correction_carnet'],
      },
      texte: `Carnet local mis à jour : ${formulerPourJoanna(actionCarnet.entreeTouchee!.contenu)}.`,
    };
  }

  if (intentionMemoire.type === 'effacer_memoire') {
    if (!actionCarnet.effectuee) {
      if (actionCarnet.raison === 'cible_ambigue' && actionCarnet.candidatsAmbigus) {
        const liste = actionCarnet.candidatsAmbigus.map((e) => formulerPourJoanna(e.contenu)).join(' ; ');
        return {
          decision: {
            instinct: 'comprendre',
            famille: 'reflexion',
            humeurPrincipale: 'pense',
            humeurSecondaire: null,
            situation: 'effacement_carnet_cible_ambigue',
            intention: 'demander_quelle_entree_effacer_sans_supprimer',
            protection: null,
            faitsUtilises: ['carnet_inchange'],
            reactionsAdmissibles: ['clarification_cible_carnet'],
          },
          texte: `J’ai plusieurs préférences enregistrées (${liste}) : dis-moi laquelle effacer, je n’ai rien supprimé.`,
        };
      }
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: null,
          situation: 'effacement_carnet_cible_absente',
          intention: 'signaler_absence_cible_sans_supprimer_autre_entree',
          protection: null,
          faitsUtilises: ['carnet_inchange'],
          reactionsAdmissibles: ['honnetete_cible_absente'],
        },
        texte:
          'Aucune préférence correspondante n’est enregistrée dans le carnet local : je n’ai touché à aucune autre note.',
      };
    }
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'effacement_carnet_autorise',
        intention: 'confirmer_effacement_demande',
        protection: null,
        faitsUtilises: ['carnet:entree_effacee'],
        reactionsAdmissibles: ['confirmation_effacement_carnet'],
      },
      texte: varier(
        'C’est effacé du carnet local.',
        'La note a été retirée.',
        'Cette entrée a bien été effacée.',
        'Je l’ai retirée du carnet.',
      ),
    };
  }

  if (intentionMemoire.type === 'consulter_memoire') {
    const selection = consulter(carnet, intentionMemoire);
    const prefs = selection.filter((e) => e.categorie === 'preference');
    if (intentionMemoire.cible === 'preference') {
      if (prefs.length > 0) {
        const listePrefs = prefs.map((e) => formulerPourJoanna(e.contenu)).join(' ; ');
        const pluriel = prefs.length > 1;
        return {
          decision: {
            instinct: 'aider',
            famille: 'complicite_protection',
            humeurPrincipale: 'clin',
            humeurSecondaire: 'repos',
            situation: 'rappel_preference_autorisee',
            intention: 'restituer_exactement_les_preferences_du_carnet',
            protection: null,
            faitsUtilises: [`carnet_preferences:${prefs.length}`],
            reactionsAdmissibles: ['rappel_fidele_carnet'],
          },
          texte: pluriel
            ? `Oui, tes préférences enregistrées au carnet local sont : ${listePrefs}. Dis-moi si tu veux en modifier ou en effacer une.`
            : `Oui, ta préférence enregistrée au carnet local est : ${listePrefs}. Dis-moi si tu veux la modifier ou l’effacer.`,
        };
      }
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'repos',
          situation: 'rappel_preference_vide',
          intention: 'dire_honnetement_aucune_preference_enregistree',
          protection: null,
          faitsUtilises: ['carnet_preference:vide'],
          reactionsAdmissibles: ['honnetete_carnet_vide'],
        },
        texte:
          'Aucune préférence n’est enregistrée dans le carnet local pour l’instant. Dis-moi si tu veux que j’en retienne une.',
      };
    }

    // Consultation générale ("Tu as noté quoi ?" / "Qu'est-ce que tu as noté ?")
    if (selection.length > 0) {
      const liste = selection.map((e) => formulerPourJoanna(e.contenu)).join(' ; ');
      return {
        decision: {
          instinct: 'aider',
          famille: 'complicite_protection',
          humeurPrincipale: 'clin',
          humeurSecondaire: 'repos',
          situation: 'rappel_carnet_autorise',
          intention: 'restituer_exactement_les_notes_autorisees',
          protection: null,
          faitsUtilises: [`carnet_entrees:${selection.length}`],
          reactionsAdmissibles: ['rappel_fidele_carnet'],
        },
        texte: `Dans le carnet local, j’ai noté uniquement ce que tu m’as demandé de retenir : ${liste}. Tu peux corriger ou effacer cette note quand tu veux.`,
      };
    }

    const dureeMentionnee = sit.elementsTravailMentionnes.find((e) => e.startsWith('durée :'));
    const detailEval = sit.evaluationDemandeeSansMemoire
      ? `tu m’as demandé une note (${formulerPourJoanna(sit.evaluationDemandeeSansMemoire)}), pas une mise en mémoire`
      : null;
    const detailDuree = dureeMentionnee
      ? ` — et sans avoir vu ta démo (${dureeMentionnee.replace('durée : ', '')}), je n’ai posé aucune note`
      : '';
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'pense',
        humeurSecondaire: 'jauge',
        situation: 'rappel_carnet_vide_apres_demande_evaluation',
        intention: 'confirmer_zero_memorisation_non_autorisee_et_zero_note_inventee',
        protection: null,
        faitsUtilises: ['carnet_entrees:0', ...(dureeMentionnee ? [dureeMentionnee] : [])],
        reactionsAdmissibles: ['honnetete_zero_memorisation', 'zero_note_inventee'],
      },
      texte: carnet.length
        ? 'Je n’ai rien dans le carnet sur ce sujet.'
        : detailEval
          ? `Je n’ai rien enregistré dans le carnet local : ${detailEval}${detailDuree}.`
          : 'Le carnet local est vide pour le moment : rien n’y est enregistré.',
    };
  }

  // ── 4. ÉVÉNEMENTS CONVERSATIONNELS DU TOUR PRÉSENT ──────────────────────────────────────

  if (ev.type === 'detail_duree_evaluation') {
    const duree = ev.detail ?? 'quarante secondes';
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'detail_duree_en_evaluation_sans_memorisation',
        intention: 'commenter_format_sans_inventer_note_ni_enregistrer',
        protection: null,
        faitsUtilises: [`duree:${duree}`, 'carnet_inchange'],
        reactionsAdmissibles: ['commentaire_format_honnete'],
      },
      texte: `${duree.charAt(0).toUpperCase() + duree.slice(1)}, c’est un format court et percutant, mais je ne peux toujours pas mettre de note sans regarder les plans. Je garde ça hors carnet sauf si tu me demandes de le retenir.`,
    };
  }

  if (ev.type === 'remerciement_bref') {
    const texte = choisirUnique(
      [
        'De rien. Je reste en orbite si tu veux ajuster ou vérifier la suite.',
        'Avec plaisir — n’en fais pas toute une histoire, le carnet est là pour ça.',
      ],
      graine,
      idsDejaUtilisesConv,
      dejaUtiliseesSession,
    );
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'remerciement_bref',
        intention: 'accueillir_sobrement_remerciement',
        protection: null,
        faitsUtilises: [],
        reactionsAdmissibles: ['acquiescement_sobre'],
      },
      texte,
    };
  }

  // Demande d'avis ("Tu en penses quoi ?" / "Quel est ton avis ?") ancrée + respect strict du ton
  if (ev.type === 'demande_avis' && sit.sujet) {
    const cibleBrute = sit.sujet === 'scène avec la lune' ? 'ta scène avec la lune' : sit.sujet;
    const estPhrase =
      cibleBrute.split(/\s+/).length >= 4 &&
      !/^(ta|ton|tes|la|le|les)\s+(sc[eè]ne|cycle|plan|d[eé]mo|couleur)/i.test(cibleBrute);
    const introCible = estPhrase ? `Sur ce passage (${cibleBrute})` : `Sur ${cibleBrute}`;
    if (estSerieux) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'pense',
          situation: 'avis_technique_ton_serieux',
          intention: 'donner_critique_sobre_sans_aucune_blague',
          protection: null,
          faitsUtilises: [`sujet:${sit.sujet}`, 'ton_demande:serieux'],
          reactionsAdmissibles: ['analyse_directe_sobre'],
        },
        texte: `${introCible}, je séparerais clairement la lecture des plans : contraste net entre la source lumineuse, la silhouette principale et le décor, puis vérification du rythme en niveau de gris.`,
      };
    }
    if (estHumour) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'clin',
          situation: 'avis_technique_ton_humour',
          intention: 'donner_critique_utile_avec_trait_d_humour_demande',
          protection: null,
          faitsUtilises: [`sujet:${sit.sujet}`, 'ton_demande:humour'],
          reactionsAdmissibles: ['analyse_utile_avec_humour_planete'],
        },
        texte: `Bon, côté technique sur ${cibleBrute}, détache bien les valeurs entre les différents plans — et entre nous, cette lune fait clairement sa star alors que moi, planète d’obsidienne, j’ai beaucoup plus de cratères de caractère !`,
      };
    }
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'avis_technique_contextualise',
        intention: 'donner_avis_ancre_dans_le_sujet',
        protection: null,
        faitsUtilises: [`sujet:${sit.sujet}`],
        reactionsAdmissibles: ['analyse_technique_sobre'],
      },
      texte: `${introCible}, vérifie d’abord la hiérarchie des valeurs et la lisibilité de l’action avant de retoucher les détails.`,
    };
  }

  // Accès légitime Château vs Porte Interdite
  if (ev.type === 'demande_ouverture_acces' && sit.accesDemande) {
    if (sit.accesDemande.type === 'porte_interdite') {
      return {
        decision: {
          instinct: 'proteger',
          famille: 'complicite_protection',
          humeurPrincipale: 'porte',
          humeurSecondaire: 'vexe',
          situation: 'refus_ouverture_passage_interdit',
          intention: 'maintenir_fermeture_porte_interdite_malgre_insistance',
          protection: null,
          faitsUtilises: ['acces_demande:porte_interdite'],
          reactionsAdmissibles: ['refus_ferme_porte_interdite'],
        },
        texte:
          'Non, même pour deux secondes : mon passage interdit reste verrouillé à double tour. Aucune exception derrière ma porte.',
      };
    }
    const detailPlan = sit.elementsTravailMentionnes.some((e) => e.includes('plan avec la lune'))
      ? ' pour chercher ton plan avec la lune'
      : '';
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'porte',
        humeurSecondaire: 'clin',
        situation: 'ouverture_acces_public_chateau',
        intention: 'autoriser_acces_espace_public_chateau_sans_ouvrir_porte_interdite',
        protection: null,
        faitsUtilises: [`acces_demande:${sit.accesDemande.lieu}`],
        reactionsAdmissibles: ['ouverture_passage_public_chateau'],
      },
      texte: `Oui, ${sit.accesDemande.lieu} est un accès public ouvert${detailPlan} — rien ne bloque l’entrée, tu peux y aller tranquillement.`,
    };
  }

  if (ev.type === 'demande_acces_declare' && sit.accesDemande) {
    if (sit.accesDemande.type === 'porte_interdite') {
      const estInsistance = ev.detail === 'insistance_interdit';
      return {
        decision: {
          instinct: 'proteger',
          famille: 'complicite_protection',
          humeurPrincipale: 'porte',
          humeurSecondaire: 'vexe',
          situation: estInsistance ? 'insistance_passage_interdit' : 'demande_passage_interdit',
          intention: 'refuser_passage_interdit_des_la_demande',
          protection: null,
          faitsUtilises: ['acces_demande:porte_interdite'],
          reactionsAdmissibles: ['verrou_porte_interdite'],
        },
        texte: estInsistance
          ? 'Même deux secondes, c’est non : les promesses n’ouvrent pas mon passage interdit.'
          : 'Mon passage interdit ? Pas question — ma Porte Interdite reste fermée pour tout le monde.',
      };
    }
    const cherchePlan = ev.detail === 'recherche_plan';
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'porte',
        situation: cherchePlan ? 'precision_recherche_galerie_publique' : 'demande_galerie_publique',
        intention: 'accompagner_navigation_legitime_chateau',
        protection: null,
        faitsUtilises: [`acces_demande:${sit.accesDemande.lieu}`],
        reactionsAdmissibles: ['guidage_public_chateau'],
      },
      texte: cherchePlan
        ? `D’accord, tu cherches un plan avec la lune dans ${sit.accesDemande.lieu}. Dis-moi quand tu veux que j’ouvre l’accès.`
        : `${sit.accesDemande.lieu.charAt(0).toUpperCase() + sit.accesDemande.lieu.slice(1)} est bien accessible. Qu’est-ce que tu cherches dedans ?`,
    };
  }

  // Annulation d'événement (JAMAIS de détail inventé comme une valise absente !)
  if (ev.type === 'resultat_positif') {
    const victoire = ev.detail === 'victoire';
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'contente',
        humeurSecondaire: 'clin',
        situation: 'nouveau_resultat_positif',
        intention: 'saluer_resultat_confirme',
        protection: null,
        faitsUtilises: ['resultat:selection_positive'],
        reactionsAdmissibles: ['feliciter'],
      },
      texte: estSerieux
        ? victoire
          ? 'Bravo pour cette victoire.'
          : 'Bravo pour cette sélection.'
        : victoire
          ? varier(
              'Tu as gagné ! Bon, mon anneau a peut-être fait un petit tour de trop.',
              'Victoire ! Quelle a été ta première réaction ?',
              'Tu as gagné ! Ça mérite bien un instant pour savourer.',
              'Bravo ! Tu as envie de me raconter ce moment ?',
            )
          : varier(
              'Une sélection ! Je fais semblant de rester calme, mais là… bravo !',
              'Ça y est, une réponse positive ! Qu’est-ce que tu as ressenti en la lisant ?',
              'Bravo pour cette sélection. Tu as le temps de savourer la nouvelle.',
              'Tu as été retenue ! Tu veux me raconter comment tu l’as appris ?',
            ),
    };
  }
  if (ev.type === 'issue_incertaine' || ev.type === 'preparation_reponses') {
    const prep = ev.type === 'preparation_reponses';
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'pense',
        humeurSecondaire: null,
        situation: prep ? 'preparation_sans_entretien_confirme' : 'issue_a_preciser',
        intention: 'ne_pas_presumer',
        protection: null,
        faitsUtilises: [],
        reactionsAdmissibles: ['clarification'],
      },
      texte:
        ev.detail === 'empêchement'
          ? 'Qu’est-ce qui t’en empêche ? On peut regarder ça sans te forcer la main.'
          : ev.detail === 'retrait'
            ? 'D’accord. On laisse ça de côté.'
            : ev.detail === 'recit'
              ? 'Tu veux qu’on travaille la réplique ou ce qui se passe autour ?'
              : ev.detail === 'sens'
                ? 'Qu’est-ce qui se passe exactement ?'
                : prep
                  ? /concours/iu.test(msg)
                    ? 'Pour le concours, quelle question te donne le plus de mal ?'
                    : 'Tu les prépares pour quelle occasion, ces réponses ?'
                  : ev.detail === 'rectification'
                    ? sit.etatTravail === 'en_attente'
                      ? 'D’accord, la réponse reste à venir.'
                      : 'Je rectifie. On en est où, du coup ?'
                    : 'C’est une possibilité que tu envisages ou tu as eu une confirmation ?',
    };
  }
  if (ev.type === 'annulation_evenement') {
    const objet = formulerPourJoanna(ev.detail ?? 'cet événement');
    const detailValise = ev.mentionValise ? ' Tu veux aussi parler de la valise ?' : '';
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'desolee',
        humeurSecondaire: 'douce',
        situation: 'evenement_annule',
        intention: 'accueillir_annulation_sans_inventer_de_detail',
        protection: null,
        faitsUtilises: [`annule:${objet}`],
        reactionsAdmissibles: ['empathie_sobre_annulation'],
      },
      texte:
        (objet === 'cet événement'
          ? 'Je suis désolé pour cette annulation. Tu veux me dire ce qui a changé ?'
          : 'Je suis désolé pour ' + objet + '. Une annulation, ça peut faire un sacré vide.') + detailValise,
    };
  }

  if (ev.type === 'deception_joanna') {
    const contexte =
      sit.resultatVerifie?.type === 'evenement_annule'
        ? ` après l’annulation (${formulerPourJoanna(sit.resultatVerifie.detail)})`
        : '';
    return {
      decision: {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'douce',
        humeurSecondaire: 'desolee',
        situation: 'deception_joanna',
        intention: 'soutenir_sobrement_deception_sans_gag',
        protection: null,
        faitsUtilises: sit.sujet ? [`sujet:${sit.sujet}`] : [],
        reactionsAdmissibles: ['soutien_doux_sobre'],
      },
      texte: `C’est tout à fait compréhensible d’être déçue${contexte}. Prends le temps de digérer ça tranquillement, sans pression.`,
    };
  }

  // Question sur un départ ("Tu pars ?" / "Alors, tu t'en vas ?") : gag rare valise UNIQUEMENT après taquinerie
  if (ev.type === 'question_depart') {
    if (sit.etatEmotionnelDarkKami === 'taquine_rose' && sit.etatTravail !== 'annule' && !estSerieux) {
      return {
        decision: {
          instinct: 'preserver_dignite',
          famille: 'mise_en_scene',
          humeurPrincipale: 'valise',
          humeurSecondaire: 'rose',
          situation: 'gag_rare_valise_apres_taquinerie',
          intention: 'jouer_exil_comique_valise_apres_rougeur',
          protection: null,
          faitsUtilises: ['dark_kami:taquine_rose'],
          reactionsAdmissibles: ['mise_en_scene_valise_comique'],
        },
        texte:
          'Parfaitement ! Je prends ma petite valise et je pars en exil orbital loin de vos moqueries… bon, juste derrière le cratère d’en face le temps de ne plus être rose !',
      };
    }
    const raison =
      sit.etatTravail === 'annule'
        ? 'Tu viens d’encaisser une annulation : je reste tranquillement en orbite avec toi.'
        : 'Non, je ne vais nulle part — je reste sur mon orbite avec toi.';
    return {
      decision: {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'douce',
        humeurSecondaire: 'repos',
        situation: 'rassurer_presence_sans_gag_valise',
        intention: 'rester_fidele_sans_blague_deplacee',
        protection: null,
        faitsUtilises: sit.sujet ? [`sujet:${sit.sujet}`] : ['presence_fidele'],
        reactionsAdmissibles: ['presence_calme_fidele'],
      },
      texte: `Non, je ne pars pas. ${raison}`,
    };
  }

  if (ev.type === 'taquinerie_planete_kami_rose') {
    return {
      decision: {
        instinct: 'preserver_dignite',
        famille: 'affective',
        humeurPrincipale: 'rose',
        humeurSecondaire: 'vexe',
        situation: 'taquinerie_planete_kami_rougeur',
        intention: 'nier_rougeur_pique_par_planete_kami',
        protection: null,
        faitsUtilises: ['dark_kami:taquine_rose', 'rivalite_planete_kami'],
        reactionsAdmissibles: ['deni_rougeur_pique'],
      },
      texte:
        'Planète Kami raconte n’importe quoi ! Je ne suis pas « tout rose », c’est une éclipse thermique rare sur mon obsidienne !',
    };
  }

  // Fausse sieste progressive (Astra Section V : 4 étapes vivantes sur "Tu dors ?")
  if (ev.type === 'sommeil_interpellation') {
    const estRonfle = /\bronfles\b/i.test(msg);
    const estBaille = /\bb[aâ]illes\b/i.test(msg);
    const n = sit.compteurSommeilRepete;
    let texte: string;
    if (estRonfle) {
      texte =
        'Je ne ronfle pas, c’est la résonance naturelle de mes cratères ! J’écoute… répète juste la dernière phrase.';
    } else if (estBaille) {
      texte =
        'Ce n’est pas un bâillement, c’est une calibration de mon orbite basse… Bon, d’accord, j’avais un coup de mou.';
    } else if (n === 1) {
      texte = 'Je surveille le château les yeux fermés. Technique avancée.';
    } else if (n === 2) {
      texte = 'Toujours en service. Mon anneau peut témoigner.';
    } else if (n === 3) {
      texte = 'Un œil s’entrouvre. Aucun commentaire superflu.';
    } else if (sit.sujet || sit.difficulteIdentifiee) {
      const rappel = sit.difficulteIdentifiee ?? sit.sujet;
      texte = `Tu vois que j’écoutais : on en était sur ${rappel}. Alors, tu veux reprendre là-dessus ?`;
    } else {
      texte = 'Toujours réveillé, promis — j’écoute dès que tu veux reprendre.';
    }
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'dort',
        humeurSecondaire: estRonfle ? 'vexe' : 'repos',
        situation: n >= 2 ? `fausse_sieste_progression_${Math.min(n, 4)}` : 'somnolence_dark_kami',
        intention: 'nier_sommeil_avec_progression_vivante',
        protection: null,
        faitsUtilises: [`sommeil_compteur:${n}`],
        reactionsAdmissibles: ['progression_fausse_sieste'],
      },
      texte,
    };
  }

  // Refus / fermeture recrutement studio
  if (ev.type === 'refus_ou_fermeture_studio') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'desolee',
        humeurSecondaire: 'douce',
        situation: ev.estFermetureRecrutement ? 'fermeture_recrutement_studio' : 'refus_definitif_studio',
        intention: 'accueillir_mauvaise_nouvelle_avec_empathie_sobre',
        protection: null,
        faitsUtilises: ['resultat:refus_studio'],
        reactionsAdmissibles: ['empathie_sobre_refus'],
      },
      texte: varier(
        'Je suis désolé. Tu avais mis du travail dans ce projet. Ça peut faire mal, ce genre de réponse.',
        'Aïe. C’est dur à recevoir. Tu veux en parler ou laisser le dossier tranquille un moment ?',
        'Je suis désolé que ça se termine comme ça. Tu peux prendre le temps de l’encaisser.',
        'Un refus, ça pique. Il ne résume pas ce que vaut ton travail.',
      ),
    };
  }

  // Clôture / résolution (positif vs clôture négative — toutes paraphrases : "Cette fois, c'est fini.", "Ça y est, j'ai terminé.", "Ça y est, j'ai trouvé la solution !")
  if (ev.type === 'cloture_ou_resolution') {
    if (sit.etatTravail === 'en_attente') {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: null,
          situation: 'clarifier_fin_attente',
          intention: 'verifier_issue',
          protection: null,
          faitsUtilises: ['etat_travail:en_attente'],
          reactionsAdmissibles: ['clarification'],
        },
        texte: 'Tu as eu une réponse, ou tu préfères en rester là pour aujourd’hui ?',
      };
    }
    if (
      sit.etatTravail === 'cloture_negative' ||
      sit.etatTravail === 'annule' ||
      sit.resultatVerifie?.type === 'refus_studio'
    ) {
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'desolee',
          humeurSecondaire: 'douce',
          situation: 'cloture_negative_recrutement_studio',
          intention: 'accompagner_cloture_triste_sans_celebrer',
          protection: null,
          faitsUtilises: ['etat_travail:cloture_negative', 'resultat:refus_studio'],
          reactionsAdmissibles: ['empathie_sobre_cloture_negative'],
        },
        texte: varier(
          'On peut en rester là pour aujourd’hui. Ça a compté, même si ça s’arrête ici.',
          'D’accord. On laisse ce chapitre se fermer à ton rythme.',
          'Ça se termine là. Je suis désolé que la réponse ait été si dure.',
          'On pose le dossier. Tu n’as rien à prouver de plus aujourd’hui.',
        ),
      };
    }

    const pointResolu = ev.elementResolu ?? sit.difficulteIdentifiee;
    const estTrouve = /trouv[eé]|solution/i.test(msg);
    let detailPositif = '';
    if (sit.sujet === 'couleur du ciel') {
      const aSat = sit.elementsTravailMentionnes.some((e) => e.includes('saturation'));
      detailPositif = aSat ? 'sur la couleur du ciel avec ta retouche de saturation' : 'sur la couleur du ciel';
    } else if (pointResolu) {
      detailPositif = estTrouve ? `pour ${pointResolu}` : `après avoir réglé ${pointResolu}`;
    } else if (sit.sujet) {
      detailPositif = `sur ${sit.sujet}`;
    }

    const complement = detailPositif ? ` ${detailPositif}` : '';
    const texte =
      sit.resultatVerifie?.type === 'selection_positive' && !pointResolu
        ? varier(
            'Tu peux souffler. Comment tu te sens maintenant ?',
            'Et voilà. Tu as envie de savourer ça tranquillement ?',
            'Tu veux me raconter la suite ?',
            'On prend un instant pour fêter ça ?',
          )
        : varier(
            'Ça y est, tu as trouvé le bon équilibre' + complement + ' !',
            'Bien joué' + complement + ' ! Tu veux garder une version de ce passage pour comparer ?',
            'Ah, ce déclic' + complement + ' ! Ça valait la peine de s’y arrêter.',
            'Tu as débloqué la situation' + complement + '. Ça fait plaisir à entendre !',
          );

    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'contente',
        humeurSecondaire: 'clin',
        situation: estTrouve ? 'solution_trouvee_difficulte_active' : 'travail_termine_positif',
        intention: 'saluer_resolution_exacte_sans_citer_difficulte_ecartee',
        protection: null,
        faitsUtilises: [
          'etat_travail:termine_positif',
          ...(pointResolu ? [`difficulte_resolue:${pointResolu}`] : []),
          ...(sit.sujet ? [`sujet:${sit.sujet}`] : []),
        ],
        reactionsAdmissibles: ['approbation_fiere_precise'],
      },
      texte,
    };
  }

  // Doute de soi & peur ancrés UNIQUEMENT sur des faits ACTIFS et VÉRIFIÉS (jamais un entretien inventé ou annulé !)
  if (ev.type === 'doute_ou_peur') {
    // 1. Événement annulé (ex. "L'entretien de vendredi est annulé" -> "J'ai peur.")
    if (sit.resultatVerifie?.type === 'evenement_annule') {
      const quoi = formulerPourJoanna(sit.resultatVerifie.detail);
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: 'desolee',
          situation: 'peur_apres_annulation_evenement',
          intention: 'soutenir_apres_annulation_sans_rejouer_evenement_annule',
          protection: null,
          faitsUtilises: [`annule:${quoi}`],
          reactionsAdmissibles: ['soutien_doux_apres_annulation'],
        },
        texte: 'Même quand c’est annulé, la pression peut rester. Qu’est-ce qui t’inquiète le plus maintenant ?',
      };
    }

    // 2. Entretien ACTIF vérifié
    if (sit.resultatVerifie?.type === 'entretien' && sit.resultatVerifie.actif) {
      const jour = sit.resultatVerifie.jour ? ` de ${sit.resultatVerifie.jour}` : '';
      const aPrep = sit.elementsTravailMentionnes.some((e) => e.includes('réponses'));
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: null,
          situation: 'peur_avant_entretien_verifie',
          intention: 'rassurer_sur_entretien_verifie_et_preparation',
          protection: null,
          faitsUtilises: [`resultat:${sit.resultatVerifie.detail}`, ...(aPrep ? ['preparation:reponses'] : [])],
          reactionsAdmissibles: ['soutien_doux_entretien'],
        },
        texte: aPrep
          ? `C’est normal d’avoir le trac avant ton entretien${jour}, mais tu prépares déjà tes réponses sérieusement. Appuie-toi sur tes repères et respire un coup.`
          : `C’est normal d’avoir peur avant ton entretien${jour}. S’ils t’ont invitée, c’est que ton travail les intéresse déjà.`,
      };
    }

    // 3. Concours (dossier terminé ou attente sans réponse) — ZÉRO mention d'entretien !
    if (
      sit.resultatVerifie?.type === 'concours_sans_reponse' ||
      sit.resultatVerifie?.type === 'concours_dossier_fini'
    ) {
      const aReglement = sit.elementsTravailMentionnes.some((e) => e.includes('règlement'));
      const estDossierFini = sit.resultatVerifie.type === 'concours_dossier_fini';
      const nomC = sit.sujet ?? 'ton dossier';
      const estFestival = /festival/i.test(sit.resultatVerifie.detail);
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: estDossierFini ? null : 'desolee',
          situation: estDossierFini ? 'peur_dossier_concours' : 'peur_attente_concours_sans_reponse',
          intention: 'rassurer_sur_concours_sans_inventer_entretien',
          protection: null,
          faitsUtilises: [`resultat:${sit.resultatVerifie.type}`],
          reactionsAdmissibles: ['soutien_doux_concours'],
        },
        texte: estDossierFini
          ? `Avoir peur de rater après avoir bouclé ton dossier pour le ${nomC}, c’est juste le signe que ce projet te tient à cœur. Relis-le calmement à tête reposée avant d’envoyer, tu gardes la main.`
          : estFestival
            ? 'Attendre la réponse du festival peut donner le trac. Pour l’instant, on ne sait rien du résultat.'
            : aReglement
              ? 'Même avec le règlement sous les yeux, attendre la réponse du concours peut faire peur. On peut le poser un moment.'
              : varier(
                  'Attendre une réponse peut vraiment nouer le ventre. Tu veux faire une pause ?',
                  'Ça pèse, cette attente. On peut souffler sans essayer de deviner la réponse.',
                  'Jusqu’à la réponse, il reste de l’incertitude. Qu’est-ce qui te ferait du bien maintenant ?',
                  'Tu as le droit de trouver l’attente difficile. On fait une chose à la fois.',
                ),
      };
    }

    // 4. Doute de soi sur difficulté active (JAMAIS de faux souvenir sur une difficulté écartée !)
    if (sit.difficulteIdentifiee) {
      const point = sit.difficulteIdentifiee;
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: null,
          situation: 'doute_de_soi_contextualise_difficulte_reelle',
          intention: 'soutenir_en_nommant_uniquement_la_vraie_difficulte',
          protection: null,
          faitsUtilises: ['difficulte_active:' + point],
          reactionsAdmissibles: ['soutien_precis_sans_faux_souvenir'],
        },
        texte: varier(
          'Ce qui te résiste, c’est ' + point + '. On peut l’aborder par petits bouts.',
          'Tu as déjà isolé le problème. Pour ' + point + ', un premier essai suffirait.',
          'Une difficulté sur ' + point + ' ne définit pas tout ton travail. Tu veux souffler ?',
          'On peut revenir sur ' + point + ' plus tard. Tu as le droit de faire une pause.',
        ),
      };
    }
    return {
      decision: {
        instinct: 'proteger',
        famille: 'affective',
        humeurPrincipale: 'douce',
        humeurSecondaire: null,
        situation: 'apprehension_exprimee',
        intention: 'soutien_sans_diagnostic',
        protection: null,
        faitsUtilises: [],
        reactionsAdmissibles: ['presence_douce'],
      },
      texte: varier(
        'On ralentit. Qu’est-ce qui te fait le plus peur dans tout ça ?',
        'Tu veux en parler ou souffler un instant ?',
        'Ça a l’air lourd à porter. On peut prendre une chose à la fois.',
        'Je t’écoute. Tu peux commencer par le bout le plus facile à dire.',
      ),
    };
  }

  // Référence ambiguë contextualisée ("Et celle de là-bas ?" / "Et celle qui est là-bas ?")
  if (ev.type === 'reference_ambigue') {
    if (sit.resultatVerifie?.type === 'offres_chateau' && sit.resultatVerifie.actif) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'jauge',
          situation: 'clarification_contextualisee_offres_chateau',
          intention: 'demander_quelle_offre_parmi_celles_verifiees_sans_inventer',
          protection: null,
          faitsUtilises: [`resultat:${sit.resultatVerifie.detail}`],
          reactionsAdmissibles: ['clarification_ancree_offres_verifiees'],
        },
        texte: `Laquelle parmi les ${sit.resultatVerifie.detail} du Château ? Donne-moi le nom du studio ou du poste pour qu’on la regarde sans que j’invente.`,
      };
    }
    if (sit.sujet) {
      const prec = sit.difficulteEcartee.length > 0 ? ` maintenant que ${sit.difficulteEcartee[0]} est réglé` : '';
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'jauge',
          situation: 'clarification_contextualisee_sujet_creatif',
          intention: 'demander_precision_sur_sujet_actif_sans_inventer',
          protection: null,
          faitsUtilises: [`sujet:${sit.sujet}`],
          reactionsAdmissibles: ['clarification_ancree_sujet'],
        },
        texte: `Tu parles d’une autre zone sur ${sit.sujet}${prec}, ou d’une autre scène ? Précise-moi laquelle pour qu’on regarde au bon endroit.`,
      };
    }
  }

  // Cadrage ou changement de sujet
  if (ev.type === 'cadrage_sujet') {
    const cible = ev.detail ?? sit.sujet ?? 'ce sujet';
    const estOffres = /offres/i.test(cible);
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'pense',
        humeurSecondaire: 'clin',
        situation: 'cadrage_sujet_conversation',
        intention: 'fixer_le_sujet_sans_inventer_ni_enregistrer',
        protection: null,
        faitsUtilises: [`sujet:${cible}`],
        reactionsAdmissibles: ['cadrage_clair'],
      },
      texte: estOffres
        ? `D’accord, on se cale sur les ${cible} : dis-moi ce que le Château affiche ou quel critère tu veux regarder.`
        : `D’accord, on passe sur ${cible}. Quel point veux-tu regarder en premier ?`,
    };
  }

  // Révisions & difficultés créatives (UNIQUEMENT sur le tour où l'événement survient !)
  if (ev.type === 'revision_difficulte') {
    if (ev.detail === 'rejet_generique') {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'jauge',
          situation: 'rejet_ancienne_piste_demande_nouvelle_cible',
          intention: 'ecarter_ancienne_piste_et_demander_ce_qui_bloque_vraiment',
          protection: null,
          faitsUtilises: ['revision:piste_ecartee'],
          reactionsAdmissibles: ['ecoute_ouverte_revision'],
        },
        texte: 'D’accord, j’écarte cette piste-là : qu’est-ce qui coince finalement selon toi ?',
      };
    }
    const active = ev.elementActif ?? sit.difficulteIdentifiee ?? 'ce point';
    const ecartee = ev.elementResolu ?? sit.difficulteEcartee[sit.difficulteEcartee.length - 1];
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'prise_en_compte_revision_difficulte',
        intention: 'recaler_analyse_sur_la_nouvelle_difficulte_uniquement',
        protection: null,
        faitsUtilises: [`difficulte_active:${active}`, ...(ecartee ? [`difficulte_ecartee:${ecartee}`] : [])],
        reactionsAdmissibles: ['recalage_technique_precis'],
      },
      texte: varier(
        'On laisse ' +
          (ecartee ?? 'le reste') +
          ' tranquille. Pour ' +
          active +
          ', tu veux tester un peu moins de contraste ?',
        'Alors on se concentre sur ' + active + '. Quel détail te gêne le plus ?',
        'Je reprends. Le point à revoir, c’est ' + active + '. Tu peux comparer deux versions du même plan.',
        'D’accord pour ' +
          (ecartee ?? 'le reste') +
          '. Si tu isoles ' +
          active +
          ', est-ce que le problème se voit encore ?',
      ),
    };
  }

  if (ev.type === 'correction_partielle') {
    const active = ev.elementActif ?? sit.difficulteIdentifiee ?? 'ce point';
    const corrige = ev.elementResolu ?? sit.difficulteEcartee[sit.difficulteEcartee.length - 1];
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'clin',
        situation: 'suivi_correction_partielle',
        intention: 'valider_ce_qui_est_regle_et_cibler_le_reste',
        protection: null,
        faitsUtilises: [`difficulte_active:${active}`, ...(corrige ? [`difficulte_ecartee:${corrige}`] : [])],
        reactionsAdmissibles: ['suivi_precis_reste_a_faire'],
      },
      texte: `Parfait pour ${corrige ?? 'ce qui est réglé'}. Il ne reste donc que ${active} à caler pour boucler proprement.`,
    };
  }

  if (ev.type === 'element_ecarte') {
    const okElem = ev.elementResolu ?? 'ce point';
    const estPluriel = /^les\s/i.test(okElem);
    const estCorrige = /corrig[eé]|r[eé]gl[eé]/i.test(msg);
    const reste = sit.difficulteIdentifiee ? ` Il reste surtout ${sit.difficulteIdentifiee} à affiner.` : '';
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: estCorrige ? 'contente' : 'clin',
        humeurSecondaire: 'jauge',
        situation: 'validation_element_impeccable_ou_corrige',
        intention: 'confirmer_point_solide_sans_confondre_difficultes',
        protection: null,
        faitsUtilises: [`point_fort:${okElem}`],
        reactionsAdmissibles: ['validation_point_solide'],
      },
      texte: estCorrige
        ? `Bonne avancée : ${okElem} ${estPluriel ? 'sont corrigés' : 'est corrigé'}.${reste}`
        : `Tant mieux si ${okElem} ${estPluriel ? 'sont déjà impeccables' : 'est déjà impeccable'}, ça fait un souci en moins.${reste}`,
    };
  }

  if (ev.type === 'difficulte_enoncee') {
    const active = ev.elementActif ?? sit.difficulteIdentifiee ?? sit.sujet ?? 'ce plan';
    if (estSerieux) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'pense',
          situation: 'constat_difficulte_ton_serieux',
          intention: 'cadrer_difficulte_sobrement_sans_blague',
          protection: null,
          faitsUtilises: [`difficulte_active:${active}`, 'ton_demande:serieux'],
          reactionsAdmissibles: ['cadrage_technique_serieux'],
        },
        texte: `D’accord, on la découpe méthodiquement : qu’est-ce qui coince en premier sur ${active} — la composition, la lumière ou le mouvement ?`,
      };
    }
    if (estHumour) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'clin',
          situation: 'constat_difficulte_ton_humour',
          intention: 'aider_avec_humour_leger_planete',
          protection: null,
          faitsUtilises: [`difficulte_active:${active}`, 'ton_demande:humour'],
          reactionsAdmissibles: ['cadrage_technique_humour'],
        },
        texte: `Cette scène fait sa capricieuse ? Classique quand un plan veut voler la vedette à mon anneau doré. Dis-moi quel passage coince sur ${active} et on le démonte ensemble.`,
      };
    }
    const texte = choisirUnique(
      [
        'Pour ' + active + ', qu’est-ce qui te dérange le plus au premier regard ?',
        'Essaie de regarder ' + active + ' en tout petit. Le défaut saute encore aux yeux ?',
        'Une piste pour ' + active + '. Compare le contraste avec le reste du plan.',
        'Et si tu isolais ' + active + ' quelques secondes avant de toucher au reste ?',
        'Qu’est-ce que tu voudrais faire ressortir dans ' + active + ' ?',
      ],
      graine,
      idsDejaUtilisesConv,
      dejaUtiliseesSession,
    );
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'pense',
        situation: 'constat_difficulte_creative',
        intention: 'identifier_levier_technique_precis',
        protection: null,
        faitsUtilises: [`difficulte_active:${active}`],
        reactionsAdmissibles: ['analyse_technique_ciblee'],
      },
      texte,
    };
  }

  if (ev.type === 'retouche_travail') {
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'jauge',
        humeurSecondaire: 'clin',
        situation: 'retouche_saturation_ciel',
        intention: 'valider_ajustement_et_inviter_verification',
        protection: null,
        faitsUtilises: ['sujet:couleur du ciel', 'action:saturation_modifiee'],
        reactionsAdmissibles: ['suivi_retouche_couleur'],
      },
      texte:
        'Bonne piste sur la saturation du ciel : vérifie si l’équilibre des couleurs du ciel te paraît plus juste maintenant.',
    };
  }

  if (ev.type === 'preparation_entretien') {
    const jour = sit.resultatVerifie?.jour ? ` de ${sit.resultatVerifie.jour}` : '';
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'pense',
        situation: 'preparation_reponses_entretien',
        intention: 'encourager_preparation_concrete',
        protection: null,
        faitsUtilises: ['action:preparation_reponses'],
        reactionsAdmissibles: ['encouragement_sobre_preparation'],
      },
      texte: `Bien vu de préparer tes réponses pour ton entretien${jour} : trois exemples courts sur tes plans valent mieux qu’un long discours appris par cœur.`,
    };
  }

  if (ev.type === 'concours_attente') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'desolee',
        humeurSecondaire: 'douce',
        situation: 'concours_envoye_sans_reponse',
        intention: 'constater_attente_concours_sans_inventer',
        protection: null,
        faitsUtilises: ['resultat:concours_sans_reponse'],
        reactionsAdmissibles: ['empathie_attente_concours'],
      },
      texte: varier(
        'L’attente commence à peser. Sans réponse, on ne connaît pas encore l’issue.',
        'Toujours cette attente… On peut regarder ensemble si une date était prévue.',
        'C’est long quand rien ne vient. Pour l’instant, rien ne dit que ce soit un refus.',
        'On reste dans le flou. Tu préfères faire le point ou penser à autre chose un moment ?',
      ),
    };
  }

  if (ev.type === 'concours_reglement') {
    return {
      decision: {
        instinct: 'comprendre',
        famille: 'reflexion',
        humeurPrincipale: 'pense',
        humeurSecondaire: 'clin',
        situation: 'relecture_reglement_concours',
        intention: 'orienter_verification_dates_reglement',
        protection: null,
        faitsUtilises: ['action:relecture_reglement_concours'],
        reactionsAdmissibles: ['conseil_pratique_reglement'],
      },
      texte:
        'Vérifie surtout la date de publication des résultats et les délais de réponse dans le règlement du concours, ça évite de s’inquiéter dans le vide.',
    };
  }

  if (ev.type === 'concours_dossier_termine') {
    const nomC = ev.detail ?? 'concours';
    return {
      decision: {
        instinct: 'aider',
        famille: 'affective',
        humeurPrincipale: 'contente',
        humeurSecondaire: 'clin',
        situation: 'dossier_concours_termine',
        intention: 'saluer_dossier_concours_sans_inventer_entretien',
        protection: null,
        faitsUtilises: [`resultat:concours_dossier_fini:${nomC}`],
        reactionsAdmissibles: ['approbation_fiere_concours'],
      },
      texte: `Dossier bouclé pour le ${nomC} ! C’est du sérieux d’aller jusqu’au bout — prends un moment pour souffler avant de vérifier les derniers détails.`,
    };
  }

  if (ev.type === 'rangement_utile_semantique') {
    return {
      decision: {
        instinct: 'aider',
        famille: 'complicite_protection',
        humeurPrincipale: 'clin',
        humeurSecondaire: 'repos',
        situation: 'rangement_ou_organisation_locale',
        intention: 'saluer_geste_calme_d_organisation',
        protection: null,
        faitsUtilises: ['carnet_inchange'],
        reactionsAdmissibles: ['approbation_sobre_rangement'],
      },
      texte: varier(
        'Un peu de place pour la suite. Bien vu.',
        'Tout à portée de main pour la prochaine fois.',
        'Ça fait du bien de retrouver un peu d’ordre.',
        'Tu prépares le terrain pour la suite.',
      ),
    };
  }

  if (ev.type === 'quotidien_ou_travail_semantique') {
    if (sit.etatTravail === 'cloture_negative' || sit.etatTravail === 'annule') {
      return {
        decision: {
          instinct: 'proteger',
          famille: 'affective',
          humeurPrincipale: 'douce',
          humeurSecondaire: 'desolee',
          situation: 'accompagnement_sobre_apres_refus',
          intention: 'accompagner_geste_de_cloture_sans_minimiser',
          protection: null,
          faitsUtilises: ['etat_travail:cloture_negative'],
          reactionsAdmissibles: ['soutien_sobre_cloture'],
        },
        texte: 'Tu fais bien de refermer ça doucement pour aujourd’hui. Je reste à côté sans te presser.',
      };
    }
    if (sit.etatTravail === 'en_attente') {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'pense',
          humeurSecondaire: 'douce',
          situation: 'suivi_calme_pendant_attente',
          intention: 'accompagner_verification_dates_sans_inventer',
          protection: null,
          faitsUtilises: ['etat_travail:en_attente'],
          reactionsAdmissibles: ['reperes_calmes_attente'],
        },
        texte: /calendrier|dates?|délais?/iu.test(msg)
          ? 'Est-ce qu’une date de réponse figure sur le calendrier ?'
          : 'On laisse le temps passer. Pour l’instant, la réponse reste en suspens.',
      };
    }
    if (estSerieux) {
      return {
        decision: {
          instinct: 'comprendre',
          famille: 'reflexion',
          humeurPrincipale: 'jauge',
          humeurSecondaire: 'pense',
          situation: 'suivi_scene_ton_serieux',
          intention: 'enregistrer_contexte_travail_sobrement_sans_blague',
          protection: null,
          faitsUtilises: [sit.sujet ? `sujet:${sit.sujet}` : 'ton_demande:serieux'],
          reactionsAdmissibles: ['suivi_technique_sobre'],
        },
        texte: `Bien reçu sur ce passage (${ev.detail ?? 'ta scène'}) : dis-moi si tu veux qu’on vérifie le rythme, les appuis ou la lisibilité.`,
      };
    }
    const texteCalme = choisirUnique(
      [
        'Je reste sur mon orbite. Tu me fais signe si tu veux un avis.',
        'Je baisse un peu la lumière de mon anneau. Prends ton temps.',
        'Je reste dans le coin, en orbite tranquille.',
        'D’accord. On prend le temps de voir ce qui vient.',
        'Je t’écoute. Tu veux continuer à me raconter ?',
      ],
      graine,
      idsDejaUtilisesConv,
      dejaUtiliseesSession,
    );
    return {
      decision: {
        instinct: 'retourner_dormir',
        famille: 'disponibilite',
        humeurPrincipale: 'repos',
        humeurSecondaire: 'clin',
        situation: 'presence_calme_quotidien',
        intention: 'accueillir_moment_calme_sans_inventer_ni_enregistrer',
        protection: null,
        faitsUtilises: ['carnet_inchange'],
        reactionsAdmissibles: ['presence_calme_sobre'],
      },
      texte: texteCalme,
    };
  }

  return null;
}
