# Médias générés de la BÊTA

Registre des médias Higgsfield **réellement utilisés par le site**. Ce sont des créations d'interface générées, jamais des œuvres de Joanna, et elles ne lui sont pas attribuées. Aucune œuvre de Joanna n'a été envoyée à un service pour les produire.

Le registre complet des générations (prompts, refus, médias écartés) est tenu hors du dépôt, dans `Armes du site ultime/Higgsfield/BETA_20261112/BETA_MEDIAS.md` et `petit-dejeuner/higgsfield/REVUE.md`. Les vidéos sources sont dans `Armes du site ultime/Higgsfield/generations/`.

## Château Nuit en suites d'images (12 novembre 2026)

Utilisés par `client/src/beta/ChateauOrbite.tsx`, chargés seulement avec `?version=beta`. Aucun fichier vidéo n'est servi : seulement des images WebP de 960 × 540 (qualité 70), soit 1,9 Mo en tout.

| Usage | Dossier | Source Higgsfield | Modèle et réglages | Découpe |
| --- | --- | --- | --- | --- |
| Entrée : le château se déplie | `public/media/beta/chateau-nuit/deplie/00–33.webp` | `89b601b9-8346-4f07-bf05-80912e95d47a`, 11 novembre, 10,04 s, 1920 × 1080, 24 i/s | Seedance 2.0, illimité ; image de fin = `bf4b1123` | 34 images prises à pas réguliers entre 0,4 s et 7,5 s, jouées à 12 i/s (« sur deux ») : environ 2,8 s. Jouées une fois par session, passables d'un clic ou d'une touche, jamais en mouvement réduit ni en pause. |
| Exploration : on tourne autour | `public/media/beta/chateau-nuit/orbite/00–71.webp` | `4e62b50c-4fdf-48e1-8d79-0433274b32c7`, 12 novembre, 15,04 s, 1920 × 1080, 24 i/s | Seedance 2.0, illimité ; image de départ = `bf4b1123` | La rotation de la vidéo n'est pas régulière (presque immobile avant 1 s et après 12,5 s). Le mouvement de chaque image a été mesuré (flux optique, zone du château), puis 72 vues ont été tirées à mouvement cumulé égal : une tous les 5° environ. Contrôlé sur une planche : rotation régulière, retour exact à la face. |

Contrôles faits le 12 novembre :
- Raccord : la dernière image du dépliage et la vue 00 de l'orbite diffèrent en moyenne de 4 sur 255 (même image de référence `bf4b1123`).
- Portes : les six portes sont cliquables sur la vue 00 seulement, calées à l'œil sur l'image (`PORTES_FACE`). Bleu-gris en bas au centre = pont-levis ; verte en bas à gauche = atelier ; rose en bas à droite = mur ; orange au centre = observatoire ; sarcelle = chambre ; moutarde = vigie (attribution du carnet d'inspiration, partie 2.1, retenue par le propriétaire le 12 novembre).
- Recette au navigateur (Chrome sans interface, 1440 × 900 et 390 × 844) : dépliage joué, glisser qui tourne, retour de face au survol d'une porte de la réglette, clic sur la porte de la chambre qui ouvre `#chambre`.

Limites connues :
- C'est le château **Nuit** : il s'affiche aussi dans les autres dimensions en attendant leurs propres architectures.
- L'angle de chaque vue est estimé à partir du mouvement apparent, pas mesuré : « 5° » est une approximation.
- Les portes ne se voient de face qu'une fois sur 72 vues : la réglette reste la commande principale.
- Pas encore de version téléphone allégée (48 vues recadrées en 4:5, proposée par la revue).
