# Matrice de parité Kami

Lecture du code de `codex/reprise-pc-beta` à `cf358eeef38e5a4cc7cd55ee0c5de76a2bc5c94b`, le 10 novembre 2026. Les états indiqués sont implémentés dans la branche sauf mention contraire. Cette matrice sert à préparer la recette navigateur. Elle ne constitue pas une preuve d’exécution.

## Parcours publics

| Entrée | Fonctions et états à conserver | Contrôle ciblé proposé |
|---|---|---|
| `#today`, défaut | Tableau de bord avec nouvelles annonces, correspondances, meilleur score, état et heure de veille, villes et recherche rapide. Présentation mobile prioritaire issue de PR86. Présentations des métiers, six filtres illustrés, pellicule récente, trois meilleurs salaires quand disponibles. | À 390×844, voir les indicateurs sans défilement, filtrer par métier et ville, ouvrir une fiche, vider les filtres. Répéter en Studio, Lecture et Bureau selon leurs variations actuelles. |
| `#offres` | Offres réelles dédupliquées, imports manuels, analyse par profil. Recherche poste/studio/logiciel. Sélection personnelle, trois spécialités, seuil de score, salaire/seuil, contrat, télétravail, statut, source, date et localisation. Tris récent, meilleur score et salaire dans les deux sens. Archives distinguées de la collecte courante. Réinitialisation, aucun résultat, données indisponibles et panne de stockage. | Données de recette avec annonce courante, offre sans salaire et archive. Comparer résultats, filtres, tri et provenance avant/après bascule. |
| `#offre/<id>` | Feuille détaillée avec entreprise, lieu, contrat, description, date, sources, salaire publié, score et cinq critères, forces, manques, conseils, contacts publiés, copie et lien d’origine. Statut local, préparation de candidature, états offre absente et archive non reconfirmée. | Comparer une annonce courante et une archive. Changer un statut et le retrouver dans la sélection. Contrôler les commandes d’envoi uniquement avec fixtures et adresses fictives. |
| `#salaires` | Rémunérations publiées, montants et unités, équivalences, classement et indicateurs, retours vers les fiches. Sources et types de montant, états vide et salaires non indiqués. | Données de montants multiples et devises si présentes dans les fixtures. Vérifier le lien fiche et les libellés de montant/équivalent. |
| `#ajouter` | Saisie annonce avec URL et texte, prévisualisation de la concordance, confirmation locale, doublon et erreur de stockage. Pas de collecte externe liée à ce formulaire. | Ajouter une annonce synthétique, retrouver le résultat et son statut après rechargement, vérifier refus d’un doublon. |
| `#contacts` | Coordonnées publiées des annonces réelles/importées, copie, lien fiche et accès au contact public s’il existe. | Vérifier une offre avec et une sans contact, copie autorisée et refus de permission navigateur. |
| `#profil` et `#sources` | Profil et compétences attestées par le YAML, productions, générique, champs complémentaires et compétences fréquemment demandées. État détaillé des connecteurs et flux de veille avec erreurs isolées, retour au profil. | Contrôler les données du profil et simuler une source en erreur. |
| `#atelier` | Mur public, filtre par univers et compte, visionneuse image/vidéo et navigation, état vide. Showreel YouTube/Vimeo chargé sur clic ou lien externe. Liens Instagram, portfolio, LinkedIn et mail à partir du contenu configuré. | Rejouer avec média autorisé ou fixture, filtre, ouverture/fermeture clavier, retour du focus et vue vide. |
| `#atelier/table` | Table lumineuse 960×600, 48 dessins au plus, stylo/gomme, couleurs, épaisseur, pression et lissage, clavier, annuler/rétablir, images et duplication, onion skin, lecture en boucle, cadences et durée d’exposition de 1 à 240 images par dessin, sauvegarde/reprise locale, démonstration. Exports PNG, SVG, WebM si navigateur compatible, projet JSON v2 avec reprise v1 et feuille d’exposition CSV. Épinglage au mur réservé à la chambre ouverte. | Esquisser, ajouter et dupliquer une pose tenue, jouer, exporter puis réimporter JSON, vérifier CSV et la vidéo si l’API le permet. Distinguer JSON film et JSON de coaching. |
| `#atelier/pose-cle`, alias `#atelier/pantin` | Jeu de pantin à manipuler au pointeur ou clavier, défis de poses, progression et résultat étoilé. | Comparer pointeur et clavier, entrer par l’alias, vérifier début et résultat. |
| `#atelier/commissions`, `#atelier/apropos` | Ouvert/fermé, places, présentation, formules, prix, conditions, liens de contact publiés. Bio, disponibilité et lien parcours. | Recette avec commissions ouvertes, fermées et contenu non renseigné. |
| `constellation.html` | Entrée autonome de veille. Disque des feuilles et pile, calques, vues/tri, fiche modale score/préparation, statuts et contacts. Retour au site. | Ouvrir depuis pied de page/ambiance, tourner le disque au clavier, lire la fiche et revenir. |
| `historique-20261018.html`, `historique-20261025.html` | Deux entrées autonomes d’archives visuelles proposées dans Ambiance. | Vérifier chargement, liens et retour depuis le parcours courant. |

