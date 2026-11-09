# M05 — Infrastructure et investissements possibles
Étude au 9 novembre 2026. Aucun achat, abonnement ou poste cloud provisionné. Prix observés, pas devis ferme.

## Choix proposé
Le site devient l'espace de références, de coaching, de préparation et de revue. La production dans Harmony/TVPaint reste sur une vraie station. Sans PC personnel aujourd'hui, **une tablette à stylet et une station cloud peuvent être une étape**, sous réserve d'un essai concluant de toute la chaîne.
Un téléphone est utile pour consulter, annoter, parler à l'IA et préparer le travail ; ne pas le vendre comme une station de production confortable.

| Scénario | Faisable maintenant | Besoins supplémentaires / limites |
|---|---|---|
| Navigateur seul | Retouche PSD à la demande via Photopea ; roughs, références et organisation ; futur coaching | Puissance du terminal, mémoire et stylet ; ne remplace pas tous les logiciels studio |
| Windows GPU cloud | Station complète sans posséder de PC, applications exécutées à distance | Abonnement, licences de logiciels, terminal adapté, essai latence/pression. Shadow Pro est une piste rapide |
| PC physique distant | Logiciels et versions choisis, stockage maîtrisé | Achat PC, écran/tablette, réseau, sauvegardes et maintenance ; client de streaming requis |
| Streaming applicatif intégré | AWS WorkSpaces Applications offre SDK et iframe documentés | Infrastructure et exploitation plus complexes ; cible tablette conforme, pas téléphone étroit |

## Cloud sans PC : Shadow Pro
La page FR affiche Neo Pro 39,99 €/mois et Power Pro 54,99 €/mois ; Expert Pro 74,99 €/mois est indiqué indisponible. Base HT/TTC non explicitée dans la lecture : à confirmer au panier/devis. Logiciels, stockage additionnel et option Always On restent à chiffrer. Ne pas ajouter Parsec par défaut : le streaming Shadow existe déjà.
Accès par apps Android/iOS et navigateur ; recommandation minimale annoncée de 15 Mb/s, qui ne garantit ni faible latence ni confort. **Pression et inclinaison d'un S-Pen/Apple Pencil jusqu'à Harmony/TVPaint non démontrées : essai avant engagement.**
Sources : [offre et prix](https://shadow.tech/fr/pro/cloud-workstation/), [configuration Pro](https://support.shadow.tech/hc/fr/articles/32731826334737-%C3%80-propos-de-l-offre-Shadow-PC-Pro), [FAQ appareils](https://shadow.tech/fr/faq/).

## Une vraie iframe : AWS WorkSpaces Applications
Anciennement AppStream 2.0. L'intégration iframe/SDK est documentée. Android 8+ et iPad iOS 11+ sont cités, avec écran minimal **1024 × 768** : une tablette peut convenir, le téléphone étroit ne constitue pas une cible supportée.
La documentation des tablettes graphiques USB/Windows Ink sur ordinateur ne prouve pas la pression du stylet intégré d'une tablette mobile.
Coût à calculer par région : heures GPU actives + instances arrêtées conservées + builders + éventuels frais Windows + stockage/sauvegardes applicatifs + exploitation. RDS SAL single-session Windows Server est affiché à 4,19 USD/utilisateur/mois ; tarif GPU France non établi ici. Ne pas annoncer un total mensuel sans devis.
Sources : [iframe/SDK](https://docs.aws.amazon.com/appstream2/latest/developerguide/embed-streaming-sessions.html), [appareils](https://docs.aws.amazon.com/appstream2/latest/developerguide/system-requirements-considerations-web-browser-admin.html), [tablettes graphiques](https://docs.aws.amazon.com/appstream2/latest/developerguide/feature-support-drawing-tablets.html), [tarifs](https://aws.amazon.com/workspaces/applications/pricing/).

## Deux pièges à éviter
**Amazon DCV direct** dispose d'un SDK JS et de fonctions stylet dans certains navigateurs desktop. Mais son client web exclut Android/iOS dans les exigences officielles. DCV sans supplément de licence sur EC2 ne signifie pas GPU, stockage et réseau gratuits.
Sources : [SDK](https://docs.aws.amazon.com/dcv/latest/websdkguide/what-is.html), [exigences](https://docs.aws.amazon.com/dcv/latest/userguide/requirements.html), [administration/licence](https://docs.aws.amazon.com/dcv/latest/adminguide/what-is-dcv.html).

**Parsec** : Enhanced Pen absent sur Android, Web et Ubuntu dans la matrice ; présent sur clients Windows/macOS avec plan adapté. Le navigateur a moins de fonctions et ne rejoint pas les hôtes macOS. Personal et Individuals/Warp sont indiqués non commerciaux ; production professionnelle : Teams/Enterprise. Teams affiche 30 USD/utilisateur/mois payé annuellement, comparaison mensuelle 35 USD. Ne pas proposer Warp comme licence professionnelle bon marché.
Sources : [matrice](https://support.parsec.app/hc/en-us/articles/32381463419924-Feature-Matrix), [web](https://support.parsec.app/hc/en-us/articles/32381650129300-Use-the-Web-App-browser), [tarifs/licence](https://parsec.app/pricing).

## PC physique : cible durable
Piste sans achat obligatoire aujourd'hui : PC Windows compatible avec le logiciel et sa version, 32 Go RAM comme hypothèse de confort à valider, SSD 1 To et vraie sauvegarde séparée ; GPU choisi selon besoin 2D/3D et encodeur matériel, pas une carte très chère par réflexe.
Ces caractéristiques sont **une proposition à chiffrer**, pas les prérequis officiels d'un logiciel ni une garantie. Réseau filaire côté hôte recommandé ; terminal à stylet actif, écran et ergonomie à considérer.
Sunshine + Moonlight permettent un bureau distant avec clients Android/iOS. La FAQ indique l'absence de client Moonlight purement web : l'interface web de Sunshine configure l'hôte, elle ne fournit pas le logiciel dans le site. Prévoir un accès au client natif. Le support d'événements natifs stylet/tactile est documenté ; précision et pression réelles restent à mesurer.
Sources : [Moonlight FAQ](https://github.com/moonlight-stream/moonlight-docs/wiki/Frequently-Asked-Questions), [Sunshine native_pen_touch](https://docs.lizardbyte.dev/projects/sunshine/latest/md_docs_2configuration.html).

## Budget : calcul avant décision
- Pilote navigateur : aucun nouvel abonnement obligatoire pour le rough et Photopea gratuit ; éventuels coûts IA séparés.
- Pilote cloud : 39,99 ou 54,99 €/mois de station observés + licences manquantes + éventuels stockage/options ; confirmer fiscalité, période et conditions avant souscription.
- Harmony : tarif USD séparé, ne pas convertir fictivement en euros ; vérifier licence fournie par studio.
- Poste physique : devis matériel/terminal/réseau/sauvegarde à obtenir. Aucun prix inventé.
- Kitsu : accès professionnel existant à vérifier ; 20/30 € par siège/mois en facturation annuelle si nouvel espace nécessaire. Ne pas créer un doublon sans besoin.

## Pilote minimal proposé : trois contrôles décisifs
1. Pression, précision, inclinaison et rejet de paume avec son vrai terminal et le logiciel cible.
2. Fluidité et lisibilité d'une séance de 15 minutes sur sa connexion, puis téléchargement du résultat.
3. Aller-retour d'un fichier autorisé avec résolution/FPS/couleurs et sauvegarde récupérable.
Si le pilote échoue, inscrire la cause et le matériel nécessaire ; ne pas abandonner le projet ni acheter à l'aveugle.
