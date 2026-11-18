# Planète Kami — phase 2 : recette et reprise

18 novembre 2026 · branche `feat/planete-kami-voix-vivante-phase1` · [PR #99](https://github.com/Willtrah/kamicastle-site/pull/99).

## Voix réellement implémentée

Le texte affiché est transmis sans substitution au moteur local. La segmentation conserve chiffres, ponctuation et noms ; elle évite les pauses après les titres et initiales usuels et privilégie une proposition complète pour les phrases longues. Trois rythmes sont conservés sur cet appareil : plus posé, naturel, plus enjoué. La hauteur reste liée à une émotion modérée, sans changement artificiel de timbre à chaque phrase.

Les voix françaises locales sont recherchées au lancement, à leur événement de chargement, au retour dans la fenêtre et sur demande. Une vérification bornée à 1,5 seconde couvre les moteurs qui chargent leur catalogue sans événement. Un moteur resté en pause après annulation est repris au début de la nouvelle demande. Arrêt, remplacement, fermeture, silence général et onglet caché nettoient les callbacks et délais. Les réponses avancées périmées sont invalidées.

« Écouter avec ces réglages » lit la réponse visible. Aucun texte de démonstration ou MP3 générique ne la remplace. Les enregistrements existants restent disponibles pour leurs répliques fixes. La lecture automatique demeure désactivée par défaut. Sans voix locale, la recherche et les réponses écrites restent accessibles.

## Vérifications disponibles

| Environnement / contrôle | Résultat observé | Limite |
| --- | --- | --- |
| Chromium Linux, interface réelle | Recherche layout Paris CDI, résultats approchants et critères manquants, historique, ouverture d'une fiche Fortiche, réglage du rythme conservé après navigation | Aucune candidature envoyée ; aucun appel avancé payant déclenché |
| Largeurs CSS 320, 390, 430 et 1440 px | Commandes sous le texte, défilement interne, saisie accessible, absence de débordement horizontal dans le panneau mesuré | Fenêtres/iframe de recette, pas des téléphones physiques |
| Moteur vocal de ce Chromium | Aucune voix française locale proposée ; bouton Écouter puis secours écrit accessible | Pas d'écoute réelle possible ; naturel, timbre et durée audio non certifiés |
| Moteur vocal simulé (Vitest) | Texte exact, segmentation, rythme, événements, pause/reprise, retards, erreurs, mute, fermeture, propriétaire audio et nettoyage | Ne prouve pas le comportement d'un moteur iOS ou Android |
| Mouvement réduit | Calcul de bouche immobile testé ; abonnement à la préférence système et absence de cœurs/rebonds dans le code | Lecteur d'écran, réglage système réel et performances physiques restent à vérifier |
| Android, iOS, Safari, Windows | Non disponibles pour cette recette | À tester avant de déclarer leur validation |

Les événements `boundary` dépendent du moteur ; la bouche suit les événements disponibles, sans promesse de synchronisation phonétique. Référence technique : [Web Speech API](https://webaudio.github.io/web-speech-api/#tts-section), notamment `cancel`, `resume`, `getVoices`, `voiceschanged` et `localService`.

## Tests automatisés

Passage complet du 18 novembre après émotions et module mémoire : **351/351, 37 fichiers, `npm test` avec son délai normal**, TypeScript et build réussis. Les CI de `a64fea3` (voix) et `aa90804` (expressions) sont vertes. Le timeout antérieur décrit ci-dessous est conservé comme historique, non reproduit sur ce passage.

Recette complémentaire : les compliments et découragements explicites reçoivent leurs réponses tendres sans modifier les offres sélectionnées. Recherche Paris/layout/CDI : trois approchantes et CDI manquant. Réglage Plus enjoué sélectionné, retour écrit sans voix française confirmé, panneau à 320 px mesuré sans débordement horizontal (208/208 px). [Capture réelle](recette/planete-kami-soul-phase2.jpg). Le compagnon flottant historique peut chevaucher la scène et des commandes ; la recette tactile globale n'est donc pas déclarée complète.

- Socle `9844e76` : CI GitHub réussie, 314 tests, TypeScript, build et contrôles PHP existants, dont syntaxe de l'API Planète Kami.
- Lot rythme/chargement : 319 tests sur 35 fichiers avec `npm test -- --testTimeout=15000`, TypeScript et build réussis. 32 tests ciblés voix/segmentation/intégration réussis.
- Limite locale connue : le test préexistant de sélection de 28 candidatures dépassait 5 secondes (313/314 au lot précédent). Il réussit avec 15 secondes ; aucun test métier ni réglage CI modifié pour masquer ce délai. La CI conserve son délai normal.
- PHP absent de l'environnement local : contrôles exécutés en CI, pas présentés comme des tests locaux.

## Suite de la recette

Sur chaque appareil réellement disponible : écouter une réponse courte puis longue avec nombres et noms ; changer de rythme et de voix ; arrêter, relancer, changer de dimension, masquer l'onglet ; essayer sans voix/son ; contrôler clavier, lecteur d'écran et mouvement réduit. Noter appareil, navigateur, voix exacte et résultat. Ne pas multiplier les essais identiques sans défaut nouveau.

Les fondations de personnalité et mémoire sont décrites dans [KAMI_SOUL_ENGINE.md](KAMI_SOUL_ENGINE.md). Aucun déploiement, service payant ou Dark Kami n'est inclus.
