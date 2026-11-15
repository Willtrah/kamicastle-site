# Carnet d'inspiration de la BÊTA « Château de papier »

12 novembre 2026. Écrit par Claude (Opus 5.5) pour le propriétaire et pour les agents qui vont construire les châteaux. Ce carnet ne remplace pas `BETA_DIRECTION.md` : la direction dit ce qui est décidé, le carnet dit ce qu'on peut en faire de plus fort, dans quel ordre, et avec quels médias.

Sources lues pour l'écrire : `petit-dejeuner/CONDENSE.md`, `petit-dejeuner/higgsfield/REVUE.md`, `petit-dejeuner/kami/STYLE_KAMI.md`, `petit-dejeuner/proprietaire/SOUHAITS.md`, `source/docs/BETA_DIRECTION.md`, le kit `petit-dejeuner/ressources/ascii-louis_rlee/` (README et PROMPT) et le classement des 40 idées notées par trois juges (éblouissement, utilité, faisabilité). Les souhaits du 12 novembre sont repris tels qu'ils ont été transmis. Aucun prototype n'a été construit pour ce carnet : tout ce qui suit est une proposition, sauf mention contraire.

Ce qui a été vérifié pour ce carnet : les liens de la partie 5 et de la partie 6 ont été interrogés par une requête automatique le 12 novembre (réponse 200, sauf quatre signalés : Animation Mentor, Toon Boom, Natural Earth et gltf-transform.dev) ; une réponse 200 prouve que la page existe, pas qu'elle dit ce qu'on lui prête. La planche du rendu de la clé dorée du kit ASCII (`petit-dejeuner/cle-ascii/planche.jpg`) a été regardée. Aucune vidéo n'a été regardée en entier. Une contre-épreuve a ensuite corrigé ce carnet (voir « Points non vérifiés » à la fin).

---

## 1. La vision en une page

**Quand on entre.** La page s'ouvre déjà utile : sur une feuille claire posée au bord de la table, les actions du jour (nouvelles offres, relances, ce qui a changé). Autour, l'atelier est dans la nuit. Au centre, le disque d'une table d'animation s'allume, et un château de papier découpé se déplie dessus, pièce par pièce, en deux ou trois secondes qu'on peut passer d'un geste. Le château n'arrive jamais devant le travail : il se charge autour.

**Ce qu'on y fait.** On tourne autour du château au doigt. On choisit une des six portes : le pantin de Kami, à attaches de laiton, marche vers elle « sur deux », la porte s'ouvre sur la lumière de la table, et une feuille claire monte, calme et nette, pour lire et travailler. La 3D s'arrête dès que la feuille est ouverte. Derrière les portes, il y a le vrai travail de Joanna :

- **la veille** : des offres notées et expliquées, dont le score se lit comme une charte de timing, des salaires comparés au minimum vérifié, des contacts publiés et rien d'autre ;
- **l'écriture** : un brouillon de candidature écrit sur un calque, au-dessus de l'offre posée sur la lumière, où les exigences encore sans réponse brillent à travers le papier ;
- **l'atelier** : le field guide, le pantin à poser, l'ombre de pose projetée sur la façade comme un test de silhouette, la feuille d'exposition ;
- **le mur** : les œuvres en projection, et un vrai mode technicienne de video mapping, calé par quatre coins ;
- **la chambre** : privée, verrouillée, intacte.

On change de dimension comme on feuillette une animation : un trait de lumière court sur les arêtes du château, puis le château se défait et se rebâtit dans une autre architecture (château de conte, palais de cristal, temple sous les cerisiers, forteresse de lettres, atelier calme), pendant que l'ancien reste visible un instant en pelure d'oignon au crayon bleu. Les six portes ne bougent jamais et gardent leur couleur : on ne se perd pas. On peut aussi fusionner deux dimensions : deux anneaux de laiton s'enclenchent comme une attache parisienne, les pièces des deux châteaux tournent en miroir, et le doigt arrête le mélange où il veut. Dans le Nexus, le monde entier est fait de lettres, et en s'approchant d'un mur on y lit les offres du jour.

**Ce qu'on en retient.** Trois choses. D'abord, que ce site a été construit par quelqu'un du métier : tout ce qui bouge y vient de l'animation cut-out et du mapping (sur deux, pivots, pelure d'oignon, feuille d'exposition, arêtes soulignées par la lumière). Ensuite, qu'il ne ment jamais : aucun chiffre décoratif, rien d'envoyé au nom de Joanna, aucune compétence inventée. Enfin, une image qu'on n'a vue nulle part : un château de papier qui change de monde sous la lumière, et qu'on peut mêler à un autre du bout du doigt.

Le critère de réussite reste celui de `PASSATION_OPUS_CHATEAU.md` : devant chaque écran, le reconnaîtrait-on sans le logo ? Joanna trouve-t-elle son action en moins de trois secondes au téléphone ? Ce qui bouge explique-t-il quelque chose ?

---

## 2. Les cinq châteaux, le passage et la fusion

### 2.1 Les six portes, à la même place dans les cinq châteaux

