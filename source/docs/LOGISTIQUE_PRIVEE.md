# Espace logistique privé — chantier séparé

## Objectif prioritaire
Retrouver rapidement des missions en préparation de commandes / logistique avec CACES R489 1B. Zones : Annemasse et environs, Genève/canton, Angers en recours. Interface sobre, mobile, sans animations.

## État réel
- Branche isolée `feat/logistique-espace-prive`, sans déploiement ni fusion.
- `shared/logistique.ts` : configuration non nominative et classement explicable d'annonces déjà obtenues.
- `shared/logistique.test.ts` : scénarios de base, non encore exécutés dans cet environnement.
- **Aucune section privée accessible, aucun collecteur logistique en production, aucune candidature envoyée à ce stade.**

## Exigences pour l'implémentation
1. Réutiliser les sources et la déduplication existantes mais isoler complètement la collecte, les filtres et les données de Joanna.
2. Sources officielles/API autorisées : France Travail pour FR, flux autorisés de Suisse et pages d'agences; dates, URL et provenance vérifiables; ne pas présenter des données fictives comme réelles.
3. Exécution planifiée côté serveur pour que la veille continue téléphone fermé, avec état du dernier passage, erreurs et dédoublonnage.
4. Accès privé **authentifié côté serveur** : pas de simple lien secret, hash, route masquée ou mot de passe intégré au JavaScript. Ne jamais publier CV, téléphone, e-mail, secrets ou historique de candidatures dans le dépôt, le HTML statique ou les fichiers publics.
5. Interface Android minimaliste : nouvelles offres, adéquation CACES, lien d'origine, candidatures à préparer, envoyées, réponses, relances. Les qualifications supplémentaires doivent être signalées.
6. Les candidatures peuvent être préparées automatiquement; tout envoi externe doit être autorisé, traçable, non dupliqué et conforme aux conditions du service. Ne jamais prétendre avoir postulé sans accusé de réception vérifiable.
7. Ne pas toucher à la production ni aux PR #99–101. Livrer d'abord une PR autonome et une recette de vérification de confidentialité.

## Données à demander seulement au moment utile
CV à jour, coordonnées à utiliser pour postuler, disponibilité, mobilité et consentement à chaque canal d'envoi. Conserver ces informations dans un stockage privé adapté, pas dans GitHub.
