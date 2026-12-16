# Joute du Nexus · banc de dialogue du 15 décembre 2026

Reproduire depuis le dossier source avec la commande suivante.

```sh
node --import tsx --input-type=module -e "import { rapport } from './client/src/renaissance/nexus/bancJoute.ts';console.log(rapport())"
```

## Banque originale

122 textes pour Planète Kami et 122 pour Dark Kami. Les comptes portent sur les textes distincts, sans multiplication par la vitesse, le score ou la voix. Chaque ligne possède une humeur, un sujet et un moment. Les lignes de choix et de naissance sont jouées en dehors de la manche.

| humeurs | Planète Kami | Dark Kami |
|---|---:|---:|
| vif | 24 | 12 |
| taquin | 29 | 29 |
| tendre | 24 | 7 |
| calme | 12 | 26 |
| en colère | 5 | 11 |
| triomphant | 15 | 11 |
| blessé | 4 | 17 |
| en fusion | 9 | 9 |

| sujets | Planète Kami | Dark Kami |
|---|---:|---:|
| choix | 4 | 4 |
| nuit | 8 | 8 |
| glace | 8 | 8 |
| sakura | 8 | 8 |
| bureau | 8 | 8 |
| aura | 8 | 8 |
| nexus | 8 | 8 |
| aube | 4 | 4 |
| jour | 4 | 4 |
| soir | 4 | 4 |
| minuit | 4 | 4 |
| devant | 6 | 6 |
| retard | 6 | 6 |
| partage | 4 | 4 |
| interruption | 8 | 8 |
| rire | 6 | 6 |
| silence | 6 | 6 |
| souffle | 4 | 4 |
| bascule | 6 | 6 |
| victoire | 5 | 5 |
| fusion | 3 | 3 |

| moments | Planète Kami | Dark Kami |
|---|---:|---:|
| choix | 4 | 4 |
| ouverture | 16 | 16 |
| pique | 27 | 27 |
| réponse | 49 | 49 |
| interruption | 4 | 4 |
| rire | 3 | 3 |
| silence | 3 | 3 |
| souffle | 2 | 2 |
| bascule | 6 | 6 |
| victoire | 5 | 5 |
| fusion | 3 | 3 |

## Variété observée

120 joutes simulées à la suite, 1404 prises de parole, 222 textes distincts et 120 transcriptions différentes. 68 victoires de Planète Kami et 52 de Dark Kami.

Répétition entre deux prises consécutives du même personnage, manches comprises, 0 sur 1402 (0,00 %). Réutilisation dans la même manche, 0 sur 1404. Réutilisation d’une réplique de la manche juste avant, 6 sur 1404 (0,43 % de toutes les prises). Sur la série complète, 84,19 % des prises réemploient un texte déjà entendu.

Le banc injecte une suite pseudo-aléatoire reproductible, graine 15122026. Six contextes, quatre horaires, deux premiers locuteurs. Une interruption au deuxième tour, un rire au troisième ou une amorce suivie de silence au cinquième, en alternance selon la manche. Une manche sur quatre reçoit une entrée de test de 0,7 à partir du septième tour, les autres 0. Le moteur de particules et la naissance ne sont pas exécutés ici. Ces tests portent sur les répliques, jamais sur une performance vocale ou physique.

## Ce que le duel fait vraiment

Paires écrites autour d’une même image, d’une question et de sa réponse. Sauf intervention, la riposte est celle de cette paire. Entre les paires, le sujet varie avec le lieu, l’heure, l’écart de score et la pression. Les 50 derniers identifiants sont retenus en mémoire de visite. Quand le sujet est épuisé, la paire la plus ancienne y revient. La fin de manche peut être précédée d’une bascule puis d’une victoire si le réacteur ne franchit pas son seuil.

Points de jeu par humeur. Blessé 1, calme ou tendre 2, vif ou taquin 3, triomphant, en colère ou en fusion 4. Le calme après la colère rapporte 1 point bonus. Une prise à au moins 3 points lance une impulsion, une fois, même si on met la phrase en pause. Le réacteur seul décide d’une naissance. La barre représente la part de chaque camp augmentée d’un point de chaque côté pour éviter un dénominateur nul, avec une oscillation visuelle liée à la force du tour.

