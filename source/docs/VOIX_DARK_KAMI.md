# Dark Kami garde un œil ouvert

13 décembre 2026 · Suite de l’opération Incarnation, après la V2.1 de Carbon

## D’où vient cette voix ?

Dans les [échanges 🏓 du 15 novembre 2026](https://github.com/Willtrah/kamicastle-sauvegarde/blob/9c0bd56c09eba7452e37613c2fc43604b89f1232/archives/fragments/archive_Reprendre_le_projet_Kami_6af9d721/archive_Reprendre_le_projet_Kami_6af9d721_part01.txt) (en particulier les messages 109 à 139), Dark prétend s’assoupir pendant qu’on lui parle. Il rouvre un œil et présente la fiche qu’on cherchait. Cette petite contradiction donne sa voix au personnage. La [Bible de Dark Kami](https://github.com/Willtrah/kamicastle-site/blob/caf1e0b9570be145545638cea43314ccdf78c451/source/docs/DARK_KAMI_BIBLE.md) et les travaux [Éclipse Noire](https://github.com/Willtrah/kamicastle-site/pull/137) et [Incarnation](https://github.com/Willtrah/kamicastle-site/pull/138) complètent cette scène.

Dark est une petite planète à part entière. Il tient à sa sieste, à sa porte et à la personne qu’il aide, dans un ordre qu’il préfère taire. Il prend parfois une voix haut perchée pour imiter Planète Kami. Elle garde sa propre voix. Le château reste au service du travail de Joanna, du cut-out au layout et au mapping. Elle décide de ce qu’elle fait d’une annonce.

## Direction de jeu

| Scène | Jeu | Repère pour la prochaine prise |
| --- | --- | --- |
| Arrivée | Grave, courtois un instant | Le « Bon » coupe la cérémonie. |
| Fausse sieste | Un peu traînant, puis très net | Après « J’ai rien écouté », laisser 470 ms avant la question. La fiche est déjà prête. |
| Porte | Laisser entendre que l’offre est tentante | Deux semaines de tranquillité méritent réflexion. Le « Non » reste bref. |
| Jalousie | Imiter une seule phrase puis redescendre | C’est sa façon détournée de demander si on tient à lui. |
| Compliment | Débit accéléré, voix un peu plus haute | Après 315 ms d’embarras, il accuse la température de son atmosphère. |
| Fatigue | Timbre posé, sans pique | Il propose de poser le crayon. Il n’impose aucune attente ni recherche. |
| Au revoir | Le laisser presque partir | 560 ms après « À demain », il revient à mi-voix pour le poignet. |

## L’essayer

1. Au Trône, écouter Dark puis ouvrir sa scène. Dans « Réglages voix Dark Kami », garder « Dark Kami · voix studio » et le débit naturel.
2. Essayer « Fausse sieste », « Marché » et « Gêne ». Le texte reproduit la prise. Les débits Posé, Naturel et Vif valent 0,92, 1 et 1,07.
3. Demander « Quelles sont mes 3 meilleures offres ? » puis « Tu dors ? ». Le clin d’œil ressort la première fiche si elle est encore disponible et que le dernier sujet est la recherche. Sans fiche, il répond sur sa sieste.
4. Essayer « Je te laisse deux semaines de tranquillité si tu ouvres la porte », puis un compliment. Tester la pause, la coupure de la voix et la joute. Garder la voix et les gestes de Planète Kami distincts.

## Ce qui est enregistré

Les 54 prises en MP3 mono, 24 kHz, 80 kbit/s, sont des synthèses françaises. L’application charge la prise demandée. La transcription et les paramètres de jeu sont dans [la partition](../shared/renaissance/repliques-dark.json). L’identifiant du fichier vient de la première ligne entière. Si des détails suivent, la prise joue cette ligne et l’écran conserve tous les détails.

Une réponse libre peut être lue par une voix française compatible signalée comme locale par le navigateur. Le timbre dépend de l’appareil. À défaut elle reste écrite. Une voix locale choisie explicitement permet de lire la réponse complète. Le moteur de lecture de Dark n’envoie pas le carnet à un service de synthèse distant. Les choix explicites de lecture et les réglages automatiques sont distincts.

## Refaire une prise

La voix utilise [Pocket TTS de Kyutai](https://github.com/kyutai-labs/pocket-tts), son [modèle français sans clonage](https://huggingface.co/kyutai/pocket-tts-without-voice-cloning) sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) et le préréglage `javert` issu du [don de voix Butter, CC0](https://huggingface.co/kyutai/tts-voices). Les poids restent inchangés. La direction de jeu, les pauses, les variations de vitesse, l’égalisation et le mixage sont propres à cette version de Kami Castle.

Depuis `source/`, avec Python 3.12, FFmpeg et un environnement virtuel. Les trois téléchargements publics sont nécessaires une fois. Le script contrôle leurs empreintes SHA-256 et charge ensuite les fichiers locaux. Les modèles et le dossier d’essais restent hors du dépôt.

```bash
python -m venv ../../studio-dark
. ../../studio-dark/bin/activate
python -m pip install 'torch==2.9.1' --index-url https://download.pytorch.org/whl/cpu
python -m pip install 'pocket-tts==4.0.1' numpy scipy pyyaml
base=https://huggingface.co/kyutai/pocket-tts-without-voice-cloning/resolve
fr=../../modeles-fr
mkdir -p "$fr"
curl -fL "$base/1e08e6a23401048648a9fdcfde2f89348215c2a7/languages/french/model.safetensors" -o "$fr/model.safetensors"
curl -fL "$base/8843db76457a91db32077edf8dfcd1c0e3e755fd/languages/french/tokenizer.json" -o "$fr/tokenizer.json"
curl -fL "$base/a7056f505a4a8ca72d8b5fb1440071d6f1a35739/languages/french/embeddings/javert.safetensors" -o "$fr/javert.safetensors"
python scripts/voix_dark.py --modele "$fr" --dest ../../auditions clin porte-marche
```

Omettre les clés pour refaire toutes les prises. Omettre `--dest` écrit dans `client/public/audio/dark-voix/`. Comparer les essais sur casque et haut-parleur avant de remplacer les fichiers. En cas de remplacement, changer la version du cache dans `client/src/utils/voix-kami.ts`. Un moteur ou un processeur différent peut modifier le rendu. Les MP3 de référence sont sauvegardés avec leurs empreintes dans [Kami Castle sauvegarde](https://github.com/Willtrah/kamicastle-sauvegarde/tree/archives/dark-kami-voix-contretemps/memoire_fondatrice/operation_incarnation_carbon/voix_dark_kami).
