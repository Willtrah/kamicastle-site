# Catalogue et porte de KAMI, 26 novembre 2026

## Ce qui est arrivé aux annonces

Les journaux de collecte comptent 649 offres le 22 novembre, 496 le 23, puis 419 et 309 le 25. Le 26 à 09 h 37 (Paris), le site donnait 310 offres actives. Les journaux de ces passages conservent les totaux. Ils ne donnent pas le motif individuel de chacune des 153 et 110 sorties.

| Observation | Conséquence établie |
| --- | --- |
| Adzuna avait lu 16 recherches sur les 30 de sa rotation au passage observé. | Une annonce pouvait être absente d'un passage alors que sa source fonctionnait. |
| Le collecteur conservait une absence ordinaire sept jours, une panne soixante-douze heures. Plusieurs sources renvoyaient 403 ou 404. DataForSEO indiquait « Payment Required » et SerpApi avait atteint son seuil de pause. | Les délais, les résultats partiels et les quotas pouvaient évincer un poste sans preuve de clôture. |
| Le collecteur dérivait ses identifiants de l'URL de suivi. Parmi les 3 807 fiches archivées du matin, 2 300 liens Careerjet correspondaient à 54 combinaisons de titre, employeur, ville et pays. | Le nombre d'identifiants retirés surestime celui des postes distincts. Une même combinaison peut aussi correspondre à deux recrutements. |
| Avant la correction, une collecte pouvait remplacer le catalogue entier, sans référence privée indépendante. La date limite du diffuseur disparaissait après la normalisation. | Un lot incomplet pouvait devenir le nouveau point de départ. |

Les archives d'exécution des [22 novembre](https://github.com/Willtrah/kamicastle-site/actions/runs/45134263318) et [25 novembre](https://github.com/Willtrah/kamicastle-site/actions/runs/45707849482) complètent ce constat.

La sauvegarde privée du 19 novembre à 21 h 48 (Paris) contenait 554 lignes actives. Sur les 370 lignes qui ne figuraient plus sous le même identifiant le 27 novembre à 00 h 05, 275 provenaient de Google Jobs via DataForSEO, 47 d'Adzuna et 28 de Careerjet. Parmi ces 370 lignes, 39 combinaient un titre, un employeur, un pays et une ville encore présents dans le catalogue. Un intitulé similaire ne suffit pas à établir qu'un poste reste ouvert. La comparaison ne permet pas de reconstituer la composition exacte de chacun des deux passages intermédiaires. [Comparaison sur le serveur](https://github.com/Willtrah/kamicastle-site/actions/runs/45908677419)

## Production

Le domaine utilise la racine cPanel isolée `/home/jaunbxbm/kami-chateau-genesis`. Le test HTTPS a couvert la session, sa fermeture, les archives HTML, les scripts, les styles, le catalogue, l'API et le retrait du service worker. Le compte a conservé les trois boîtes et leurs redirections. Le propriétaire doit encore saisir son mot de passe dans le terminal cPanel avec `python3 ~/.kami-porte-genesis/choisir-mot.py`. La seule empreinte retrouvée dans les emplacements du seuil correspond à la recette. [Test de la porte](https://github.com/Willtrah/kamicastle-site/actions/runs/45810509884) · [Contrôle du domaine et du courrier](https://github.com/Willtrah/kamicastle-site/actions/runs/45868086661)

À 18 h 38 (Paris), la lecture de 15 flux employeurs a retrouvé deux postes Playson dans les archives, Senior 2D Artist et Senior 2D Animator. Les fiches ont retrouvé leurs liens de candidature directs. Douze autres postes de ces flux étaient déjà présents. La production est passée de 313 à 315 offres à cette étape et le secours affichait le même contenu par identifiant. [Relecture et installation](https://github.com/Willtrah/kamicastle-site/actions/runs/45869163800)

À 18 h 43, une collecte privée complète a produit 324 fiches. Trois absences demandaient une nouvelle vérification. Cinq sources ont signalé une difficulté. La planification cPanel de KAMI s'exécute toutes les six heures, avec les connecteurs à crédits suspendus pour ce traitement. [Attestation privée de la collecte](https://github.com/Willtrah/kamicastle-site/actions/runs/45870267023)

Le 27 novembre, la recette a confirmé 324 fiches identiques champ par champ dans l'API et le secours, sans doublon d'identifiant. Les deux Playson sont restées visibles après la collecte complète. Les 434 anciennes copies KAMI identifiées dans l'ancienne racine sont conservées dans `~/.kami-secours-vii-45804511669/copies-kami-vii/` avec leur manifeste de restauration. Quatre anciennes pages KAMI redirigent vers l'entrée canonique. Les 14 fichiers de la racine principale contrôlés pour les autres applications, dont sa configuration Apache, ont conservé leurs octets. Le travailleur hors-ligne de l'ancienne copie a été remplacé par celui du retrait. Un appareil hors connexion ne reçoit ces instructions qu'au prochain contact avec le site. [Recette des copies](https://github.com/Willtrah/kamicastle-site/actions/runs/45908677419)

La recette FTPS a listé les fichiers et reconnu la racine du compte de publication grâce au chargeur du château. Le transfert public ordinaire est limité à cette racine dans les workflows de la branche principale. Le fichier Apache, les données de veille, les secrets et l'identité FTP de Claude sont préservés. [Test FTPS](https://github.com/Willtrah/kamicastle-site/actions/runs/45908677414) · [Configuration active](https://github.com/Willtrah/kamicastle-site/commit/4c665667534bce4ef5b8ce6165f3861a8ae9cdd7)

Les 144 chemins recensés de la livraison, dont les points d’entrée de la chambre et de la veille, ont chacun renvoyé HTTP 401 et no-store sans session. Le service worker de retrait est servi séparément pour mettre à jour les périphériques. [Vérification des 144 chemins](https://github.com/Willtrah/kamicastle-site/actions/runs/45909229131)

Le suivi privé se poursuit à chaque collecte dans `~/kami_prive/veille/revue-archives.json`. Il conserve une entrée par identifiant, y compris les anciennes annonces encore impossibles à confirmer. Une ligne apparaît deux fois dans le relevé historique. La file suit 369 identifiants absents, pour 370 lignes de la sauvegarde. [Initialisation du suivi](https://github.com/Willtrah/kamicastle-site/actions/runs/45909596216)

## Reprise par le prochain agent

Les fichiers `snapshot.json`, `catalogue-reference.json`, `dernier-cron.json` et les journaux mensuels `qualite-AAAA-MM.jsonl` sont hors web dans `~/kami_prive/veille/`. La référence fiable reste disponible tant qu'un retrait manque d'explication. Les absences anciennes vont dans la file de vérification. Les dates de clôture et les retraits avérés priment sur la conservation. Les identifiants de suivi tournants ne sont rapprochés que pour un poste non ambigu de même employeur, titre, pays, ville et date.

Les références précédant la réparation et la définition du cron sont dans `~/.kami-secours-vii-45804511669/catalogue-vii/`. Le site et la messagerie disposent également de la sauvegarde antérieure à la bascule. Restaurer seulement le composant concerné, sous le verrou de publication pour le catalogue. Une intervention sur les annonces ne nécessite aucune restauration du courrier.

La publication du front doit utiliser le compte FTPS dédié à la racine KAMI. Elle exclut les configurations Apache, le contrôleur du mot de passe, le service worker, le JSON de secours et la veille PHP administrée sur l'hébergement. Les branches de création demeurent séparées.
