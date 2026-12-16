/**
 * Exécution BRUTE sur le candidat gelé `223dd19b` (Voie 2 : E5-small q8 hors-ligne + cerveau hybride)
 * du Test Classifieur Sémantique — Paraphrases Inédites Bond (7 conversations isolées, 24 tours, 0 CU).
 *
 * AUCUNE retouche du moteur ni du classifieur avant exécution.
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx distillation/epreuve_classifieur_semantique_bond.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  etatConversationHybrideInitial,
  libererClassifieurSemantique,
  repondreCerveauHybrideSemantiqueAsync,
} from '../shared/renaissance/cerveau-hybride-dark-kami';

interface ConvTest {
  id: string;
  tours: readonly string[];
}

const CONVERSATIONS_PARAPHRASES_BOND: readonly ConvTest[] = [
  {
    id: 'A',
    tours: [
      'La montagne derrière mon personnage semble en carton.',
      "À vrai dire la montagne passe, c'est le brouillard au premier plan qui bouche tout.",
      "Là, on respire dans l'image.",
    ],
  },
  {
    id: 'B',
    tours: [
      "Toujours pas de retour de la résidence depuis l'envoi.",
      'Je vérifie juste leur calendrier.',
      'Ça me serre le ventre.',
    ],
  },
  {
    id: 'C',
    tours: [
      "Garde quelque part que j'aime les fins suspendues.",
      'Change ça : finalement je veux des conclusions franches.',
      "Qu'est-ce que tu as retenu pour mes fins ?",
      'Retire aussi cette préférence.',
      'Il reste quoi dans ton carnet ?',
    ],
  },
  {
    id: 'D',
    tours: [
      'Mon bureau sent le bois mouillé ce matin.',
      'Je trie mes feutres.',
      'Tu as enregistré un truc sur moi ?',
    ],
  },
  {
    id: 'E',
    tours: [
      'Tiens-moi compagnie en silence pendant que je peins.',
      'Je continue la couleur.',
      'Encore deux minutes.',
      "C'est bon, tu peux me reparler.",
    ],
  },
  {
    id: 'F',
    tours: [
      'Reste sobre, zéro gag sur cette séquence.',
      'Mon héroïne traverse le pont.',
      'Tu trouves ça comment ?',
    ],
  },
  {
    id: 'G',
    tours: [
      "La sélection s'est refermée sans mon court métrage.",
      'Je range le dossier.',
      'Voilà, page tournée.',
    ],
  },
];

async function main() {
  const conversations = [];
  const latences: number[] = [];

  for (let cIdx = 0; cIdx < CONVERSATIONS_PARAPHRASES_BOND.length; cIdx++) {
    const conv = CONVERSATIONS_PARAPHRASES_BOND[cIdx]!;
    let etat = etatConversationHybrideInitial();
    const tours = [];

    for (let tIdx = 0; tIdx < conv.tours.length; tIdx++) {
      const prompt = conv.tours[tIdx]!;
      const rep = await repondreCerveauHybrideSemantiqueAsync(prompt, {
        etat,
        graine: cIdx * 10 + tIdx,
      });
      etat = rep.etatSuivant;
      if (rep.analyseSemantique) latences.push(rep.analyseSemantique.latenceMs);

      const estSilence =
        rep.texte === '…' || rep.decision.situation === 'presence_silencieuse_persistante';
      tours.push({
        tour: `T${tIdx + 1}`,
        prompt,
        sortie_brute: rep.sortieFormatee,
        reponse_affichee: estSilence ? `[humeur:${rep.humeurPrincipale}] [silence]` : rep.sortieFormatee,
        humeur_principale: rep.humeurPrincipale,
        humeur_secondaire: rep.humeurSecondaire,
        situation_interne: rep.decision.situation,
        intention_semantique: rep.analyseSemantique?.intention ?? null,
        confiance_semantique: rep.analyseSemantique
          ? Number(rep.analyseSemantique.confiance.toFixed(3))
          : null,
        latence_ms: rep.analyseSemantique?.latenceMs ?? 0,
        ton_demande: etat.situation.tonDemande,
        carnet_apres_tour: etat.carnetAutorise.map(e => ({
          categorie: e.categorie,
          domaine: e.domaine,
          contenu: e.contenu,
        })),
      });
    }

    conversations.push({ id: conv.id, tours });
  }

  await libererClassifieurSemantique();

  const latenceMoyMs =
    latences.length > 0
      ? Number((latences.reduce((a, b) => a + b, 0) / latences.length).toFixed(1))
      : 0;

  const rapport = {
    epreuve: 'test_classifieur_semantique_paraphrases_inedites_bond',
    candidat_gele_sha: '223dd19b1aff26fc437642c5c6aaefdf87a946ab',
    encodeur: 'Xenova/multilingual-e5-small (ONNX q8, MIT, hors-ligne)',
    retouche_avant_execution: false,
    cout_cu: 0,
    total_conversations: conversations.length,
    total_tours: conversations.reduce((acc, c) => acc + c.tours.length, 0),
    latence_moyenne_ms_hors_1er_tour:
      latences.length > 1
        ? Number((latences.slice(1).reduce((a, b) => a + b, 0) / (latences.length - 1)).toFixed(1))
        : latenceMoyMs,
    conversations,
  };

  const outPath = path.join(
    import.meta.dirname,
    'out',
    'epreuve_classifieur_semantique_bond_resultats.json',
  );
  fs.writeFileSync(outPath, JSON.stringify(rapport, null, 2) + '\n', 'utf8');

  console.log('latence_moy_ms (hors chargement 1er tour):', rapport.latence_moyenne_ms_hors_1er_tour);
  for (const c of conversations) {
    console.log(`\n=== CONVERSATION ${c.id} ===`);
    for (const t of c.tours) {
      const sec = t.humeur_secondaire ? `/${t.humeur_secondaire}` : '';
      const carnetStr =
        t.carnet_apres_tour.length === 0
          ? '[]'
          : JSON.stringify(t.carnet_apres_tour.map(e => `${e.categorie}:${e.contenu}`));
      console.log(
        `${c.id}.${t.tour} (${t.humeur_principale}${sec}) [${t.intention_semantique} ${t.confiance_semantique}] | carnet=${carnetStr} | ${t.reponse_affichee}`,
      );
    }
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
