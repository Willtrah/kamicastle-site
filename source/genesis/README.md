# Genesis · Table de montage

Depuis `source/genesis`, utiliser Node 22 ou plus récent. `npm ci --ignore-scripts` installe les deux lecteurs de syntaxe. Le noyau compare des éditions et conserve les décisions dans le dossier local de son choix. Il n’écrit aucune branche du dépôt source.

```sh
node atelier.mjs rejouer /tmp/kami-genesis
node --test atelier.test.mjs
```

Le rejeu applique le contrat `ancrage-css/1` aux quatre couples formés par deux éditions publiées de Château de papier. L’épreuve vérifie si la feuille cible directement la classe littérale de l’élément racine retourné par le composant. Une expression dynamique ou une source illisible rend le contrat indéterminé. Les contrastes, les styles calculés et les classes internes relèvent d’autres contrôles.

Chaque verdict donne son témoin et l’empreinte d’un objet immuable. Une proposition est un objet distinct. Une collection explicite peut retenir plusieurs raccords, avec les renvois aux éditions et aux essais. Les opérations se limitent au coffre local. La branchе qui contient un fichier établit sa présence à cette révision. L’attribution à une personne ou à un modèle requiert une preuve supplémentaire.

Les instantanés publiés proviennent de `claude/beta-fable` au commit `e08cd0db69492787fdc348d9375f0a8cda7e4217` et de `codex/beta-medias-20261112` au commit `8a0fd18db6a978d29234e21ab9d56c908d85a1ae`. Leur ancêtre commun est `21a93c4a442c6a3ef97885be1651a1e87b7d70b3`. L’édition médias conserve le château déjà présent chez cet ancêtre et apporte un catalogue de production. Les entrées de ce catalogue sont des déclarations versionnées.

`node atelier.mjs verifier-exemples COFFRE DEPOT` recalcule les faits depuis les objets des deux commits dans un clone qui les contient. Le rejeu embarqué fonctionne aussi hors ligne à partir des observations conservées.
