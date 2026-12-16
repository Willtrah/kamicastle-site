# Le château habité · dossier de recette

**16 décembre 2026 · verdict proposé · Solide.** Branche `codex/archipel-vivant`, base `27c183b6fb4af58489cb4fbdf8a778c270a61d43` (PR 148). Le SHA de livraison figure sur la PR et dans le carnet de captures. La branche ne publie rien sur le domaine. Nova5 garde les deux arbitrages du Bureau et la décision de fusion Git.

## Faire la visite

1. **Nuit.** Glisser, déployer les cinq tours et toucher une façade ou son nom. Les légendes suivent la projection de la caméra. Leurs traits changent d’ordre avec les tours. Au clavier, le nom allume le seuil correspondant. La Vigie donne les offres, l’Atelier la table de dessin, Univers les mondes créatifs, Galerie les œuvres, Chambre le courrier et les lettres. La scène s’efface pendant la traversée. Échap permet de l’abréger.
2. **Changer de ciel.** Le rocher et les flèches de Nuit laissent place aux dômes de Glace, aux portiques et cerisiers de Sakura, aux sphères armillaires du Nexus ou aux ateliers vitrés du Bureau. Les aiguilles lisent l’heure locale. Le soir, les halos des fenêtres s’intensifient. Des gardiens suivent les tours. Le Bureau reste immobile. Le bouton principal indique la destination. En Glace il conduit à l’igloo. « Papier » déploie un livre en volume. « Fusion » dans la barre du château associe deux architectures et donne accès au papier historique. La fusion des planètes, elle, se déroule dans le Nexus.
3. **Nexus.** Sélectionner la planète ronde, écouter sa réponse, entrer, discuter, ou lancer une joute. Les talents, rythmes et humeurs sont des traits de caractère. Cliquer sur « Couper », « Rire » ou « Silence » infléchit le dialogue. Une prise assez forte pousse la simulation. Une victoire n’entraîne aucune naissance automatique.
4. **Maintenir pour fusionner.** Le bouton accepte doigt, souris, Espace et Entrée. Les Hz comptent les nouveaux contacts entrants de la seconde écoulée. Le rapprochement dépend des impulsions calculées. Les mesures décrivent une simulation locale, sans mesure de température matérielle. Un choc entre les deux essaims au seuil additionne les masses actives. Les deux portraits disparaissent. Super Kami habite ensuite la maquette du Nexus et la Chambre. Son état est partagé entre onglets du même navigateur et subsiste au rechargement. « Réinitialiser la fusion » exige une seconde confirmation. Si le stockage est bloqué, un message signale la limite de la session.
5. **Comparer deux offres.** Cinq manches confrontent des informations publiées. L’aura du vainqueur se retrouve dans les listes et la fiche. La dernière offre marquée encore disponible est accessible sous la recherche de l’accueil. On peut déplacer ou retirer la marque. Ni le statut de candidature ni la sélection de travail ne changent. Aucune candidature envoyée.
6. **Bureau.** L’entrée ouvre une pièce sans animation, sans laboratoire, sans mascotte flottante. Quatre indicateurs, quatre annonces récentes et le lien vers le catalogue. Le verre prélève les pixels de la photographie réelle sur les huit pixels du biseau. Le centre porte le texte. Les modules du panorama restent hors de cette composition. La bibliothèque 3D reste réservée à la BÊTA.

## Deux arbitrages indépendants

Le carnet présente les quatre combinaisons à 390 et 1440 px. Ouvrir la racine indiquée puis **Bureau → Ouvrir mon bureau**. L’affichage initial sert à la comparaison, sans arbitrage définitif.

| Adresse relative | Dock | Gestes sur la fiche |
| --- | --- | --- |
| `/` | Masqué | Ouvrir |
| `/?dock=ligne` | Rangée dans le flux, hauteur réservée | Ouvrir |
| `/?fiche=postuler` | Masqué | Ouvrir et Postuler |
| `/?dock=ligne&fiche=postuler` | Rangée dans le flux, hauteur réservée | Ouvrir et Postuler |

