# Face à face des offres

Dans la Vigie ou sous À l’affiche, choisir **Comparer deux offres**. Chaque studio présente ses initiales dans un blason. Les deux menus proposent les offres réelles et les imports, avec priorité à la sélection existante puis au score. Une même annonce ne peut pas occuper les deux côtés.

**Lancer le duel** attribue au plus un point par manche. Les barres lumineuses montrent un point acquis. Un tiret indique une manche sans point. Le compteur affiche la somme des manches jouées. **Voir le verdict** termine immédiatement. La pause du décor ou le mouvement réduit donnent le résultat sans délai.

| Manche | Comparaison |
| --- | --- |
| Profil | Score global existant, plafonds compris. |
| Lieu et rythme | Rapport points / maximum du critère lieu. Un pays absent sans télétravail total neutralise cette manche. |
| Contrat et salaire | Critère contrat et niveau si les deux contrats sont connus. À note et contrat identiques, le minimum salarial publié départage seulement les salaires de même période, devise et nature brute ou nette explicite. Exclusion des plafonds isolés et des fourchettes multiples. Le montant affiché reste celui de l’annonce. |
| Spécialités | Rapport points / maximum du critère spécialité et intitulé, avec les compétences. |
| Publication | Jour de publication le plus récent dans le calendrier local. Une date de collecte ne remplace jamais une date absente. |

Les trois sous-critères du profil pèsent à nouveau dans le duel. Ce choix donne de la visibilité aux priorités professionnelles même si le score global est proche. Ni la note de l’annonce ni les statuts ne changent. Une égalité ou des éléments insuffisants laissent la manche sans point.

## Mémoire et contrôle

L’aura rejoint automatiquement le gagnant d’un duel terminé. Les anciennes marques de ces deux offres sont remplacées. Un verdict à égalité ne désigne personne et conserve les marques existantes. **Mon choix** transfère l’aura à l’offre souhaitée. **Retirer l’aura** l’efface. Les choix sont indépendants des favoris et ne déclenchent aucune candidature.

La clé locale `kami-face-a-face-v1` conserve les identifiants distingués par ce profil de navigateur. Les cartes de la Vigie, de lecture et d’À l’affiche les affichent. Les autres onglets reçoivent le changement. `kami-dernier-duel-v1` garde la dernière paire terminée et la restitue si les deux offres restent visibles et compatibles avec la première fiche. Aucun montant ni titre ne quitte l’appareil. Un changement d’identifiant, un autre navigateur ou la suppression des données locales font perdre ce rapprochement.

## Contrôle

Les tests de `manches.test.ts` couvrent les absences, l’égalité, le décompte progressif, l’inversion des camps et le déplacement de la marque. Pour une vérification visuelle, lancer le duel, fermer avec Échap, recharger puis retrouver le blason sur la carte et rouvrir le comparateur. Vérifier aussi les titres longs, les annonces sans rémunération et les deux états du réglage de mouvement.
