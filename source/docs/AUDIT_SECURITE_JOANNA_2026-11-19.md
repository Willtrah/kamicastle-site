# Audit de sécurité initial — Kami / données de Joanna
Date : 2026-11-19. État : revue statique partielle, **pas de test du serveur de production**.

## Portée et constats confirmés
- `source/client/public/veille/veille.php` place les données opérationnelles dans `dirname(DOCUMENT_ROOT)/kami_prive/veille`. Cette conception suppose que DOCUMENT_ROOT est correctement configuré sur l'hébergement ; elle doit être vérifiée sur serveur.
- Le robot d'import exige POST et un jeton Bearer conservé hors du web ; ne pas publier ce jeton.
- Les actions HTTP `etat`, `ping`, `verifier` et `rafraichir` sont atteignables sans authentification dans le code. `rafraichir` déclenche un travail serveur si l'état est suffisamment ancien ; `verifier` demande un contrôle de liens. Leurs risques de charge et d'abus nécessitent revue, limitation de débit et éventuellement contrôle d'accès sans casser la veille publique.
- `source/profil/joanna_profil.yaml` contient des informations de profil dans le dépôt privé : ce n'est pas en soi une preuve d'exposition web. Le fichier PDF d'origine est mentionné dans le manifeste ; vérifier l'historique Git, les permissions des collaborateurs, les artefacts de build et la publication effective.
- Le `.htaccess` public existant gérait seulement le cache HTML. Cette branche ajoute des refus pour noms de fichiers sensibles et des en-têtes de base. **Ces règles ne remplacent pas l'authentification**.
- Une chaîne de mot de passe a été transmise dans une conversation : la considérer compromise, ne pas la réutiliser, générer un secret unique et le conserver dans un gestionnaire de mots de passe. Ne jamais le committer.

## Vérifications à faire avant fusion
1. Tester les règles Apache/LiteSpeed sur une copie de préproduction : assets légitimes, téléchargement des offres, endpoints PHP et réponses 403 pour fichiers sensibles.
2. Inspecter sur Namecheap le document root réel, les permissions, l'absence de répertoires `kami_prive` sous le web, les sauvegardes et les accès FTP/cPanel.
3. Vérifier depuis l'extérieur, **sans télécharger de données personnelles**, si des chemins de CV, profils, backups ou répertoires privés répondent ; enregistrer uniquement codes HTTP et URLs non sensibles.
4. Examiner les accès au dépôt, comptes Namecheap, boîtes e-mail, clés API, MFA et sessions actives. Rotation des secrets réellement exposés uniquement via canaux sûrs.
5. Séparer le site vitrine public du portail privé ; pour le portail, authentification serveur, cookies Secure/HttpOnly/SameSite, contrôle des accès à chaque API et protections CSRF si sessions.
6. Ajouter des limites de débit aux actions `verifier` et `rafraichir`, tester les scénarios de charge et les flux de veille existants.
7. Faire relire les changements par Claude/Astra avant toute fusion pour éviter d'écraser leurs branches.

## Limitations
- Pas d'accès à la configuration Namecheap, aux journaux, aux comptes ou au DNS.
- Aucune preuve de piratage ni de fuite de données établie.
- Aucune modification en production, aucune rotation de mot de passe et aucun déploiement réalisés.
