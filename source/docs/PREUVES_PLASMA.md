# Le cœur du Nexus · 15 décembre 2026

## Lire le panneau

Les deux essaims du Nexus sont une simulation mécanique en deux dimensions. Le téléphone calcule leur mouvement. Le panneau ne mesure ni la chaleur du téléphone ni une réaction nucléaire.

| Valeur | Calcul dans `client/src/renaissance/nexus/plasma.ts` |
| --- | --- |
| Collisions (Hz) | Nombre de nouveaux contacts entre deux particules en approche dans l’intervalle ]t − 1 000 ms, t]. Appuis répétés sur un contact persistant, réflexions sur la paroi et collisions de particules qui s’éloignent sont exclus. Le temps est celui des images fournies par le navigateur. |
| Énergie moyenne (u.) | Somme des (vx² + vy²) / 2 divisée par le nombre de particules. C’est l’indicateur de température du modèle. Chaque masse vaut une unité. |
| Confinement (%) | Pendant un maintien ou une impulsion de la joute, somme des vitesses relatives normales échangées au contact, chacune divisée par l’effectif actif à cet instant. La jauge indique le pourcentage du seuil de conception de 50 unités. Cette accumulation reste acquise dans la scène entre deux gestes. Les Hz et l’énergie, eux, retombent. |
| Masse après la fusion | Somme des deux populations encore simulées au choc final, 24 + 24, 18 + 18 ou 12 + 12 unités. |
| ms/image | Moyenne des 20 derniers intervalles au maximum entre deux images simulées. La mesure redémarre après mise en veille. |

Le modèle alterne deux demi-pas, avec une seule avance par image et au moins 15 ms entre deux avances. Une poussée de la joute applique un effort pendant 48 pas, avec une réserve limitée à deux poussées. Le groupe de chaque planète se resserre sous contrainte. Les grains se repoussent selon une loi décroissante qui dépend de leur distance, et les contacts échangent les composantes normales de la vitesse. Les parois réfléchissent les grains. Pour fusionner, il faut atteindre le seuil et observer un contact entrant entre deux camps rapprochés pendant un effort.

Après au moins 16 intervalles observés, si le temps moyen dépasse 29 ms, l’effectif passe de 48 à 36. S’il dépasse 43 ms, l’effectif peut descendre à 24. Deux réductions sont espacées d’au moins 850 ms. Aucun rattrapage des images perdues. Le moteur cesse de calculer en arrière-plan, hors champ ou après la dissipation en fin de geste. Le son reste facultatif, la vibration dépend du matériel. Sans contexte Canvas 2D, le calcul et les mesures persistent avec l’indication « Sans tracé ».

## Banc séparé du château

Composant React de production seul, Chrome sur Windows, téléphone émulé 390 × 844 avec densité 2. Un maintien continu jusqu’à naissance par condition, son coupé. Le second essai ignore les rappels espacés de moins de 39 ms pour simuler un appareil lent. Les deux essais partent de vitesses aléatoires. Le pic désigne la plus grande valeur effectivement affichée. Le coût JavaScript chronomètre la fonction exécutée à chaque rappel et exclut le travail ultérieur du GPU.

| Cadence | Particules finales | Temps de naissance | Pic affiché | Intervalle médian | Intervalle p95 | Coût JS médian / p95 |
| --- | --- | --- | --- | --- | --- | --- |
| Ordinaire | 48 | 4,40 s | 739 Hz | 16,7 ms | 16,8 ms | 0,2 / 0,8 ms |
| Bridée | 24 | 21,87 s | 118 Hz | 50 ms | 50,2 ms | 0,2 / 0,8 ms |

Ces mesures isolent le composant. Le navigateur mobile est émulé, aucun téléphone physique n’a été instrumenté. Les temps ne préjugent pas de la scène complète, notamment des portraits, des voix et du fond du château.

## Reproduire les invariants

Depuis `source`, lancer `npx vitest run client/src/renaissance/nexus/plasma.test.ts`. Six tests vérifient le contact entrant, le zéro sans paire, la fenêtre de comptage et l’énergie, les suspensions, le bridage et l’arrivée à la fusion pendant une joute. Une simulation reproductible utilise une graine fixe.