L’aura reste visible dans les quatre cas. La rangée défile avec la colonne. Elle présente les liens de visite sans connexion et les commandes de la Chambre pour une session administrateur. Les captures portent sur le mode visiteur.

## Mesures reproductibles

Les chiffres proviennent du catalogue du dépôt et de Chrome sous Windows, avec écrans émulés et requêtes PHP écartées. Les captures ne constituent pas une vérification sur téléphone physique. Les détails et formules sont dans [le modèle de particules](PREUVES_PLASMA.md), [le banc de joute et ses trois transcriptions](JOUTE.md) et [le barème du Face à face](FACE_A_FACE.md).

### Réacteur dans la scène complète

Depuis `source`, exécuter `npm run build`, puis `node scripts/mesurer-archipel.mjs`. Deux contextes isolés, vue 390 × 844, maintien réel du bouton. En cadence bridée, le banc retarde les rappels de dessin d’au moins 39 ms en conservant les horodatages du navigateur. Les deux essais partent de vitesses différentes. Les pics sont ceux du panneau, échantillonné toutes les 160 ms environ.

| Condition | Masse finale | Temps jusqu’à la naissance | Pic affiché | Dernier intervalle moyen |
| --- | ---: | ---: | ---: | ---: |
| Libre | 18 + 18 | 5,810 s | 422 Hz | 17 ms |
| Bridée | 12 + 12 | 25,255 s | 112 Hz | 50 ms |

Le nombre de grains peut diminuer dès qu’un groupe d’images ralentit. Il ne remonte pas pendant la même scène. Une autre prise sur ordinateur a gardé 48 grains, affiché 735 Hz au maximum et atteint le seuil en 4,28 s. Ces valeurs ne sont ni des plafonds garantis ni une comparaison de deux processeurs physiques.

### Voix et variété

122 textes par planète. Sur 120 joutes simulées, 120 transcriptions différentes, aucune répétition immédiate sur 1 402 comparaisons du même personnage, six répliques reprises de la manche précédente sur 1 404 prises. La banque est finie. Sur toute la série, 84,19 % des prises réemploient un texte déjà entendu. Les horaires et les souffles sont moins fournis. Le dialogue repose sur des paires écrites et des règles de contexte. Les événements de lecture de Microsoft Hortense et Microsoft Paul ont été observés dans Chrome. Le volume des haut-parleurs et le ressenti vibratoire restent à contrôler sur l’appareil cible. Sans deux voix locales françaises distinctes, le texte et les poses continuent avec une indication explicite.

### Chargement et fluidité

Deux mesures Lighthouse mobile par version, profil Chrome local par passage, cache du premier accès conservé, écran 390 × 844, même route `#today`, thème sombre, GPU désactivé. Les profils de recette ne reflètent pas le réseau de production.

| Version | Performance | Accessibilité | Bonnes pratiques | LCP | CLS |
| --- | --- | --- | --- | --- | --- |
| PR 148 | 77 puis 71 | 100 | 96 | 1,82 puis 3,79 s | 0,00262 puis 0,00279 |
| Accueil après optimisation | 82 puis 88 | 100 | 96 | 1,59 puis 1,59 s | 0,00286 puis 0,00230 |

Les deux premières passes de développement donnaient 68. Le ciel est désormais préchargé et l’initialisation graphique laisse une image à l’interface. L’objectif interne de 95 reste ouvert. Sur cinq chargements alternés par version, la médiane de l’événement de chargement passe de 176 à 170 ms. La présence conjointe de la commande 3D et de la première offre passe de 1 465 à 1 498 ms, soit 33 ms supplémentaires. Les dix modules JS référencés par la page initiale totalisent 372 711 puis 368 899 octets avec gzip, au-dessus du budget de 200 Ko. Trois fichiers WOFF2 observés. Le moteur Three.js reste un module séparé de 534 Ko avant compression.