Toutes les architectures partagent la même empreinte au sol et la même hauteur de silhouette (c'est écrit dans les prompts P7 de `REVUE.md`). Les portes sont des nœuds Blender à part, `porte_vigie` à `porte_pont`, chacun avec sa charnière, qui ne bougent jamais pendant une transformation ou une fusion. Chaque porte est aussi un vrai bouton HTML, listé dans la réglette.

Emplacements et couleurs relevés sur `bf4b1123` et dans l'ordre d'ouverture de `1c65c57e` :

| Emplacement (vue de trois quarts) | Couleur | Porte |
| --- | --- | --- |
| En bas au centre, bloc kraft | Bleu-gris | **Pont-levis** (déduit : `b8bddf0f` et `9d48f8e3` l'ouvrent) |
| En bas à gauche du mur de façade | Verte | Atelier (proposition) |
| En bas à droite du mur de façade | Rose | Mur (proposition) |
| Au centre du donjon kraft | Orange | Observatoire (proposition) |
| Tour intérieure de droite | Sarcelle | Chambre (proposition) |
| Tour intérieure de gauche | Jaune moutarde | Vigie (proposition) |

Seul le pont-levis est déduit des vidéos. Les cinq autres attributions sont une proposition de ce carnet ; `REVUE.md` n'en impose aucune et c'est au propriétaire de trancher (question 1). La septième porte de `bf4b1123` (verte, en haut de la grande tour) reste fermée dans `1c65c57e` : elle devient une fenêtre décorative.

Dans chaque château, la pièce qui porte une porte change d'habit, jamais de place : la tour de gauche est une tour de guet en Nuit, une aiguille de glace en Glace, une pagode en Sakura, une tour de lettres en Nexus, une cage d'escalier en Bureau, mais la porte jaune reste au même point de l'écran.

### 2.2 Les cinq châteaux

Pour les cinq : tout ce qui flotte (étoiles, neige, pétales, glyphes) s'arrête en mouvement réduit, avec Pause, quand l'onglet est masqué et dès qu'une feuille est ouverte.

**Nuit — le château de conte (dimension par défaut)**
- *Architecture* : celle de `bf4b1123`, corrigée. Un donjon kraft au centre, des tours d'angle à toits coniques vermillon et bleu nuit, des créneaux, des bannières de papier, des étoiles et une lune sur tiges. La réglette est corrigée dans Blender : un rond entre deux rectangles.
- *Matière* : carton ivoire et kraft, grain visible, plis et languettes montrés (le « fait main revendiqué »).
- *Couleur* : murs sourds de nuit, halo ambre de la table, accents vermillon ; ciel de collines de papier indigo (`1a661ac7`).
- *Ce qui flotte* : étoiles filantes, étoiles qui se balancent sur leur fil.
- *Son* (volontaire, coupé par défaut) : le froissé d'une feuille, le clic des tenons.
- *Ce qui rappelle Kami* : la pierre médiévale, les bannières et le mystère de ses photos (« fée ténébreuse », ruine de château) ; une petite clé à breloque étoile sur chaque porte (symbole à confirmer par Joanna) ; la lanterne de la vigie qui s'allume quand la veille a du nouveau.

**Glace — le palais de cristal**
- *Architecture* : les mêmes volumes refaits en tours facettées à la place des toits coniques (prompt P7 Glace).
- *Matière* : papier bleu pâle, blanc et calque translucide ; les arêtes des cristaux reçoivent la lumière, comme le verre du sablier qui n'est éclairé que sur ses bords.
- *Couleur* : lumière froide venue d'en dessous, aurore en rubans de calque turquoise (P6) ; les six portes gardent leurs couleurs chaudes, ce qui donne le contraste froid et chaud des dessins de Kami.
- *Ce qui flotte* : la neige ; en hiver, le givre gagne les bords (idée I40).
- *Son* : un timbre de verre.
- *Ce qui rappelle Kami* : le rêve de l'igloo léger (CARNET-P, 7/11) s'y loge naturellement : palais léger par défaut, version plus riche seulement si l'utilisatrice la demande, « la lenteur devient un choix de la personne, jamais une surprise ». Inspiration de la Glace : Igloo Inc (cristaux qui poussent, givre aux transitions), sans copier.
- *Médias* : `50bd6364` recadré en attendant P6 ; P7 Glace comme référence de modélisation.

**Sakura — le temple sous les cerisiers**
- *Architecture* : toits courbes superposés, branches de cerisier en papier découpé qui s'arquent au-dessus (prompt P7 Sakura).
- *Matière* : papier prune et rose, branches découpées, pétales en confettis de papier.
- *Couleur* : lumière rose ; le château est centré sur le soleil de `e924e7df`, qui fait un halo naturel derrière lui. Ciel clair : contraste fort avec l'atelier sombre, à doser.
- *Ce qui flotte* : les pétales.
- *Son* : un timbre de bois.
- *Ce qui rappelle Kami* : les fleurs blanches et les feuilles vertes de ses mises en scène, la fleur de cerisier de sa story « 2D animation ».

**Nexus — la forteresse faite de lettres**
- *Architecture* : la même géométrie de kit que les autres châteaux, échantillonnée en points puis rendue en caractères. Elle se construit pièce par pièce : socle qui tourne depuis l'avant, murs qui montent, tours, portes en dernier.
- *Matière* : des milliers de glyphes choisis selon la lumière (rampe `.:;-=+!i{}()[]oa0$&%@`), avec `| / \ _` sur les contours pour que la silhouette se lise comme un dessin. Police à chasse fixe du système, dessinée dans un atlas à l'exécution.
- *Couleur* : vide sombre, blanc froid. Les six portes sont les seuls glyphes teintés, de leur couleur fixe : on retrouve son chemin même dans les lettres.
- *Ce qui flotte* : la pluie de glyphes ; les portes s'ouvrent en pluie de lettres ; le pantin de Kami marche en glyphes.
- *Les deux faces* (idée du propriétaire, 12 novembre) : en entrant, on choisit son côté. Nexus blanc : lumière, oiseaux de papier blancs, origami nacré, or. Nexus noir : encre, papillons noirs aux contours violets, architecture déchirée, éclairs violets. Passage en yin-yang. Attention : « dégradé violet sur fond noir » figure parmi les 43 signes d'un site vibecodé ; le violet du Nexus noir reste en traits (contours, éclairs), jamais en dégradé de fond.
- *Son* : une frappe sèche.
- *Ce qui rappelle Kami* : la forteresse s'écrit avec le vrai contenu du site (idées I09 et I17) ; la chambre n'y montre que des points et des serrures.
- *Médias* : `26db0ba4` et `ef015aba` recadrés en fond et en secours sans WebGL (ce sont des marques, pas des glyphes). Le rendu de la clé dorée par le kit ASCII (`petit-dejeuner/cle-ascii/cle-kami.mp4`, 20 s, 1080 × 1920, 30 i/s, signé « Kami · 2026 ») sert de mire pour régler la rampe, la teinte et la lueur avant d'écrire le code web : sur la planche, l'anneau ouvragé se trace d'abord, puis la tige descend, puis le panneton, puis la clé tourne entourée de ses orbites.

**Bureau — l'atelier calme**
- *Architecture* : un bâtiment d'atelier en carte grise et kraft, toits plats à petites verrières, une petite table à dessin visible par une grande fenêtre (prompt P7 Bureau).
- *Matière* : carton mat, peu de découpes, des lignes droites.
- *Couleur* : lumière de travail neutre ; aucun ciel peint, l'atelier tel quel (`b958d72e`, jour gris et beige).
- *Ce qui flotte* : rien. Aucune particule, aucun mouvement de fond : c'est la règle du Bureau. La boucle `3bc6238a` (poussière, feuille qui se soulève) n'est proposée que si le propriétaire assouplit la règle (question 3).
- *Son* : le silence.
- *Ce qui rappelle Kami* : c'est son poste de travail, le seul château qui ressemble à un lieu réel de son métier.

### 2.3 La chorégraphie du passage d'une dimension à l'autre

Le passage combine les idées I11 (transformation feuilletée), I25 (un seul kit) et « mappé avant d'être démonté » (CONDENSE §10). Le même code sert à la transformation et à la fusion : un seul paramètre `f`, de 0 à 1.

1. **Le geste.** Le sélecteur de dimension est une pile de cinq feuilles perforées accrochées à la réglette. On en tire une (ou on choisit au clavier, ou dans la réglette HTML).
2. **Le relevé.** Un trait de lumière part du cadre de chaque porte et suit toutes les arêtes du château, comme un relevé de mapping.
3. **Le démontage.** Chaque pièce se soulève sur son pivot, glisse sur le disque, tourne sur sa charnière. Les poses avancent « sur deux » (`Math.floor(t·12)/12`), la caméra reste fluide. La forme précédente reste en trois fantômes au crayon bleu de plus en plus pâles (opacités 0,25, 0,15, 0,08).
4. **Le ciel.** Si le pont Higgsfield entre les deux ciels existe (idée I12), il est joué image par image avec le même `f` ; sinon, fondu de couleur entre les deux ciels.
5. **La reconstruction.** Les pièces se reposent dans leur nouvelle architecture, à l'encre. Une pièce sans partenaire dans l'autre château rentre dans le disque ou en sort en se dépliant.
6. **L'éclat.** Un pic de `--b-halo` sur deux images rallume la façade.

Règles :
- On peut garder le coin de la feuille sous le doigt et feuilleter la transformation en avant et en arrière ; lâchée à mi-course, elle file vers l'état le plus proche.
- Les six portes restent cliquables pendant tout le passage ; un clic saute à l'état final.
- **Entrer dans le Nexus** : un accroc d'un pixel, puis le contour de la forteresse s'écrit en `| / \ _`, puis la construction pièce par pièce, lettres neuves qui flashent et se brouillent, lignes de guidage pointillées, étoile qui marque le point en cours (les principes du kit de @louis_rlee). **En sortir** : les glyphes se figent, puis chaque pièce reprend sa matière.
- **Arriver au Bureau** : tout s'arrête net une fois la reconstruction finie.
- Mouvement réduit : fondu de couleur entre deux affiches fixes rendues dans Blender. Sans WebGL 2 : les affiches, ou les clips de transformation de l'idée I29 s'ils ont été générés.
- Repli provisoire tant que seul le château Nuit existe : `9c280f95` accéléré (le château se défait), fondu du ciel, puis dépliage.

### 2.4 La fusion

**Le geste.** On pose la pastille (ou la gélatine) d'une dimension sur celle de la dimension courante. Au clavier : un bouton « Fusionner avec… » et un curseur `f` accessible. Sur téléphone : pincer deux gélatines l'une vers l'autre.

**La chorégraphie** (idées I10 et I25) :
1. Deux anneaux de laiton en papier découpé apparaissent au centre du disque et s'enclenchent comme une attache parisienne.
2. Les deux châteaux reculent ; chaque pièce se soulève sur son pivot.
3. Les pièces de A et de B tournent en spirales miroir autour de l'axe du rivet, d'un angle `π·sin(πt)` de signe opposé pour A et pour B. Chaque pièce garde sa teinte. Les rayons d'orbite sont décalés par famille de pièces pour qu'elles ne se traversent pas.
4. Elles se rangent en château hybride. Règle par rôle, pas au hasard : les rôles « silhouette » viennent d'un château, les rôles « ornement » de l'autre.
5. Les six portes ne bougent pas et gardent leur couleur ; leur architecture alterne trois et trois entre les deux dimensions.
6. Le ciel mêle les deux boucles à travers un bord de papier déchiré dont la position suit `f`. La lumière mélange les deux gélatines.
7. Le doigt posé sur l'anneau règle le dosage : on lâche, et le château reste, par exemple « Sakura 60 / Glace 40 ». Un dépassement léger à l'arrivée, jamais plus de 250 ms.

**Séparer.** Écarter les deux anneaux, écarter les deux doigts, ou appuyer sur « Séparer », bouton toujours visible. Les pièces refont leurs orbites à l'envers.

**Garder.** L'état d'une fusion peut avoir sa propre adresse (`?fusion=glace+sakura&f=0.42`) et le dosage peut être retenu sur l'appareil, par commodité. En faire une dimension sauvegardée et nommée reste une décision du propriétaire (question 2, avec celle des fusions « signature »).

**Variante à garder en réserve** (idée I33) : les dimensions comme de vraies gélatines d'éclairagiste ; l'hybride n'existe que dans la zone où deux filtres se recouvrent, et la frontière se déplace à la main. Plus fort à l'œil, plus difficile à lire sur un petit écran.

**Mouvement réduit et sans WebGL** : fondu entre l'affiche de A, l'affiche de l'hybride à `f` = 0,5 et l'affiche de B. Les dix affiches d'hybrides sont rendues une fois dans Blender.

**Les dix châteaux hybrides** (cibles à contrôler à l'œil à `f` = 0,5 avant de figer les règles ; une silhouette se reconnaît en noir) :

| Fusion | Le château hybride en une ligne |
| --- | --- |
| Nuit + Glace | Le château de conte, créneaux et bannières, coiffé de flèches de cristal ; l'aurore turquoise se lève au-dessus des collines indigo, la neige croise les étoiles filantes. |
| Nuit + Sakura | Un donjon de pierre de papier sous des toits courbes de temple, des branches de cerisier accrochées aux créneaux, la lune et le soleil bas dans le même ciel. |
| Nuit + Nexus | La moitié des pièces reste en carton, l'autre passe en glyphes : tours de conte dont les toits s'écrivent en lettres, bannières qui ruissellent en pluie de caractères. |
| Nuit + Bureau | Un atelier de pierre : toits plats à verrières sur les tours de conte, la lanterne de la vigie au-dessus d'une table à dessin ; le ciel se tait à moitié. |
| Glace + Sakura | Des flèches de cristal sur un socle de temple ; les pétales gèlent en tombant, branches de cerisier givrées (c'est l'image cible proposée à Higgsfield). |
| Glace + Nexus | Un palais dont les facettes sont faites de caractères ; seules les arêtes s'écrivent, le cœur reste transparent, comme le verre du sablier. |
| Glace + Bureau | Un atelier sous verrière de glace : lumière froide et nette sur les tables, aucune neige, le calme du Bureau gagne. |
| Sakura + Nexus | Des toits de temple qui s'écrivent en lettres, des pétales qui deviennent glyphes en tombant ; le cerisier reste en papier. |
| Sakura + Bureau | Un atelier de bois aux toits courbes, une seule branche de cerisier devant la grande fenêtre, aucun pétale en mouvement. |
| Nexus + Bureau | L'atelier calme écrit en lettres immobiles : aucune pluie, aucun flash, la forteresse se tient comme une page imprimée. |

---

## 3. Le classement des idées

Quarante idées ont été proposées sous cinq regards (animatrice, magicien, ingénieur, alliée de recherche d'emploi, poète) et notées sur 10 par trois juges : **éblouissement**, **utilité** (pour Joanna et pour la demande du propriétaire), **faisabilité** (sur ce PC et ces téléphones, cette semaine). La moyenne départage.

Plusieurs idées se recouvrent, et les juges proposent de les fondre au moment de construire :
- **Un seul Nexus lisible** : I09 (la plus complète) absorbe I17, I26, I03 et I34. Le juge de faisabilité conseille de commencer par la version I26 réduite à la rampe, puis d'ajouter la lecture.
- **Une seule fusion** : I10 (le geste) sur le socle I25 (le kit), avec I04 (les arcs) et I33 (les gélatines) comme variantes.
- **Un seul mode technicienne** : I14 absorbe I18, I27 et I01.
- **Un seul banc de pose** : I13 et I05 absorbent I21, I31 et I38.
- **Une seule série de ponts Higgsfield** : I12 absorbe I08, I29 et I39.
- **Un seul château imprimable** : I28 et I16 ne font qu'une idée.

### 3.1 Les douze meilleures

| Rang | Idée | Regard | Éblouissement | Utilité | Faisabilité | Moyenne | Effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | I19 Le brouillon sous calque | alliée | 6 | 7 | 7 | 6,7 | M |
| 2 | I09 La forteresse qui se lit (Nexus) | magicien | 8 | 7 | 4 | 6,3 | L |
| 3 | I10 L'attache parisienne : la fusion qu'on tient du doigt | magicien | 8 | 7 | 4 | 6,3 | L |
| 4 | I11 La transformation feuilletée et mappée | magicien | 7 | 7 | 5 | 6,3 | M |
| 5 | I13 L'ombre de pose | magicien | 7 | 6 | 6 | 6,3 | M |
| 6 | I05 Le banc de layout | animatrice | 4 | 7 | 7 | 6,0 | M |
| 7 | I14 La salle de mapping : le mode technicienne | magicien | 5 | 7 | 6 | 6,0 | M |
| 8 | I25 Un seul kit de huit pièces | ingénieur | 5 | 8 | 5 | 6,0 | L |
| 9 | I02 La feuille d'exposition qui commande le château | animatrice | 6 | 6 | 5 | 5,7 | M |
| 10 | I15 La tournée du facteur | magicien | 5 | 7 | 5 | 5,7 | M |
| 11 | I17 La forteresse écrite avec ta journée | alliée | 7 | 6 | 4 | 5,7 | L |
| 12 | I24 La feuille d'exposition de la recherche | alliée | 4 | 6 | 7 | 5,7 | M |

---

#### 1. I19 — Le brouillon sous calque (6,7)

*Pour écrire une candidature, l'offre est posée sur la table lumineuse et Joanna écrit sur un papier calque au-dessus. Les exigences de l'offre auxquelles son texte ne répond pas encore transparaissent en lumière ; elles s'éteignent à mesure qu'elle y répond.*

- **Ce qu'on voit.** Une feuille claire en deux couches. Dessous, le texte réel de l'offre, flou comme vu à travers un calque. Dessus, le champ d'écriture de Joanna. Les passages qui portent une exigence (logiciel, poste, lieu, contrat, date) brillent d'un halo doré à travers le calque. Quand elle écrit un mot qui y répond, ou coche « j'y réponds », le halo s'éteint. En marge, au crayon bleu, la liste des exigences encore éclairées ; au crayon rouge pointillé, ce qui mérite vérification (« Pas dans ton profil : à vérifier » si elle cite un logiciel absent de son profil). Boutons : Copier, Télécharger en .txt. Aucun bouton Envoyer.
- **Ce que ça apporte.** Une aide à répondre précisément à chaque offre, sans écrire à sa place et sans rien inventer : le site ne génère pas de lettre, il montre ce qui manque et protège contre une compétence surestimée. Le geste vient du métier : calquer au-dessus d'un dessin posé sur la lumière.
- **Comment le construire.** HTML et CSS seulement, aucune 3D (la scène est arrêtée quand la feuille est ouverte). Les exigences viennent des critères déjà extraits pour le score, avec leur position dans le texte. Halo : spans surlignés en `--b-halo` sous une couche `--b-calque` légèrement floue, extinction en 200 ms, rien en mouvement réduit. Correspondance par une liste de synonymes simple et éditable (Harmony / Toon Boom Harmony) ; la case « j'y réponds » l'emporte toujours ; aucune IA. Garde-fou : comparaison avec les compétences déclarées du profil, signalement seulement. Brouillon dans le système de brouillons existant, jamais perdu en passant à l'Original. Liste des exigences annoncée (`aria-live` poli), contraste du texte sur calque au-dessus de 7:1.
- **Médias.** Aucun média généré nécessaire. P5 (allumage de la table) peut servir de référence pour l'instant où l'offre se pose sur la lumière, en 12 images au plus. Pas de Blender.
- **Risques.** La correspondance par mots peut se tromper : la case manuelle reste maîtresse, et le site ne dit jamais « lettre complète ». Ne pas en faire une note de qualité. Sous 600 px, passer en liste nette.
- **Juges.** Éblouissement 6 : « une métaphore délicate, mais l'usage reste discret ». Utilité 7 : « une aide honnête à la candidature, en HTML léger et avec un geste de métier ». Faisabilité 7 : « très faisable si les positions des exigences dans le texte sont déjà connues ».

#### 2. I09 — La forteresse qui se lit, Nexus (6,3)

*Une forteresse de lettres construite avec la technique du sablier de @louis_rlee, dont les murs, quand on s'approche, deviennent le vrai contenu du site, lisible mot à mot et cliquable.*

- **Ce qu'on voit.** On choisit Nexus : un accroc d'un pixel, le contour s'écrit en `| / \ _`, la forteresse se construit (socle, murs, tours, portes), lettres neuves qui flashent, lignes pointillées sur le front du dessin, étoile sur le point en cours, le tout à 12 i/s. Une lumière de liseré tourne autour. De loin, des lettres choisies selon la lumière ; en zoomant, sur la vigie, les lettres deviennent les vrais intitulés des offres du jour ; sur l'atelier, les outils et compétences publiés par Joanna ; sur le mur, les titres de ses œuvres. La chambre ne montre que des points et des serrures. Toucher un mot ouvre la feuille de l'offre ou de l'œuvre.
- **Ce que ça apporte.** Le Nexus « vraiment Nexus » : la matière du monde est le contenu du site. Une entrée spectaculaire mais utile vers la veille. Un recruteur qui zoome sur le mur lit le travail de Joanna. Chaque lettre affichée est vraie.
- **Comment le construire.** Blender exporte le château du kit avec deux attributs de sommet glTF, `_PIECE` et `_ORDRE` (socle 0, murs 0,2, tours 0,5, portes 0,8). `MeshSurfaceSampler` pose environ 12 000 points avec leur normale. Première passe dans une cible basse résolution (une case de 8 × 13 px par pixel) : luminance (lumière fixe, liseré tournant, reflets), direction du bord, pièce, âge ; le point le plus proche gagne. Seconde passe plein écran : glyphe choisi dans l'atlas (canvas 2D, police à chasse fixe du système). Mode lecture : chaque pièce reçoit une chaîne réelle ; au-delà de 14 px par case à l'écran, le caractère vient de la chaîne et la luminance ne règle plus que l'encre. Atlas construit au chargement avec les seuls caractères présents (moins de 140). Lueur à deux rayons en demi-résolution, reflet au sol d'un point sur trois. On part de `glyphes.ts`. La forteresse est `aria-hidden`, la liste HTML des offres reste l'interface réelle ; en mouvement réduit, une image fixe.
- **Médias.** `26db0ba4` et `ef015aba` recadrés en fond et en secours. Blender : château du kit avec `_PIECE` et `_ORDRE`, affiche fixe.
- **Risques.** Lisibilité des mots à petite taille ; coût à mesurer sur l'Intel HD 4400. `art.py` n'a pas de licence écrite : on reprend les six principes et on réécrit tout. Sans offre, la vigie revient à la rampe, sans texte de remplissage. Rien de la chambre n'entre jamais dans les glyphes. Le seul réel de référence pour la technique reste DfW-F-foqaB (@louis_rlee).
- **Juges.** Éblouissement 8 : « un calligramme vivant et mémorable, le meilleur des Nexus textuels ». Utilité 7 : « la version la plus complète du Nexus vraiment Nexus ». Faisabilité 4 : « un chantier L coûteux à mesurer sur Intel HD 4400 et sur téléphone » ; à réduire d'abord en I26.

#### 3. I10 — L'attache parisienne : la fusion qu'on tient du doigt (6,3)

*Deux châteaux 3D qui se mêlent selon un dosage que l'on règle et que l'on arrête à mi-chemin, tenu par une attache de laiton comme celles du pantin.*

- **Ce qu'on voit.** Décrit en 2.4 : anneaux qui s'enclenchent, pièces en spirales miroir, dosage au doigt (« Sakura 60 / Glace 40 »), silhouettes d'un château et ornements de l'autre, portes fixes dont l'architecture alterne trois et trois, ciel mêlé derrière un bord de papier déchiré, bouton « Séparer ».
- **Ce que ça apporte.** Le « jamais vu, pour sûr ça impressionne » demandé, maîtrisé par un seul paramètre `f`. Le geste vient du cut-out. Comme le dosage est continu, il n'y a pas dix fusions mais une infinité d'ambiances, sans fichier modélisé de plus.
- **Comment le construire.** Kit commun de 8 formes (mur, tour, toit conique, coupole, arche, flèche, terrasse, fronton) générées par script Blender, pivot à la base, AO cuite en couleurs de sommet, un seul `.glb` de moins de 300 Ko. Chaque château est un JSON de N emplacements, même N pour les cinq ; l'emplacement i a le même rôle partout ; les portes sont des emplacements fixes. Règle d'hybride par rôle. `BatchedMesh`, `setMatrixAt` et `setColorAt` seulement pendant la transition ; orbite `π·sin(πt)` de signe opposé ; poses à 12 i/s, caméra à 60. Avec le Nexus, la même pièce passe de solide à nuage de glyphes. Un clic sur une porte saute à l'état final. Mouvement réduit : fondu entre affiches.
- **Médias.** P8 (signe de fusion), redessiné en SVG ; image cible de l'hybride Sakura + Glace au cadrage de `bf4b1123` ; boucles de ciel `1a661ac7`, `e924e7df`, `50bd6364`. Blender : kit, cinq JSON, dix affiches d'hybride à `f` = 0,5.
- **Risques.** Un hybride peut tourner à la bouillie : contrôle visuel des dix paires indispensable. Le geste doit avoir un équivalent au clavier. Les anneaux ne copient aucun objet d'œuvre existante.
- **Juges.** Éblouissement 8 : « un geste du métier transformé en magie, avec une infinité d'hybrides ». Utilité 7 : « la fusion telle que décidée, avec un geste tiré du cut-out ; reste le risque d'un hybride en bouillie ». Faisabilité 4 : « exige le kit et les cinq JSON, alors que les références Glace, Sakura et Bureau n'existent pas encore ».

#### 4. I11 — La transformation feuilletée et mappée (6,3)

*Changer de dimension se fait comme on feuillette une animation : la lumière court d'abord sur les arêtes, puis le doigt tourne les feuilles image par image, et l'ancien château reste en pelure d'oignon au crayon bleu.*

- **Ce qu'on voit.** Décrit en 2.3 : la pile de cinq feuilles perforées sur la réglette, le trait sur les arêtes, le démontage et la reconstruction à 12 i/s avec trois fantômes bleus, l'éclat final, le feuilletage au coin de la feuille.
- **Ce que ça apporte.** La transformation se lit comme le travail de Joanna (pelure d'oignon, sur deux, mapping) au lieu d'un fondu générique. On voit d'où vient chaque pièce, donc on ne perd jamais les portes.
- **Comment le construire.** Même système d'emplacements que la fusion. Pelure d'oignon : les trois dernières images gardées dans de petites cibles de rendu, composées en `--b-bleu`, sans géométrie en plus. Trait sur les arêtes : Blender cuit un attribut « arete » (distance au bord) et un attribut « parcours » (abscisse le long du contour) ; le shader ajoute une émission sur une fenêtre glissante. Éclat : pic de `--b-halo` sur 2 images. Le pointeur pilote `f` directement, comme le tirer-relâcher de Toom Archives.
- **Médias.** `9c280f95` comme référence de rythme ; P5 comme référence de l'éclat. Blender : attributs `arete` et `parcours` sur le kit.
- **Risques.** Conflit avec l'orbite au glisser : réserver le feuilletage au coin de la feuille. Trois fantômes au plus, aucun sur téléphone bas de gamme. Maillages à contours fermés.
- **Juges.** Éblouissement 7 : « fait vivre la table lumineuse de façon très originale ». Utilité 7 : « les vrais outils du métier, pour un effort M ». Faisabilité 5 : « tout repose sur le kit pas encore construit, et ça pèse sur les téléphones bas de gamme ».

#### 5. I13 — L'ombre de pose : le château devient l'écran du test de silhouette (6,3)

*Dans le jeu Pose clé, la lumière de la table projette l'ombre géante du pantin sur la façade du château. Cette ombre est le test de silhouette que fait tout chara poser.*

- **Ce qu'on voit.** Le disque s'assombrit, un seul point de lumière derrière le pantin ; son ombre noire, dix fois plus grande, se pose sur la façade de papier, comme au théâtre d'ombres. On place le pantin avec des poignées de type « master controller » (bassin, buste, tête, mains), on trace la ligne d'action au crayon bleu sur l'ombre. Le verdict s'écrit en marge : bras détachés du corps ou non, ligne d'action en C ou en S, poids sur le bon pied. Une pose réussie allume la fenêtre de l'atelier.
- **Ce que ça apporte.** Le métier de Joanna (chara layout, posing) devient un jeu d'entraînement, et la preuve pour un studio qu'elle sait ce qu'est une pose lisible.
- **Comment le construire.** Le pantin (`pantin.ts`) est redessiné une seconde fois, aplati en noir sur le plan de la façade par une matrice de projection planaire : pas de shadow map. Mesures en TypeScript pur, testables avec Vitest, dans un canvas 2D de 128 × 128. Ligne d'action : courbe du second degré ajustée au tracé, comparée à l'axe tête, bassin, pied d'appui. Verdict selon la charte de timing (acquis à l'encre, manquant au crayon rouge, toujours doublé d'une phrase). Clavier : Tab choisit la pièce, flèches de 5°, Entrée valide.
- **Médias.** P4 comme référence du cône de lumière. Blender : un plan de façade `ecran_ombre` sur l'aile de l'atelier.
- **Risques.** Les critères de pose doivent être validés par Joanna (question 6) : en attendant, les présenter comme des repères. Le dessin du pantin n'est peut-être pas d'elle (question 5). L'ombre ne cache jamais les portes.
- **Juges.** Éblouissement 7 : « une image forte et poétique, au service du test de silhouette ». Utilité 6 : « un vrai réflexe de poseur, mais critères non validés par Joanna ». Faisabilité 6 : « projection planaire, mesures en TypeScript pur, pantin existant : faisable ».

#### 6. I05 — Le banc de layout : field guide, caméra et ligne d'action (6,0)

*Une feuille de l'atelier qui reprend les outils papier du chara layout.*

- **Ce qu'on voit.** Une image glisse sur la table lumineuse. « Field guide » : grille des champs 12F avec centre, cadres 16:9, zones de sécurité titre et action. On dessine le cadre de départ et d'arrivée d'un panoramique, on choisit la durée en images et l'ease : la feuille affiche l'avance en champs par image, les repères numérotés et les notes caméra à recopier dans une feuille d'exposition. Onglet « Posing » : le pantin à poignées, la ligne d'action tracée au doigt, bouton « Silhouette ».
- **Ce que ça apporte.** Des outils qu'elle utiliserait vraiment en production ou pour un test d'entrée en studio, sans ouvrir Harmony. Pour un recruteur, la preuve de ses deux compétences cœur. Pose clé y gagne un mode entraînement.
- **Comment le construire.** HTML, SVG et canvas 2D, aucune 3D, léger sur téléphone. Field guide en SVG paramétré. Calcul de pan : distance en champs divisée par le nombre d'images, table d'espacement ease in/out, tableau à chiffres tabulaires, export texte. Le pantin de posing réutilise le rig du pantin qui marche. Rien n'est envoyé.
- **Médias.** Aucun média généré. Blender : le rig du pantin exporte aussi un JSON 2D des longueurs et limites d'articulation.
- **Risques.** Écrire les valeurs utilisées (12F, 16:9) et laisser Joanna les corriger. Poignées de 44 px.
- **Juges.** Éblouissement 4 : « utiles mais connus, sans moment marquant ». Utilité 7 : « l'atelier professionnel que demande le propriétaire ». Faisabilité 7 : « HTML, SVG et canvas 2D, sans dépendance ni média manquant ».

#### 7. I14 — La salle de mapping : le mode technicienne (6,0)

*La porte du mur ouvre une vraie séance de video mapping, avec un mode technicienne pour caler une vidéo par ses quatre coins, mire comprise.*

- **Ce qu'on voit.** Le petit projecteur s'allume, un cône part vers la façade. Le contour de chaque pièce s'éclaire une à une, puis la vidéo remplit les pièces par masques. En mode technicienne, quatre poignées rouges aux coins et une mire de calibrage (grille, cercles, dégradé) ; on tire jusqu'à ce que la mire épouse la façade, « Lancer » joue le clip calé. Joanna peut déposer une vidéo de son ordinateur : le fichier ne quitte pas son appareil.
- **Ce que ça apporte.** Sa compétence de technicienne en video mapping, montrée en direct. Un outil réel de prévisualisation. Un studio comprend en dix secondes.
- **Comment le construire.** Homographie à partir de quatre points (système 8 × 8 en TypeScript), passée en `mat3` au shader. Sur téléphone et sans WebGL, la même homographie en CSS `matrix3d` sur une balise `video`. Masques par pièce : passe d'indice d'objet rendue par Blender en PNG, contour par Sobel à la construction. `VideoTexture` ; fichier local par `URL.createObjectURL`. Poignées de 44 px, flèches (1 px, 10 px avec Maj). En mouvement réduit, image fixe calée.
- **Médias.** P4 comme référence, `a9258ba1` en clip de démonstration, `d53b599e` recadré. Blender : passe d'indice de la façade du mur, projecteur en papier dans le kit.
- **Risques.** Ce qu'un studio attend d'une démo de mapping n'est pas sourcé (question 6). Ses œuvres seulement avec son accord. Décodage vidéo lourd sur téléphone, d'où la version CSS.
- **Juges.** Éblouissement 5 : « impressionne un technicien mais ressemble à un outil existant ». Utilité 7 : « un outil réel et une preuve pour les studios ». Faisabilité 6 : « homographie en vingt lignes, repli CSS : réaliste ».

#### 8. I25 — Un seul kit de huit pièces : cinq châteaux et dix fusions écrits par une seule règle (6,0)

*Un script Blender ne modélise pas cinq châteaux : il crée huit familles de pièces de carton et donne à chaque pièce une pose par dimension. Changer de dimension, c'est interpoler entre deux poses ; fusionner, c'est interpoler entre deux châteaux autour de l'axe des anneaux.*

- **Ce qu'on voit.** Le château de conte se défait, ses tours glissent, tournent sur leur charnière et se reposent en palais de cristal. Pour une fusion, les anneaux s'enclenchent, les pièces des deux châteaux orbitent puis se rangent en hybride (flèches de cristal sur un socle de temple). Les portes restent fixes.
- **Ce que ça apporte.** Cinq châteaux et dix fusions pour le prix d'un modèle, dans le budget de 1,2 Mo de modèles et 150 Ko de code 3D. Transformation et fusion sont le même code : une seule chose à tester. Un mélange arrêté a sa propre adresse.
- **Comment le construire.** Script Python sans interface : 8 formes (mur, tour, flèche, toit, arche, verrière, coupole, bannière) en plans extrudés de 1,5 mm, couleurs par sommet, AO cuite dans Cycles (Active Color Attribute). Une table de placement par dimension. Portes en nœuds à part. Export `.glb` des formes et d'un JSON des poses (5 × N instances × 10 nombres, moins de 30 Ko), glTF Transform avec meshopt. Côté three.js : un `BatchedMesh`, une instance par pièce, appariement par famille, entrée et sortie par le disque pour les pièces sans partenaire, trajectoire `lerp(A, B, f)` plus rotation `π·f·sens`. Poses sur deux. Curseur `f` en `input range`.
- **Médias.** P7, image d'hybride Sakura + Glace, P8. Blender : script du kit, cuisson AO, export. `AnimationMixer` pour les dépliages d'entrée.
- **Risques.** Pièces sans partenaire qui « flottent » ; pièces qui se traversent (décaler les rayons d'orbite par famille) ; AO lente sur 2 cœurs (cuire chaque forme une fois) ; kit qui vire au Lego générique (tester les cinq affiches en noir).
- **Juges.** Éblouissement 5 : « une architecture solide, pas un moment visible ». Utilité 8 : « l'idée la plus structurante ». Faisabilité 5 : « la bonne architecture, mais huit formes, cinq tables et l'AO sur 2 cœurs débordent la semaine ».

#### 9. I02 — La feuille d'exposition qui commande le château (5,7)

*Toutes les transformations du château sont écrites sur une vraie feuille d'exposition que l'on peut ouvrir, lire et modifier ; le même outil sert ensuite à Joanna pour ses propres plans.*

- **Ce qu'on voit.** Pendant une transformation, un onglet « Voir la feuille » : colonnes par groupe de pièces (socle, murs, tours, toits, portes, pantin), lignes à 24 i/s numérotées, poses tenues en traits verticaux, poses clés cerclées, colonnes caméra et action, tête de lecture rouge. Tirer une pose clé change la transformation. Dans l'atelier, la même feuille vierge : un fichier son glissé aligne sa forme d'onde image par image sur la colonne dialogue, on note les phonèmes, on imprime ou exporte en CSV.
- **Ce que ça apporte.** Un studio reconnaît une X-sheet juste. Pour Joanna, un outil quotidien (breakdown de dialogue, timing, impression). Pour le site, une source unique de vérité : chaque animation est une donnée lisible et testable.
- **Comment le construire.** Un JSON par transformation lu avec `InterpolateDiscrete`. Feuille en tableau HTML accessible. Son : Web Audio `decodeAudioData` en local, crête par tranche de 1/24 s. Feuille de style d'impression A4 portrait (80 ou 96 lignes par page). Les actions Blender exportées avec Sampling Rate = 2 sont converties en JSON de feuille.
- **Risques.** Ne pas en faire un éditeur d'animation complet ; réglages locaux ; aucune détection automatique de phonèmes prétendue.
- **Juges.** Éblouissement 6 : « parle au métier, mais reste un tableau à lire ». Utilité 6 : « outil crédible, la modification des animations du château relève du gadget ». Faisabilité 5 : « format sain et testable, mais l'éditeur et l'outil son doublent la charge ».

#### 10. I15 — La tournée du facteur : la veille en lettres de papier (5,7)

*Les nouvelles offres arrivent comme des lettres de papier déposées devant la vigie ; chaque lettre se déplie en fiche d'offre.*

- **Ce qu'on voit.** À la première visite du jour, la fenêtre de la vigie est allumée en contre-jour, une pile de lettres repose sur le seuil (une par nouvelle offre, au-delà de neuf une liasse portant le nombre réel). Le pantin marche deux secondes vers la vigie avec la dernière lettre ; n'importe quel clic passe la scène. Une lettre touchée se déplie en feuille d'offre (lignes numérotées, charte de timing, salaire comparé au minimum vérifié, contacts publiés). Les lettres lues restent ouvertes, celles des offres postulées passent au vert.
- **Ce que ça apporte.** La veille devient le premier geste du château sans jamais être cachée : les actions du jour sont déjà en HTML à côté.
- **Comment le construire.** Données de l'API de veille existante. Lettre pliée dans Blender, action « depli » à trois clés de forme jouée par `AnimationMixer.setTime`, puis View Transition vers la feuille HTML. `InstancedMesh` de 9 lettres au plus. Attribut de sommet `fenetre` (0 à 5). La pile est une liste de boutons, annonce `aria-live`. « Préparer une candidature » copie un brouillon ; rien n'est envoyé.
- **Médias.** P3 (vigie, à refaire) comme référence ; `1c65c57e` comme masque de survol.
- **Risques.** La marche ne se joue qu'une fois par jour ; en mouvement réduit, la pile de lettres est simplement posée, sans marche ni dépliage animé. Grille IDCC 2412 à recontrôler sur Légifrance (question 8). Le recruteur pressé a sa page `/r` séparée.
- **Juges.** Éblouissement 5 : « charmant, mais directement repris de Messenger d'abeto ». Utilité 7 : « nombres réels, score expliqué, scène passable ». Faisabilité 5 : « s'ajoute à un château 3D pas encore fini ».

#### 11. I17 — La forteresse écrite avec ta journée (5,7)

*Dans le Nexus, chaque tour s'écrit avec les lettres des contenus réels derrière sa porte, et les offres arrivées depuis la dernière visite sont les points qui se construisent et flashent.* Les trois juges proposent de la fondre dans I09 ; elle y apporte deux choses que I09 n'a pas.

- **Ce qu'elle ajoute à I09.** 1) **Une rampe par porte** : on dessine dans un canvas 2D les lettres présentes dans les textes réels de la porte, on mesure la couverture d'encre de chaque lettre, on les trie ; la luminosité choisit toujours la lettre la plus juste, mais seulement parmi celles de la porte (rampe de secours `.:;-=+!i{}()[]oa0$&%@` si la porte est vide). 2) **La phrase au focus** : quand une porte reçoit le focus, les glyphes de sa tour glissent pendant 1,5 s pour former une vraie ligne lisible (« 3 nouvelles offres : … »), aussi annoncée en HTML par la porte-bouton ; en mouvement réduit, la phrase s'affiche sans glissement. La tour de la vigie est plus vive quand de nouvelles offres sont arrivées (identifiants vus gardés dans l'état local existant).
- **Construction.** Environ 6 000 points (3 000 sur téléphone), rendu seulement pendant la construction et les focus. Accents et signes rares à ajouter à l'atlas.
- **Juges.** Éblouissement 7 : « un beau moment, mais un doublon du Nexus textuel ». Utilité 6 : « bien vu, mais double I09 ». Faisabilité 4 : « mêmes risques de lisibilité et de coût ».

#### 12. I24 — La feuille d'exposition de la recherche (5,7)

*Le suivi des candidatures en feuille d'exposition : une colonne par candidature, une ligne par jour, des clés posées comme sur un plan ; la semaine précédente reste visible dessous en pelure d'oignon.*

- **Ce qu'on voit.** Une feuille perforée à chiffres tabulaires. Chaque candidature est une colonne titrée par poste et studio ; rond plein pour fait, rond vide pour prévu, trait rouge pour une date de clôture publiée. Relances prévues par Joanna au crayon bleu. En transparence à 20 %, la semaine précédente. La fenêtre de la vigie s'allume quand une relance prévue tombe aujourd'hui.
- **Ce que ça apporte.** Une recherche d'emploi s'use dans l'oubli des relances et des clôtures. Tout au même endroit, dans la langue du métier, sans rien envoyer ; le progrès réel de la semaine, sans compteur décoratif ni message d'encouragement. Relié au brouillon sous calque (I19).
- **Comment le construire.** Données déjà suivies par la veille, dates saisies par Joanna, clôtures lues dans l'offre. Grille CSS ; la semaine précédente est la même grille en opacité réduite. Délai de relance réglé par elle. Export imprimable. Vrai tableau avec en-têtes ; chaque clé a son texte.
- **Risques.** Ne jamais deviner une date ou un statut. Sous 600 px, vue par candidature. Aucune notification hors du site sans accord.
- **Juges.** Éblouissement 4 : « surtout un habillage ». Utilité 6 : « utile, double en partie Mes candidatures ». Faisabilité 7 : « faisable cette semaine ».

### 3.2 Les autres idées, en une ligne

Notes dans l'ordre éblouissement / utilité / faisabilité.

| Idée | Moyenne | Notes | En une ligne |
| --- | --- | --- | --- |
| I26 La forteresse écrite avec les vrais mots du site | 5,7 | 7 / 5 / 5 | Le Nexus le plus réaliste (MRT, une rampe par porte, lecture au survol ou à l'appui long, liseré qui suit l'inclinaison du téléphone) : à construire d'abord réduit à la rampe, comme socle de I09. |
| I27 Le château mappé par le projecteur | 5,7 | 8 / 5 / 4 | Pendant la transition, le ciel de la dimension suivante est projeté sur les volumes de papier avant qu'ils se défassent ; superbe, mais décoder une vidéo pendant l'animation saccade sur téléphone. |
| I35 Les calques d'une offre | 5,7 | 4 / 7 / 6 | La fiche d'offre se soulève en quatre calques séparables (encre : l'annonce citée ; bleu : l'analyse ; rouge : à vérifier ; graphite : ses notes), en CSS 3D léger. |
| I36 La pelure d'oignon des visites | 5,7 | 5 / 6 / 6 | À l'arrivée, l'état de la visite précédente apparaît en fantôme bleu sous le présent, et seules les différences restent marquées. |
| I01 Le château mappé pour de vrai | 5,3 | 9 / 4 / 3 | Le site livre la planche de son propre château à imprimer et plier, puis l'éclaire au vidéoprojecteur ; la note d'éblouissement la plus haute, mais impossible à valider cette semaine. |
| I03 Le Nexus lisible | 5,3 | 7 / 5 / 4 | Première version de la forteresse écrite avec le contenu du site, moins aboutie que I09. |
| I04 La fusion en intervalles | 5,3 | 6 / 6 / 4 | La fusion jouée en arcs avec une charte de timing sous le disque, l'hybride comme pose de passage qu'on peut garder. |
| I12 Le ciel d'un seul vol | 5,3 | 5 / 6 / 5 | Dix ponts Seedance entre les cinq ciels (image A en départ, B en fin), lus image par image avec `f` ; commencer par l'anneau de cinq. |
| I18 Le mapping que le visiteur cale lui-même | 5,3 | 6 / 6 / 4 | Le visiteur cale la projection sur la façade du mur, puis découvre le vrai projet de mapping de Joanna, s'il existe et si les droits le permettent. |
| I33 La lentille de gélatine | 5,3 | 8 / 5 / 3 | L'hybride n'existe que là où deux filtres colorés se recouvrent ; frontière déplacée à la main. |
| I38 Le carnet de poses | 5,3 | 5 / 6 / 5 | Une contrainte de posing par jour ; la pose de Joanna devient celle du pantin dans le château jusqu'au lendemain. |
| I40 Le ciel juste | 5,3 | 5 / 4 / 7 | Heure locale, vraie phase de lune calculée en local, saison, et au plus une surprise discrète par séance ; le Bureau ne bouge pas. |
| I21 À toi de poser | 5,0 | 6 / 5 / 4 | Le recruteur pose le pantin sur une case de storyboard, puis la pose de Joanna se superpose en pelure d'oignon. |
| I28 Le château imprimable | 5,0 | 6 / 5 / 4 | Chaque château, fusion comprise, se télécharge en plan de découpe A4 avec notice en feuille d'exposition. |
| I07 Le pantin, c'est elle qui le monte | 4,7 | 6 / 5 / 3 | Joanna découpe son PSD dans Photopea, pose les pivots, et son personnage peut remplacer le pantin si elle le décide. |
| I08 Les dix ciels de fusion | 4,7 | 4 / 5 / 5 | Doublon de I12, moins spécifié. |
| I22 Le plan démonté sur la table lumineuse | 4,7 | 5 / 6 / 3 | Chaque plan du mur s'ouvre en pile de couches (layout, poses, rig, final) avec la contribution de Joanna écrite sur chacune. |
| I32 Le chargement invisible | 4,7 | 3 / 6 / 5 | L'orbite `4e62b50c` réindexée par angle sert de château qu'on tourne pendant que la vraie 3D se charge derrière. |
| I37 Allumage et fin de séance | 4,7 | 4 / 4 / 6 | Un rituel d'allumage une fois par jour et un cahier de bord des démarches réellement faites, exportable. |
| I16 Le patron du château | 4,3 | 7 / 4 / 2 | Le château se replie à plat et devient une planche pop-up à monter. |
| I30 La carte des studios dépliée | 4,3 | 4 / 5 / 4 | Une carte de France pop-up où chaque offre réelle est une bannière plantée sur sa ville. |
| I31 Le banc de pose | 4,3 | 4 / 5 / 4 | Les poses publiées par Joanna rejouées sur la page recruteur ; contredit la règle « sans 3D » de `/r`. |
| I34 La forteresse écrite par la veille | 4,3 | 7 / 4 / 2 | Le Nexus en calligramme complet, effort XL avoué ; doublon de I09. |
| I06 La bobine sur mesure | 4,0 | 4 / 5 / 3 | Une démo remontée pour chaque offre, à partir des étiquettes que Joanna met sur ses plans. |
| I23 La bobine pour un studio | 4,0 | 3 / 6 / 3 | Même idée, plus prudente : ordre proposé, Joanna décide, lien privé qu'elle copie elle-même. |
| I29 La transformation feuilletée, même sans WebGL | 4,0 | 4 / 5 / 3 | Cinq clips Seedance entre images de châteaux, feuilletés au doigt sur les téléphones sans WebGL 2. |
| I20 Le château d'embauche | 3,7 | 4 / 4 / 3 | Le score montré comme deux châteaux (offre et profil) qui s'assemblent ; la charte de timing le dit déjà en texte. |
| I39 La traversée des cinq ciels | 3,7 | 4 / 4 / 3 | Troisième plan de raccords Higgsfield au défilement ; doublon de I12 et I29. |

---

## 4. Les vidéos Higgsfield

Fichiers : `C:/Users/SaidiFamily/Desktop/Armes du site ultime/Higgsfield/generations/`. Planches : `petit-dejeuner/higgsfield/planches/`. Tous en 24 i/s sans son. Chaque média retenu est consigné dans `BETA_MEDIAS.md` (pas encore créé) : prompt, modèle, réglages, date, fichier source, variantes. Ce sont des créations d'interface, jamais attribuées à Joanna.

### 4.1 L'usage des médias déjà générés

| Média | Ce que c'est | Verdict de la revue | Transformé en code | Référence Blender | Idées |
| --- | --- | --- | --- | --- | --- |
| **4e62b50c** orbite 360° | Le meilleur du lot, retour exact à l'angle de départ (40,6 dB) | Garder | 3 à 11,5 s réindexées par angle : 72 WebP 960 px (environ 1 Mo), 48 en 4:5 640 px sur téléphone (environ 0,5 Mo) ; château qu'on tourne au doigt pendant le chargement | Vues de profil et de dos (`refs_blender/`) | I32, I01 |
| **89b601b9** dépliage | La feuille se déplie en château, dernière image = `bf4b1123` | Garder | Entrée : 0,4 à 7,5 s accélérée 2,5 fois (environ 2,8 s), ou 48 images au défilement ; dernière image seule en mouvement réduit | Ordre de montée des pièces | Entrée, I16 |
| **bf4b1123** image de référence | Château pop-up sur la table, sept portes visibles | Garder | Affiche de secours provisoire, poster des vidéos, image Open Graph | **Base principale** : silhouettes, hauteurs, créneaux ; corriger la réglette et la 7e porte | I10, I25, I32, I23 |
| **9d48f8e3** plongée dans la porte | Finit en blanc chaud, presque `--b-papier` | Garder | Transition vers une feuille claire (pont-levis, puis générique) | — | I22 |
| **b8bddf0f** porte bleue | Très beau rendu papier (kraft fibreux) ; c'est la porte bleu-gris du bloc central, pas une aile d'atelier | Garder | Ouverture du pont-levis | Gabarit de cadrage des autres portes (P2) | — |
| **1c65c57e** six portes | Confirme six vraies portes | Garder, masques | Survol de chaque porte par petits masques (moins de 150 Ko) | Ordre et nom des portes | I15, I29, I39 |
| **5ae8a80e** descente | Vue de dessus qui descend jusqu'au trois quarts | Garder | Variante d'entrée au défilement, jamais cumulée avec le dépliage | Plan au sol approximatif | — |
| **a9258ba1** attente | Château fixe, étoiles et lumière qui respirent (petite dérive, pas de drapeaux) | Garder | Boucle d'accueil de secours, fondu de 0,5 s ; clip de démonstration du mode technicienne | — | I14, I32 |
| **1a661ac7** ciel Nuit | Collines indigo, lune, étoiles filantes | Garder | Boucle de fond, 199 Ko en 720p, fondu de 0,75 s | — | I10, I12, I27, I33 |
| **e924e7df** ciel Sakura | Vallée rose, soleil au centre | Garder | Boucle de fond, fondu de 1 s, château centré sur le soleil | — | I10, I12, I27 |
| **50bd6364** ciel Glace | Aurore réussie, gros flocon au centre | Recadrer | Boucle en attendant P6 (zoom de 1,15 calé vers le bas) | — | I10, I12 |
| **26db0ba4** image Nexus | Grille et marques lumineuses, pas de glyphes | Recadrer | Fond et affiche de secours du Nexus | — | I09, I17, I26 |
| **ef015aba** boucle Nexus | Pluie de marques, bon raccord | Recadrer | Fond derrière les glyphes rendus en three.js, ou secours | — | I09, I26 |
| **b958d72e** image Bureau | Atelier de jour en papier | Garder | Fond fixe du Bureau | — | I12, I27 |
| **3bc6238a** boucle Bureau | Raccord excellent (40,4 dB) | Garder avec réserve | Seulement si le propriétaire autorise un mouvement au Bureau | — | — |
| **9c280f95** repli | Le château se replie à plat | Recadrer dans le temps | Temps 1 du changement de dimension (0 à 8 s accélérée 3 fois) ; trame du fantôme | Référence de rythme | I11, I36, I37 |
| **fec2685d** chambre | Clé d'or dans la serrure, porte qui s'ouvre | Recadrer dans le temps | Transition de la chambre, couper avant que la clé flotte (vers 5,8 s) | — | — |
| **d7573b51** observatoire | Coupole qui s'ouvre, planète qui monte | Recadrer | Transition de l'observatoire, recadrée au centre | — | — |
| **d53b599e** mur | Projecteur à l'éclairage incohérent | Recadrer, à refaire | Moitié droite seulement (faisceau et tache) | — | I14, I22 |
| 2f0a6849 vigie | Raté | À refaire (P3) | — | — | — |
| df852fc4, 6d8d6872, db14d61f, de3a42d0, 24aff9a1, 51b409c4, 025beb21, cb7b0f47, 1db13298 | Orbite v1, pont-levis, Glace et Sakura rapides, pantins, allumage avec mains, feuilles | Écarter | — | `df852fc4` en contrôle croisé du dos | — |

Méthode de boucle à garder : générer l'image fixe, puis la vidéo avec cette image en départ **et** en fin. Seules les boucles faites ainsi raccordent (40 dB).

Le clip des feuilles qui s'envolent est en cours de rendu d'après le propriétaire. Il n'a pas été vu. Usage prévu (idée I40) : traverser le disque une fois au changement de feuille en novembre, découpé en WebP à 12 i/s et posé en mode écran sur le fond sombre (Seedance ne donne pas de couche alpha). Vérifier d'abord qu'il se détache bien sur fond sombre.

### 4.2 Les prochaines générations à demander

Contraintes : avant le 13 novembre vers 13 h 24, depuis ChatGPT, Chat ou Cowork (l'illimité ne marche pas depuis Claude Code), une génération à la fois, deux essais au plus par élément, solde vérifié après la première. Les 10 crédits payants ne sont jamais touchés. Les prompts P1 à P9 sont prêts à coller dans `petit-dejeuner/higgsfield/REVUE.md`.

Ordre recommandé par ce carnet (il place les châteaux par dimension et la fusion avant les portes, parce que ce sont les deux demandes du 12 novembre qui n'ont aucune référence) :

1. **P1** planche de vues du château, pour Blender.
2. **P7** châteaux Glace, Sakura et Bureau (références de modélisation et affiches de secours).
3. **Image d'hybride Sakura + Glace** au cadrage de `bf4b1123` (prompt ci-dessous), cible visuelle de la fusion.
4. **P8** signe de fusion (deux anneaux de laiton).
5. **P6** ciel Glace v2 (image, puis boucle avec départ = fin).
6. **Ponts de ciel** (idée I12), l'anneau d'abord : Nuit vers Glace, Glace vers Sakura, Sakura vers Nexus, Nexus vers Bureau, Bureau vers Nuit. Contrôle du raccord avec ffmpeg (au moins 40 dB entre la dernière image et le ciel d'arrivée).
7. **P3** vigie, puis **P2** les cinq portes au cadrage de `b8bddf0f`.
8. **P5** allumage de la table, **P4** projecteur du mur.
9. **Clips de transformation** entre châteaux (idée I29), seulement si les images P7 sont réussies et s'il reste du temps.
10. **P9** pantin : seulement avec l'accord du propriétaire, et Blender reste plus sûr.

Suffixe commun (le même que dans `REVUE.md`) : `layered cut-paper diorama, handmade paper craft, soft contact shadows between paper layers, visible paper grain and fibres, matte gouache colours, theatrical lighting glowing from below like an animation light table, stop-motion feel, storybook charm, no text, no letters, no watermark`

**Hybride Sakura + Glace** (image, nano_banana_2, 16:9, image de référence `bf4b1123`) :

```
The same storybook pop-up castle rebuilt as a hybrid of a temple under cherry trees and a crystal palace: the main silhouette made of curved layered plum and pink paper roofs, with faceted pale blue translucent tracing-paper spires as ornaments, cut-paper cherry blossom branches frosted at their tips, standing on the round glowing disc of an animator's light table, same overall footprint and silhouette height, the six small arched doors in exactly the same positions and the same colours as the reference, light from below mixing soft pink and cold blue, three-quarter view from slightly above, deep aubergine-black background, no people. layered cut-paper diorama, handmade paper craft, soft contact shadows between paper layers, visible paper grain and fibres, matte gouache colours, theatrical lighting glowing from below like an animation light table, stop-motion feel, storybook charm, no text, no letters, no watermark
```

**Pont de ciel** (vidéo seedance_2_0, 5 s, 16:9, image de départ = ciel A, image de fin = ciel B) :

```
Locked camera from the first to the last frame. The cut-paper landscape slowly changes into the next one: the layers of the first backdrop fold down flat one after another and the layers of the new backdrop unfold upward in their place, same framing, same horizon line, lower third stays calm and dark, no castle, no building, no character. layered cut-paper diorama, handmade paper craft, soft contact shadows between paper layers, visible paper grain and fibres, matte gouache colours, theatrical lighting glowing from below like an animation light table, stop-motion feel, storybook charm, no text, no letters, no watermark
```

**Transformation entre deux châteaux** (vidéo seedance_2_0, 5 s, 16:9, image de départ = château A, image de fin = château B, mêmes cadrages exacts) :

```
Locked camera from the first to the last frame. The paper pieces of the castle detach one by one, turn on their paper hinges and settle again into the new castle; the six small arched doors never move and keep their colours. layered cut-paper diorama, handmade paper craft, soft contact shadows between paper layers, visible paper grain and fibres, matte gouache colours, theatrical lighting glowing from below like an animation light table, stop-motion feel, storybook charm, no text, no letters, no watermark
```

Après l'échéance : ffmpeg découpe chaque clip en WebP à 12 i/s (960 px sur ordinateur, 640 px sur téléphone) ; on ne garde en mémoire que la paire ou le pont en cours (60 images de 1280 × 720 font environ 220 Mo décodées).

---

## 5. Les références à regarder

Statut des liens : « ouvert » = page qui a répondu le 12 novembre à une requête automatique ; « relu » = page dont le contenu a été vérifié pendant la contre-épreuve. Quatre pages refusent les clients automatiques et sont à ouvrir dans un navigateur. Une page qui répond n'a pas été lue pour autant : le contenu vient des notes du petit-déjeuner (`recherche/sites-primes.md`, `recherche/metier-papier.md`, `recherche/recruteurs.md`). Les prix viennent de `recherche/sites-primes.md` ; seules les fiches d'Aten7 et d'Igloo Inc ont été relues, et elles ne montrent pas tout ce que la recherche annonce (voir ces deux lignes). Aucun site n'a été visité dans un navigateur.

### 5.1 Sites

| Référence | Lien | Statut | Ce qu'on en tire |
| --- | --- | --- | --- |
| KOKUYO « Curiosity is Life » (mount inc.), SOTD 14/12/2025 | https://www.kokuyo.com/en/special/curiosity-is-life/ | ouvert | Ouvrir une porte = un pli qui se déplie depuis le disque |
| Aimee's Papercraft World, SOTD 24/05/2026 | https://aimees-papercraft-world.com/ | ouvert | Site d'auteur en papier, même pile que nous (React, three.js, Blender) |
| Messenger (abeto), SOTD 10/11/2025 | https://messenger.abeto.co | ouvert | Le facteur et les lettres (I15) |
| Ponpon Mania, SOTD 22/10/2025 | https://ponpon-mania.com/ | ouvert | Illustration 2D vivante dans du WebGL, léger |
| David Whyte Experience (Immersive Garden), SOTM décembre 2024 d'après la page du studio | https://immersive-g.com/projects/david-whyte-experience | ouvert, relu | Des aquarelles qui vivent dans un monde 3D (la page ne parle que d'aquarelles) ; notre idée dérivée : un dessin qui se révèle du crayonné bleu à la couleur |
| Aten7 « Toom Archives » (Immersive Garden), SOTD 03/07/2023 sur la fiche ; SOTM juillet 2023 selon la recherche, absent de la fiche | https://www.awwwards.com/sites/aten7 | ouvert, relu | Tirer-relâcher qui transforme le temple (I11, I25) |
| Noomo ValenTime | https://valentime.vercel.app/ | ouvert | La porte comme seuil ; physique préparée dans Blender et rejouée |
| Portfolio de Bruno Simon | https://bruno-simon.com | ouvert | Logique écrite par les noms d'objets Blender, réglage mobile allégé |
| Igloo Inc (abeto et Bureaux), SOTY 2024 selon la recherche ; la fiche Awwwards relue ne montre que le SOTD du 23/07/2024 | https://www.igloo.inc/ | ouvert | Inspiration de la Glace, sans copier |
| Loewe x Howl's Moving Castle | https://howls.loewe.com | ouvert | Le château a une personnalité ; esprit seulement |
| Aurel's Grand Theater, SOTD 12/05/2025 | https://aurelienvigne.com | ouvert | Lieu-métaphore et pages lisibles ; énigme pour la chambre |
| My Little Storybook (Lusion) | https://exp-my-little-storybook.lusion.co/ | ouvert | Dessins faits main en Lottie dans three.js |

### 5.2 Œuvres, métier et recherche

| Référence | Lien | Statut | Ce qu'on en tire |
| --- | --- | --- | --- |
| Joanie Lemercier, « Paper and Light » | https://www.hackster.io/news/projection-mapping-turns-folded-paper-into-an-ever-shifting-art-installation-81cb0e081cba | ouvert, relu | La lumière court sur les arêtes d'un mur de papier plié : le château mappé avant d'être démonté |
| Norstein, « Le Hérisson dans le brouillard » | https://animationobsessive.substack.com/p/a-guide-to-yuri-norstein-hedgehog | ouvert | Le calque qui monte ; transition château vers feuille claire (I19, I32) |
| Lumino City (State of Play) | https://mcvuk.com/development-news/crafting-the-lumino-city | ouvert | Une vraie ville de papier photographiée (question 9) |
| Christie Digital, projection mapping primer | https://christiedigital.com/globalassets/help-center/whitepapers/documents/projection-mapping-primer.pdf | ouvert | Le mapping cale un contenu sur une surface précise (I18) |
| Jean-Denis Haas (ILM), la bande démo (3DVF, 2019) | https://3dvf.com/jean-denis-haas-dilm-vous-aide-a-construire-votre-bande-demo/ | ouvert | Les meilleurs plans en premier, adapter la démo à chaque studio, avoir un breakdown plan par plan (I22) |
| CG Channel (Ling Han, animateur chez DNEG, 2023) | https://www.cgchannel.com/?p=150266 | ouvert | Démo de 1 à 2 min, carton d'ouverture avec les coordonnées, crédit à l'écran sur chaque plan (I21, I23) |
| Animation Mentor | https://www.animationmentor.com/?p=39091 | refuse les clients automatiques | Commencer et finir une démo par les meilleurs plans |
| Toon Boom, conseils pour un showreel Harmony | https://helpcentre.toonboom.com/hc/en-ca/articles/46203893241747-Tips-for-creating-a-Harmony-showreel | refuse les clients automatiques (contenu connu par un extrait de recherche seulement) | Séparer démo rigging et démo cut-out ; lip-sync joué, cycles de marche et de course, rig bien manipulé (I22) |
| Richard Williams, The Animator's Survival Kit | (livre, pas de lien) | — | Silhouette, ligne d'action (I13) |
| career-ops | https://github.com/santifer/career-ops (le dépôt s'affiche désormais sous l'organisation career-ops-hq) | ouvert, relu | Code MIT. Ne reprendre que la structure de suivi des candidatures : l'outil rédige aussi CV et lettres, ce que le site ne fait pas (rien n'est écrit ni envoyé à la place de Joanna) |

### 5.3 Reels

Lien : `https://www.instagram.com/reel/<identifiant>/`. D'après la première version de ce carnet, trois ont été ouverts par requête automatique (DfW-F-foqaB, Dd4Lg_ftTLm, DdHDgg0DHEu) ; la contre-épreuve ne l'a pas refait. Descriptions et auteurs relus le 12 novembre dans `petit-dejeuner/lecture/` et `petit-dejeuner/legendes/`.

| Reel | Pourquoi |
| --- | --- |
| **DfW-F-foqaB** (@louis_rlee), fichier local `Reels/64480625398_DfW-F-foqaB.mp4` | La technique du Nexus. Le seul à voir en entier avant d'écrire une ligne du Nexus |
| Dd4Lg_ftTLm (@madamet3ch) | La chaîne vidéo générée vers suite d'images au défilement |
| DbpDjkivpOK (@w.wearebrand) | Un décor qui change de monde en un seul plan continu |
| DfW8jbQS4jT (@kryntixstudio) | Un objet fixe, trois ambiances : la règle des six portes fixes |
| DdHDgg0DHEu (auteur inconnu, aucune légende) | Deux trains 3D en code pur, sans fichier de modèle : vue éclatée et réassemblage |
| DdOyXaJBPF1 (@abdulbuildswebsites) | Dissolution en carrés, titres qui se défloutent, sans scroll-jacking |
| DeXdvIGMrAq (@enkywebstudio) | Objets devant et derrière le texte géant |
| DcVLXP7xNNL (@w.wearebrand) | Un tableau par section, balayage flou |
| DfRwdvPu1Qb (@ngocbuildswebsites) | Le site du prompt BUILD : vidéo générée au défilement |
| DeSIQtIRBcP (@samanastudios) | Le geste « TAP / HOLD » avec récompense, pour Pose clé |
| DcOvvgEJcva (@bloom_media.fr) | Lumière pilotée par les mains (TouchDesigner), lien avec le mapping |
| DfP2cybj42i (@jordan.djebali), DfB2K_7hU7k (@simplif.ia) : skill Anatomy | Figures éclatées manipulables pour expliquer le pantin |
| Dczy737FhDY (auteur inconnu, aucune légende) | Carte-monde peinte en spirale, tactile, pour le mur d'œuvres (technique non confirmée) |
| DaiaLYSNxsF (@didierlaket) | Agent de veille par surveillance de page |
| DfM5a5Bte_M (@textura.us) | Relay : un fil lumineux qui traverse toute la page (three.js, GLSL, Lenis). Aucune source ne le relie au Nexus ; son code, visible dans la vidéo, n'est pas encore relevé |

---

## 6. Les techniques et outils retenus

Fait qui commande tout : **three.js r163 a retiré WebGL 1** (https://github.com/mrdoob/three.js/releases/tag/r163, relu : « Remove WebGL 1 support »). En 0.170, sans WebGL 2, pas de 3D : le repli HTML complet est obligatoire. Aucune nouvelle bibliothèque n'est ajoutée au site.

| Technique ou outil | Lien | Licence | Verdict |
| --- | --- | --- | --- |
| `BatchedMesh` / `InstancedMesh` | https://threejs.org/docs/pages/BatchedMesh.html | MIT (three.js) | **Oui.** Socle de la transformation et de la fusion (I10, I25) |
| Kit commun de formes de papier | — | — | **Oui.** Toute pièce de A a un partenaire dans B ; règles, pas modélisation |
| `MeshSurfaceSampler` | https://threejs.org/docs/pages/MeshSurfaceSampler.html | MIT | **Oui** pour le Nexus en glyphes |
| Post-traitement ASCII par atlas (Daniel Velasquez, offscreen canvas) | https://offscreencanvas.com/issues/webgl-ascii/ | Aucune licence affichée sur la page relue : réécrire | **Oui.** Scène source en très basse résolution |
| Encodage par objet « ASCII Tower » | https://offscreencanvas.com/issues/ascii-tower-breakdown/ | idem | **Oui** : un alphabet par porte |
| Kit ASCII de @louis_rlee (`ressources/ascii-louis_rlee/`) | — | Aucune licence écrite | **Principes seulement**, code web écrit ici. Le rendu de la clé dorée (`petit-dejeuner/cle-ascii/`) sert de mire de réglage, pas de code à reprendre |
| `AsciiEffect` | https://threejs.org/docs/pages/AsciiEffect.html | MIT | Prototype seulement (trop lent) |
| Animation sur deux : `InterpolateDiscrete`, export Blender « Sampling Rate » = 2 | https://threejs.org/docs/pages/KeyframeTrack.html | MIT | **Oui.** Poses quantifiées, jamais la caméra ni l'interface |
| `AnimationMixer.setTime` | https://threejs.org/docs/pages/AnimationMixer.html | MIT | **Oui.** Une seule action pour l'entrée, le saut et le défilement |
| AO cuite en couleurs de sommet, matériau sans éclairage | https://docs.blender.org/manual/en/latest/render/cycles/baking.html | — | **Oui.** Lisible sur téléphone d'entrée de gamme ; cuire chaque forme une fois |
| Ombre de contact calculée une fois | https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/webgl_shadow_contact.html | MIT | **Oui**, ou cuite en PNG |
| Suites WebP sur canvas, `DataArrayTexture` | https://threejs.org/docs/pages/DataArrayTexture.html | MIT | **Oui** pour les clips courts ; 640 px sur téléphone |
| Vidéo scrubbée | https://muffinman.io/blog/scrubbing-videos-using-javascript/ | — | Plans longs seulement |
| `VideoTexture` | https://threejs.org/docs/pages/VideoTexture.html | MIT | **Oui** pour le mode technicienne sur ordinateur ; jamais pendant une transformation sur téléphone |
| CSS `matrix3d` | https://developer.mozilla.org/en-US/docs/Web/CSS/transform-function/matrix3d | Standard web | **Oui** : repli du mode technicienne sans WebGL |
| Homographie à quatre points | — (code maison, système 8 × 8) | — | **Oui** (I14) |
| glTF Transform (meshopt) | https://github.com/donmccurdy/glTF-Transform (le site gltf-transform.dev a répondu 402 le 12 novembre) | MIT (lu sur le dépôt) | **Oui**, outil de construction, zéro octet côté site |
| View Transitions | https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API | Standard web | **Oui** pour les feuilles HTML |
| `prefers-reduced-motion`, WCAG 2.3.3 | https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html | Standard | **Oui** : fondu entre deux affiches fixes |
| `@page` et impression | https://developer.mozilla.org/en-US/docs/Web/CSS/@page | Standard web | **Oui** pour les feuilles imprimables (I02, I24) |
| `DeviceOrientationEvent` | https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent | Standard web | Prudence : permission sur iOS, mal des transports ; désactivé en mouvement réduit |
| Web Audio (synthèse, `decodeAudioData`) | — | Standard web | **Oui**, son volontaire coupé par défaut, aucun fichier son |
| scroll-world (`skills/scroll-world/references/scrub-engine.js`) | https://github.com/oso95/scroll-world | MIT (lu sur le dépôt) | **Oui** : moteur de temps des ponts de ciel, réécrit en module de la BÊTA |
| Natural Earth | https://www.naturalearthdata.com/about/terms-of-use/ (refuse les clients automatiques) | Domaine public (non relu) | Seulement si la carte des studios (I30) est faite |
| GeoNames | — | CC BY, à créditer (non relu) | idem |
| GSAP + ScrollTrigger | https://gsap.com/pricing/ | « 100 % free » lu, conditions non lues | Pas nécessaire maintenant |
| three.bas, troika-three-text, three.ez | — | MIT pour les deux premiers (non relu) | **Non** : les idées, pas les dépendances |
| Anatomy (`anatomyfigures`) | DfP2cybj42i (@jordan.djebali) | MIT [écran] | Pour les figures de l'atelier, après lecture du dépôt |
| Thinking Orbs | De9xabyAdkA (@abyane_nb) | MIT [écran] | Pour les attentes, à vérifier |
| Skills d'Emil Kowalski (`apple-design`, montré par @danyltn) / Impeccable | DePRsSOAGTM / DdtudlJB01Z ; https://github.com/emilkowalski/skills et https://github.com/pbakaus/impeccable | MIT / Apache-2.0 (lus sur les deux dépôts) | Audit avant livraison |
| Les 43 signes d'un site vibecodé | De1oC7Wm7op (@melvynxdev), codelynx.dev ; le réel en montre 25 | Anti-vibecode : aucune licence trouvée | Contre-épreuve finale ; arbitrer Instrument Serif italique et fond violet nuit |
| Cinq skills animation (@bencodezero) | `ressources/bencodezero-animation.pdf` | MIT d'après le PDF (dépôts non ouverts) | Un seul à la fois ; règle utile : aucune animation d'interface de plus de 250 ms |
| HyperFrames | DYnBM2Ssvr5 | Apache-2.0 [écran] | Plus tard, pour les teasers |
| OpenMontage | Dd1kmFuiPFf | AGPL-3.0 [écran] | Lire son « contrat de prompt Seedance », ne rien installer |
| React Bits (Texture Lab) | DchBDSxIW1w | MIT + Commons Clause [écran] | Prudence |
| Glisse (@louis_rlee) | — | — | **Écarté** : liquid glass |

---

## 7. Les ressources réservées qui demanderaient un commentaire du propriétaire

Rien n'a été commenté, suivi ni envoyé par un agent. Règle : montrer cette liste au propriétaire avant tout commentaire, suivi ou message depuis son compte ; il a peut-être déjà plusieurs de ces ressources.

**Déjà obtenues** (CONDENSE §11) : le kit ASCII de @louis_rlee (ancienne priorité 1) et le skill scroll-world (ancienne priorité 2). Déjà reçues dans ses messages : le guide de @jordan.djebali, le dépôt des vidéos et prompts Opus 5.5 (`yihui-dev/awesome-opus5-5-videos`), PRIME, MiniMax Design, career-ops, le skill « Apple Design », le prompt BUILD.

**Restent à décider :**

| Priorité | Reel | Mot-clé | Ce qu'on obtiendrait | Pourquoi |
| --- | --- | --- | --- | --- |
| 1 | Dd4Lg_ftTLm (@madamet3ch) | DM | Tutoriel du scroll « façon Apple » | Valider notre chaîne Higgsfield vers suite d'images (ponts de ciel, I12) |
| 2 | DaiaLYSNxsF (@didierlaket) | SPY | Agent de veille par surveillance de page | Le mécanisme exact de la veille emploi (I15, I36) |
| 3 | DbLgANVRgZ_ (@jerrythewebdev) | FLOW | Workflow de sites 3D (direction, build, tests) | Méthode d'un studio de référence |
| 4 | DdnqxbdAIfh (@sdlabs.ai) | Zoom | Prompt de plongée de l'espace vers un lieu | Intro : descente du ciel de nuit jusqu'au disque |
| 5 | DezXQ_ljKCG (@viktoroddy) | PROMPT | Prompt d'un site 3D en nuage de points | Format de prompt et particules (Nexus) |
| 6 | Dc0hNZBy0kJ (@by.flowww) | PACK | Le « setup » du créateur (le réel montre un site de mode à gros numéros fantômes) | Entrée des six portes |

**À relever sans rien demander** : le code du réel Relay de @textura.us (DfM5a5Bte_M), visible dans la vidéo. Son prompt complet est une ressource réservée (mot-clé RECIPE), à ne demander qu'avec l'accord du propriétaire.

**Non lus** : les deux kits sur claude.ai (connexion demandée), le post Patreon de @unefille.ia (bloqué au navigateur).

**Inutile de commenter** : Anatomy, Glisse, threeui.com (publics), les guides d'installation d'outils de quota ou de modèles locaux, tout ce qui vend une formation. **À éviter** : les reels de @ibadulla_hesenov67 (lien suspect, probable arnaque).

---

## 8. L'ordre de construction recommandé

Chaque étape est livrable seule, se commite seule et laisse le site entier. Étapes courtes, agents Opus, commits fréquents (le quota Pro brûle vite). Un seul outil lourd à la fois sur ce PC (Blender, Vitest, navigateur). Recette sur `vite.recette.config.ts` (port 5174).

**Étape 0 — Avant le 13 novembre vers 13 h 24 (le propriétaire, dans ChatGPT, Chat ou Cowork, jamais depuis Claude Code).** Les générations de la partie 4.2, dans l'ordre. Rien d'autre ne presse autant.

**Étape 1 — Les médias deviennent du code (effort S).** Créer `BETA_MEDIAS.md` et y consigner chaque média gardé. Découper avec ffmpeg : orbite `4e62b50c` réindexée par angle (72 et 48 WebP), dépliage `89b601b9`, boucles de ciel, masques de portes `1c65c57e`, transitions recadrées. Brancher l'orbite comme château qu'on tourne pendant le chargement et comme repli sans WebGL (I32). *Livrable* : un accueil qui donne les actions du jour tout de suite, avec un château qui tourne déjà au doigt, même sans 3D.

**Étape 2 — Les feuilles qui aident vraiment (HTML seul, effort M chacune).** Dans cet ordre : I19 le brouillon sous calque ; I35 les calques d'une offre ; I24 la feuille d'exposition de la recherche ; I05 le banc de layout. Aucune 3D, tout marche au téléphone, parité garantie avec l'Original. *Livrable* : Joanna gagne du temps dès cette semaine, quelle que soit l'avancée des châteaux.

**Étape 3 — Le kit et le château Nuit (I25, effort L).** Script Blender sans interface : les huit formes, l'AO cuite une fois par forme, les six portes en nœuds nommés avec charnière, la réglette corrigée, la 7e porte en fenêtre. Château Nuit d'après `bf4b1123` et la planche P1. Export `.glb` passé dans glTF Transform, budget vérifié. Affiche fixe rendue pour le repli. *Livrable* : le château Nuit en 3D, portes cliquables, pantin qui marche.

**Étape 4 — Les quatre autres châteaux et le passage (I25 + I11, effort L).** Tables de placement Glace, Sakura, Bureau d'après P7 ; château Nexus = même kit. Transformation à `f` sur deux, relevé des arêtes, pelure d'oignon, éclat, feuilletage au coin. Cinq affiches fixes, contrôlées en noir. *Livrable* : le château change vraiment de forme selon la dimension, sans que les portes bougent.

**Étape 5 — Le Nexus (I26 réduit, puis I09 avec I17, effort L).** D'abord la rampe seule : échantillonnage, passe basse résolution, atlas, bords `| / \ _`, ordre de construction, lueur. Réglage de la rampe, de la teinte et de la lueur sur la mire de la clé dorée. Mesure sur l'Intel HD 4400 et sur un téléphone. Ensuite seulement : mode lecture des offres, rampe par porte, phrase au focus. Puis les deux faces blanc et noir. *Livrable* : un Nexus « vraiment Nexus », lisible et cliquable, avec repli fixe.

**Étape 6 — La fusion (I10, effort L).** Anneaux de laiton (P8 redessiné en SVG), orbites miroir, règle silhouette et ornement, portes trois et trois, ciel au bord déchiré, bouton Séparer, menu « Fusionner avec… » et curseur `f`. Dix affiches d'hybride à `f` = 0,5 rendues dans Blender et regardées une par une avant de figer les règles. *Livrable* : la fusion, avec arrêt à mi-chemin et adresse partageable ; la sauvegarde en dimension attend la décision du propriétaire.

**Étape 7 — Le métier rendu jouable (effort M chacune).** I13 l'ombre de pose (critères présentés comme repères tant que Joanna ne les a pas validés) ; I14 le mode technicienne avec repli CSS. *Livrable* : l'atelier et le mur montrent deux compétences de son métier, le posing et le video mapping.

**Étape 8 — La veille mise en scène (effort M chacune).** I15 la tournée du facteur, jouée une fois par jour et toujours passable ; I36 la pelure d'oignon des visites ; I02 la feuille d'exposition qui commande le château, si le temps le permet. *Livrable* : ce qui a changé depuis hier se voit d'un coup d'œil.

**Étape 9 — La recette.** Parité par parcours réel (matrice), mouvement réduit, clavier, cibles de 44 px, téléphone sans WebGL 2, contexte perdu, `failIfMajorPerformanceCaveat`, densité de pixels plafonnée, rendu arrêté sur feuille ouverte. Contre-épreuve des 43 signes. Aucune fusion de PR sans l'accord du propriétaire.

**En réserve, après décision du propriétaire ou de Joanna** : le château imprimable (I28 et I16) et le château mappé pour de vrai (I01), qui demandent une recette en papier ; le carnet de poses (I38) et « À toi de poser » (I21), qui demandent ses poses et ses cases ; la bobine pour un studio (I23), qui demande sa démo et ses droits ; le ciel juste (I40), quand le clip des feuilles aura été vu.

### Questions à trancher, rassemblées

1. Attribution des cinq portes autres que le pont-levis (proposition en 2.1).
2. Fusions : même poids pour les dix paires, ou fusions « signature » ? Une fusion arrêtée devient-elle une dimension sauvegardée ?
3. Bureau : la boucle `3bc6238a` est-elle permise ?
4. Entrée : dépliage `89b601b9` ou descente `5ae8a80e` ?
5. Le dessin du pantin est-il une œuvre de Joanna ? P9 est-il autorisé ?
6. Joanna peut-elle valider les critères de pose, ce qu'un studio attend d'une démo de posing et de mapping, l'étoile et la fleur comme symboles ?
7. Une démo vidéo existe-t-elle, et ses droits sont-ils vérifiés plan par plan ?
8. Grille IDCC 2412 : recontrôle sur Légifrance avant tout affichage.
9. Faut-il construire un vrai petit château de papier, photographié sur une vraie table lumineuse, comme *Lumino City* (ce que demanderaient aussi I01 et I28) ?

---

## Points non vérifiés

Contre-épreuve du 12 novembre au soir, faite en supposant que le carnet contenait des erreurs. Corrigé dans ce fichier : les renvois aux questions (ils pointaient vers des numéros qui n'existent pas, d'où l'ajout de la question 9) ; DfM5a5Bte_M, présenté comme « second réel cité pour le Nexus », est en fait le Relay de @textura.us, sans lien établi avec le Nexus ; le prix d'Aten7 (la fiche montre un SOTD, pas le SOTM) ; la description de David Whyte (des aquarelles, le crayonné bleu est notre idée) ; les conseils prêtés à Toon Boom et à Haas ; les auteurs manquants de plusieurs reels ; deux superlatifs sur Joanna (« sa compétence la plus rare ») remplacés par ses compétences déclarées ; le mouvement réduit ajouté là où il manquait (particules, I15, I17) ; l'outil d'où lancer Higgsfield à l'étape 0 ; l'adresse de glTF Transform.

Ce qui reste à vérifier, honnêtement :

- **Liens.** Tous les liens des parties 5 et 6 ont été rappelés le 12 novembre : réponse 200 partout, sauf Animation Mentor (403), Toon Boom (403), Natural Earth (406) et gltf-transform.dev (402). Seuls ont été relus pour leur contenu : la note de version r163 de three.js, les fiches Awwwards d'Aten7 et d'Igloo Inc, la page David Whyte du studio, l'article sur Joanie Lemercier, offscreen canvas (WebGL ASCII), scroll-world, career-ops, glTF-Transform, emilkowalski/skills et pbakaus/impeccable. Les autres lignes reprennent les notes de recherche sans relecture.
- **Prix.** Les dates de SOTD de KOKUYO, Aimee's Papercraft World, Messenger, Ponpon Mania, Aurel's Grand Theater et My Little Storybook viennent de `recherche/sites-primes.md`, pas d'une fiche relue. Le SOTY 2024 d'Igloo Inc et le SOTM d'Aten7 n'apparaissent pas sur leurs fiches Awwwards : ils viennent d'autres pages (« Sites of the Year », page du studio) que la contre-épreuve n'a pas rouvertes.
- **Licences.** « [écran] » signifie lu à l'image dans un reel, jamais sur le dépôt : Anatomy, Thinking Orbs, HyperFrames, OpenMontage, React Bits. Natural Earth, GeoNames, three.bas et troika-three-text ne sont pas relus. Les cinq dépôts du PDF de @bencodezero n'ont pas été ouverts. Le kit ASCII de @louis_rlee n'a aucune licence écrite : seuls ses principes sont repris.
- **Reels.** Aucun reel n'a été rouvert pendant la contre-épreuve ; l'affirmation « trois ouverts par requête automatique » vient de la première version et n'a pas été refaite. DdHDgg0DHEu et Dczy737FhDY n'ont ni auteur ni légende connus. Les descriptions viennent de mosaïques de neuf images et d'un OCR bruité, pas des vidéos regardées en entier ; la technique de la plupart reste « probable ».
- **Higgsfield.** Le tableau 4.1 a été comparé ligne à ligne à `higgsfield/REVUE.md`, pas aux vidéos elles-mêmes. L'ordre d'ouverture des portes dans `1c65c57e` est noté « à vérifier image par image » dans la revue. Le clip des feuilles qui s'envolent était encore en rendu d'après le propriétaire : il n'a pas été vu.
- **Clé dorée.** Seuls la planche et les métadonnées de `cle-kami.mp4` ont été contrôlés (20 s, 1080 × 1920, 30 i/s, signature « Kami · 2026 » sur les cinq vignettes) ; la vidéo n'a pas été regardée en entier.
- **Joanna.** Ses compétences (cut-out, chara layout, posing, video mapping) viennent de `CONDENSE.md` ; les critères de pose, l'étoile et la fleur comme symboles, et le dessin du pantin restent à valider par elle (questions 5 et 6).
- **Notes des juges.** Les notes et les citations de la partie 3 viennent du classement des 40 idées ; la contre-épreuve a recalculé les quarante moyennes (toutes justes) mais n'a pas relu le classement source.
