# Planète Kami — phase 1 : voix fidèle et présence douce

## Black Flag II — une petite pause

« Petite pause » met la voix, les commentaires automatiques et la tournée des offres en repos. Une demande suivante conserve les critères et reprend la conversation. La confirmation et la reprise se lisent en silence. En cas de joie ou de timidité, une fleur à cinq pétales accompagne une réponse et le portrait la garde dans le fil. Le mouvement réduit utilise une fleur fixe. La colonne du portrait suit sa largeur réelle, y compris à 44 pixels, pour préserver l’espace avant la première lettre.

## 18 novembre — le visage de la bulle

La bouche du portrait s’ouvre pendant la parole et se ferme entre les segments. Une bulle du fil reprend l’émotion de son propre message. Six visages distinguent notamment timidité, curiosité et réconfort à petite largeur. Les mouvements suivent la préférence système. Quand une personne annonce avoir obtenu un entretien, Kami accueille la nouvelle avec joie et conserve la sélection. Les questions, souhaits et négations suivent le dialogue habituel.

## Reprise Genesis du 18 novembre

En recette Chromium, une recherche de storyboard avec la préférence Paris a affiché neuf annonces du catalogue local. Le carnet confirme son origine, l’exporte, permet de la corriger puis de l’oublier. Le phonème exact, le timbre et les appareils physiques restent à contrôler. Captures dans docs/recette et contrats dans KAMI_SOUL_ENGINE.md.

Date : 17 novembre 2026. Base : `8243f9dcee5f8b129069b366024d9cf121db571c`.
Branche : `feat/planete-kami-voix-vivante-phase1`. Revue uniquement ; aucune fusion ni publication autorisée.
La PR #97 conserve la bible de Dark Kami. Son prototype applicatif possède sa propre PR #100.

