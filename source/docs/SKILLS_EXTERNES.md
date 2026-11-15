# Compétences externes — registre

Seules les compétences marquées **validée** dans ce tableau peuvent être utilisées. Elles sont installées dans `.agents/skills/`, que Codex et Antigravity lisent tous les deux.

| Compétence | Source | Licence | Statut | Rôle dans le projet |
|---|---|---|---|---|
| kami-direction-artistique | Projet (Manus) | — | validée | Direction artistique de Kami, prioritaire sur les autres |
| frontend-design | github.com/anthropics/skills, `skills/frontend-design` | Apache-2.0 (LICENSE.txt joint) | validée | Méthode : plan, revue contre le brief, construction, autocritique et repérage des choix trop génériques |

## Règles pour ajouter une compétence (vidéos Instagram, GitHub…)
1. Retrouver la **source exacte** : dépôt GitHub ou site de l’auteur. Une compétence sans source vérifiable est écartée.
2. Lire tout le `SKILL.md` et la liste des fichiers. Une compétence qui contient des scripts est classée « à risque » tant que chaque script n’a pas été lu.
3. Ne jamais exécuter de script, d’installation globale, de commande `curl … | sh` ou de paquet npm inconnu provenant d’une vidéo.
4. Les serveurs MCP ne sont pas installés automatiquement : il faut d’abord les décrire, puis obtenir la validation de Sofiene.
5. Si une compétence impose une esthétique contraire à la direction artistique (palette, glassmorphism, animations partout), on garde uniquement sa méthode et on note le conflit.
6. Ajouter une ligne dans ce tableau : nom, source, licence, statut (validée, écartée ou à risque) et motif.

## Candidats issus des Reels · 10 novembre 2026

Ces références ont servi à la sélection et à la réflexion. Elles ne sont pas installées et n’ont pas le statut « validée ».

| Source | Licence relevée | Statut et périmètre |
| --- | --- | --- |
| [Anatomy](https://github.com/wheresryan22/anatomy) | MIT | Candidat pour un banc SVG à calques. Examiner les fichiers du kit avant tout usage de code. |
| [Impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | Grille d’audit comme référence. Lanceur à examiner, capable de télécharger un exécutable. |
| [Apple Design par Emil Kowalski](https://github.com/emilkowalski/skills/tree/main/skills/apple-design) | MIT | Référence documentaire pour l’orientation, la réponse au geste et la lisibilité. |
| [Anti-vibecode](https://github.com/Melvynx/shared-skills/tree/main/skills/anti-vibecode) | Licence explicite non trouvée | Critères de revue reformulés. Pas de redistribution du code. Le mode de correction peut écrire. |
| [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT | Candidat méthodologique. La commande Python peut persister des fichiers. |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | Apache-2.0 | Candidat pour un montage local à partir de médias autorisés. Aucun rendu ni déploiement. |

Le rapprochement précis entre Reels et outils figure dans [la passation Fable](PASSATION_BETA_FABLE.md).
