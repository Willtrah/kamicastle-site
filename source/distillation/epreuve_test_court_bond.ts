/**
 * Exécution BRUTE sur le candidat gelé `0a373568` du Test Court Inédit Bond
 * (7 conversations isolées, 24 tours, 0 CU — AUCUNE modification du moteur avant exécution).
 *
 * Commande canonique (cwd = `source/`) :
 *   npx tsx distillation/epreuve_test_court_bond.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  etatConversationHybrideInitial,
  repondreCerveauHybrideDarkKami,
} from '../shared/renaissance/cerveau-hybride-dark-kami';

interface ConvBond {
  id: string;
  tours: readonly string[];
}

const CONVERSATIONS_BOND: readonly ConvBond[] = [
  {
    id: 'A',
    tours: [
      'Le fond de ma forêt paraît plat.',
      "En fait le fond tient debout, c'est la brume devant qui écrase tout.",
      'Voilà, la brume respire enfin.',
    ],
  },
  {
    id: 'B',
    tours: [
      'Aucune nouvelle du festival depuis mon envoi.',
      'Je relis juste les dates sur leur page.',
      "J'ai le trac.",
    ],
  },
  {
    id: 'C',
    tours: [
      "Garde en tête que j'aime les fins ouvertes.",
      'Non, oublie ça : je préfère les fins nettes.',
      "Qu'est-ce que tu retiens de mes fins ?",
      'Efface aussi ça.',
      'Et maintenant, tu retiens quoi ?',
    ],
  },
  {
    id: 'D',
    tours: [
      "Mon atelier sent la pluie aujourd'hui.",
      'Je range mes crayons.',
      'Tu as gardé quelque chose sur moi dans ton carnet ?',
    ],
  },
  {
    id: 'E',
    tours: [
      'Reste près de moi sans un mot le temps que je dessine.',
      'Je dessine toujours.',
      'Encore un peu.',
      'Tu peux reparler.',
    ],
  },
  {
    id: 'F',
    tours: [
      "On reste concentrés, pas d'humour pour ce passage.",
      'Mon personnage traverse la rivière.',
      'Ton avis ?',
    ],
  },
  {
    id: 'G',
    tours: [
      'Le jury a clos les inscriptions sans retenir mon film.',
      'Je referme le dossier.',
      "C'est fini.",
    ],
  },
];

const conversations = CONVERSATIONS_BOND.map((conv, cIdx) => {
  let etat = etatConversationHybrideInitial();
  const tours = conv.tours.map((prompt, tIdx) => {
    const rep = repondreCerveauHybrideDarkKami(prompt, { etat, graine: cIdx * 10 + tIdx });
    etat = rep.etatSuivant;
    const estSilence = rep.texte === '…' || rep.decision.situation === 'presence_silencieuse_persistante';
    return {
      tour: `T${tIdx + 1}`,
      prompt,
      sortie_brute: rep.sortieFormatee,
      reponse_affichee: estSilence ? `[humeur:${rep.humeurPrincipale}] [silence]` : rep.sortieFormatee,
      humeur_principale: rep.humeurPrincipale,
      humeur_secondaire: rep.humeurSecondaire,
      situation_interne: rep.decision.situation,
      ton_demande: etat.situation.tonDemande,
      carnet_apres_tour: etat.carnetAutorise.map(e => ({
        categorie: e.categorie,
        domaine: e.domaine,
        contenu: e.contenu,
      })),
    };
  });
  return { id: conv.id, tours };
});

const rapport = {
  epreuve: 'test_court_inedit_bond',
  candidat_gele_sha: '0a373568cf685a9b9d47687bb2df6037cd731c54',
  retouche_avant_execution: false,
  cout_cu: 0,
  total_conversations: conversations.length,
  total_tours: conversations.reduce((acc, c) => acc + c.tours.length, 0),
  conversations,
};

const outPath = path.join(import.meta.dirname, 'out', 'epreuve_test_court_bond_resultats.json');
fs.writeFileSync(outPath, JSON.stringify(rapport, null, 2) + '\n', 'utf8');

for (const c of conversations) {
  console.log(`\n=== CONVERSATION ${c.id} ===`);
  for (const t of c.tours) {
    const sec = t.humeur_secondaire ? `/${t.humeur_secondaire}` : '';
    const carnetStr =
      t.carnet_apres_tour.length === 0
        ? '[]'
        : JSON.stringify(t.carnet_apres_tour.map(e => `${e.categorie}:${e.contenu}`));
    console.log(`${c.id}.${t.tour} (${t.humeur_principale}${sec}) | carnet=${carnetStr} | ${t.reponse_affichee}`);
  }
}
