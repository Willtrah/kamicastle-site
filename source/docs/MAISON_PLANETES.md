# Parler à Kami et Dark Kami sur le PC

## Ouvrir les salons

Le lanceur `Planetes.cmd` dans le dossier `source` démarre le modèle et la page sur ce PC. Garde sa fenêtre ouverte. L'adresse locale de [Dark Kami](http://127.0.0.1:4147/#dark-kami) et celle de [Kami](http://127.0.0.1:4147/#kami) fonctionnent tant que la maison tourne. Aucune tâche de démarrage Windows n'est installée. Après un redémarrage, relance ce fichier.

- **Gemma 4 E4B** est le choix par défaut. Le modèle se charge au lancement puis libère sa mémoire après huit minutes sans activité. Le premier message à froid peut prendre environ une minute.
- Pour privilégier la vitesse, ferme le lanceur puis exécute `Planetes.cmd rapide` depuis le même dossier. Cette variante utilise Gemma 4 E2B.
- « Réflexes locaux » signale une réponse écrite par les règles du château. Le nom du modèle après une réponse indique qu'il a réellement généré ce texte. Les demandes de silence, les notes et les protections passent par les règles. « Nouveau fil » puis « Effacer » réinitialise la discussion et le carnet. Passer à l'autre planète ferme aussi le fil.
- Les voix existantes s'appuient sur des extraits enregistrés. La conversation libre reste principalement écrite.
- L'ancien parcours E5, qui nécessite le téléchargement des ressources du classifieur, reste accessible sur [le PC](http://127.0.0.1:4147/#dark-kami-e5).

## Où vont les messages

Le site local communique avec le serveur sur la boucle locale IPv4 du PC. Aucune écoute sur le réseau domestique. Un téléphone qui ouvre une adresse de boucle locale contacte le téléphone lui-même. Une publication du code web ne publie ni les poids ni le service. Depuis le site une fois mis à jour, « Relier ce PC » demande à joindre la maison sur la machine du navigateur.

Le serveur accepte les deux origines exactes prévues, contrôle le type et le volume des tours, fixe le rôle et le modèle et ne propose aucune action à l'IA. Les messages ordinaires et au maximum cinq paires précédentes du fil sont traités sur la machine, dans une limite totale de 2 450 caractères. Ni profil privé, ni accès aux annonces, ni outil d'envoi. Le carnet est local à la page. Les règles masquent les secrets reconnus avant inférence mais ne garantissent pas la détection de toute information sensible. Ne saisis pas de secrets. Une réponse générée peut contenir des erreurs.

## Préparer une autre installation

Utiliser Node 22, les dépendances du projet, un build terminé et Ollama avec les poids installés dans le dossier `modeles-planetes` voisin du dépôt. La variable `KAMI_MODELES` permet de choisir ce dossier. Le lanceur a besoin de la commande `ollama` dans le PATH. Il démarre une instance à part sur `127.0.0.1:11462`. Les identifiants locaux mesurés sont `gemma4:e4b` (dc35e8d9c606) et `gemma4:e2b` (b37049369adf). Un tag distant peut changer. Le lanceur ne télécharge rien. Vérifier les identifiants avant de comparer des machines.

Pour les vérifications, exécuter `npm run check`, `npm run test`, `node --test scripts/maison-planetes.test.mjs` et `npm run build`. Les tests de dialogue utilisent un générateur factice. La recette manuelle exige de vérifier, dans chacun des deux salons, une réponse générée à une consigne inédite, une correction, un silence et l'effacement du fil. Les épreuves réservées restent distinctes de cette recette.
