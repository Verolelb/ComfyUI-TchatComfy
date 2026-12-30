# ComfyUI-TchatComfy

[![☕ Buy me a Ko-fi](https://img.shields.io/badge/Buy%20me%20a%20Ko--fi-72a4f2?logo=kofi&logoColor=white)](https://ko-fi.com/Y1S32DARR7)
[![Licence : GPL v3](https://img.shields.io/badge/Licence-GPLv3-blue.svg)](LICENSE)

[English](README.md) · **Français**

Un tchat directement dans ComfyUI : il parle à n'importe quel serveur local compatible OpenAI (LM Studio, Ollama, llama.cpp), accepte le texte, la voix, les images et les documents, compte les tokens de toute la conversation, et pousse le prompt dans une node qui lance le workflow.

## Captures d'écran

Panneau ouvert sur ComfyUI avec le profil Musique : le champ **Durée (s)** est à côté du style, et la réponse part dans le workflow.

![Panneau Tchat Comfy sur ComfyUI, profil Musique](docs/screenshots/panel-chat.png)

L'exemple Musique (ACE Music V1 Flash + YuE2) : la node **Tchat Comfy Music Prompt** envoie la caption, les paroles et la durée aux nodes ACE.

![Exemple de workflow ACE Music](docs/screenshots/workflow-music.png)

## Sommaire

- [Captures d'écran](#captures-décran)
- [Fonctionnalités](#fonctionnalités)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Premier démarrage](#premier-démarrage)
- [Démarrage rapide](#démarrage-rapide)
- [Serveur de modèles](#serveur-de-modèles)
- [Contexte et mémoire](#contexte-et-mémoire)
- [Le panneau](#le-panneau)
- [Profils de réponse](#profils-de-réponse)
- [Fantastic Loader](#fantastic-loader)
- [Node d'entrée Tchat Comfy](#node-dentrée-tchat-comfy)
- [Exemples de workflows](#exemples-de-workflows)
- [Images : fond et taille](#images--fond-et-taille)
- [Audio et détection de silence](#audio-et-détection-de-silence)
- [Compteur de tokens](#compteur-de-tokens)
- [Déchargement du modèle](#déchargement-du-modèle)
- [Réglages](#réglages)
- [Node et workflow](#node-et-workflow)
- [Accès Internet](#accès-internet)
- [Fonctionnement](#fonctionnement)
- [Limites](#limites)
- [Dépannage](#dépannage)

## Fonctionnalités

- Panneau de chat flottant branché sur un serveur local compatible OpenAI : LM Studio, Ollama, llama.cpp ou toute autre adresse.
- Interface en français ou en anglais, réglable dans ⚙ (langue du panneau et de la node).
- Réponses en streaming, raisonnement repliable, choix du modèle dans le panneau. La ligne de statut au-dessus de la saisie montre l'étape : **Chargement du modèle…**, **Lecture de la demande…**, **Le modèle réfléchit…** ou **Le modèle écrit la réponse…**.
- Entrée vision : bouton 🖼, collage `Ctrl+V` ou glisser-déposer, jusqu'à 12 images par message, redimensionnées à 1280 px de côté maximum.
- **Sans fond** et **Réduire**, sous la saisie : détourage des images jointes par le BiRefNet de ComfyUI avant l'envoi, et réduction à un budget en mégapixels (0,5 / 0,8 / 1…) pour alléger l'envoi et le pic de VRAM. Le sélecteur **Portée** choisit les images concernées : images ajoutées ou de référence, images extraites de la vidéo, ou les deux.
- Documents : bouton ＋ pour joindre des **PDF**, **DOCX** ou fichiers texte (TXT, MD, CSV, JSON…), envoyés au modèle comme contexte.
- **Utiliser Fantastic : oui / non**, dans ⚙ : une case qui ajoute au message les médias du **Fantastic H3 Media Loader** ou du **Fantastic H3 Prompt Builder** du graphe. Un bouton **GitHub** ouvre un popup avec le lien du dépôt Fantastic. Voir [Fantastic Loader](#fantastic-loader).
- **Utiliser la node d'entrée de Tchat Comfy : oui / non**, juste en dessous : une case qui ajoute au message les médias branchés sur la node **Tchat Comfy Input** du graphe (images de référence, vidéos, son des vidéos et sons de référence). Avec le profil **Vidéo H3 réf** seulement, la case **Envoyer les images de la vidéo : oui / non** à côté choisit d'envoyer ou non les images fixes des vidéos de la node. Voir [Node d'entrée Tchat Comfy](#node-dentrée-tchat-comfy).
- **Transcrire le son : oui / non** et **Utiliser Gemma 4 pour lire le son : oui / non**, en haut du chat, sur la même ligne, visibles seulement avec le profil **Vidéo H3 réf** : deux cases enregistrées dans `config.json` (`transcribe_audio` et `omni_audio`, toutes deux sur non par défaut) qui choisissent qui lit le son des messages. Sur **Transcrire le son : oui** (et Gemma 4 sur non), le modèle de transcription réglé dans ⚙ (Parakeet par défaut, ou Whisper) transcrit le son joint en texte et le modèle principal répond. Sur **Transcrire le son : non**, le son n'est pas envoyé. Sur **Utiliser Gemma 4 pour lire le son : oui**, le modèle audio/vidéo réglé dans ⚙ (Gemma 4) reçoit le son joint lui-même (WAV, en `input_audio`), avec les images de la vidéo, à la place de la transcription : celui du Fantastic Loader, celui de la node Tchat Comfy Input, ou, si elle n'apporte pas de média, celui du node MiniMax H3 Reference to Video quand Utiliser Fantastic est sur non ; si aucun modèle audio/vidéo n'est réglé dans ⚙, le son passe par le modèle de transcription quand Transcrire le son est sur oui. Les messages texte, images et vidéos sans son restent toujours sur le modèle principal.
- Entrée audio : bouton 🎙, enregistrement du micro et transcription locale (Parakeet par défaut, Whisper ou Parakeet dans ⚙), avec envoi automatique de la transcription.
- Arrêt automatique de l'enregistrement après 2 secondes de silence, avec un **vumètre** du micro et un **seuil de silence réglable**.
- Boutons `⧉ Copier`, `✎ Éditer`, `↻ Renvoyer` et `🔁 Répéter` sous chaque message : `Copier` met la demande complète (texte, images et documents joints) dans le presse-papiers pour la recoller telle quelle, `Éditer` remet la demande (texte, images, documents) dans la saisie et retire les échanges suivants pour la corriger, `Renvoyer` rejoue la demande à l'identique, `Répéter` la renvoie dans le chat à chaque fin de run ComfyUI et relance la nouvelle réponse, jusqu'à un clic sur `⏹ Arrêter`.
- Compteur de tokens **cumulatif** sur toute la conversation, avec le détail contexte / réponses au survol.
- Bouton ⏹ pour arrêter la réponse en cours ou le workflow lancé.
- Bouton ⏏ pour **décharger le modèle** de la mémoire, quel que soit le serveur, avec une option de déchargement automatique après chaque réponse.
- Node **Tchat Comfy Prompt** : reçoit le prompt du chat et le sort en `STRING`. Sa sortie `duration` (`INT`) donne l'option **Durée vidéo H3** au graphe. Sa sortie `seed` (`INT`) donne le seed des options (fixe ou aléatoire).
- Node **Tchat Comfy Music Prompt** : reçoit la caption, les paroles et la durée du chat (profil Musique) et les sort en `caption` (`STRING`), `lyrics` (`STRING`) et `duration` (`FLOAT`).
- Bouton `⚡ Run` : écrit le prompt dans la node puis lance le workflow, comme le bouton Run de ComfyUI.
- Bouton `Start Server` en haut du panneau : démarre le `.bat` du serveur de modèles réglé dans ⚙, puis recharge la liste des modèles. Quand le serveur répond, le bouton devient vert et affiche **Serveur allumé**. Si tu envoies un message alors que le serveur n'est pas démarré, une alerte te dit de cliquer dessus.
- Écran **Premiers pas** pour installer llama.cpp PrismML, choisir et télécharger un modèle (Bonsai, Gemma 4 ou dépôt Hugging Face), avec barre de progression verte, file d'attente et sous-dossier par modèle.
- Lancement automatique du workflow dès que le modèle a terminé sa réponse (actif par défaut, désactivable).
- Accès Internet : le modèle peut chercher sur le Web et ouvrir des pages pour répondre (désactivé par défaut).

## Prérequis

- ComfyUI (testé avec les versions 0.45 et 0.50).
- Le routeur llama.cpp de ce projet (lancé par `Start Server`), ou n'importe quel serveur local compatible OpenAI avec au moins un modèle de chat :

| Serveur | Adresse par défaut | Mise en route |
|---|---|---|
| LM Studio | `http://127.0.0.1:1234/v1` | onglet Developer → *Start server* |
| Ollama | `http://127.0.0.1:11434/v1` | `ollama serve` |
| llama.cpp | `http://127.0.0.1:9931/v1` | `llama-server -m modele.gguf` (port 8080 sur les anciennes versions, `--port` pour le changer) |

Ces trois adresses sont proposées en préréglage dans ⚙, et le champ reste librement modifiable : n'importe quel serveur exposant `/chat/completions` fait l'affaire.

## Installation

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/Verolelb/ComfyUI-TchatComfy.git
```

Installe la dépendance de transcription dans le Python utilisé par ComfyUI :

```bash
# installation portable Windows
../../../python_embeded/python.exe -m pip install -r ComfyUI-TchatComfy/requirements.txt

# installation classique
pip install -r ComfyUI-TchatComfy/requirements.txt
```

Redémarre ComfyUI : le bouton `💬 Tchat Comfy` apparaît en bas à droite de l'interface.

Le modèle par défaut est **NVIDIA Parakeet TDT 0.6B v3** (~670 Mo, version int8 de sherpa-onnx, 25 langues), téléchargé automatiquement à la première utilisation du micro ou d'un son de la node ; il demande le paquet `sherpa-onnx`. Le modèle et la langue se règlent dans ⚙. La liste propose aussi les Whisper `tiny`, `base`, `small` (~480 Mo), `medium`, `large-v3` et `large-v3-turbo` (~1,6 Go, rapide).

Les documents PDF et DOCX sont optionnels et demandent `pypdf` (ou `PyPDF2`) et `python-docx` :

```bash
../../../python_embeded/python.exe -m pip install pypdf python-docx
```

## Premier démarrage

Tant qu'aucun fichier `.gguf` n'est présent dans le dossier des modèles, le panneau ouvre l'écran **Premiers pas** :

- la langue de l'interface, **anglais** par défaut : clique **Français** pour changer, le choix est enregistré tout de suite ;
- **llama.cpp**, le serveur de modèles : Tchat Comfy installe tout seul le moteur dont chaque modèle a besoin. Le fork PrismML (`launcher/llama-prism`) pour Bonsai `PQ2_0`, `PTQ1_0` et le décodage MTP (llama.cpp officiel ne lit que `Q2_0`) ; llama.cpp officiel (`launcher/llama-mainline`) pour les autres modèles, y compris les nouvelles architectures et les nouveaux projecteurs de vision comme Muse Glimmer 1.5 (`muse-glimmer-1.5`, que le fork PrismML refuse). Le panneau lit l'en-tête GGUF du modèle et de son `mmproj`, télécharge le moteur manquant depuis la dernière version GitHub (`PrismML-Eng/llama.cpp` ou `ggml-org/llama.cpp`), dans la version **CUDA 12.4 (NVIDIA)**, **Vulkan (AMD, Intel, autre)** ou **CPU**, puis démarre le serveur avec ce moteur. Cette section permet aussi de l'installer à la main ; sans moteur, `Start Server` ne peut pas démarrer ;
- carte détectée et VRAM, pour recommander le bon poids ;
- **Bonsai 27B** (analyse d'image) en version **Normal** ou **Heretic**, avec son `mmproj` Q8_0, au choix : `PTQ1_0` (le plus léger, ~6,9 Go avec le projecteur), `PQ2_0` (~8,1 Go) ou `Q2_0` (~8,5 Go) ; le poids conseillé pour la carte est marqué d'une étoile ;
- en option, **Gemma 4 E4B** (analyse vidéo et audio) en version **Normal** ou **Heretic**, avec son `mmproj` BF16 (~6,0 ou ~6,3 Go) ; il est réglé ensuite comme modèle audio/vidéo ;
- ou n'importe quel dépôt **Hugging Face** : colle une adresse `owner/repo` ou un lien `https://huggingface.co/...`, liste ses fichiers `.gguf` et choisis ceux à télécharger. Un jeton est disponible pour les dépôts protégés.

Le téléchargement écrit les fichiers dans un sous-dossier du dossier des modèles portant le nom du dépôt (par exemple `ComfyUI/models/TchatComfy/Ternary-Bonsai-2.5-27B-Uncensored-Heretic-GGUF`), pour que chaque modèle garde son propre `mmproj`, refait `tchat_comfy.ini` puis démarre le serveur. `↻` lit aussi les fichiers `.gguf` déjà placés directement dans le dossier des modèles ou dans ses sous-dossiers. Une barre de progression verte montre le pourcentage et la taille faite, pour les modèles comme pour llama.cpp ; elle reste visible en haut de l'écran pendant qu'on fait défiler l'écran. Un clic sur télécharger pendant un autre téléchargement met les fichiers en attente : ils partent à la fin de celui en cours. Après **Lister les fichiers** sur un dépôt Hugging Face, un conseil indique le fichier qui tient sur la carte détectée. L'écran se rouvre à tout moment depuis ⚙ (**⬇ Télécharger un modèle…**).

## Démarrage rapide

1. Ouvre le panneau avec `💬 Tchat Comfy`, clique `Start Server` : le serveur de modèles démarre (`launcher/Start_TchatComfy.bat`), puis la liste des modèles se remplit toute seule. Le bouton devient vert **Serveur allumé** quand le serveur répond.
2. Choisis un modèle dans la liste déroulante du panneau et un profil de réponse.
3. Ajoute la node **Tchat Comfy Prompt** (clic droit → Add Node → Tchat Comfy) et relie sa sortie `prompt` à l'entrée `text` d'un CLIP Text Encode.
4. Écris ton prompt, joins éventuellement images, documents ou dictée, puis envoie : à la fin du streaming, le prompt est écrit dans la node et le workflow est lancé.

Si aucune node **Tchat Comfy Prompt** n'est présente dans le graphe, elle est créée automatiquement au premier Run.

## Serveur de modèles

Le bouton `Start Server` lance `launcher/Start_TchatComfy.bat`, qui démarre `llama-server` en mode routeur sur `http://127.0.0.1:9931/v1` :

- les modèles viennent de `launcher/tchat_comfy.ini` : chaque section devient un nom dans la liste du panneau, chargé à la demande ; le décodage spéculatif est réglé par section (`spec-type = draft-mtp` pour les fichiers `-mtp`, `spec-type = none` pour les autres, comme Gemma 4) ;
- les fichiers `.gguf` sont lus dans `ComfyUI/models/TchatComfy` et ses sous-dossiers, et la ligne `mmproj` ajoute la vision et l'audio ;
- `--models-max 1` garde un seul modèle en mémoire, et ⏏ le décharge puisque le serveur est en mode routeur ;
- pour un autre dossier de modèles ou une autre version de llama.cpp, change `BIN_DIR` dans le `.bat`, le `.ini`, ou le chemin du `.bat` dans ⚙ (défaut : `launcher/Start_TchatComfy.bat`) ;
- le préréglage Gemma 4 (`gemma-4-E4B-it-ultra-uncensored-heretic-Q4_K_M`, Hugging Face `llmfan46/...`) est fourni avec son `mmproj` BF16 pour la vision et l'audio ; compte Q4_K_M (5,3 Go) + son projecteur (1 Go) ;
- le fichier `…-PTQ1_0.gguf` (sans tête MTP) n'est pas dans les presets, car le lanceur active le décodage spéculatif : retire les options `--spec-*` pour l'utiliser.

Le bouton `↻` relit **tout** le dossier : chaque `.gguf` devient une section du `.ini` (nom court, préfixe commun retiré, `-mtp` affiché `(MTP)`), le fichier `mmproj` devient la ligne `mmproj` du modèle, l'ancien `.ini` est gardé en `.bak`, puis le serveur lancé par `Start Server` est arrêté et relancé pour que la nouvelle liste apparaisse dans le panneau.

### Contexte et mémoire

`llama-server` fige son contexte au démarrage : le réglage ⚙ **Contexte du serveur** (64k / 32k / 16k) est enregistré dans `tchat_comfy/config.json`, passé au `.bat` par la variable d'environnement `TCHAT_COMFY_CTX`, et appliqué au démarrage suivant (`Start Server`, ou ⏏ puis Start Server si le serveur tourne déjà). Lancé à la main, le `.bat` prend `65536` et garde le projecteur vision en RAM système (`TCHAT_COMFY_MMPROJ_OFFLOAD=1`).

Mesures sur une RTX 5060 Ti 16 Go, cache KV en `q8_0`, avec les modèles Ternary-Bonsai 27B (MTP) :

| Contexte | Cache KV | PTQ1_0 (5,3 Gio de poids) | PQ2_0 (6,4 Gio) |
|---|---|---|---|
| 16 384 (16k) | 693 Mio | ~6,6 Gio | ~7,7 Gio |
| 32 768 (32k) | 1237 Mio | ~7,2 Gio | ~8,3 Gio |
| 65 536 (64k) | 2325 Mio | ~8,2 Gio | ~9,3 Gio |

Le lanceur est réglé pour cohabiter avec ComfyUI : `-ctk/-ctv q8_0` divise le cache KV par deux (c'est ce qui rend 64k possible) et `-ngl 99` garde le modèle entièrement sur le GPU. Le projecteur vision (0,6 Gio) se règle dans ⚙, case **Garder le projecteur vision en RAM système** : cochée, `--no-mmproj-offload` le laisse en RAM système, les images sont alors analysées par le CPU — c'est plus lent au moment d'en envoyer une — mais les 0,6 Gio vont au contexte ; décochée, il retourne sur le GPU et les images redeviennent rapides, à réserver à 32k ou moins. Sur une carte plus petite, choisis 16k ou 32k dans ⚙. Pour un modèle plus gros que ceux-ci, retire `-ngl 99` et ajoute `-fit on --fit-target 1664` : llama.cpp choisit lui-même le nombre de couches en GPU en gardant la marge libre.

## Le panneau

| Élément | Rôle |
|---|---|
| `💬 Tchat Comfy` | ouvre ou referme le panneau |
| `Start Server` | démarre le `.bat` du serveur de modèles (chemin réglé dans ⚙) ; quand le serveur répond, le bouton devient vert et affiche **Serveur allumé** ; une alerte rappelle de cliquer dessus si un message est envoyé alors que le serveur est éteint |
| `⚙` | réglages (serveur, prompt système, options, transcription) |
| `＋` | nouvelle conversation : vide l'historique et remet le compteur de tokens à zéro |
| `🖼` | joint une ou plusieurs images |
| `＋` dans la barre d'outils | joint un document (PDF, DOCX, texte) |
| `🎙` | démarre ou arrête l'enregistrement du micro |
| `🌐` | active ou désactive l'accès Internet du modèle |
| `↻` | relit le dossier des modèles et réécrit `launcher/tchat_comfy.ini` |
| `⏏` | décharge le modèle chargé sur le serveur |
| `⏹` | arrête la réponse en cours, ou le workflow qui tourne |
| `⚡ Run` | envoie le texte dans la node et lance le workflow |
| `Choisissez votre profil` + liste + champ style | choisit le profil de réponse (personnalisé, texte, image, musique, vidéo H3, vidéo H3 réf) et applique un style manuel |
| `Utiliser Fantastic : oui / non` + bouton `GitHub` (dans ⚙) | ajoute les médias Fantastic au message ; le bouton ouvre un popup avec le lien du dépôt |
| `Utiliser la node d'entrée de Tchat Comfy : oui / non` | ajoute les médias branchés sur la node **Tchat Comfy Input** du graphe |
| `Envoyer les images de la vidéo : oui / non` | envoie ou non les images fixes des vidéos de la node **Tchat Comfy Input** |
| `Envoyer` | envoie le message au modèle |

Le raisonnement éventuel s'affiche dans un bloc repliable au-dessus de la réponse, et un bouton `Copier` accompagne chaque réponse. Sous chacun de tes propres messages, `✎ Éditer` recharge la demande dans la saisie — le message est retiré avec tout ce qui le suivait, à toi de corriger puis d'envoyer — et `↻ Renvoyer` rejoue la demande à l'identique, images et documents compris. Le bouton `⧉ Copier`, placé à côté de `✎ Éditer`, copie la demande entière — texte, images et documents — : recollée dans la saisie avec `Ctrl+V`, elle revient à l'identique ; collée dans un autre logiciel, elle donne le texte et le contenu des documents. Le bouton `🔁 Répéter` met la demande en boucle : dès qu'un run ComfyUI se termine, la demande repart dans le chat comme si tu venais de l'écrire, la réponse du modèle est envoyée aussitôt au workflow, et ainsi de suite ; `⏹ Arrêter`, un run en erreur, un run interrompu ou une réponse vide mettent fin à la répétition.

## Profils de réponse

Une deuxième ligne en haut du panneau, sous le libellé **Choisissez votre profil**, choisit ce que le modèle doit produire ; le champ style à côté applique un style manuel (par exemple `candid`) :

| Profil | Ce que le modèle produit |
|---|---|
| Personnalisé (prompt système) | le prompt système réglé dans ⚙, comme avant |
| Texte | uniquement le texte demandé (histoire, légende, description, e-mail…), dans la langue de l'utilisateur, sans format de prompt image ou vidéo |
| Image | un prompt d'image prêt à l'emploi en anglais (sujet, scène, cadrage, lumière, style) ; les images jointes servent de référence visuelle |
| Vidéo H3 (auto) | un prompt vidéo MiniMax H3 au format T2VA / I2VA / FL2VA / L2VA, construit avec `guides/VIDEO_PROMPT_WRITING_GUIDE_base_en.md` ; le mode est choisi selon les images jointes ; une vidéo envoyée en images fixes et en son est la vidéo à décrire. Ne couvre pas le mode référence : pour réutiliser des images, une vidéo ou un audio comme références, choisir **Vidéo H3 réf** |
| Vidéo H3 · T2VA | même chose, guide réduit au mode T2VA seul : texte vers vidéo, sans ligne d'alignement |
| Vidéo H3 · I2VA | même chose, guide réduit au mode I2VA seul : la première image est fournie |
| Vidéo H3 · FL2VA | même chose, guide réduit au mode FL2VA seul : la première et la dernière image sont fournies |
| Vidéo H3 · L2VA | même chose, guide réduit au mode L2VA seul : la dernière image est fournie |
| Vidéo H3 réf | une réécriture MiniMax H3 en mode référence complète avec ses six sections, construite avec les deux guides de `guides/` ; images de référence et images extraites d'une vidéo restent bien séparées |
| Musique | une caption en anglais (genre, voix, BPM, tonalité, instruments, ambiance) et les paroles pour ACE Music V1 Flash (seul ou avec YuE2), au format `Caption:` puis `Lyrics:` ; les paroles restent dans la langue de la demande, avec balises de section et notes d'arrangement (`[Verse 1 - ...]`, `[Chorus - ...]`), refrain réécrit à chaque retour, et seulement des balises pour un instrumental |

Chaque profil garde son propre texte de style dans `config.json` (`profile_styles`). Avec les profils texte, image, musique ou vidéo H3, les prompts système nommés en haut du panneau ne s'appliquent pas.

Pour les deux profils vidéo H3, une note cachée est ajoutée au message : elle liste, dans l'ordre, quelles pièces jointes sont des images de référence, quelles images sont extraites d'une vidéo et quel audio est la bande-son de quelle vidéo. Le profil Vidéo H3 réf s'appuie sur cette note pour ne jamais prendre une image de vidéo pour une image de référence.

Les guides sont de simples fichiers Markdown dans `guides/` : remplace-les pour suivre un format MiniMax plus récent. Ils sont longs (environ 4 500 tokens pour Vidéo H3, 10 500 pour Vidéo H3 réf) et comptent dans le contexte du serveur. `guides/SKILL.md` est la fiche de méthode « h3-prompt-writing » : elle est envoyée avec chaque profil vidéo H3. Les profils T2VA, I2VA, FL2VA et L2VA n'envoient que la partie du guide propre au mode choisi, ce qui allège le prompt système.

Après chaque réponse d'un profil vidéo H3, le serveur contrôle le prompt : champs obligatoires et leur ordre, ligne d'alignement du mode, libellés `<Picture N>`, `<Subject N>`, `<Video N>` et `<Audio N>` définis dans `subject_definitions`, type de tâche du résumé, et heures des plans par rapport à la durée. Les points à vérifier s'affichent sous la réponse.

Avec le profil Musique, le serveur contrôle la présence des blocs `Caption:` et `Lyrics:`, une caption non vide, la limite de 4 096 caractères caption + paroles, la présence de balises de section et un refrain écrit à chaque retour ; les points à vérifier s'affichent sous la réponse. La durée de la chanson est envoyée au modèle pour calibrer le nombre de paroles. Au lancement, le panneau écrit la caption, les paroles et la durée dans la node **Tchat Comfy Music Prompt** du graphe (`caption`, `lyrics`, `duration`). Si la réponse n'a pas de bloc `Caption:`, le workflow n'est pas lancé et un message le dit.

Quand un profil Musique ou H3 est choisi, un champ **Durée (s)** apparaît dans le tchat à côté du style. Il est lié à l'option de ⚙. En Musique, il est aussi lié au champ de durée de la node **Tchat Comfy Music Prompt** : changer l'un met les autres à jour, et si un lien est branché sur ce champ, c'est la valeur de la source qui est lue et renvoyée au tchat après le run. En H3, la node **Tchat Comfy Prompt** donne la durée au graphe par sa sortie `duration`.

## Fantastic Loader

L'option s'appelle **Utiliser Fantastic** dans ⚙. Elle est enregistrée dans `config.json` (`h3_input`), désactivée par défaut.

Quand elle est cochée, à l'envoi du message, le panneau lit les médias chargés dans la node **Fantastic H3 Media Loader** du graphe (images, vidéos, audio, avec leur découpage et leur état actif/inactif) : le message les porte déjà, sans lancer le workflow avant. Les images sont envoyées comme images, les vidéos comme 3 images fixes chacune, et l'audio est transcrit en texte avec le modèle de transcription choisi (Parakeet par défaut). Si aucun media loader n'est visible dans le graphe, les médias du dernier run du **Fantastic H3 Prompt Builder** sont utilisés à la place. Rien à copier-coller.

Le bouton **GitHub** à côté de la case ouvre un popup : il présente Fantastic H3 Prompt Builder et donne le lien de son dépôt, [Adudeguyman/ComfyUI-Fantastic-MiniMaxH3-PromptBuilder](https://github.com/Adudeguyman/ComfyUI-Fantastic-MiniMaxH3-PromptBuilder). Le bouton **Ouvrir sur GitHub** ouvre la page dans un nouvel onglet ; **Fermer** ou un clic à côté referme le popup.

## Node d'entrée Tchat Comfy

La node **Tchat Comfy Input** (catégorie **Tchat Comfy**) remplace Fantastic pour envoyer les médias du workflow au chat :

| Entrée | Ce que la node envoie |
|---|---|
| `images` | images de référence, jusqu'à 9 |
| `videos` | vidéos (sortie `VIDEO`) ou images d'une vidéo (sortie `IMAGE`), jusqu'à 3 ; 3 images fixes sont envoyées par vidéo, 1024 px de côté maximum |
| `video_audios` | son de la vidéo portant le même numéro, jusqu'à 3 |
| `audios` | sons de référence seuls, jusqu'à 3 |

Les entrées s'ajoutent avec le bouton `+` de chaque groupe, comme sur MiniMax H3 Reference to Video. Quand la node tourne, elle garde les médias (12 images maximum par message) ; le message suivant les envoie au modèle. Tant que le graphe n'a pas changé depuis le début du dernier run (nodes, liens et réglages en amont de la node), le panneau envoie ces médias du dernier run : c'est ce que la node a vraiment reçu, subgraphs et nodes de traitement compris (par exemple une image dont un subgraph a enlevé le fond). Dès que le graphe change, même pendant un run, le panneau lit les fichiers du graphe à l'envoi : si les entrées viennent d'une node **Load Image**, **Load Video** ou **Load Audio**, même à travers des nodes intermédiaires (redimensionnement, `Video Trim`, `Get Video Components`…), il lit ces fichiers sans attendre un run, et changer de vidéo dans **Load Video** suffit pour que le message suivant porte la nouvelle vidéo et son son. Si le chemin passe par un node de traitement (sous-graphe, suppression de fond, composition…), le panneau lance d'abord ces nodes, en amont de **Tchat Comfy Input** seulement, sans lancer la génération H3 : le message porte le résultat traité (par exemple l'image sur fond blanc). Si un run est déjà en cours ou si ce lancement échoue, le panneau envoie les fichiers bruts. Avec le modèle audio/vidéo (Gemma 4), les sons partent en WAV et les images de la vidéo à côté ; sans lui, les sons passent par la transcription (Parakeet par défaut). La case **Utiliser la node d'entrée de Tchat Comfy**, sous celle de Fantastic, active l'envoi (`tchat_input` dans `config.json`, désactivée par défaut). Avec le profil **Vidéo H3 réf** seulement, la case **Envoyer les images de la vidéo** (`tchat_input_frames`, activée par défaut) à côté choisit d'envoyer ou non les images fixes des vidéos de la node : décochée, les images de référence et le son partent encore, et le modèle de référence du graphe travaille la vidéo. Avec les autres profils, la case est cachée et les images fixes partent comme avant. Les deux cases peuvent rester cochées ensemble. Une node source (Load Image, Load Video, Load Audio) ou la node Tchat Comfy Input en bypass (violette) ou muette ne donne aucun média : ses fichiers ne sont pas envoyés. Une node intermédiaire en bypass (redimensionnement, découpe…) laisse quand même passer le média, comme dans ComfyUI. La node n'a ni champ ni sortie de durée : la durée H3 sort de la node **Tchat Comfy Prompt** (`duration`).

## Exemples de workflows

Le dossier `examples/` contient six workflows prêts à l'emploi. Ils n'utilisent que les nodes de ComfyUI et les nodes **Tchat Comfy Prompt**, **Tchat Comfy Music Prompt** et **Tchat Comfy Input**. Ouvrez le fichier JSON dans ComfyUI (menu Workflow, ou glissez-le sur la page) : la vue s'ouvre ajustée à tout le graphe.

| Fichier | Profil du tchat | Ce qu'il fait |
|---|---|---|
| `image_moss_image.json` | Image | Image MOSS-Image : le tchat écrit le prompt. Une image de référence peut partir au tchat. |
| `audio_ace_music_flash_yue2.json` | Musique | Chanson ACE Music V1 Flash + YuE2 : le tchat écrit la caption et les paroles. |
| `audio_ace_music_flash.json` | Musique | Chanson ACE Music V1 Flash seul (sans YuE2) : le tchat écrit la caption et les paroles. |
| `video_minimax_h3_t2va.json` | Vidéo T2VA | MiniMax H3 texte vers vidéo, avec le son. |
| `video_minimax_h3_i2va.json` | Vidéo I2VA | MiniMax H3 image vers vidéo : l'image est la première image. |
| `video_minimax_h3_ref2va.json` | Vidéo Ref | MiniMax H3 avec image de référence (`<Picture 1>`). |

Chaque workflow a une note **Mode d'emploi** dans le graphe : étapes, modèles et réglages. Points communs :

- Les noms de modèles sont ceux des modèles officiels. Choisissez les vôtres dans les noeuds de chargement si besoin.
- Pour une image de référence ou une première image, cochez **Utiliser la node d'entrée de Tchat Comfy** dans le panneau : l'image du noeud **Load Image** part avec votre message.
- Pour H3, réglez la durée (4 à 15 s) dans le champ **Durée (s)** du tchat (ou l'option **Durée vidéo H3** de ⚙) : la sortie `duration` de la node **Tchat Comfy Prompt** pilote la longueur de la vidéo. Le prompt et la longueur de la vidéo restent ainsi d'accord.
- Pour le seed : reliez la sortie `seed` de la node **Tchat Comfy Prompt** à l'entrée `noise_seed` de la node **RandomNoise**. Réglez l'option **Seed de Tchat Comfy Prompt** de ⚙ sur **Fixe** (même seed à chaque run) ou **Aléatoire** (nouveau seed à chaque run, écrit dans l'option **Valeur du seed**).
- Les exemples n'incluent pas de LoRA : ils marchent avec le modèle de base. Ajoutez un LoRA turbo et baissez les pas pour aller plus vite (voir la note du graphe).

## Images : fond et taille

Deux cases, sous la barre de saisie, s'appliquent aux images ajoutées (bouton 🖼, `Ctrl+V` ou glisser-déposer) :

| Case | Effet |
|---|---|
| **Sans fond** | retire le fond dès qu'une image est ajoutée, avec le modèle BiRefNet de ComfyUI. Le sujet est détouré puis composé sur blanc, car llama.cpp relit les images en RGB et ignore le canal alpha : sans cela, la zone transparente garderait les couleurs du fond d'origine. |
| **Réduire** | ramène chaque image au budget indiqué en mégapixels (0,1 à 4, `0,8` par défaut). Modifier la valeur réduit aussitôt les images déjà jointes, et la réduction se fait de toute façon avant le détourage et avant l'envoi. |
| **Portée** | choisit les images concernées par les deux cases : **Images** (images ajoutées à la main et images de référence du Fantastic Loader), **Images vidéo** (images fixes extraites de la vidéo), ou **Les deux**. Défaut : **Images**. Les images du Fantastic Loader sont traitées au moment de l'envoi, d'où un délai si le détourage est actif. |

Le détourage tourne en local, sur le GPU, dans le serveur de la node (route `POST /tchat_comfy/remove_background`) :

- il demande le modèle `birefnet.safetensors` dans `ComfyUI/models/background_removal/` (téléchargeable depuis ComfyUI, ~444 Mo) ; sans ce fichier, la case n'a aucun effet et le panneau affiche un message ;
- le modèle est chargé au premier détourage puis **déchargé juste après**, pour ne pas immobiliser sa VRAM pendant que le chat travaille : compte une quinzaine de secondes par image, chargement du modèle compris ;
- la résolution d'inférence suit la taille de l'image (petit côté, multiple de 32, entre 256 et 1024 px) au lieu du 1024² fixe du modèle, donc une petite image coûte beaucoup moins de VRAM.

C'est le seul moment où la node touche au GPU de ComfyUI. Quand un modèle de chat occupe déjà la carte (64k de contexte, par exemple), `0,5 MP` dans **Réduire** garde une marge confortable : largement assez pour qu'un modèle de vision décrive l'image.

## Audio et détection de silence

Le bouton 🎙 enregistre le micro, puis le serveur transcrit l'audio localement avec **NVIDIA Parakeet TDT 0.6B v3** (`sherpa-onnx`, version int8, CPU ; il détecte la langue seul et ignore le réglage de langue) par défaut, ou, si tu le choisis dans ⚙, avec Whisper (faster-whisper, CPU, `int8`). Le texte est ajouté au champ de saisie ; si l'option **Envoi automatique de la transcription** est active, le message part tout seul, et le workflow suit si le lancement automatique est actif. Dans ⚙, sous le choix du modèle, une ligne indique si faster-whisper et sherpa-onnx sont installés, leurs versions, le modèle réglé, sa présence sur le disque et sa taille, avec le chemin du dossier ; le bouton **📂 Ouvrir le dossier du modèle** l'ouvre. Pendant une transcription dans le chat, le statut affiche **Transcription du son…**.

Changer de modèle de transcription dans ⚙ décharge l'ancien modèle chargé (route `/tchat_comfy/transcribe_unload`). La case **Décharger automatiquement le modèle de transcription audio après chaque transcription** (désactivée par défaut, `transcribe_auto_unload` dans `config.json`, aussi dans la barre du chat sous « Auto 🎙 ») libère le modèle de transcription après chaque transcription ; sinon il reste en mémoire jusqu'au redémarrage de ComfyUI.

Dans ⚙, la liste **Entrée audio (micro)** choisit l'entrée audio de Windows utilisée par le bouton 🎙 : *Automatique (valeur de Windows)* par défaut, ou une entrée de la liste (micro, entrée ligne, interface USB, câble virtuel). Le choix est enregistré dans `config.json` (`audio_input`). Le bouton **↻ Relire les entrées audio** relit la liste, qui suit aussi les appareils branchés ou retirés. Le navigateur n'affiche les noms des entrées qu'après le premier accord pour le micro : avant, la liste montre « Micro 1, Micro 2… ». Si l'entrée choisie disparaît, le panneau revient au micro par défaut et le signale. Ce choix ne s'applique pas à la reconnaissance vocale du navigateur, qui prend toujours le micro par défaut de Windows.

La case **Micro : reconnaissance vocale du navigateur** (désactivée par défaut, `mic_browser` dans `config.json`) change seulement le bouton 🎙 : coché, il utilise la reconnaissance vocale du navigateur (Web Speech API) à la place de l'envoi d'un WAV à Whisper ou Parakeet. Les sons des vidéos et des médias du graphe restent sur Whisper ou Parakeet. Le niveau du micro et l'arrêt sur silence ne s'appliquent pas dans ce mode. Le bouton **Limites et indications** ouvre un pop-up, dans la langue de l'interface, qui explique les différences entre Edge, Chrome, Firefox, Brave et Safari, la langue utilisée et l'obligation de passer par 127.0.0.1 ou localhost (HTTPS ailleurs). Si le navigateur ne propose pas la reconnaissance vocale, le panneau garde l'enregistrement normal.

**Arrêt sur silence** (désactivé par défaut) : avec l'option cochée, l'enregistrement s'arrête après **2 secondes de silence**, puis la transcription, l'envoi et le workflow s'enchaînent sans toucher au clavier.

**Ouvrir le micro automatiquement à la fin du workflow** (dans ⚙, désactivé par défaut, `auto_mic_after_run` dans `config.json`) : à la fin d'un workflow, l'enregistrement 🎙 démarre tout seul, si aucun enregistrement ni réponse n'est déjà en cours. Cela n'arrive que pour un lancement fait par une transcription vocale : un message tapé à la main laisse le micro éteint. Avec l'arrêt sur silence et l'envoi automatique, les tours s'enchaînent sans clic. L'option de reconnaissance vocale du navigateur s'applique ici aussi.

Pendant l'enregistrement, un **vumètre** apparaît à côté du chrono :

- la barre suit le niveau mesuré et devient **verte** quand tu parles ;
- un **trait rouge** matérialise le seuil de silence ;
- le chrono affiche le décompte, par exemple `● 00:03 · silence 1,2/2 s` ;
- le survol du vumètre donne le niveau courant en dB.

Le **seuil de silence** se règle dans ⚙ (curseur de **-70 dB à -15 dB**, **-45 dB** par défaut) :

- le silence n'est jamais détecté, ou le décompte ne démarre pas : **baisse** le seuil ;
- ça coupe pendant que tu parles, ou le bruit de fond suffit à relancer le décompte : **monte** le seuil.

La détection demande au moins 0,5 s de parole avant de s'armer, et un bruit bref (respiration, clavier) ne remet pas le décompte à zéro : il le ralentit seulement.

Quand le modèle audio/vidéo ne prend pas l'audio, le panneau affiche un message clair à la place de l'erreur brute du serveur : il dit de choisir Gemma 4 comme **Modèle audio/vidéo** dans ⚙, de cliquer sur `↻` puis de redémarrer le serveur, ou de décocher **Utiliser Fantastic** pour que l'audio passe par la transcription en texte.

## Compteur de tokens

- Le chiffre affiché est le **cumul de la conversation** : tout le contexte envoyé plus toutes les réponses générées, toutes demandes confondues. Il ne repart pas de zéro à chaque message.
- Pendant une génération, il progresse en estimation (`≈ 837 tok`), puis se fige sur le total exact quand le serveur annonce son `usage`.
- L'infobulle donne le détail : « Cumul de la conversation — contexte : 645 · réponses : 192 · 3 demande(s) ». Elle précise « estimation » quand le serveur n'a pas renvoyé d'`usage`.
- Il est remis à zéro par le bouton ＋ (nouvelle conversation).

## Déchargement du modèle

Le bouton ⏏ interroge le serveur configuré et choisit la bonne méthode selon le backend :

| Serveur | Méthode utilisée |
|---|---|
| LM Studio 0.4+ | `GET /api/v1/models` pour trouver les instances chargées, puis `POST /api/v1/models/unload` |
| llama.cpp (mode routeur uniquement) | `POST /models/unload` |
| Ollama | `POST /api/generate` avec `keep_alive: 0` |

Le panneau affiche le backend et le modèle déchargés, puis rafraîchit la liste des modèles. Un serveur qui n'expose aucune de ces routes reçoit un message explicite (LM Studio 0.4+, Ollama, ou llama.cpp en mode routeur sont nécessaires).

Le bouton décharge **tous les modèles chargés** sur le serveur, pas seulement celui de la liste : le modèle audio/vidéo (Gemma 4) part aussi. En mode routeur llama.cpp, le serveur lit `GET /models`, prend chaque modèle à l'état `loaded` et appelle `/models/unload` pour chacun. Sous LM Studio, toutes les instances chargées sont déchargées.

Un `llama-server` lancé avec un modèle en `-m` n'a **aucune** route de déchargement : le modèle est le processus lui-même. Tchat Comfy reconnaît ce cas (`GET /props` répond alors avec `model_path`) et le dit, au lieu du message générique. Pour retrouver le bouton ⏏, relance-le en mode routeur (sans `-m`, avec `--models-dir <dossier>` ou `--models-preset <fichier.ini>`) ; l'id du modèle devient alors son nom de fichier, à re-sélectionner une fois dans le panneau. Sinon, `--sleep-idle-seconds 600` libère le modèle après inactivité, dans les deux modes.

L'option **Décharger automatiquement le modèle après chaque réponse** fait la même chose sans clic, après chaque réponse du modèle et après chaque `⚡ Run` : le GPU est rendu à ComfyUI tout de suite, au prix d'un rechargement du modèle au message suivant.

Changer de modèle dans la liste du chat décharge aussi les modèles chargés, même si l'option Auto est décochée : le nouveau modèle démarre donc sans l'ancien en mémoire. Le déchargement est sauté si une réponse est en cours ou si le serveur ne répond pas.

## Réglages

Le bouton ⚙ du panneau permet de modifier :

| Réglage | Défaut | Rôle |
|---|---|---|
| Langue de l'interface | anglais | panneau et messages de la node ; anglais ou français |
| Adresse prédéfinie | — | LM Studio / Ollama / llama.cpp / personnalisée |
| Serveur (OpenAI compatible) | `http://127.0.0.1:1234/v1` | adresse libre, `/chat/completions` ajouté si besoin |
| Dossier des modèles | `ComfyUI/models/TchatComfy` | dossier lu par `↻` pour réécrire le `.ini` ; le bouton **📂 Ouvrir le dossier** l'ouvre dans l'Explorateur. Un ancien dossier `ComfyUI/models/Bonsai` est utilisé tant que tu ne l'as pas renommé |
| Modèle audio/vidéo (Gemma 4) | aucun | modèle utilisé automatiquement pour les messages avec audio (Fantastic Loader, ou audio du node MiniMax H3 Reference to Video quand Fantastic est sur non) ; le préréglage fourni est `gemma-4-E4B-it-ultra-uncensored-heretic-Q4_K_M` |
| Démarrage du serveur (.bat) | `launcher/Start_TchatComfy.bat` | chemin du `.bat` lancé par `Start Server` ; un chemin relatif part du dossier ComfyUI |
| Prompt système | prompt Tchat Comfy | jusqu'à **128 000 caractères** |
| Température | `0.8` | créativité du modèle |
| Tokens maximum par réponse | `8192` | longueur maximale d'une réponse, de 256 à 32768 |
| Durée vidéo H3 | `6` | de 4 à 15 s ; envoyée aux profils vidéo H3 et vérifiée sur la réponse ; reliée au champ **Durée (s)** du tchat (profils H3) et à la sortie `duration` de la node Tchat Comfy Prompt |
| Durée de la chanson | `60` | de 10 à 600 s ; envoyée au profil Musique et liée au champ **Durée (s)** du tchat (profil Musique) et au champ **Maximum duration (seconds)** de la node Tchat Comfy Music Prompt |
| Seed de Tchat Comfy Prompt | `Aléatoire` | **Fixe** (même seed à chaque run) ou **Aléatoire** (nouveau seed à chaque run) ; sortie `seed` de la node Tchat Comfy Prompt, à relier au seed du graphe |
| Valeur du seed | `0` | de 0 à 4 294 967 295 ; en Aléatoire, elle prend la valeur du dernier seed tiré |
| Images maximum par message | `12` | de 1 à 64 |
| Documents maximum par message | `3` | de 1 à 30 ; chaque document reste limité à 20 Mo et 60 000 caractères |
| Contexte du serveur | `65536` (64k) | 64k / 32k / 16k ; appliqué au prochain démarrage du serveur |
| Garder le projecteur vision en RAM système | activé | `--no-mmproj-offload` : libère 0,6 Gio de VRAM, mais les images passent par le CPU ; appliqué au prochain démarrage du serveur |
| Lancer automatiquement le workflow après la réponse | activé | enchaîne le Run après le streaming |
| Envoi automatique de la transcription après le micro | activé | envoie le texte dicté sans clic |
| Arrêter l'enregistrement après 2 s de silence | désactivé | coupe le micro tout seul |
| Ouvrir le micro automatiquement à la fin du workflow | désactivé | ouvre le micro dès que le workflow se termine (à garder avec l'arrêt sur silence et l'envoi automatique pour enchaîner les tours) |
| Seuil de silence | `-45 dB` | de `-70 dB` à `-15 dB` |
| Décharger automatiquement le modèle après chaque réponse | activé | libère la mémoire GPU |
| Accès Internet (recherche web + ouverture d'URL) | désactivé | outils web côté serveur |
| Utiliser Fantastic (images, vidéos, audio du workflow) | désactivé | reprend les médias d'une node Fantastic H3 Prompt Builder / Media Loader après un run, pour le message suivant |
| Modèle de transcription audio | `parakeet` | NVIDIA Parakeet TDT 0.6B v3 (`parakeet`) ; Whisper `tiny`, `base`, `small`, `medium`, `large-v3`, `large-v3-turbo` |
| Micro : reconnaissance vocale du navigateur | désactivé | le bouton 🎙 utilise la reconnaissance vocale du navigateur à la place de Whisper ou Parakeet (micro seul) |
| Entrée audio (micro) | Automatique (valeur de Windows) | entrée audio de Windows utilisée par le bouton 🎙, choisie dans la liste des entrées du navigateur (`audio_input`) |
| Décharger automatiquement le modèle de transcription audio après chaque transcription | désactivé | libère Whisper ou Parakeet après chaque transcription (case « Auto 🎙 » dans le chat) |
| Langue de la transcription | détection auto | français, anglais, détection auto, espagnol, allemand, italien |

Les réglages sont enregistrés dans `tchat_comfy/config.json`, dans le dossier `user` de ComfyUI (un ancien dossier `tchat_bonsai` y est copié une fois au démarrage). Le modèle choisi y est également stocké, mais il se sélectionne dans la liste du panneau : c'est celui qui part vraiment au serveur, et un modèle enregistré qui a disparu du serveur est remplacé par le premier disponible, ce choix étant enregistré aussi.

Le bouton `Start Server` lance le `.bat` réglé dans ⚙ : le serveur vérifie que le fichier existe (et, pour le `.bat` fourni, que `launcher/llama-prism/llama-server.exe` est installé), le démarre sans fenêtre de terminal (sa sortie va dans `ComfyUI/user/tchat_comfy/server_log.txt`), puis le panneau recharge la liste des modèles. La petite icône `>_` dans l'en-tête du chat ouvre le **terminal du serveur** : une fenêtre dans le panneau qui affiche le journal du serveur en direct, avec son état (en cours / arrêté). Quand le serveur répond, le bouton passe en vert et affiche **Serveur allumé** ; s'il cesse de répondre, il redevient `Start Server`. Quand le serveur ne répond pas après quelques secondes, le panneau le dit et renvoie vers le terminal du serveur (icône `>_`), où l'erreur est écrite. Un `.bat` déjà lancé par ce bouton n'est pas relancé. Quand le modèle choisi a besoin de l'autre moteur llama.cpp, le serveur est relancé tout seul avec ce moteur.

Le prompt système se garde sous un nom : saisis le nom à côté du champ, clique 💾, puis retrouve-le dans la liste juste en dessous pour le recharger (`Charger`) ou le supprimer (🗑). Ces prompts nommés sont conservés dans `tchat_comfy/prompts.json`.

Ce choix est aussi accessible en haut du panneau : la liste sous la ligne de profil recharge un prompt nommé d'un seul clic et l'enregistre immédiatement, sans passer par ⚙. Elle affiche « Prompt personnalisé » quand le prompt en cours ne vient d'aucun nom enregistré. Elle est grisée et verrouillée tant qu'un autre profil que Personnalisé est choisi.

Une valeur déjà enregistrée n'est jamais écrasée : venant d'une version antérieure, le champ des tokens peut encore afficher `4096`, c'est à toi de le relever. Une valeur supérieure à la fenêtre de contexte du modèle fait répondre une erreur au serveur.

**Après une mise à jour du dépôt, redémarre ComfyUI** : le serveur Python doit relire `tchat_comfy_server.py` pour accepter les nouveaux réglages. Un simple rafraîchissement de page ne suffit que pour l'interface.

## Node et workflow

- La node **Tchat Comfy Prompt** (catégorie `Tchat Comfy`) expose une entrée `prompt` multiligne et trois sorties : `prompt` (`STRING`), `duration` (`INT`, l'option **Durée vidéo H3** du panneau, de 4 à 15 s) et `seed` (`INT`, l'option **Seed de Tchat Comfy Prompt** : valeur fixe, ou nouveau tirage à chaque run en Aléatoire).
- La node **Tchat Comfy Music Prompt** (catégorie `Tchat Comfy`) expose deux entrées multiligne `caption` et `lyrics`, une entrée `duration` (10 à 600 s), et trois sorties : `caption` (`STRING`), `lyrics` (`STRING`) et `duration` (`FLOAT`), pour les workflows ACE Music V1 Flash (seul ou avec YuE2).
- La node **Tchat Comfy Input** (catégorie `Tchat Comfy`) porte les médias du graphe vers le chat : entrées `images`, `videos`, `video_audios` et `audios`, ajoutées avec le bouton `+` de chaque groupe ; aucune sortie.
- `⚡ Run` écrit le prompt dans la node (ou la caption et les paroles dans la node Musique avec le profil Musique), puis met le workflow en file comme le bouton Run de ComfyUI.
- Avec le lancement automatique, la même chose se produit dès la fin du streaming, sans clic.
- `⏹` coupe la génération en cours ; utilisé alors que rien n'est en génération, il interrompt le workflow en train de tourner.

## Accès Internet

Quand 🌐 est actif (bouton du panneau ou réglage ⚙), le serveur donne au modèle deux outils :

- `web_search` : recherche Bing sans clé d'API, avec repli DuckDuckGo ;
- `open_url` : lecture du texte d'une page, pour aller au-delà d'un extrait.

Le serveur exécute la boucle d'appels d'outils (3 tours maximum, puis réponse forcée en texte) et additionne les tokens de tous les tours. Les adresses locales et privées sont refusées, pour éviter qu'un modèle aille interroger le réseau interne.

## Fonctionnement

- `nodes.py` : nodes `TchatComfyPrompt` (sorties `prompt` et `duration`), `TchatComfyMusicPrompt` (sorties `caption`, `lyrics` et `duration`) et `TchatComfyInput`.
- `tchat_comfy_server.py` : routes `/tchat_comfy/config`, `/tchat_comfy/update_check` (vérification des mises à jour sur GitHub), `/tchat_comfy/prompts` (prompts système nommés), `/tchat_comfy/chat_history` (dernier chat sauvegardé sur disque), `/tchat_comfy/chat` (proxy streaming vers le serveur configuré), `/tchat_comfy/transcribe` (transcription locale, Parakeet ou Whisper), `/tchat_comfy/transcribe_unload` (libère les modèles de transcription), `/tchat_comfy/whisper_info` (état de faster-whisper et de sherpa-onnx, et des modèles en cache), `/tchat_comfy/document` (lecture PDF / DOCX / texte), `/tchat_comfy/h3_media` (médias des nodes Fantastic H3), `/tchat_comfy/launch` (démarrage du `.bat` réglé), `/tchat_comfy/server_log` (journal du serveur pour le terminal du chat), `/tchat_comfy/models/scan` (relecture du dossier et réécriture du `.ini`), `/tchat_comfy/remove_background` (détourage BiRefNet des images jointes), `/tchat_comfy/unload` (libération du modèle), `/tchat_comfy/open_folder` (ouverture du dossier des modèles), `/tchat_comfy/setup`, `/tchat_comfy/llama/install` (installation d'un moteur llama.cpp : PrismML ou officiel), `/tchat_comfy/hf/list` (liste des fichiers Hugging Face) et `/tchat_comfy/models/download` (téléchargement des modèles et suivi de la progression).
- `web/tchat_comfy.js` et `web/tchat_comfy.css` : panneau de chat, enregistrement audio, vumètre et détection de silence, pièces jointes, compteur cumulatif et déclenchement du workflow.
- `launcher/Start_TchatComfy.bat`, `launcher/tchat_comfy.ini`, `launcher/llama-prism/` et `launcher/llama-mainline/` : lanceur du routeur llama.cpp et installations des deux moteurs (fork PrismML et llama.cpp officiel).
- Le micro est envoyé en WAV mono 16 kHz ; le serveur ramène l'audio à ce format avant la transcription.
- Le compteur lit le champ `usage` du serveur (`stream_options: {include_usage: true}`) ; sans `usage`, une estimation est utilisée.

## Limites

- La transcription démarre après l'arrêt de l'enregistrement : pas de transcription mot-à-mot en temps réel.
- La transcription tourne sur le CPU en `int8` ; les modèles `small` restent rapides, `medium` et `large-v3` sont nettement plus lents. `large-v3-turbo` est presque aussi précis que `large-v3` mais bien plus rapide. Parakeet tourne sur le CPU avec sherpa-onnx (version int8, ~670 Mo), traite 25 langues (dont le français) et demande le paquet `sherpa-onnx` (installé par `requirements.txt`).
- Les PDF demandent `pypdf` ou `PyPDF2`, les DOCX demandent `python-docx` : sans ces modules, ces formats sont refusés (les fichiers texte passent toujours).
- Documents limités à 3 par message, 20 Mo et 60 000 caractères chacun ; audio limité à 30 Mo par enregistrement.
- Le dernier chat est sauvegardé dans `tchat_comfy/last_chat.json`, dans le dossier `user` de ComfyUI, et rechargé à l'ouverture du panneau, même après un redémarrage de ComfyUI ; le bouton ＋ l'efface. Si les images jointes rendent la sauvegarde trop lourde, le chat est enregistré sans elles (le texte et les documents sont gardés).
- Le compteur dépend de l'`usage` renvoyé par le serveur ; sinon il s'agit d'une estimation (~3,8 caractères par token).
- Le déchargement n'est possible que si le serveur l'expose : un `llama-server` lancé avec un modèle unique (`-m`, sans mode routeur) ne propose pas `/models/unload` ; le panneau le signale et indique comment le relancer.
- La recherche web passe par Bing (repli DuckDuckGo), sans clé d'API : les résultats varient selon la disponibilité des moteurs.
- Fantastic Loader en entrée : les médias viennent du Fantastic H3 Media Loader lu dans le graphe au moment de l'envoi (le recadrage, le miroir, la rotation et la taille faits dans le loader ne sont pas appliqués à la copie du chat ; le découpage et actif/inactif si). Les runs du builder lancés avant que le panneau ait chargé sa configuration ne sont pas capturés. Sans modèle audio/vidéo, le modèle reçoit jusqu'à 3 images fixes par vidéo et la transcription de l'audio (Parakeet par défaut). Avec Gemma 4 réglé, il reçoit les images fixes plus le WAV brut de l'audio.
- Répartition audio/vidéo : Gemma 4 E4B est un petit modèle 4B ; sers-t'en pour décrire ou transcrire les médias, et garde le 27B Ternary-Bonsai pour rédiger les longs prompts. L'audio est limité à 120 s par élément.
- La détection de silence dépend du micro et du bruit ambiant : elle se règle au cas par cas avec le seuil.
- Le détourage recharge BiRefNet à chaque image (~15 s par image) : c'est le prix pour ne pas garder sa VRAM entre deux images.

## Dépannage

| Symptôme | Piste |
|---|---|
| Aucun modèle dans la liste | clique `Start Server` pour démarrer le serveur, ou vérifie l'adresse et le port (9931 par défaut) |
| « Serveur injoignable » | vérifie le port dans ⚙ : le routeur llama.cpp écoute sur 9931 |
| Le bouton reste sur `Start Server` | le serveur ne répond pas encore : attends quelques secondes, ou ouvre la fenêtre `Serveur LLM` pour lire l'erreur |
| Une nouvelle case à cocher ne reste pas cochée | redémarre ComfyUI : le serveur n'a pas encore rechargé les nouveaux réglages |
| « Le modèle audio/vidéo a refusé le son » | choisis Gemma 4 comme **Modèle audio/vidéo** dans ⚙, clique sur `↻`, puis redémarre le serveur ; ou décoche **Utiliser Fantastic** pour que l'audio passe par la transcription en texte |
| Le silence n'est jamais détecté | baisse le seuil, et vérifie que la barre du vumètre monte quand tu parles |
| L'enregistrement coupe pendant la phrase | monte le seuil de silence |
| Le premier enregistrement est long | le modèle Parakeet (~670 Mo) se télécharge et se charge à la première utilisation |
| PDF ou DOCX refusé | installe `pypdf` et `python-docx` |
| « Sans fond » ne change rien | vérifie que `ComfyUI/models/background_removal/birefnet.safetensors` existe : sans ce fichier, la case n'a aucun effet |
| Pic de VRAM pendant le détourage | baisse **Réduire** (0,5 MP) : la résolution d'inférence suit la taille de l'image |
| Déchargement impossible (llama.cpp) | le serveur tourne avec un seul modèle : relance-le sans `-m`, avec `--models-dir` ou `--models-preset` |
| La réponse est coupée en plein milieu | augmente **Tokens maximum par réponse** dans ⚙ |
| Recherche web sans résultat | réessaie plus tard : les moteurs interrogés sont publics et sans clé |
| `Start Server` ne démarre rien | renseigne le chemin du `.bat` dans ⚙ : il doit finir par `.bat`, `.cmd` ou `.exe` |
| Le libellé « Choisissez votre profil » ou le bouton vert n'apparaît pas | recharge la page avec `Ctrl+F5` ; après une mise à jour du dépôt, redémarre aussi ComfyUI |

## Licence

Ce projet est publié sous licence GNU General Public License v3.0 (voir `LICENSE`).
Les outils et modèles tiers gardent leur propre licence : voir `THIRD-PARTY-NOTICES.md`, dont l'attribution CC-BY-4.0 pour NVIDIA Parakeet TDT 0.6B v3.