## Dimensions, réglages et compagnon

| Surface | Fonctions et états à conserver | Contrôle ciblé proposé |
|---|---|---|
| Raccourcis et portail Ambiance | Étoiles filantes, Nexus, Glace, Sakura, Bureau. Une action par dimension, portail complet accessible clavier, restauration du focus. Présentations Immersion, Studio sobre et Lecture simplifiée. Clair/sombre, teinte Nexus, pause/reprise, son volontaire. | Bascule dans chaque dimension puis retour. Contrôler silence par défaut selon préférence, mouvement réduit, pause et persistance au rechargement. |
| Scènes de l’accueil | Astrolabe, planète orbitale et filtres métier, hologramme et commandes Nexus, Planète Kami réservée au Nexus, Arbre réservé à Sakura, Igloo réservé à Glace. Bureau plus fixe. Replis sans 3D. | Activer chaque scène pertinente, contrôler lecture et accès aux offres, arrêter le décor, simuler ressources graphiques réduites. |
| Compagnons publics | Planète qui parle et tourne les offres, recherche guidée, historique de session, suggestion de demande, dictée et voix selon navigateur. Kami baladeuse, déplacement, panneau, look Super, commandes, demande transférable au dock privé quand disponible. | Ouvrir/fermer au clavier, tester commandes locales, vérifier repli microphone et indisponibilité de l’API avec fixture. |
| PWA et stockage navigateur | Installation et dernière copie consultable hors ligne. Imports et statuts dans `kami-local-v1`, préférence de présentation dans `kami-presentation-v2`, autres préférences par clé dédiée. Service worker exclut `/chambre/` et `/planete/` du cache. | Après build, vérifier accès hors ligne à la veille et comportement clair des outils privés indisponibles. Garder la même origine/port pour comparer les vues et les données. |

## Chambre et actions protégées