Sauvegarde initiale : [`bf338a3`](https://github.com/Willtrah/kamicastle-site/commit/bf338a3b83572f348418a9247355fe57c2d02faf), [PR #99](https://github.com/Willtrah/kamicastle-site/pull/99). La reprise phase 2 conserve ce socle et stabilise les interruptions et les petites largeurs avant de préparer le futur moteur modulaire.

## Audit de l'existant

| Élément | Constat | Conséquence |
| --- | --- | --- |
| `client/src/utils/voix-kami.ts` | 40 MP3 locaux, annoncés par le code comme EloiseNeural ; inventaire et alias centralisés | Timbre stable pour les répliques enregistrées, vocabulaire figé |
| `choisirCleVoixKami` / ancien `dire` | Choix par mots-clés et issue de recherche, sans synthèse du texte | Nombres, studios, négations et réponses libres ne sont pas réellement lus |
| `derniereIssue` | État global partagé entre appels | Une petite phrase pouvait hériter de l'issue d'une recherche précédente |
| `PlaneteKami.tsx` | `reponse(r, true)` ajoutait un détail oral ; le MP3 le remplaçait ensuite | Texte affiché et contenu oral pouvaient diverger |
| Visage Canvas | Humeurs déclenchées au retour de la recherche, puis décroissance temporelle | Aucun lien avec le début, la pause ou la fin de la voix |
| Canal sonore | Un seul locuteur ; arrêt du MP3 au mute, à l'onglet caché et en sortie de Sakura | Socle conservé pour la synthèse dynamique |
| Dialogue local | Moteur déterministe de critères, classement et résultats approchants | À préserver : ne pas inventer d'offre ou masquer les critères manquants |
| Dialogue avancé PHP | Anciennes consignes interdisant toute formule affective | Ton de Planète Kami isolé et réaccordé à la demande actuelle, sans changer celui de l'assistante privée |

L'audit est un audit du code, de l'inventaire et des événements. Aucune transcription sonore des MP3 n'est certifiée. Leur nom ne prouve pas leur texte exact : ils ne constituent donc pas un secours fidèle pour une réponse dynamique arbitraire.

## Prototype livré

- `parlerReponseKami(texte, options)` lit le texte affiché, sans ajout, résumé, remplacement par mots-clés ni troncature. Les phrases longues sont découpées ; chiffres, studios et ponctuation restent conservés.
- Voix françaises uniquement, avec `localService === true`. Choix parmi les voix installées, chargement tardif par `voiceschanged`, et repli borné si aucune voix n'arrive. Aucun fournisseur vocal, clé API, téléchargement de modèle ni service payant ajouté.
- Quatre nuances : douce, joyeuse, rassurante, curieuse. Débit et hauteur varient modestement ; ce n'est ni un clone d'Eloise ni une garantie de voix neuronale identique sur tous les appareils.
- Le texte reste toujours affiché. « Écouter » / « Arrêter », sélection de voix et lecture automatique facultative, désactivée par défaut. Le bouton général Son reste prioritaire. Seules les préférences de voix sont conservées en localStorage.
- Les MP3 et leurs anciens appels restent disponibles pour les autres répliques fixes. En cas d'absence de voix, erreur, blocage autoplay ou délai dépassé, la réponse dynamique reste **à l'écrit**, avec un statut accessible et une possibilité de réessayer. Aucun MP3 générique ne prétend lire la réponse.
- Un canal commun empêche MP3 et synthèse de se superposer. Le nettoyage d'un ancien locuteur ne coupe pas son successeur. Les événements tardifs sont ignorés.
- Une réponse de recherche devenue périmée après fermeture, nouvelle discussion ou rappel de l'historique est ignorée avant toute lecture. La dictée ne renvoie pas sa transcription finale lors du démontage.
- Les commandes sont sous la réponse pour préserver sa largeur sur mobile. La zone de dialogue défile lorsque nécessaire, réserve une place au visage et conserve le champ de saisie en bas. Les pistes approchantes reçoivent une émotion rassurante.
- Les événements réels de début, mots, pause, reprise et fin pilotent une référence lue dans la boucle Canvas existante. Aucun analyseur audio, timer d'animation ou bibliothèque supplémentaire. Sans événement de mot, bouche discrètement ouverte pendant l'énoncé ; aucune prétention de synchronisation phonétique.
- Mouvement réduit : bouche immobile, pas de nouveau rebond ni de cœurs de chatouille ; préférence suivie à chaud. Les plafonds mobiles de résolution et de cadence restent en place.
- Les salutations locales et les consignes avancées de la planète sont tendres, innocentes et amicales. Ni sarcasme ni imitation de Dark Kami. Les faits métier et les actions restent séparés du ton.

Les appels de raisonnement avancé déjà configurés ne sont pas multipliés par la lecture ; la voix n'appelle pas Claude. La dictée existante reste distincte de la synthèse et dépend de son propre service navigateur.

## Contrôles et limites

- Avant sauvegarde : `npm run check`, `npm test`, `npm run build` et `git diff --check`.
- 309 tests Vitest réussis au premier passage complet, dont 22 nouveaux contrôles : fidélité des segments, nombres et noms, états vocaux, voix distantes refusées, retard des voix, erreurs, mute, visibilité, remplacement des locuteurs, recherche, historique et réponse avancée simulée.
- Navigation locale vérifiée dans Chromium : Nexus, Planète Kami, recherche « layout à Paris en CDI », critères manquants et annonces approchantes. Le navigateur de recette ne possède pas de voix française locale : le secours écrit s'affiche correctement ; aucune qualité audio réelle n'est certifiée.
- Construction locale réussie. Exécutable PHP absent localement. La CI du premier commit est verte ; le lot suivant ajoute explicitement `php -l client/public/planete/api.php`, en plus des tests de veille existants.
- Recette mobile commencée avec un document de 390 px dans une iframe ; ne pas confondre avec un téléphone physique. Pas de mesure Lighthouse, CLS ou de consommation réelle sur iPhone/Android déclarée.

## Recette avant fusion

1. Ouvrir Nexus → Planète Kami. Chercher un métier, une ville et un contrat ; comparer exactement le texte affiché et la lecture.
2. Essayer « merci », zéro résultat puis « merci », résultats approchants, « Tout voir », historique, nouvelle discussion et lien vers une annonce.
3. Choisir une voix locale, activer puis désactiver la lecture automatique ; son coupé, arrêt, onglet caché, changement de dimension et retour.
4. Tester Safari/iOS et Chrome/Android, avec et sans voix française installée ; contrôler les nombres, noms propres, longs textes et blocages de démarrage après une réponse asynchrone.
5. Contrôler 320 / 390 / 430 / 1440 px, clavier, lecteur d'écran, grandes polices et mouvement réduit activé avant et pendant la lecture. Vérifier qu'aucune commande ne masque les offres.
6. Écoute artistique avec le propriétaire : douceur, timbre, rythme et expressivité. Toute future voix distante ou payante exige une autorisation spécifique.

## Reprise et retour arrière

La première sauvegarde est un point de reprise, pas une validation artistique définitive. Consulter la PR et ses commits avant de reprendre. Continuer par petites étapes et pousser après chaque lot vérifié. Le secours sans audio est immédiatement disponible en désactivant la lecture automatique ; aucun changement serveur n'est requis. Un retour complet utilise le revert du commit de fonctionnalité après revue, jamais une réécriture de `main`.

Documentation API consultée : [voix locales](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService), [chargement des voix](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/voiceschanged_event), [événements de mots](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/boundary_event). Le timbre, la prosodie et les événements disponibles dépendent du navigateur et du moteur installé.