Intervalles entre 90 rappels consécutifs de `requestAnimationFrame` après stabilisation, médiane / 95ᵉ percentile en ms. Indicateur de disponibilité de la page, distinct du nombre d’images effectivement dessinées par le moteur.

| Écran | Accueil avant → après | Sélection avant → après | Bureau avant → après |
| --- | --- | --- | --- |
| 390 × 844 | 16,7 / 17,1 → 16,7 / 16,8 | 16,8 / 23,1 → 16,6 / 17,3 | 16,6 / 17,1 → 16,7 / 16,9 |
| 1440 × 900 | 16,6 / 16,9 → 16,7 / 16,8 | 16,6 / 25,6 → 16,7 / 17,7 | 16,7 / 17,0 → 16,7 / 16,9 |

### Lecture et accès

| Écran | Première fiche avant | Après sans rangée | Après avec rangée | Contraste minimal de la fiche avant → après sans Postuler |
| --- | --- | --- | --- | --- |
| 390 × 844 | y 1 102,3 · 358 × 368,9 | y 317,8 · 366 × 300,6 | y 379,8 · 366 × 300,6 | 7,87 → 11,18 |
| 1440 × 900 | y 1 141,3 · 374 × 490,1 | y 388,3 · 610 × 312,1 | y 454,3 · 610 × 312,1 | 7,46 → 10,56 |

Même première annonce Marula Games. Contraste WCAG, texte masqué sur capture PNG, luminance sRGB de chaque pixel derrière les lignes mesurées, opacité de l’encre comprise. Thème sombre, sans rangée, fiche centrée. Le bilan passe de 8,90 à 8,32 sur mobile et de 8,34 à 5,77 sur ordinateur. Avec Postuler, le minimum de la fiche atteint 9,34 dans les deux formats. Minimum des vingt-cinq libellés de tour stabilisés par format, 7,48 puis 9,71. Les cibles des tours mesurent 78 × 44 et 139 × 44 px.

Huit configurations du Bureau vérifiées, aucun débordement constaté, aucune intersection de la rangée et des fiches, quatre fiches et quatre indicateurs, pixels présents dans le biseau. Pendant l’entrée, aucun appel aux démarrages de média, de source Web Audio, de synthèse vocale ou de vibration. Aucune animation en cours dans le Bureau. La préférence de transparence réduite donne un fond opaque #171920 sans flou. La règle CSS sans prise en charge du flou utilise le même fond.

En thème clair, les mêmes légendes atteignent 7,48 et 9,71. La fiche du Bureau sans rangée atteint 11,18 et 10,56. Les fonds en cours de traversée et le rendu sur tous les écrans physiques ne sont pas certifiés.

## Vérification de la branche

- `npm run check`, `npm run build` et les 390 tests Vitest de 50 fichiers ont réussi. Sous Node 26 local, Vitest utilise `NODE_OPTIONS=--no-experimental-webstorage`.
- `npm run test:e2e -- tests/chateau-mobile.spec.ts tests/fil-carriere.spec.ts --timeout=75000` a validé 28 parcours sur ordinateur et en mobile émulé, avec cinq largeurs tactiles. Le contrôle vérifie la première annonce puis le nombre complet de fiches après retour au catalogue. Ce dernier parcours a motivé le montage progressif de la liste après les mesures de l’accueil.
- Échantillons du thème clair et de la Salle noire, appareil émulé, aucune session privée. L’authentification, les envois réels, le dock administrateur, le rendu Safari et le toucher physique restent hors de ce constat. Les mesures portent sur le code local. Elles ne valent pas validation du domaine.
- L’album autonome réunit 58 vues avant/après, dont les quatre combinaisons de Bureau, auprès du propriétaire. La PR porte les sources et les résultats de recette. Aucun changement de la page publique de connexion dans cette branche.