| Entrée/tiroir | Fonctions et états à conserver | Contrôle ciblé proposé |
|---|---|---|
| `#chambre`, porte, dock | Porte par clé, refus, temporisation, hors service, mémorisation persistante ou de session, révélation contrôlée, déverrouillage et verrouillage, accès par topbar et sceau. Dock privé hors de la chambre avec panneau Super Kami, édition en direct et état de sauvegarde. Dans la chambre, le verrouillage se trouve sous « La clé ». | Vérifier porte fermée, clé fictive acceptée/refusée, édition avec réponse locale, verrouillage et disparition des commandes. |
| Super Kami | Conversation privée texte/voix, missions emploi/courrier/site, choix rapides, proposition/aperçu/application/annulation de retouches, dialogue compagnon. Évolution de code via GitHub et génération d’images via Higgsfield lorsque configurées, avec suivis. | Simuler une réponse de compagnon et un aperçu de modification. Vérifier absence de capacité du compte de recette à publier, lancer workflow ou générer. |
| Mon courrier | Liaison/reconnexion de boîte, indicateurs et lecture, sélection de messages et questions à Super Kami, réponses avec sources, erreurs/état déconnecté. | Utiliser messages synthétiques, simuler boîte reliée et déconnectée. |
| Mes candidatures | Préparation personnalisée, file et suivi, démo, consentement explicite, ouverture manuelle et enchaînement de formulaires. Le journal et `candidatures-file.php` décrivent une capacité réelle d’envoi groupé réservée à l’espace privé pour des adresses publiées, avec file/cron. | Vérifier uniquement la démo et la présentation du consentement. Simuler la file à vide puis remplie, sans destinataire réel ni route active de production. |
| L’ambiance | Réglages administratrice, décors/photo, palette et teinte, personnalisation existante de l’identité visuelle. | Simuler aperçu, sauvegarde et défaut de connexion. Conserver la valeur publique indépendamment de la préférence de vue BÊTA. |
| Le mur | Téléversement image/vidéo, préparation miniature, progression et erreurs, catégorie, titre, ordre, public/privé, retrait confirmé. | Médias synthétiques locaux, classement tactile/clavier et aucun média privé dans le mur public. |
| Mes mots | Identité du site, accroche, bio, disponibilité, liens et réglages de texte. Édition directe depuis le dock. | Tester une révision et son annulation, avec cache public filtré et persistance simulée. |
| Dessiner | Même table et exports que l’atelier, avec commande d’épinglage privé/public lorsque l’espace est ouvert. | Enregistrer/relire sans envoyer l’œuvre, simuler l’épinglage et sa visibilité. |
| Retouche PSD | Photopea déclenché par action, iframe conservée entre rubriques par `SessionPSDProvider`, minimisation, plein écran, lien externe, fermeture confirmée et destruction au verrouillage. | Fixture iframe sans chargement réseau puis recette distincte avec PSD autorisé. Vérifier l’identité de l’iframe à la reprise et destruction au verrouillage. |
| Mon travail | Coaching initial actif dans cette branche. Brief, logiciel, cadence, contraintes, JPEG facultatif préparé localement, consentement et déclenchement volontaire. Analyse structurée, coût calculé, téléchargement Markdown, erreur et annulation. | Fournisseur simulé avec consentement absent/présent, succès, réponse tronquée, délai, modèle absent et quota. La conversation et les dossiers récupérables sont encore dans l’archive. |
| Boîte à idées | Saisie texte, dictée, idées enregistrées, état réalisé et retrait. | Simuler ajout, changement d’état et retrait. Ne pas transformer une idée en issue distante durant la recette. |
| Commissions | Modifier état, disponibilité, intro, conditions, formules et tarifs. | Contrôler le rendu public avec la fixture après modifications. |
| Mes comptes emploi | Transfert Gmail et alertes, copier les mots, clés de services, diffuseurs, état et guide du robot local. | Simuler services et états du robot. Aucune modification de connexion ou secret réel. |
| Carnet | Notes privées, ajout, édition et retrait. | Vérifier aller-retour de fixture et séparation du contenu public. |
| La clé | Changement de clé et verrouillage, configuration Anthropic, effort, budget affiché/quota, mémoire, réglages GitHub et Higgsfield, état du fournisseur. | Vérifier état indisponible et formes de configuration par fixture, sans lire ou saisir de secret de production. |

## Dépendances et isolation

- Dans `source/`, Node ≥ 22, `npm ci`, puis `npm run dev`. Vite sert `127.0.0.1:5173` par défaut. `npm run build` produit les quatre entrées dans `source/dist`.
- La configuration de développement actuelle proxifie `/chambre` et `/veille` vers `https://kamicastle.art`. Un onglet neuf et l’absence de vraie clé protègent la session, mais une recette isolée doit intercepter `/chambre/`, `/veille/` et `/planete/`, servir des fixtures et bloquer les autres domaines pour les parcours sensibles. Le port et le profil navigateur font partie de l’identité du stockage local.
- Réutiliser les routes et états existants évite de doubler les profils, offres, œuvres, notes, statuts, clés et préférences. Une bascule BÊTA dans le même arbre React garde notamment la session privée, le brouillon de table tant que son composant reste monté, et les fournisseurs racine. Prévoir une vérification du contexte de la page au retour, du focus et du stockage après rechargement.
- Contrôler explicitement qu’aucun état local de la recette et aucun média privé n’apparaît dans Git, le cache public, les fixtures, les captures ou un service tiers. Les restrictions de branche excluent les écritures directes sur `main`.