Le navigateur doit signaler deux voix françaises locales de noms et d’identifiants distincts. Aucune demande à un service distant et aucun MP3 de secours dans cette scène. Si la paire manque, si le son est coupé ou si la synthèse échoue, les poses, répliques et points continuent avec un état textuel explicite. La synchronisation suit les événements de la voix, sans mesure du volume réel. Le timbre dépend de l’appareil. Les rires et souffles sont écrits et interprétés par la synthèse, leur qualité varie.

Les créneaux horaires comptent seulement quatre textes par planète, le sujet égalité quatre et le souffle quatre. La mémoire porte sur les échanges récemment joués et le score, sans analyse libre du sens. Le choix de la prochaine paire peut produire une rupture de sujet. Les prises déjà entendues reviennent à long terme.

## Transcriptions de simulation

### 1 · glace · 6 h · Planète Kami ouvre

- Planète Kami « Arrête de grimper, les briques vont glisser ! »
- Dark Kami [interruption demandée] « Objection. J’ai oublié pourquoi, mais objection. »
- Planète Kami « Reviens quand tu te souviendras ! »
- Dark Kami « C’est beaucoup trop tôt pour les fanfares. »
- Planète Kami « Un seul petit coup de triangle, alors ! »
- Dark Kami « Si jamais je disparais dans le noir… »
- Planète Kami [pause de 1,25 s] « Je suivrai le fil de ton anneau. »
- Dark Kami « Tu vois cette lumière, entre nous ? »
- Planète Kami « Elle a pris nos deux couleurs. »
- Dark Kami « J’ai un compliment. Un seul. »
- Planète Kami [pause de 1,25 s] « Garde-le pour quand je gagne ! »
- Planète Kami « Je l’ai fait ! Ouvrez grand les fenêtres ! »

Victoire de Planète Kami. Planète Kami 20 points, Dark Kami 12 points.

### 2 · bureau · 14 h · Dark Kami ouvre

- Dark Kami « Un crayon roule vers le vide ! »
- Planète Kami « Il s’est arrêté contre le verre. Respire. »
- Dark Kami [rire demandé] « Ha ! On t’entend depuis la tour d’en face ! »
- Planète Kami « J’ai des abonnés jusque là-bas ! »
- Dark Kami « J’ai une confession à faire. »
- Planète Kami [pause de 1,25 s] « Tu as encore dormi pendant le générique ? »
- Dark Kami « Encore un tour de piste et je ferme le portail ! »
- Planète Kami « Il faudrait déjà me rattraper. »
- Dark Kami « Si jamais je disparais dans le noir… »
- Planète Kami [pause de 1,25 s] « Je suivrai le fil de ton anneau. »
- Planète Kami « Tour d’honneur ! Allez, Dark, suis-moi ! »

Victoire de Planète Kami. Planète Kami 14 points, Dark Kami 13 points.

### 3 · aura · 19 h · Planète Kami ouvre

- Planète Kami « Joli, le néon. Tu veux le même ? »
- Dark Kami « J’ai ma propre couronne. Une éclipse suffit. »
- Planète Kami « Croise mon orbite. Une fois, juste pour voir. »
- Dark Kami « La dernière fois, j’ai perdu le nord. »
- Planète Kami [silence demandé] « J’ai trouvé ton point faible. »
- Dark Kami [pause de 1,25 s] « Si c’est la sieste, tout le monde sait déjà. »
- Planète Kami « Hi hi… Même ton ombre fait la moue. »
- Dark Kami « Elle est très indépendante. »
- Planète Kami « J’ai de l’avance. Tu veux une carte ? »
- Dark Kami « Non, je suis le bruit de tes fanfares. »
- Planète Kami « La couronne est à moi. La prochaine danse, à toi. »

Victoire de Planète Kami. Planète Kami 14 points, Dark Kami 11 points.