## Passation cloud comparée aux fichiers actifs

`main` était `eee5be90`. PR86 `codex/tableau-mobile` était `668e7b6d`, PR87 `codex/atelier-professionnel` était `253941d6`. Les trois commits de `codex/reprise-pc-beta` au-dessus de PR87 changent les consignes racine, ajoutent la mission et la reprise, et archivent 24 fichiers. Comparaison par SHA Git, fichier par fichier.

| Groupe | Fichiers | Suite |
|---|---|---|
| 11 identiques | `client/public/planete/api.php`, `client/src/studio/{Chambre.tsx,RetouchePSD.test.tsx,RetouchePSD.tsx,SessionPSD.tsx,TableLumineuse.tsx,api.ts,retouche-psd.css,table-lumineuse.css,tableModel.test.ts,tableModel.ts}` | Le code actif contient déjà ces versions. |
| 7 modifiés | `client/public/planete/coaching.php`, `client/src/main.tsx`, `client/src/studio/{MonTravail.test.tsx,MonTravail.tsx,coachingModel.ts,mon-travail.css}`, `tests/coaching.php` | Parcours conversation et API à intégrer ensemble en BÊTA après revue et recette. L’ancien parcours accepte les demandes sans champs supplémentaires. |
| 6 nouveaux | `client/src/studio/{ConseilsTravail.tsx,DossierTravailProvider.tsx,ReferenceAnnotee.test.tsx,ReferenceAnnotee.tsx,dossierTravail.test.ts,dossierTravail.ts}` | Dossiers récupérables, échange structuré, annotation, tests ciblés. |

Le lot archive ajoute un brouillon en mémoire au-dessus des routes, un dossier JSON v1 transférable, huit sauvegardes locales et douze échanges au plus, référence exclue par défaut, repères normalisés, et contexte de trois échanges associé à la même référence effectivement jointe. Le backend borne et valide l’image, l’historique et les repères avant quota. L’analyse reste sans outils et la réponse et le brief ne sont pas journalisés par ce code. L’empreinte lie le contexte à l’encodage base64 du JPEG validé.

Points de recette avant intégration ou livraison de ce lot. Exercer saturation, corruption, navigation ou verrouillage pendant appel, réouverture sans relance ni consentement hérité, sauvegarde/export sans image, récupération des repères sur le même JPEG et absence de repères sur un nouveau JPEG. Vérifier que le nom et le timing d’un échange restent associés à son contexte d’origine. Couvrir refus avant quota, coût de requête interrompue, modèle réellement configuré et fermeture PSD.

Dans la copie candidate isolée, les autorisations de conserver ou de transmettre une image reviennent à `false` au remplacement par une autre référence. Le sélecteur présente aussi une cadence importée de 6 à 60 quand elle sort des six présélections. Le contrôle TypeScript, les deux scénarios de modèle du dossier et les quatre scénarios PHP avec fournisseur simulé ont réussi. La recette contre un fournisseur réel reste à faire.

## Point de reprise

1. Recette de l’original avec fixtures avant reconstruction, comprenant toutes les routes publiques, les dimensions et la chambre fictive.
2. Bascule visible et réversible depuis une route profonde. Relier les surfaces modifiées aux chemins canoniques, puis marquer chaque ligne vérifiée par des preuves de navigation.
3. Intégrer les 13 fichiers nouveaux/modifiés seulement dans le périmètre BÊTA, avec revue des risques ci-dessus. Contrôler en priorité l’absence d’envoi et de fuite, les exports et les migrations.
4. À stabilisation, effectuer les vérifications prévues par `PLAN_PARTAGE.md` et ajouter au journal les preuves publiques et privées, états testés et limites restantes.
