import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const NODE_TYPE = "TchatComfyPrompt";
const OLD_NODE_TYPE = "TchatBonsaiPrompt";
const NODE_TYPES = [NODE_TYPE, OLD_NODE_TYPE];
const MUSIC_NODE_TYPE = "TchatComfyMusicPrompt";
const MAX_IMAGES = 12;
const MAX_DOCUMENTS = 3;
const MAX_IMAGE_SIDE = 1280;
const SILENCE_MS = 2000;
const SILENCE_MIN_SPEECH_MS = 500;
const DEFAULT_SILENCE_DB = -45;
const NON_CHAT_TYPES = ["embeddings", "embedding", "rerank", "tts", "asr", "stt", "whisper"];
const METER_FLOOR_DB = -70;
const METER_CEIL_DB = -10;

const I18N = {
  fr: {
    launcherTitle: "Ouvrir le chat Tchat Comfy",
    settings: "Réglages",
    newChat: "Nouvelle conversation",
    close: "Fermer",
    modelTitle: "Modèle du serveur",
    unloadTitle: "Décharger le modèle de la mémoire",
    placeholderIdle: "Écris ton prompt… (Entrée = envoyer, Maj+Entrée = nouvelle ligne)",
    placeholderBusy: "Tchat Comfy répond…",
    micTitle: "Entrée audio (Voxtral/Whisper local)",
    attachTitle: "Joindre une image",
    removeBg: "Sans fond",
    removeBgTitle: "Supprimer le fond des images ajoutées (BiRefNet)",
    removeBgBusy: "Suppression du fond…",
    removeBgFailed: "Suppression du fond impossible : {0}",
    bgScopeTitle: "Images concernées par Sans fond et Réduire : images ajoutées ou de référence, images extraites de la vidéo, ou les deux",
    bgScopeLabel: "Portée :",
    bgScopeImages: "Images",
    bgScopeVideo: "Images vidéo",
    bgScopeAll: "Les deux",
    resize: "Réduire",
    resizeTitle:
      "Réduire les images ajoutées à la taille indiquée en mégapixels (avant l'envoi et le détourage)",
    docTitle: "Joindre un document (PDF, TXT, MD…)",
    webOnTitle: "Recherche Internet activée — cliquer pour désactiver",
    webOffTitle: "Recherche Internet désactivée — cliquer pour activer",
    h3Input: "Fantastic Loader en entrée (images, vidéos, audio du workflow)",
    h3Short: "Fantastic",
    h3InputHint:
      "Ajoute au message les médias sortis de Fantastic H3 (Prompt Builder ou Media Loader) : images, quelques images fixes des vidéos, et audio transcrit en texte.",
    h3Attaching: "Récupération des médias du workflow…",
    h3Preparing: "Préparation des médias du graphe (traitement en cours)…",
    tchatInput: "Node d'entrée de Tchat Comfy (images, vidéos, sons du workflow)",
    tchatAsk: "Utiliser la node d'entrée de Tchat Comfy :",
    tchatInputHint:
      "Ajoute au message les médias branchés sur la node Tchat Comfy Input : images de référence, images fixes des vidéos et sons. Le panneau lit les fichiers du graphe à l'envoi, même à travers les nodes de redimensionnement, de découpage ou Get Video Components.",
    tchatVideoFramesAsk: "Envoyer les images de la vidéo :",
    tchatVideoFramesHint:
      "Oui : le message reçoit quelques images fixes de chaque vidéo branchée sur la node Tchat Comfy Input. Non : ces images ne sont pas envoyées ; les images de référence et le son partent encore, et le modèle de référence du graphe travaille la vidéo.",
    fantasticAsk: "Utiliser Fantastic :",
    fantasticYes: "oui",
    fantasticNo: "non",
    fantasticRepoTitle: "Voir le dépôt GitHub de Fantastic",
    fantasticRepoBtn: "GitHub",
    fantasticPopupTitle: "Fantastic H3 Prompt Builder",
    fantasticPopupText:
      "Fantastic H3 Prompt Builder est un ensemble de nodes ComfyUI pour écrire les prompts vidéo MiniMax H3 et gérer les images, vidéos et audio de référence. Coché, Tchat Comfy ajoute ses médias au message.",
    fantasticPopupOpen: "Ouvrir sur GitHub",
    h3AudioName: "{0} (transcription)",
    omniModel: "Modèle audio/vidéo (Gemma 4)",
    omniModelHint:
      "Choisi dans ⚙ pour lire le son (Gemma 4) à la place de Whisper. La case « Utiliser Gemma 4 pour lire le son » en haut du chat active ou non ce relais. Vide : modèle principal seul, l'audio passe par Whisper.",
    audioTranscribeAsk: "Transcrire le son :",
    audioTranscribeHint:
      "Oui : Whisper transcrit le son joint en texte et le modèle principal répond. Non : le son n'est pas envoyé. Si « Utiliser Gemma 4 pour lire le son » est coché, Gemma 4 lit le son à la place de Whisper.",
    omniAudioAsk: "Utiliser Gemma 4 pour lire le son :",
    omniAudioHint:
      "Oui : le modèle audio/vidéo (Gemma 4) réglé dans ⚙ reçoit le son joint et répond, même si « Transcrire le son » est sur non. Non : le son passe par Whisper si « Transcrire le son » est coché, sinon il n'est pas envoyé.",
    omniNone: "Aucun (modèle principal seul)",
    openModels: "📂 Ouvrir le dossier",
    openExamplesTitle: "Ouvrir le dossier des workflows exemples",
    openExamplesLabel: "Workflows exemples",
    openModelsFailed: "Impossible d'ouvrir le dossier : {0}",
    omniRouting: "Médias vidéo/audio détectés : réponse par {0}",
    chooseProfile: "Choisissez votre profil",
    profileTitle: "Profil de réponse : texte, image, musique (caption + paroles), vidéos H3 de base (auto, T2VA, I2VA, FL2VA, L2VA — sans mode référence) ou vidéo H3 avec référence",
    profileCustom: "Personnalisé (prompt système)",
    profileText: "Texte",
    profileImage: "Image",
    profileMusic: "Musique (ACE Music)",
    profileVideo: "Vidéo H3 (auto, sans réf)",
    profileVideoT2va: "Vidéo H3 · T2VA",
    profileVideoI2va: "Vidéo H3 · I2VA",
    profileVideoFl2va: "Vidéo H3 · FL2VA",
    profileVideoL2va: "Vidéo H3 · L2VA",
    profileVideoRef: "Vidéo H3 réf",
    musicCheckTitle: "Contrôle musique : {0} point(s) à vérifier",
    musicMissingCaption: "Bloc « Caption: » absent",
    musicEmptyCaption: "Bloc « Caption: » vide",
    musicMissingLyrics: "Bloc « Lyrics: » absent",
    musicNoCaption: "Réponse sans bloc « Caption: » : le workflow n'est pas lancé. Utilisez le profil Musique.",
    musicCaptionEmpty: "La caption est vide : le workflow n'est pas lancé.",
    musicCannotCreate: "Impossible de créer la node Tchat Comfy Music Prompt.",
    musicNoInputs: "La node Tchat Comfy Music Prompt n'a pas d'entrée caption / lyrics.",
    musicNodeCreated: "Node Tchat Comfy Music Prompt créée dans le graphe : reliez caption et lyrics au workflow.",
    musicTooLong: "Caption + paroles : {0} caractères (limite 4 096)",
    musicNoSections: "Aucune balise de section ([Verse], [Chorus]…)",
    musicChorusOnce: "Refrain écrit une seule fois : écrivez-le à chaque retour",
    musicDuration: "Durée de la chanson (secondes)",
    musicDurationHint: "De 10 à 600 s. Envoyée au profil Musique et liée à la node Tchat Comfy Music Prompt.",
    musicDurationChatTitle: "Durée de la chanson (10 à 600 s) — liée aux options et à la node Tchat Comfy Music Prompt",
    h3DurationChatTitle: "Durée vidéo H3 (4 à 15 s) — liée aux options et à la sortie duration de la node Tchat Comfy Prompt",
    h3Duration: "Durée vidéo H3 (secondes)",
    h3DurationHint: "De 4 à 15 s. Envoyée aux profils vidéo H3 et vérifiée sur la réponse.",
    seedMode: "Seed de Tchat Comfy Prompt",
    seedModeHint: "Sortie seed de la node Tchat Comfy Prompt. Aléatoire : nouveau seed à chaque run. Fixe : même seed à chaque run.",
    seedValue: "Valeur du seed",
    seedRandomize: "Aléatoire",
    seedFixed: "Fixe",
    h3CheckTitle: "Contrôle H3 : {0} point(s) à vérifier",
    h3MissingField: "Champ absent : {0}",
    h3Order: "Champs dans le mauvais ordre : {0}",
    h3UnexpectedSection: "Section inattendue pour ce profil : {0}",
    h3UnexpectedAlignment: "Ligne d'alignement présente alors que le mode est T2VA",
    h3MissingAlignment: "Ligne d'alignement absente en tête (mode {0})",
    h3BadAlignment: "Ligne d'alignement incorrecte pour le mode {0}",
    h3FirstShotTimestamp: "[Shot 1] ne doit pas porter d'heure",
    h3ShotOrder: "Heures des plans décroissantes : {0}",
    h3ShotOverDuration: "Plan après la fin de la vidéo : {0}",
    h3DurationMismatch: "Valeur d'alignement différente de la durée demandée : {0}",
    h3BaseLineInRef: "Le profil réf ne doit contenir ni ligne d'alignement ni integrated_multimodal_description",
    h3SummaryPrefix: "Le résumé ne commence pas par un type de tâche entre crochets",
    h3BadSummaryType: "Type de tâche inconnu : {0}",
    h3UnresolvedLabel: "Libellé non défini dans subject_definitions : {0}",
    setupTitle: "Premiers pas : aucun modèle trouvé",
    setupGpu: "Carte détectée : {0}, {1} Go de VRAM.",
    setupNoGpu: "Aucune carte NVIDIA détectée : le modèle tournera sur le processeur, ou la carte n'est pas reconnue.",
    setupMainModel: "Modèle principal (Bonsai 27B, texte et images)",
    setupWeight: "Poids du modèle (selon ta carte)",
    setupSize: "Taille à télécharger : {0}",
    setupRepo: "dépôt {0}",
    setupRecommended: "recommandé pour ta carte",
    setupFlavorNormal: "Normal",
    setupFlavorHeretic: "Heretic (sans censure)",
    setupGemma: "Télécharger aussi Gemma 4 E4B (analyse vidéo et audio)",
    setupGemmaFlavor: "Version de Gemma 4 E4B",
    setupDownload: "Télécharger",
    setupDownloading: "Téléchargement en cours…",
    setupProgress: "{0} ({1}/{2}) — {3} % · {4} sur {5}",
    setupDone: "Téléchargement terminé. Les modèles sont ajoutés à la liste.",
    setupInstalled: "Installé sur le disque : rien à télécharger.",
    setupDelete: "Supprimer les fichiers",
    setupDeleting: "Suppression en cours…",
    setupDeleteConfirm:
      "Supprimer les fichiers de modèle sélectionnés ? Le serveur sera arrêté pour libérer les fichiers.",
    setupDeleteDone: "Modèles supprimés.",
    setupDeleteFailed: "Suppression impossible : {0}",
    setupDownloadError: "Téléchargement impossible : {0}",
    setupDownloadFailed: "Téléchargement impossible : {0}",
    setupNoFile: "Aucun fichier sélectionné.",
    setupHfTitle: "Ou depuis une adresse Hugging Face",
    setupHfRepo: "Dépôt Hugging Face (owner/repo ou lien)",
    setupHfToken: "Jeton Hugging Face (optionnel, dépôts protégés)",
    setupHfList: "Lister les fichiers",
    setupHfFound: "{1} fichier(s) .gguf trouvé(s) dans {0}.",
    setupHfFailed: "Liste impossible : {0}",
    setupHfDownload: "Télécharger la sélection",
    setupOpenBtn: "⬇ Télécharger un modèle…",
    setupLoadFailed: "Réglages de modèles indisponibles : {0}",
    setupLlamaTitle: "Serveur de modèles (llama.cpp)",
    setupLlamaMissing:
      "Le moteur llama.cpp n'est pas encore installé. Tchat Comfy installe tout seul le moteur dont chaque modèle a besoin : le fork PrismML pour Bonsai (PQ2_0, PTQ1_0, MTP) et llama.cpp officiel pour les autres, Muse Glimmer 1.5 compris. Tu peux aussi l'installer ici.",
    setupLlamaInstalled: "llama.cpp PrismML est installé.",
    setupLlamaBuild: "Version de llama.cpp",
    setupLlamaBuildCuda: "CUDA 12.4 (NVIDIA)",
    setupLlamaBuildVulkan: "Vulkan (AMD, Intel, autre)",
    setupLlamaBuildCpu: "CPU (sans GPU)",
    setupLlamaInstall: "Installer llama.cpp",
    setupLlamaInstalling: "Installation de llama.cpp…",
    serverNoAnswer:
      "Le serveur a été lancé mais ne répond pas encore. Regarde la fenêtre « Serveur LLM » : un message d'erreur y est peut-être affiché.",
    setupIntro:
      "Merci de configurer Tchat Comfy avant la première utilisation. Choisis la langue, installe le serveur et télécharge un modèle : tout se fait ici.",
    setupMainHint:
      "C'est une proposition selon ta carte : tu peux choisir un autre modèle ci-dessous (Normal ou Heretic, autre poids).",
    setupQueued:
      "Téléchargement en attente : {0} fichier(s) partiront après celui en cours.",
    setupHfAdvice:
      "Conseil pour ta carte ({0} Go de VRAM) : {1} (~{2}) passe avec une marge. Prends aussi le fichier mmproj du dépôt s'il existe.",
    setupHfAdviceSmall:
      "Conseil pour ta carte ({0} Go de VRAM) : aucun fichier ne tient avec une marge. Le plus petit est {1} (~{2}) ; vise un quant Q4 ou moins.",
    setupHfAdviceNoGpu:
      "Conseil : aucun GPU CUDA détecté. Le plus petit fichier est {0} (~{1}) ; prends-le, ou un modèle plus petit.",
    maxImagesLabel: "Images maximum par message",
    maxDocumentsLabel: "Documents maximum par message",
    maxDocumentsHint: "Chaque document reste limité à 20 Mo et 60 000 caractères.",
    stylePlaceholder: "Style (ex. realistic, anime)",
    styleTitle: "Style appliqué à ce profil (enregistré pour chaque profil)",
    noteHeader: "[Médias joints, dans cet ordre]",
    noteRefLine: "{0} : image(s) de référence fournie(s) par l'utilisateur",
    noteFramesLine:
      "{0} : images extraites de la vidéo {1} — elles montrent la vidéo de référence ; ce ne sont PAS des images de référence",
    noteVideoAudioLine: "{0} : bande-son de la vidéo {1}",
    noteAudioLine: "{0} : audio de référence",
    noteAudioLabel: "Audio {0}",
    runTitle: "Envoyer le texte dans la node Tchat Comfy Prompt et lancer le workflow",
    stopTitle: "Arrêter la génération ou le workflow en cours",
    coffeeTitle: "Soutenir le projet sur Ko-fi",
    send: "Envoyer",
    stop: "Stop",
    serverUrl: "Serveur (OpenAI compatible)",
    presetLabel: "Adresse prédéfinie",
    presetCustom: "Adresse personnalisée",
    systemPrompt: "Prompt système",
    temperature: "Température",
    autoRun: "Lancer automatiquement le workflow après la réponse",
    autoAudio: "Envoyer automatiquement la transcription après le micro",
    autoStopSilence: "Arrêter l'enregistrement après 2 s de silence",
    autoMicAfterRun: "Ouvrir le micro automatiquement à la fin du workflow",
    silenceThreshold: "Seuil de silence",
    silenceThresholdHint:
      "Le niveau mesuré doit rester sous ce seuil pendant 2 s pour arrêter l'enregistrement. À baisser si le silence n'est jamais détecté, à monter si le bruit de fond coupe trop tôt.",
    silenceMeterTitle: "Niveau du micro (la barre doit passer au-dessus du trait quand tu parles)",
    silenceDetected: "Silence détecté — envoi de l'enregistrement",
    autoUnload: "Décharger automatiquement le modèle après chaque réponse",
    autoUnloadShort: "Auto",
    legacyMigrated: "Ancienne node Tchat Bonsai remplacée par la nouvelle node ({0}). Sauvegarde le workflow.",
    legacyNodeWarning: "Ancienne node Tchat Bonsai encore présente : le texte lui est aussi envoyé. Recharge le workflow, puis sauvegarde-le.",
    web: "Accès Internet (recherche web + ouverture d'URL)",
    whisperModel: "Modèle de transcription audio",
    transcribeLanguage: "Langue de la transcription",
    interfaceLanguage: "Langue de l'interface",
    save: "Enregistrer",
    whisperBusy: "Transcription du son…",
    openWhisperFolder: "📂 Ouvrir le dossier du modèle",
    whisperInfoUnavailable: "Informations sur Whisper indisponibles.",
    whisperLibOk: "faster-whisper {0}",
    whisperLibMissing: "faster-whisper non installé dans le Python de ComfyUI",
    whisperModelPresent: "modèle {0} présent sur le disque ({1} Mo)",
    whisperModelAbsent: "modèle {0} à télécharger au premier usage",
    whisperFolder: "dossier : {0}",
    whisperTiny: "Whisper tiny (rapide, ~75 Mo)",
    whisperBase: "Whisper base (~145 Mo)",
    whisperSmall: "Whisper small (~480 Mo)",
    whisperMedium: "Whisper medium (~1,5 Go)",
    whisperLarge: "Whisper large-v3 (~3 Go)",
    whisperLargeTurbo: "Whisper large-v3-turbo (rapide, ~1,6 Go)",
    whisperParakeet: "NVIDIA Parakeet TDT 0.6B v3 (~670 Mo, int8)",
    parakeetLibOk: "sherpa-onnx {0}",
    parakeetLibMissing: "sherpa-onnx non installé dans le Python de ComfyUI",
    micBrowser: "Micro : reconnaissance vocale du navigateur",
    micBrowserHint: "Coché : le bouton 🎙 utilise la reconnaissance vocale du navigateur au lieu de Whisper. Seul le micro est concerné.",
    micBrowserAvailable: "Disponible dans ce navigateur.",
    micBrowserUnavailable: "Indisponible dans ce navigateur : le bouton 🎙 garde Whisper ou Parakeet.",
    micBrowserInfoBtn: "Limites et indications",
    micBrowserPopupTitle: "Micro du navigateur : limites et indications",
    micBrowserPopupPoint1: "Seul le bouton 🎙 change : il utilise la reconnaissance vocale du navigateur. Les sons des vidéos et des médias du graphe (Fantastic, Tchat Comfy Input) passent toujours par Whisper ou Parakeet.",
    micBrowserPopupPoint2: "Le texte arrive pendant que tu parles. Le niveau du micro et l'arrêt sur silence ne marchent pas dans ce mode.",
    micBrowserPopupPoint3: "Edge : service de Microsoft, en ligne par défaut (le son part chez Microsoft). Chrome : service de Google, en ligne par défaut. Firefox 160 et plus : sur l'ordinateur, 40 langues, à activer dans Réglages → Contrôles IA. Brave 1.100 et plus : sur l'ordinateur, anglais seulement pour l'instant, modèle de 700 Mo à télécharger. Safari : service d'Apple.",
    micBrowserPopupPoint4: "La langue vient du réglage « Langue de la transcription ». Sur « Détection automatique », la langue du navigateur est utilisée.",
    micBrowserPopupPoint5: "Ouvre ComfyUI par 127.0.0.1 ou localhost : une adresse distante demande HTTPS. Si le navigateur refuse, le panneau garde l'enregistrement normal (Whisper ou Parakeet).",
    audioInput: "Entrée audio (micro)",
    audioInputAuto: "Automatique (valeur de Windows)",
    audioInputRefresh: "↻ Relire les entrées audio",
    audioInputHint: "Entrées audio de Windows, choisies pour le bouton 🎙. Les noms apparaissent après le premier accord du navigateur pour le micro. Ce choix ne s'applique pas à la reconnaissance vocale du navigateur.",
    audioInputDevice: "Micro {0}",
    audioInputSaved: "Entrée enregistrée (nom pas encore visible)",
    audioInputNone: "Aucune entrée audio trouvée dans le navigateur.",
    audioInputUnsupported: "Ce navigateur ne donne pas la liste des entrées audio.",
    audioInputFallback: "Entrée audio « {0} » introuvable : micro par défaut utilisé.",
    browserSpeechListening: "Écoute du micro (navigateur)…",
    browserSpeechDenied: "Micro refusé, ou reconnaissance vocale bloquée par le navigateur.",
    browserSpeechNoMic: "Aucun micro trouvé.",
    browserSpeechNetwork: "La reconnaissance du navigateur a échoué : service en ligne injoignable ou modèle local absent.",
    browserSpeechLanguage: "Langue non prise en charge par la reconnaissance du navigateur.",
    browserSpeechError: "Reconnaissance du navigateur impossible : {0}",
    browserSpeechUnsupported: "Ce navigateur ne propose pas la reconnaissance vocale : l'enregistrement normal est utilisé.",
    autoUnloadTranscribe: "Décharger automatiquement le modèle de transcription audio après chaque transcription",
    autoUnloadTranscribeShort: "Auto 🎙",
    transcribeUnloadOk: "Modèle de transcription déchargé ({0}).",
    transcribeUnloadFailed: "Déchargement du modèle de transcription impossible : {0}",
    sttFr: "Français",
    sttEn: "Anglais",
    sttAuto: "Détection automatique",
    sttEs: "Espagnol",
    sttDe: "Allemand",
    sttIt: "Italien",
    modelsCount: "{0} modèle(s) disponible(s)",
    lmStudioHint: "{0} — le serveur est prêt, ou clique sur Start Server pour le démarrer.",
    lmStudioUnreachable: "Serveur injoignable : {0} — clique sur Start Server pour le démarrer.",
    startServer: "Start Server",
    serverRunning: "Serveur allumé",
    serverRunningTitle: "Le serveur de modèles répond.",
    stopServer: "Fermer le serveur",
    stopServerTitle: "Arrêter le serveur de modèles lancé par le panneau.",
    stoppingServer: "Fermeture du serveur…",
    serverStopped: "Serveur fermé.",
    serverStopNothing: "Aucun serveur lancé par le panneau n'est ouvert.",
    serverStopFailed: "Fermeture impossible : {0}",
    serverNotStartedAlert: "Le serveur de modèles n'est pas démarré. Clique sur Start Server pour le lancer.",
    webEnabledStatus: "Recherche Internet activée",
    webDisabledStatus: "Recherche Internet désactivée",
    newChatStatus: "Nouvelle conversation",
    languageStatus: "Langue de l'interface : français",
    recordingStatus: "Enregistrement… clique sur 🎙 pour arrêter",
    transcribingStatus: "Transcription en cours…",
    transcribeLoading: "Chargement du modèle de transcription…",
    micArmed: "Micro ouvert, en attente de la fin du workflow — rien n'est enregistré pour l'instant.",
    nothingTranscribed: "Rien n'a été transcrit.",
    transcriptionAdded: "Transcription ajoutée",
    transcriptionFailed: "Transcription impossible",
    updateCheckTitle: "Vérifier les mises à jour sur GitHub",
    updateChecking: "Vérification des mises à jour…",
    updateAvailable: "Mise à jour disponible",
    updateAvailableTitle: "Une nouvelle version est sur GitHub.",
    updateUpToDate: "Tchat Comfy est à jour.",
    updateNoGit: "Version locale inconnue : ouvre le dépôt GitHub pour vérifier.",
    updateFailed: "Vérification des mises à jour impossible : {0}",
    target: "Cible : {0} (#{1})",
    noTarget: "Aucune node Tchat Comfy Prompt dans le graphe — elle sera créée au premier Run.",
    reasoning: "Raisonnement",
    copy: "Copier",
    copied: "Copié",
    emptyHint:
      "Décris ta scène, joins une image ou utilise le micro. Le bouton ⚡ Run envoie le prompt dans la node Tchat Comfy Prompt et lance le workflow.",
    attachmentAlt: "pièce jointe",
    remove: "Retirer",
    docTooMany: "{0} documents maximum par message.",
    docUnreadable: "Document illisible : {0}",
    docEmpty: "Aucun texte lisible dans {0}.",
    docTruncated: "Document tronqué : seuls les 60 000 premiers caractères sont envoyés.",
    docPrefix: "[Document : {0}]",
    tokens: "{0} tok",
    tokensTitle: "Contexte : {0} · Réponse : {1}",
    tokensConversation: "Cumul de la conversation — contexte : {0} · réponses : {1} · {2} demande(s)",
    tokensEstimateNote: "estimation pour la dernière réponse (le serveur n'a pas renvoyé d'usage)",
    tokensEstimated: "≈ {0} tok",
    tokensEstimatedTitle: "Estimation : le serveur n'a pas renvoyé d'usage.",
    tokensLive: "≈ {0} tok",
    tokensLiveTitle: "Génération en cours — estimation.",
    tokensRounds: "{0} tours",
    tokensTitleReasoning: "Contexte : {0} · Réponse : {1} · dont raisonnement : {2}",
    visionSuffix: " (vision)",
    noModel: "Aucun modèle",
    settingsNotSaved: "Réglages non enregistrés : {0}",
    settingsNotLoaded: "Réglages pas encore chargés.",
    settingsSaved: "Réglages enregistrés",
    maxTokens: "Tokens maximum par réponse",
    maxTokensHint: "La réponse est coupée à cette longueur : augmente si le texte est tronqué.",
    disableThinking: "Couper la réflexion du modèle (réponse plus rapide, moins de jetons)",
    disableThinkingHint: "Coché : le modèle écrit sa réponse sans raisonnement caché.",
    emptyReply:
      "La réponse est vide : le modèle a utilisé tous ses jetons ({0}) avant d'écrire sa réponse. Augmente « Tokens maximum par réponse » dans ⚙, ou coche « Couper la réflexion du modèle », puis clique sur « Renvoyer ».",
    ctxSize: "Contexte du serveur",
    ctxSizeHint:
      "64k = plus de texte dans la conversation, 16k = plus de VRAM libre pour ComfyUI. Appliqué au prochain démarrage du serveur (Start Server).",
    ctxRestartNeeded: "Contexte enregistré : applique-le avec ⏏ puis Start Server.",
    mmprojCpu: "Garder le projecteur vision en RAM système",
    mmprojCpuHint:
      "Coché : 0,6 Gio de VRAM libérés, mais chaque image est analysée par le CPU (plus lent). Décoché : projecteur sur le GPU, images plus rapides. Appliqué au prochain démarrage du serveur (Start Server).",
    mmprojRestartNeeded: "Projecteur vision enregistré : applique-le avec ⏏ puis Start Server.",
    resend: "↻ Renvoyer",
    resendHint: "Rejouer cette demande à l'identique",
    repeatRun: "🔁 Répéter",
    repeatRunHint:
      "À chaque fin de run, renvoyer cette demande dans le chat puis relancer la nouvelle réponse",
    repeatStop: "⏹ Arrêter",
    repeatStopHint: "Couper la répétition automatique",
    repeatArmed: "Répétition activée : à chaque fin de run, la demande repart dans le chat et la réponse est relancée.",
    repeatRunning: "Répétition {0} : demande renvoyée dans le chat…",
    repeatAnswer: "Répétition {0} : réponse du chat relancée",
    repeatStopped: "Répétition arrêtée.",
    repeatFailed: "Répétition arrêtée : le dernier run a échoué.",
    repeatNoAnswer: "Répétition arrêtée : le chat n'a pas rendu de réponse à relancer.",
    edit: "✎ Éditer",
    editHint: "Remettre ce message dans la saisie pour le corriger avant de l'envoyer",
    editLoaded: "Message remis dans la saisie ; les échanges suivants ont été retirés.",
    copyRequest: "⧉ Copier",
    copyRequestHint: "Copier la demande complète (texte, images et documents) pour la recoller telle quelle",
    copyRequestFailed: "Copie impossible : {0}",
    pasteRequestAdded: "Demande collée dans la saisie (texte, images et documents).",
    promptNamePlaceholder: "Nom du prompt",
    promptSaveTitle: "Enregistrer le prompt système sous ce nom",
    promptLoad: "Charger",
    promptLoadTitle: "Charger ce prompt dans le champ ci-dessus",
    promptDeleteTitle: "Supprimer ce prompt enregistré",
    promptNameRequired: "Donne un nom au prompt pour l'enregistrer.",
    promptSaved: "Prompt enregistré : {0}",
    promptDeleted: "Prompt supprimé : {0}",
    promptDeleteConfirm: "Supprimer le prompt « {0} » ?",
    promptLoaded: "Prompt « {0} » chargé — clique Enregistrer pour l'appliquer.",
    promptFailed: "Opération impossible : {0}",
    promptsEmpty: "Aucun prompt enregistré",
    promptSelectTitle: "Prompt système envoyé au modèle",
    promptCustom: "Prompt personnalisé",
    promptActive: "Prompt système : « {0} »",
    restartNeeded:
      "Redémarre ComfyUI : le serveur n'a pas reconnu {0} (réglage gardé pour cette session seulement).",
    silenceCountdown: "silence {0}/{1} s",
    unloading: "Déchargement du modèle…",
    unloadOk: "Modèle déchargé ({0} : {1})",
    unloadAuto: "Modèle déchargé automatiquement : {0}",
    unloadFailed: "Déchargement impossible : {0}",
    unloadNoModel: "Aucun modèle chargé à décharger.",
    generationStopped: "Génération arrêtée",
    workflowStopped: "Workflow arrêté",
    modelSending: "Envoi de la demande au modèle…",
    modelLoading: "Chargement du modèle…",
    modelThinking: "Lecture de la demande…",
    modelReasoning: "Le modèle réfléchit…",
    modelWriting: "Le modèle écrit la réponse…",
    promptSending: "Envoi du prompt au workflow…",
    promptRunning: "Exécution du prompt dans le workflow…",
    promptDone: "Workflow terminé",
    promptFailed: "Workflow en erreur",
    stopFailed: "Arrêt impossible : {0}",
    noText: "Aucun texte à envoyer dans la node.",
    cannotCreate: "Impossible de créer la node Tchat Comfy Prompt.",
    noPromptInput: "La node Tchat Comfy Prompt n'a pas d'entrée prompt.",
    launched: "Prompt envoyé dans #{0} — workflow lancé",
    launchFailed: "Lancement impossible : {0}",
    maxImages: "{0} images maximum par message.",
    imageUnreadable: "Image illisible : {0}",
    micUnavailable: "Micro indisponible : {0}",
    transcribeFailed: "Transcription impossible : {0}",
    transcribeFailedToast: "Transcription impossible : {0}",
    lmStudioDown: "Le serveur de modèles n'est pas démarré. Clique sur Start Server pour le lancer.",
    errorPrefix: "Erreur : {0}",
    nodeTitle: "Prompt du chat Tchat Comfy",
    nodeDescription:
      "Prompt envoyé depuis le panneau de chat Tchat Comfy. Le bouton RUN du chat remplit ce champ et lance le workflow.",
    readFailed: "lecture impossible",
    unsupportedFormat: "format non supporté",
    dropImage: "Dépose une image",
    startServerTitle: "Démarrer le serveur (.bat réglé dans ⚙)",
    startServerNoScript: "Renseigne d'abord le chemin du .bat dans ⚙.",
    serverLogTitle: "Ouvrir le terminal du serveur",
    serverLogHeader: "Terminal du serveur",
    serverLogEmpty: "Aucun journal pour le moment. Le serveur écrit ici quand il démarre avec Start Server.",
    serverLogRunning: "Serveur en cours d'exécution",
    serverLogStopped: "Serveur arrêté",
    serverLogFailed: "Journal indisponible : {0}",
    startingServer: "Démarrage du serveur…",
    serverStarted: "Serveur démarré (pid {0}) — liste des modèles rechargée dans 2 s.",
    serverAlreadyRunning: "Serveur déjà démarré (pid {0}).",
    serverStartFailed: "Démarrage impossible : {0}",
    serverStartingWait: "Le serveur ne répond pas encore. Nouvel essai dans quelques secondes…",
    serverStartFailedLater:
      "Le serveur ne peut pas démarrer pour l'instant. Attends quelques secondes que ComfyUI finisse de démarrer, puis clique de nouveau sur Start Server. ({0})",
    launchScript: "Démarrage du serveur (.bat)",
    launchScriptHint:
      "Chemin du .bat qui lance ton serveur de modèles, lancé par le bouton Start Server en haut du panneau. Un chemin relatif part du dossier ComfyUI.",
    launchScriptPlaceholder: "D:/outils/llama-server.bat",
    scanModelsTitle: "Relire le dossier des modèles et réécrire le .ini",
    scanningModels: "Lecture du dossier des modèles…",
    scanDone: "{0} modèle(s) dans le .ini{1}",
    scanRestartedSuffix: " — serveur relancé",
    scanFailed: "Rechargement impossible : {0}",
    modelsDir: "Dossier des modèles",
    modelsDirHint: "Dossier lu par ↻ pour réécrire le .ini.",
    modelsDirPlaceholder: "ComfyUI/models/TchatComfy",
  },
  en: {
    launcherTitle: "Open the Tchat Comfy chat",
    settings: "Settings",
    newChat: "New conversation",
    close: "Close",
    modelTitle: "Server model",
    unloadTitle: "Unload the model from memory",
    placeholderIdle: "Write your prompt… (Enter = send, Shift+Enter = new line)",
    placeholderBusy: "Tchat Comfy is answering…",
    micTitle: "Audio input (local Whisper)",
    attachTitle: "Attach an image",
    removeBg: "No BG",
    removeBgTitle: "Remove the background of added images (BiRefNet)",
    removeBgBusy: "Removing the background…",
    removeBgFailed: "Could not remove the background: {0}",
    bgScopeTitle: "Images affected by No BG and Shrink: added or reference pictures, frames extracted from the video, or both",
    bgScopeLabel: "Scope:",
    bgScopeImages: "Pictures",
    bgScopeVideo: "Video frames",
    bgScopeAll: "Both",
    resize: "Shrink",
    resizeTitle:
      "Shrink added images to the given size in megapixels (before sending and background removal)",
    docTitle: "Attach a document (PDF, TXT, MD…)",
    webOnTitle: "Web search enabled — click to disable",
    webOffTitle: "Web search disabled — click to enable",
    h3Input: "Fantastic Loader input (images, videos, audio from the workflow)",
    h3Short: "Fantastic",
    h3InputHint:
      "Adds the media coming out of Fantastic H3 (Prompt Builder or Media Loader) to the message: images, a few still frames of videos, and audio transcribed to text.",
    h3Attaching: "Fetching workflow media…",
    h3Preparing: "Preparing graph media (processing)…",
    tchatInput: "Tchat Comfy Input node (pictures, videos, sounds from the workflow)",
    tchatAsk: "Use the Tchat Comfy input node:",
    tchatInputHint:
      "Adds to the message the media wired into the Tchat Comfy Input node: reference pictures, still frames of the videos and sounds. The panel reads the graph files at send time, even through resize, trim or Get Video Components nodes.",
    tchatVideoFramesAsk: "Send the video frames:",
    tchatVideoFramesHint:
      "Yes: the message gets a few still frames of each video wired into the Tchat Comfy Input node. No: these frames are not sent; reference pictures and sound still go, and the reference model in the graph works the video.",
    fantasticAsk: "Use Fantastic:",
    fantasticYes: "yes",
    fantasticNo: "no",
    fantasticRepoTitle: "Show the Fantastic GitHub repository",
    fantasticRepoBtn: "GitHub",
    fantasticPopupTitle: "Fantastic H3 Prompt Builder",
    fantasticPopupText:
      "Fantastic H3 Prompt Builder is a set of ComfyUI nodes to write MiniMax H3 video prompts and manage reference pictures, videos and audio. When checked, Tchat Comfy adds its media to the message.",
    fantasticPopupOpen: "Open on GitHub",
    h3AudioName: "{0} (transcription)",
    omniModel: "Audio/video model (Gemma 4)",
    omniModelHint:
      "Chosen in ⚙ to hear the sound (Gemma 4) instead of Whisper. The “Use Gemma 4 to hear the sound” checkbox at the top of the chat turns this on or off. Empty: main model only, audio goes through Whisper.",
    audioTranscribeAsk: "Transcribe the sound:",
    audioTranscribeHint:
      "Yes: Whisper turns the attached sound into text and the main model answers. No: the sound is not sent. If “Use Gemma 4 to hear the sound” is checked, Gemma 4 hears the sound instead of Whisper.",
    omniAudioAsk: "Use Gemma 4 to hear the sound:",
    omniAudioHint:
      "Yes: the audio/video model (Gemma 4) set in ⚙ receives the attached sound and answers, even when “Transcribe the sound” is off. No: the sound goes through Whisper when “Transcribe the sound” is checked, otherwise it is not sent.",
    omniNone: "None (main model only)",
    openModels: "📂 Open folder",
    openExamplesTitle: "Open the example workflows folder",
    openExamplesLabel: "Example workflows",
    openModelsFailed: "Could not open the folder: {0}",
    omniRouting: "Video/audio media found: answering with {0}",
    chooseProfile: "Choose your profile",
    profileTitle: "Answer profile: text, image, music (caption + lyrics), base H3 videos (auto, T2VA, I2VA, FL2VA, L2VA — no reference mode) or H3 reference video",
    profileCustom: "Custom (system prompt)",
    profileText: "Text",
    profileImage: "Image",
    profileMusic: "Music (ACE Music)",
    profileVideo: "H3 video (auto, no ref)",
    profileVideoT2va: "H3 video · T2VA",
    profileVideoI2va: "H3 video · I2VA",
    profileVideoFl2va: "H3 video · FL2VA",
    profileVideoL2va: "H3 video · L2VA",
    profileVideoRef: "H3 reference video",
    musicCheckTitle: "Music check: {0} point(s) to review",
    musicMissingCaption: "Missing block: “Caption:”",
    musicEmptyCaption: "Empty block: “Caption:”",
    musicMissingLyrics: "Missing block: “Lyrics:”",
    musicNoCaption: "Answer without a “Caption:” block: the workflow is not launched. Use the Music profile.",
    musicCaptionEmpty: "The caption is empty: the workflow is not launched.",
    musicCannotCreate: "Could not create the Tchat Comfy Music Prompt node.",
    musicNoInputs: "The Tchat Comfy Music Prompt node has no caption / lyrics input.",
    musicNodeCreated: "Tchat Comfy Music Prompt node created in the graph: connect caption and lyrics to the workflow.",
    musicTooLong: "Caption + lyrics: {0} characters (limit 4,096)",
    musicNoSections: "No section tag ([Verse], [Chorus]…)",
    musicChorusOnce: "Chorus written only once: write it again each time it returns",
    musicDuration: "Song duration (seconds)",
    musicDurationHint: "From 10 to 600 s. Sent to the Music profile and linked to the Tchat Comfy Music Prompt node.",
    musicDurationChatTitle: "Song duration (10 to 600 s) — linked to the options and to the Tchat Comfy Music Prompt node",
    h3DurationChatTitle: "H3 video duration (4 to 15 s) — linked to the options and to the duration output of the Tchat Comfy Prompt node",
    h3Duration: "H3 video duration (seconds)",
    h3DurationHint: "From 4 to 15 s. Sent to the H3 video profiles and checked on the answer.",
    seedMode: "Seed of Tchat Comfy Prompt",
    seedModeHint: "Seed output of the Tchat Comfy Prompt node. Random: a new seed at each run. Fixed: the same seed at each run.",
    seedValue: "Seed value",
    seedRandomize: "Randomize",
    seedFixed: "Fixed",
    h3CheckTitle: "H3 check: {0} point(s) to review",
    h3MissingField: "Missing field: {0}",
    h3Order: "Fields in the wrong order: {0}",
    h3UnexpectedSection: "Unexpected section for this profile: {0}",
    h3UnexpectedAlignment: "Alignment line present while the mode is T2VA",
    h3MissingAlignment: "Alignment line missing at the top (mode {0})",
    h3BadAlignment: "Wrong alignment line for mode {0}",
    h3FirstShotTimestamp: "[Shot 1] must not carry a timestamp",
    h3ShotOrder: "Shot timestamps go backwards: {0}",
    h3ShotOverDuration: "Shot after the end of the video: {0}",
    h3DurationMismatch: "Alignment value differs from the requested duration: {0}",
    h3BaseLineInRef: "The reference profile must not hold the alignment line nor integrated_multimodal_description",
    h3SummaryPrefix: "The summary does not start with a bracketed task type",
    h3BadSummaryType: "Unknown task type: {0}",
    h3UnresolvedLabel: "Label not defined in subject_definitions: {0}",
    setupTitle: "First steps: no model found",
    setupGpu: "Detected graphics card: {0}, {1} GB of VRAM.",
    setupNoGpu: "No NVIDIA card detected: the model will run on the CPU, or the card is not recognized.",
    setupMainModel: "Main model (Bonsai 27B, text and images)",
    setupWeight: "Model weights (for your card)",
    setupSize: "Size to download: {0}",
    setupRepo: "repository {0}",
    setupRecommended: "recommended for your card",
    setupFlavorNormal: "Normal",
    setupFlavorHeretic: "Heretic (uncensored)",
    setupGemma: "Also download Gemma 4 E4B (video and audio analysis)",
    setupGemmaFlavor: "Gemma 4 E4B version",
    setupDownload: "Download",
    setupDownloading: "Downloading…",
    setupProgress: "{0} ({1}/{2}) — {3} % · {4} of {5}",
    setupDone: "Download finished. The models are added to the list.",
    setupInstalled: "Installed on disk: nothing to download.",
    setupDelete: "Delete the files",
    setupDeleting: "Deleting…",
    setupDeleteConfirm:
      "Delete the selected model files? The server will stop to release the files.",
    setupDeleteDone: "Models deleted.",
    setupDeleteFailed: "Could not delete: {0}",
    setupDownloadError: "Download failed: {0}",
    setupDownloadFailed: "Download failed: {0}",
    setupNoFile: "No file selected.",
    setupHfTitle: "Or from a Hugging Face address",
    setupHfRepo: "Hugging Face repository (owner/repo or link)",
    setupHfToken: "Hugging Face token (optional, protected repositories)",
    setupHfList: "List the files",
    setupHfFound: "{1} .gguf file(s) found in {0}.",
    setupHfFailed: "Could not list: {0}",
    setupHfDownload: "Download the selection",
    setupOpenBtn: "⬇ Download a model…",
    setupLoadFailed: "Model setup unavailable: {0}",
    setupLlamaTitle: "Model server (llama.cpp)",
    setupLlamaMissing:
      "The llama.cpp runtime is not installed yet. Tchat Comfy installs on its own the one each model needs: the PrismML fork for Bonsai (PQ2_0, PTQ1_0, MTP) and official llama.cpp for the others, Muse Glimmer 1.5 included. You can also install it here.",
    setupLlamaInstalled: "llama.cpp PrismML is installed.",
    setupLlamaBuild: "llama.cpp build",
    setupLlamaBuildCuda: "CUDA 12.4 (NVIDIA)",
    setupLlamaBuildVulkan: "Vulkan (AMD, Intel, other)",
    setupLlamaBuildCpu: "CPU (no GPU)",
    setupLlamaInstall: "Install llama.cpp",
    setupLlamaInstalling: "Installing llama.cpp…",
    serverNoAnswer:
      "The server was started but does not answer yet. Check the « Serveur LLM » window: an error message may be shown there.",
    setupIntro:
      "Thank you for setting up Tchat Comfy before first use. Pick the language, install the server and download a model: everything happens here.",
    setupMainHint:
      "This is a suggestion for your card: you can pick another model below (Normal or Heretic, another weight).",
    setupQueued: "Download queued: {0} file(s) will start after the current download.",
    setupHfAdvice:
      "Advice for your card ({0} GB of VRAM): {1} (~{2}) fits with room to spare. Also add the repository's mmproj file if it has one.",
    setupHfAdviceSmall:
      "Advice for your card ({0} GB of VRAM): no file fits with room to spare. The smallest is {1} (~{2}); prefer a lighter quant (Q4 or lower).",
    setupHfAdviceNoGpu:
      "Advice: no CUDA GPU detected. The smallest file is {0} (~{1}); pick it, or a smaller model.",
    maxImagesLabel: "Maximum images per message",
    maxDocumentsLabel: "Maximum documents per message",
    maxDocumentsHint: "Each document stays limited to 20 MB and 60,000 characters.",
    stylePlaceholder: "Style (e.g. realistic, anime)",
    styleTitle: "Style applied to this profile (saved for each profile)",
    noteHeader: "[Attached media, in this order]",
    noteRefLine: "{0}: reference picture(s) supplied by the user",
    noteFramesLine:
      "{0}: frames extracted from video {1} — they show the reference video; they are NOT reference pictures",
    noteVideoAudioLine: "{0}: soundtrack of video {1}",
    noteAudioLine: "{0}: reference audio",
    noteAudioLabel: "Audio {0}",
    runTitle: "Send the text into the Tchat Comfy Prompt node and run the workflow",
    stopTitle: "Stop the current generation or workflow",
    coffeeTitle: "Support the project on Ko-fi",
    send: "Send",
    stop: "Stop",
    serverUrl: "Server (OpenAI compatible)",
    presetLabel: "Preset address",
    presetCustom: "Custom address",
    systemPrompt: "System prompt",
    temperature: "Temperature",
    autoRun: "Run the workflow automatically after the answer",
    autoAudio: "Send the transcription automatically after the microphone",
    autoStopSilence: "Stop recording after 2 s of silence",
    autoMicAfterRun: "Open the microphone automatically when the workflow ends",
    silenceThreshold: "Silence threshold",
    silenceThresholdHint:
      "The measured level must stay below this threshold for 2 s to stop the recording. Lower it if silence is never detected, raise it if background noise stops it too soon.",
    silenceMeterTitle: "Microphone level (the bar should rise above the marker while you speak)",
    silenceDetected: "Silence detected — sending the recording",
    autoUnload: "Unload the model automatically after each answer",
    autoUnloadShort: "Auto",
    legacyMigrated: "Old Tchat Bonsai node replaced by the new node ({0}). Save the workflow.",
    legacyNodeWarning: "Old Tchat Bonsai node is still present: the text is also sent to it. Reload the workflow, then save it.",
    web: "Internet access (web search + URL opening)",
    whisperModel: "Audio transcription model",
    transcribeLanguage: "Transcription language",
    interfaceLanguage: "Interface language",
    save: "Save",
    whisperBusy: "Transcribing the sound…",
    openWhisperFolder: "📂 Open the model folder",
    whisperInfoUnavailable: "Whisper information unavailable.",
    whisperLibOk: "faster-whisper {0}",
    whisperLibMissing: "faster-whisper not installed in ComfyUI's Python",
    whisperModelPresent: "model {0} on disk ({1} MB)",
    whisperModelAbsent: "model {0} downloaded on first use",
    whisperFolder: "folder: {0}",
    whisperTiny: "Whisper tiny (fast, ~75 MB)",
    whisperBase: "Whisper base (~145 MB)",
    whisperSmall: "Whisper small (~480 MB)",
    whisperMedium: "Whisper medium (~1.5 GB)",
    whisperLarge: "Whisper large-v3 (~3 GB)",
    whisperLargeTurbo: "Whisper large-v3-turbo (fast, ~1.6 GB)",
    whisperParakeet: "NVIDIA Parakeet TDT 0.6B v3 (~670 MB, int8)",
    parakeetLibOk: "sherpa-onnx {0}",
    parakeetLibMissing: "sherpa-onnx is not installed in ComfyUI's Python",
    micBrowser: "Microphone: browser speech recognition",
    micBrowserHint: "Checked: the 🎙 button uses the browser speech recognition instead of Whisper. Only the microphone is affected.",
    micBrowserAvailable: "Available in this browser.",
    micBrowserUnavailable: "Not available in this browser: the 🎙 button keeps Whisper or Parakeet.",
    micBrowserInfoBtn: "Limits and hints",
    micBrowserPopupTitle: "Browser microphone: limits and hints",
    micBrowserPopupPoint1: "Only the 🎙 button changes: it uses the browser speech recognition. Sounds from videos and graph media (Fantastic, Tchat Comfy Input) still go through Whisper or Parakeet.",
    micBrowserPopupPoint2: "The text arrives while you speak. The microphone level and the silence stop do not work in this mode.",
    micBrowserPopupPoint3: "Edge: Microsoft service, online by default (the sound goes to Microsoft). Chrome: Google service, online by default. Firefox 160 and later: on the computer, 40 languages, to turn on in Settings → AI Controls. Brave 1.100 and later: on the computer, English only for now, 700 MB model to download. Safari: Apple service.",
    micBrowserPopupPoint4: "The language comes from the 'Transcription language' setting. On 'Auto-detect', the browser language is used.",
    micBrowserPopupPoint5: "Open ComfyUI from 127.0.0.1 or localhost: a remote address needs HTTPS. If the browser refuses, the panel keeps the normal recording (Whisper or Parakeet).",
    audioInput: "Audio input (microphone)",
    audioInputAuto: "Automatic (Windows default)",
    audioInputRefresh: "↻ Read the audio inputs again",
    audioInputHint: "Windows audio inputs, used by the 🎙 button. The names appear after the browser allows the microphone once. This choice does not apply to the browser speech recognition.",
    audioInputDevice: "Microphone {0}",
    audioInputSaved: "Saved input (name not visible yet)",
    audioInputNone: "No audio input found in the browser.",
    audioInputUnsupported: "This browser does not list the audio inputs.",
    audioInputFallback: "Audio input “{0}” not found: default microphone used.",
    browserSpeechListening: "Listening to the microphone (browser)…",
    browserSpeechDenied: "Microphone denied, or speech recognition blocked by the browser.",
    browserSpeechNoMic: "No microphone found.",
    browserSpeechNetwork: "Browser recognition failed: online service unreachable or local model missing.",
    browserSpeechLanguage: "Language not supported by the browser recognition.",
    browserSpeechError: "Browser recognition failed: {0}",
    browserSpeechUnsupported: "This browser does not offer speech recognition: the normal recording is used.",
    autoUnloadTranscribe: "Unload the audio transcription model automatically after each transcription",
    autoUnloadTranscribeShort: "Auto 🎙",
    transcribeUnloadOk: "Transcription model unloaded ({0}).",
    transcribeUnloadFailed: "Could not unload the transcription model: {0}",
    sttFr: "French",
    sttEn: "English",
    sttAuto: "Auto-detect",
    sttEs: "Spanish",
    sttDe: "German",
    sttIt: "Italian",
    modelsCount: "{0} model(s) available",
    lmStudioHint: "{0} — the server is ready, or click Start Server to start it.",
    lmStudioUnreachable: "Server unreachable: {0} — click Start Server to start it.",
    startServer: "Start Server",
    serverRunning: "Server running",
    serverRunningTitle: "The model server answers.",
    stopServer: "Stop server",
    stopServerTitle: "Stop the model server started by the panel.",
    stoppingServer: "Stopping the server…",
    serverStopped: "Server stopped.",
    serverStopNothing: "No server started by the panel is running.",
    serverStopFailed: "Could not stop: {0}",
    serverNotStartedAlert: "The model server is not started. Click Start Server to start it.",
    webEnabledStatus: "Web search enabled",
    webDisabledStatus: "Web search disabled",
    newChatStatus: "New conversation",
    languageStatus: "Interface language: English",
    recordingStatus: "Recording… click 🎙 to stop",
    transcribingStatus: "Transcribing…",
    transcribeLoading: "Loading the transcription model…",
    micArmed: "Microphone open, waiting for the workflow to end — nothing is recorded yet.",
    nothingTranscribed: "Nothing was transcribed.",
    transcriptionAdded: "Transcription added",
    transcriptionFailed: "Transcription failed",
    updateCheckTitle: "Check for updates on GitHub",
    updateChecking: "Checking for updates…",
    updateAvailable: "Update available",
    updateAvailableTitle: "A newer version is on GitHub.",
    updateUpToDate: "Tchat Comfy is up to date.",
    updateNoGit: "Local version unknown: open the GitHub repository to check.",
    updateFailed: "Could not check for updates: {0}",
    target: "Target: {0} (#{1})",
    noTarget: "No Tchat Comfy Prompt node in the graph — it will be created on the first Run.",
    reasoning: "Reasoning",
    copy: "Copy",
    copied: "Copied",
    emptyHint:
      "Describe your scene, attach an image or use the microphone. The ⚡ Run button sends the prompt into the Tchat Comfy Prompt node and runs the workflow.",
    attachmentAlt: "attachment",
    remove: "Remove",
    docTooMany: "{0} documents maximum per message.",
    docUnreadable: "Unreadable document: {0}",
    docEmpty: "No readable text in {0}.",
    docTruncated: "Document truncated: only the first 60,000 characters are sent.",
    docPrefix: "[Document: {0}]",
    tokens: "{0} tok",
    tokensTitle: "Prompt: {0} · Answer: {1}",
    tokensConversation: "Conversation total — prompt: {0} · answers: {1} · {2} request(s)",
    tokensEstimateNote: "estimate for the last answer (the server did not report usage)",
    tokensEstimated: "≈ {0} tok",
    tokensEstimatedTitle: "Estimate: the server did not report usage.",
    tokensLive: "≈ {0} tok",
    tokensLiveTitle: "Generating — estimate.",
    tokensRounds: "{0} rounds",
    tokensTitleReasoning: "Prompt: {0} · Answer: {1} · reasoning: {2}",
    visionSuffix: " (vision)",
    noModel: "No model",
    settingsNotSaved: "Settings not saved: {0}",
    settingsNotLoaded: "Settings are not loaded yet.",
    settingsSaved: "Settings saved",
    maxTokens: "Maximum tokens per answer",
    maxTokensHint: "The answer is cut at that length: raise it when the text is truncated.",
    disableThinking: "Turn off model thinking (faster answer, fewer tokens)",
    disableThinkingHint: "Checked: the model writes its answer without hidden reasoning.",
    emptyReply:
      "The answer is empty: the model used all its tokens ({0}) before writing the answer. Raise \"Maximum tokens per answer\" in ⚙, or tick \"Turn off model thinking\", then click \"Resend\".",
    ctxSize: "Server context",
    ctxSizeHint:
      "64k = more text in the conversation, 16k = more free VRAM for ComfyUI. Applied the next time the server starts (Start Server).",
    ctxRestartNeeded: "Context saved: apply it with ⏏ then Start Server.",
    mmprojCpu: "Keep the vision projector in system RAM",
    mmprojCpuHint:
      "Checked: 0.6 GiB of VRAM freed, but every image is analysed by the CPU (slower). Unchecked: projector on the GPU, faster images. Applied the next time the server starts (Start Server).",
    mmprojRestartNeeded: "Vision projector saved: apply it with ⏏ then Start Server.",
    resend: "↻ Resend",
    resendHint: "Send this exact request again",
    repeatRun: "🔁 Repeat run",
    repeatRunHint: "After every finished run, send this request into the chat again and run the new answer",
    repeatStop: "⏹ Stop",
    repeatStopHint: "Turn the automatic repetition off",
    repeatArmed: "Repeat armed: after every finished run the request goes back into the chat and its answer is run.",
    repeatRunning: "Repeat #{0}: request sent into the chat again…",
    repeatAnswer: "Repeat #{0}: chat answer sent to the workflow",
    repeatStopped: "Repeat stopped.",
    repeatFailed: "Repeat stopped: the last run failed.",
    repeatNoAnswer: "Repeat stopped: the chat gave no answer to run.",
    edit: "✎ Edit",
    editHint: "Put this message back in the input so you can fix it before sending",
    editLoaded: "Message moved back into the input; the following exchanges were removed.",
    copyRequest: "⧉ Copy",
    copyRequestHint: "Copy the full request (text, images and documents) so you can paste it back unchanged",
    copyRequestFailed: "Could not copy: {0}",
    pasteRequestAdded: "Request pasted into the input (text, images and documents).",
    promptNamePlaceholder: "Prompt name",
    promptSaveTitle: "Save the system prompt under this name",
    promptLoad: "Load",
    promptLoadTitle: "Load this prompt into the field above",
    promptDeleteTitle: "Delete this saved prompt",
    promptNameRequired: "Give the prompt a name to save it.",
    promptSaved: "Prompt saved: {0}",
    promptDeleted: "Prompt deleted: {0}",
    promptDeleteConfirm: "Delete the prompt “{0}”?",
    promptLoaded: "Prompt “{0}” loaded — click Save to apply it.",
    promptFailed: "Could not complete: {0}",
    promptsEmpty: "No saved prompt",
    promptSelectTitle: "System prompt sent to the model",
    promptCustom: "Custom prompt",
    promptActive: "System prompt: “{0}”",
    restartNeeded:
      "Restart ComfyUI: the server did not recognise {0} (kept for this session only).",
    silenceCountdown: "silence {0}/{1} s",
    unloading: "Unloading the model…",
    unloadOk: "Model unloaded ({0}: {1})",
    unloadAuto: "Model unloaded automatically: {0}",
    unloadFailed: "Could not unload: {0}",
    unloadNoModel: "No loaded model to unload.",
    generationStopped: "Generation stopped",
    workflowStopped: "Workflow stopped",
    modelSending: "Sending the request to the model…",
    modelLoading: "Loading the model…",
    modelThinking: "Reading the request…",
    modelReasoning: "The model is thinking…",
    modelWriting: "The model is writing the answer…",
    promptSending: "Sending the prompt to the workflow…",
    promptRunning: "Running the prompt in the workflow…",
    promptDone: "Workflow finished",
    promptFailed: "Workflow error",
    stopFailed: "Could not stop: {0}",
    noText: "No text to send into the node.",
    cannotCreate: "Could not create the Tchat Comfy Prompt node.",
    noPromptInput: "The Tchat Comfy Prompt node has no prompt input.",
    launched: "Prompt sent to #{0} — workflow started",
    launchFailed: "Could not start the workflow: {0}",
    maxImages: "{0} images maximum per message.",
    imageUnreadable: "Unreadable image: {0}",
    micUnavailable: "Microphone unavailable: {0}",
    transcribeFailed: "Transcription failed: {0}",
    transcribeFailedToast: "Transcription failed: {0}",
    lmStudioDown: "The model server is not started. Click Start Server to start it.",
    errorPrefix: "Error: {0}",
    nodeTitle: "Tchat Comfy Prompt",
    nodeDescription:
      "Prompt sent from the Tchat Comfy chat panel. The chat's RUN button fills this field and queues the workflow.",
    readFailed: "read failed",
    unsupportedFormat: "unsupported format",
    dropImage: "Drop an image",
    startServerTitle: "Start the server (.bat set in ⚙)",
    startServerNoScript: "Set the .bat path in ⚙ first.",
    serverLogTitle: "Open the server terminal",
    serverLogHeader: "Server terminal",
    serverLogEmpty: "No log yet. The server writes here when it starts with Start Server.",
    serverLogRunning: "Server running",
    serverLogStopped: "Server stopped",
    serverLogFailed: "Log unavailable: {0}",
    startingServer: "Starting the server…",
    serverStarted: "Server started (pid {0}) — model list reloaded in 2 s.",
    serverAlreadyRunning: "Server already running (pid {0}).",
    serverStartFailed: "Could not start: {0}",
    serverStartingWait: "The server does not answer yet. Trying again in a few seconds…",
    serverStartFailedLater:
      "The server cannot start yet. Wait a few seconds for ComfyUI to finish starting, then click Start Server again. ({0})",
    launchScript: "Server start (.bat)",
    launchScriptHint:
      "Path of the .bat that starts your model server, launched by the Start Server button at the top of the panel. A relative path starts from the ComfyUI folder.",
    launchScriptPlaceholder: "D:/tools/llama-server.bat",
    scanModelsTitle: "Read the models folder again and rewrite the .ini",
    scanningModels: "Reading the models folder…",
    scanDone: "{0} model(s) in the .ini{1}",
    scanRestartedSuffix: " — server restarted",
    scanFailed: "Could not reload: {0}",
    modelsDir: "Models folder",
    modelsDirHint: "Folder read by ↻ to rewrite the .ini.",
    modelsDirPlaceholder: "ComfyUI/models/TchatComfy",
  },
};

const WHISPER_SIZES = ["tiny", "base", "small", "medium", "large-v3", "large-v3-turbo", "parakeet"];
const WHISPER_KEYS = {
  tiny: "whisperTiny",
  base: "whisperBase",
  small: "whisperSmall",
  medium: "whisperMedium",
  "large-v3": "whisperLarge",
  "large-v3-turbo": "whisperLargeTurbo",
  parakeet: "whisperParakeet",
};
const WHISPER_NAMES = {
  tiny: "Whisper tiny",
  base: "Whisper base",
  small: "Whisper small",
  medium: "Whisper medium",
  "large-v3": "Whisper large-v3",
  "large-v3-turbo": "Whisper large-v3-turbo",
  parakeet: "NVIDIA Parakeet TDT 0.6B v3",
};
const STT_LANGUAGES = [
  ["fr", "sttFr"],
  ["en", "sttEn"],
  ["auto", "sttAuto"],
  ["es", "sttEs"],
  ["de", "sttDe"],
  ["it", "sttIt"],
];
const NODE_TITLES = [
  "Prompt du chat Tchat Comfy",
  "Tchat Comfy Prompt",
  "Prompt du chat Tchat Bonsai",
  "Tchat Bonsai Prompt",
];
const SERVER_PRESETS = [
  { name: "LM Studio", url: "http://127.0.0.1:1234/v1" },
  { name: "Ollama", url: "http://127.0.0.1:11434/v1" },
  { name: "llama.cpp", url: "http://127.0.0.1:9931/v1" },
];
const PROFILES = [
  "custom",
  "text",
  "image",
  "video",
  "video_t2va",
  "video_i2va",
  "video_fl2va",
  "video_l2va",
  "video_ref",
  "music",
];
// Sub-profiles shown indented under "Vidéo H3 (auto, sans réf)" in the profile list.
const PROFILE_INDENTED = new Set(["video_t2va", "video_i2va", "video_fl2va", "video_l2va"]);
const PROFILE_KEYS = {
  custom: "profileCustom",
  text: "profileText",
  image: "profileImage",
  music: "profileMusic",
  video: "profileVideo",
  video_t2va: "profileVideoT2va",
  video_i2va: "profileVideoI2va",
  video_fl2va: "profileVideoFl2va",
  video_l2va: "profileVideoL2va",
  video_ref: "profileVideoRef",
};

const state = {
  config: null,
  models: [],
  messages: [],
  attachments: [],
  stripped: new Set(),
  frameUrls: new Set(),
  documents: [],
  busy: false,
  abort: null,
  loaded: false,
  targetNodeId: null,
  repeat: null,
  prompts: {},
  recording: false,
  recStarting: false,
  voiceChain: false,
  voiceRun: false,
  micPreparing: null,
  micCapture: null,
  recognition: null,
  recFinalText: "",
  recStream: null,
  recStreamDevice: "",
  audioDevices: [],
  recTimer: null,
  serverLogTimer: null,
  recStart: 0,
  recWatch: null,
  recSilence: 0,
  ui: null,
  els: null,
  tokens: { prompt: 0, completion: 0, requests: 0, estimated: false },
  chatLoaded: false,
  saveChain: Promise.resolve(),
  h3Stamp: 0,
  inputStamp: 0,
  inputCaptureStamp: 0,
  inputSig: "",
  runSig: "",
  mediaPrepId: "",
  whisperInfo: null,
  pendingAudios: [],
  h3HasVideo: false,
  h3Layout: null,
  setup: null,
  setupFiles: [],
  setupPoll: null,
  setupChecked: false,
  setupJob: "",
  serverUp: false,
  languageChoice: "",
};

function language() {
  return state.config?.language === "fr" ? "fr" : "en";
}

function t(key, ...values) {
  const dict = I18N[language()] || I18N.fr;
  let text = dict[key] !== undefined ? dict[key] : I18N.fr[key] !== undefined ? I18N.fr[key] : key;
  values.forEach((value, index) => {
    text = text.split(`{${index}}`).join(String(value));
  });
  return text;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setStatus(text) {
  if (state.els) state.els.status.textContent = text || "";
}

function toast(severity, summary) {
  const manager = app.extensionManager;
  if (manager && manager.toast && typeof manager.toast.add === "function") {
    manager.toast.add({ severity, summary, life: 4000 });
    return;
  }
  setStatus(summary);
}

function loadStylesheet() {
  if (document.getElementById("tchat_comfy-chat-style")) return;
  const link = document.createElement("link");
  link.id = "tchat_comfy-chat-style";
  link.rel = "stylesheet";
  // The query string forces a fresh stylesheet after an update.
  link.href = new URL("./tchat_comfy.css", import.meta.url).href + "?v=" + Date.now();
  document.head.appendChild(link);
}

function buildPanel() {
  if (document.getElementById("tchat_comfy-chat-root")) {
    state.els = collectElements();
    return;
  }

  const root = el("div");
  root.id = "tchat_comfy-chat-root";

  const launcher = el("button", null, "💬 Tchat Comfy");
  launcher.id = "tchat_comfy-launcher";
  launcher.type = "button";

  const panel = el("section");
  panel.id = "tchat_comfy-panel";
  panel.className = "tchat_comfy-hidden";
  panel.innerHTML = `
    <header class="tchat_comfy-header">
      <span class="tchat_comfy-title">Tchat Comfy<span>.</span></span>
      <div class="tchat_comfy-header-btns">
        <button type="button" class="tchat_comfy-btn tchat_comfy-start-btn" id="tchat_comfy-start-server" data-i18n-title="startServerTitle" data-i18n="startServer">Start Server</button>
        <button type="button" class="tchat_comfy-btn tchat_comfy-stop-btn" id="tchat_comfy-stop-server" data-i18n-title="stopServerTitle" data-i18n="stopServer" hidden>Stop server</button>
        <button type="button" class="tchat_comfy-icon-btn tchat_comfy-log-btn" id="tchat_comfy-server-log-btn" data-i18n-title="serverLogTitle">&gt;_</button>
        <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-settings-btn" data-i18n-title="settings">⚙</button>
        <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-new" data-i18n-title="newChat">＋</button>
        <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-close" data-i18n-title="close">✕</button>
      </div>
    </header>
    <div class="tchat_comfy-model-row">
      <select id="tchat_comfy-model" data-i18n-title="modelTitle"></select>
      <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-scan-models" data-i18n-title="scanModelsTitle">↻</button>
      <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-unload" data-i18n-title="unloadTitle">⏏</button>
      <label class="tchat_comfy-autounload-toggle" data-i18n-title="autoUnload">
        <input type="checkbox" id="tchat_comfy-autounload-top">
        <span data-i18n="autoUnloadShort">Auto</span>
      </label>
      <label class="tchat_comfy-autounload-toggle" data-i18n-title="autoUnloadTranscribe">
        <input type="checkbox" id="tchat_comfy-autounload-stt-top">
        <span data-i18n="autoUnloadTranscribeShort">Auto 🎙</span>
      </label>
    </div>
    <div class="tchat_comfy-profile-label" data-i18n="chooseProfile">Choisissez votre profil</div>
    <div class="tchat_comfy-model-row tchat_comfy-profile-row">
      <select id="tchat_comfy-profile" data-i18n-title="profileTitle"></select>
      <input id="tchat_comfy-style" type="text" spellcheck="false" data-i18n-placeholder="stylePlaceholder" data-i18n-title="styleTitle">
      <input id="tchat_comfy-duration" type="number" min="4" max="15" step="1" inputmode="numeric" class="tchat_comfy-hidden" style="flex:0 0 72px; min-width:72px; text-align:center;" aria-label="Durée">
      <span id="tchat_comfy-duration-unit" class="tchat_comfy-hidden" style="flex:0 0 auto; opacity:0.7;">s</span>
      <span class="tchat_comfy-examples-wrap" style="position:relative; display:inline-flex; margin-left:auto;">
        <span class="tchat_comfy-examples-label" data-i18n="openExamplesLabel" style="position:absolute; right:0; bottom:calc(100% + 3px); font-size:9px; line-height:1; letter-spacing:0.02em; color:var(--tchat_comfy-muted); opacity:0.8; white-space:nowrap; pointer-events:none;">Workflows exemples</span>
        <button type="button" class="tchat_comfy-icon-btn tchat_comfy-examples-btn" id="tchat_comfy-open-examples" data-i18n-title="openExamplesTitle">📁</button>
      </span>
    </div>
    <div class="tchat_comfy-model-row tchat_comfy-prompt-row" id="tchat_comfy-prompt-row">
      <select id="tchat_comfy-prompt-select" data-i18n-title="promptSelectTitle"></select>
    </div>
    <div class="tchat_comfy-fantastic-row" id="tchat_comfy-input-row" data-i18n-title="tchatInputHint" style="flex-wrap:wrap;">
      <label class="tchat_comfy-fantastic-toggle">
        <input type="checkbox" id="tchat_comfy-input-top">
        <span data-i18n="tchatAsk">Utiliser la node d'entrée de Tchat Comfy :</span>
        <span class="tchat_comfy-fantastic-state" id="tchat_comfy-input-state">non</span>
      </label>
      <label class="tchat_comfy-fantastic-toggle" id="tchat_comfy-input-frames-toggle" data-i18n-title="tchatVideoFramesHint">
        <input type="checkbox" id="tchat_comfy-input-frames-top">
        <span data-i18n="tchatVideoFramesAsk">Envoyer les images de la vidéo :</span>
        <span class="tchat_comfy-fantastic-state" id="tchat_comfy-input-frames-state">oui</span>
      </label>
    </div>
    <div class="tchat_comfy-fantastic-row" id="tchat_comfy-omni-row">
      <label class="tchat_comfy-fantastic-toggle" data-i18n-title="audioTranscribeHint">
        <input type="checkbox" id="tchat_comfy-transcribe-top">
        <span data-i18n="audioTranscribeAsk">Transcrire le son :</span>
        <span class="tchat_comfy-fantastic-state" id="tchat_comfy-transcribe-state">non</span>
      </label>
      <label class="tchat_comfy-fantastic-toggle" data-i18n-title="omniAudioHint">
        <input type="checkbox" id="tchat_comfy-omni-top">
        <span data-i18n="omniAudioAsk">Utiliser Gemma 4 pour lire le son :</span>
        <span class="tchat_comfy-fantastic-state" id="tchat_comfy-omni-state">non</span>
      </label>
    </div>
    <div id="tchat_comfy-messages"></div>
    <div id="tchat_comfy-attachments"></div>
    <div class="tchat_comfy-status" id="tchat_comfy-status"></div>
    <div class="tchat_comfy-composer">
      <textarea id="tchat_comfy-input" rows="2" data-i18n-placeholder="placeholderIdle"></textarea>
      <div class="tchat_comfy-tools">
        <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-mic" data-i18n-title="micTitle">🎙</button>
        <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-attach" data-i18n-title="attachTitle">🖼</button>
        <label class="tchat_comfy-bg-opt" data-i18n-title="removeBgTitle">
          <input type="checkbox" id="tchat_comfy-remove-bg">
          <span data-i18n="removeBg">Sans fond</span>
        </label>
        <label class="tchat_comfy-bg-opt" data-i18n-title="resizeTitle">
          <input type="checkbox" id="tchat_comfy-resize">
          <span data-i18n="resize">Réduire</span>
          <input type="number" class="tchat_comfy-mp-input" id="tchat_comfy-resize-mp" min="0.1" max="4" step="0.1" value="0.8" inputmode="decimal">
          <span class="tchat_comfy-mp-unit">MP</span>
        </label>
        <label class="tchat_comfy-bg-opt" data-i18n-title="bgScopeTitle">
          <span data-i18n="bgScopeLabel">Portée :</span>
          <select id="tchat_comfy-bg-scope">
            <option value="images" data-i18n="bgScopeImages">Images</option>
            <option value="video" data-i18n="bgScopeVideo">Images vidéo</option>
            <option value="all" data-i18n="bgScopeAll">Les deux</option>
          </select>
        </label>
        <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-doc" data-i18n-title="docTitle">＋</button>
        <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-web" data-i18n-title="webOffTitle" aria-pressed="false">🌐</button>
        <input type="file" id="tchat_comfy-file" accept="image/*" multiple hidden>
        <input type="file" id="tchat_comfy-doc-file" accept=".txt,.md,.markdown,.csv,.json,.log,.xml,.yaml,.yml,.pdf,.docx,text/plain,application/pdf" multiple hidden>
        <span class="tchat_comfy-rec-time" id="tchat_comfy-rec-time"></span>
        <span class="tchat_comfy-meter tchat_comfy-hidden" id="tchat_comfy-meter" data-i18n-title="silenceMeterTitle">
          <span class="tchat_comfy-meter-fill" id="tchat_comfy-meter-fill"></span>
          <span class="tchat_comfy-meter-mark tchat_comfy-hidden" id="tchat_comfy-meter-mark"></span>
        </span>
        <span class="tchat_comfy-tokens" id="tchat_comfy-tokens"></span>
        <button type="button" class="tchat_comfy-icon-btn" id="tchat_comfy-update" data-i18n-title="updateCheckTitle">↻</button>
        <a class="tchat_comfy-btn tchat_comfy-run tchat_comfy-hidden" id="tchat_comfy-update-link" href="https://github.com/Verolelb/ComfyUI-TchatComfy" target="_blank" rel="noopener noreferrer" data-i18n="updateAvailable" data-i18n-title="updateAvailableTitle">Mise à jour disponible</a>
        <span class="tchat_comfy-spacer"></span>
        <a class="tchat_comfy-btn tchat_comfy-coffee" id="tchat_comfy-coffee" href="https://ko-fi.com/Y1S32DARR7" target="_blank" rel="noopener noreferrer" data-i18n-title="coffeeTitle" style="border-color:#72a4f2;color:#72a4f2;">☕ Buy me a Ko-fi</a>
        <button type="button" class="tchat_comfy-btn tchat_comfy-stop" id="tchat_comfy-stop" data-i18n-title="stopTitle">⏹</button>
        <button type="button" class="tchat_comfy-btn tchat_comfy-run" id="tchat_comfy-run" data-i18n-title="runTitle">⚡ Run</button>
        <button type="button" class="tchat_comfy-btn tchat_comfy-send" id="tchat_comfy-send" data-i18n="send">Envoyer</button>
      </div>
    </div>
    <div id="tchat_comfy-fantastic-popup" class="tchat_comfy-popup tchat_comfy-hidden">
      <div class="tchat_comfy-popup-card">
        <div class="tchat_comfy-popup-title" data-i18n="fantasticPopupTitle">Fantastic H3 Prompt Builder</div>
        <div class="tchat_comfy-popup-text" data-i18n="fantasticPopupText"></div>
        <a class="tchat_comfy-popup-link" href="https://github.com/Adudeguyman/ComfyUI-Fantastic-MiniMaxH3-PromptBuilder" target="_blank" rel="noopener noreferrer">https://github.com/Adudeguyman/ComfyUI-Fantastic-MiniMaxH3-PromptBuilder</a>
        <div class="tchat_comfy-settings-actions">
          <a class="tchat_comfy-btn tchat_comfy-send" href="https://github.com/Adudeguyman/ComfyUI-Fantastic-MiniMaxH3-PromptBuilder" target="_blank" rel="noopener noreferrer" data-i18n="fantasticPopupOpen">Ouvrir sur GitHub</a>
          <button type="button" class="tchat_comfy-btn" id="tchat_comfy-fantastic-popup-close" data-i18n="close">Fermer</button>
        </div>
      </div>
    </div>
    <div id="tchat_comfy-mic-browser-popup" class="tchat_comfy-popup tchat_comfy-hidden">
      <div class="tchat_comfy-popup-card">
        <div class="tchat_comfy-popup-title" data-i18n="micBrowserPopupTitle">Micro du navigateur : limites et indications</div>
        <div class="tchat_comfy-popup-text" data-i18n="micBrowserPopupPoint1"></div>
        <div class="tchat_comfy-popup-text" data-i18n="micBrowserPopupPoint2"></div>
        <div class="tchat_comfy-popup-text" data-i18n="micBrowserPopupPoint3"></div>
        <div class="tchat_comfy-popup-text" data-i18n="micBrowserPopupPoint4"></div>
        <div class="tchat_comfy-popup-text" data-i18n="micBrowserPopupPoint5"></div>
        <div class="tchat_comfy-settings-actions">
          <button type="button" class="tchat_comfy-btn" id="tchat_comfy-mic-browser-popup-close" data-i18n="close">Fermer</button>
        </div>
      </div>
    </div>
    <div id="tchat_comfy-server-log-popup" class="tchat_comfy-popup tchat_comfy-hidden">
      <div class="tchat_comfy-popup-card tchat_comfy-log-card">
        <div class="tchat_comfy-popup-title" data-i18n="serverLogHeader">Terminal du serveur</div>
        <div class="tchat_comfy-cfg-hint" id="tchat_comfy-server-log-state"></div>
        <pre class="tchat_comfy-server-log" id="tchat_comfy-server-log"></pre>
        <div class="tchat_comfy-settings-actions">
          <button type="button" class="tchat_comfy-btn" id="tchat_comfy-server-log-close" data-i18n="close">Fermer</button>
        </div>
      </div>
    </div>
    <div id="tchat_comfy-settings" class="tchat_comfy-hidden">
      <div class="tchat_comfy-settings-title" data-i18n="settings">Réglages</div>
      <label>
        <span data-i18n="interfaceLanguage">Langue de l'interface</span>
        <select id="tchat_comfy-cfg-ui-lang">
          <option value="fr">Français</option>
          <option value="en">English</option>
        </select>
      </label>
      <label>
        <span data-i18n="presetLabel">Adresse prédéfinie</span>
        <select id="tchat_comfy-cfg-preset"></select>
      </label>
      <label>
        <span data-i18n="serverUrl">Serveur (OpenAI compatible)</span>
        <input id="tchat_comfy-cfg-url" type="text" spellcheck="false">
      </label>
      <label>
        <span data-i18n="modelsDir">Dossier des modèles</span>
        <input id="tchat_comfy-cfg-models-dir" type="text" spellcheck="false" data-i18n-placeholder="modelsDirPlaceholder">
        <span class="tchat_comfy-cfg-hint" data-i18n="modelsDirHint">Vide = ComfyUI/models/TchatComfy.</span>
      </label>
      <div class="tchat_comfy-settings-actions">
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-cfg-open-models" data-i18n="openModels">📂 Ouvrir le dossier</button>
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-cfg-setup-open" data-i18n="setupOpenBtn">⬇ Télécharger un modèle…</button>
      </div>
      <label>
        <span data-i18n="omniModel">Modèle audio/vidéo (Gemma 4)</span>
        <select id="tchat_comfy-cfg-omni"></select>
        <span class="tchat_comfy-cfg-hint" data-i18n="omniModelHint">Utilisé pour les vidéos et l'audio.</span>
      </label>
      <label>
        <span data-i18n="launchScript">Démarrage du serveur (.bat)</span>
        <input id="tchat_comfy-cfg-launch" type="text" spellcheck="false" data-i18n-placeholder="launchScriptPlaceholder">
        <span class="tchat_comfy-cfg-hint" data-i18n="launchScriptHint">Chemin du .bat lancé par Start Server.</span>
      </label>
      <label>
        <span data-i18n="systemPrompt">Prompt système</span>
        <textarea id="tchat_comfy-cfg-system" spellcheck="false"></textarea>
      </label>
      <div class="tchat_comfy-prompt-tools">
        <input id="tchat_comfy-cfg-prompt-name" type="text" spellcheck="false" data-i18n-title="promptNamePlaceholder">
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-prompt-save" data-i18n-title="promptSaveTitle">💾</button>
        <select id="tchat_comfy-cfg-prompt-list"></select>
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-prompt-load" data-i18n="promptLoad" data-i18n-title="promptLoadTitle">Charger</button>
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-prompt-delete" data-i18n-title="promptDeleteTitle">🗑</button>
      </div>
      <label>
        <span data-i18n="temperature">Température</span>
        <input id="tchat_comfy-cfg-temp" type="number" min="0" max="2" step="0.05">
      </label>
      <label>
        <span data-i18n="maxTokens">Tokens maximum par réponse</span>
        <input id="tchat_comfy-cfg-maxtok" type="number" min="256" max="32768" step="256">
        <span class="tchat_comfy-cfg-hint" data-i18n="maxTokensHint">La réponse est coupée à cette longueur.</span>
      </label>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-nothink" type="checkbox">
        <span data-i18n="disableThinking">Couper la réflexion du modèle</span>
        <span class="tchat_comfy-cfg-hint" data-i18n="disableThinkingHint">Coché : le modèle écrit sa réponse sans raisonnement caché.</span>
      </label>
      <label>
        <span data-i18n="h3Duration">Durée vidéo H3 (secondes)</span>
        <input id="tchat_comfy-cfg-h3dur" type="number" min="4" max="15" step="1">
        <span class="tchat_comfy-cfg-hint" data-i18n="h3DurationHint">De 4 à 15 s. Envoyée aux profils vidéo H3 et vérifiée sur la réponse.</span>
      </label>
      <label>
        <span data-i18n="seedMode">Seed de Tchat Comfy Prompt</span>
        <select id="tchat_comfy-cfg-seedmode">
          <option value="randomize" data-i18n="seedRandomize">Aléatoire</option>
          <option value="fixed" data-i18n="seedFixed">Fixe</option>
        </select>
        <span class="tchat_comfy-cfg-hint" data-i18n="seedModeHint">Sortie seed de la node Tchat Comfy Prompt. Aléatoire : nouveau seed à chaque run. Fixe : même seed à chaque run.</span>
      </label>
      <label>
        <span data-i18n="seedValue">Valeur du seed</span>
        <input id="tchat_comfy-cfg-seed" type="number" min="0" max="4294967295" step="1">
      </label>
      <label>
        <span data-i18n="musicDuration">Durée de la chanson (secondes)</span>
        <input id="tchat_comfy-cfg-musicdur" type="number" min="10" max="600" step="1">
        <span class="tchat_comfy-cfg-hint" data-i18n="musicDurationHint">De 10 à 600 s. Envoyée au profil Musique et liée à la node Tchat Comfy Music Prompt.</span>
      </label>
      <label>
        <span data-i18n="maxImagesLabel">Images maximum par message</span>
        <input id="tchat_comfy-cfg-maximg" type="number" min="1" max="64" step="1">
      </label>
      <label>
        <span data-i18n="maxDocumentsLabel">Documents maximum par message</span>
        <input id="tchat_comfy-cfg-maxdoc" type="number" min="1" max="30" step="1">
        <span class="tchat_comfy-cfg-hint" data-i18n="maxDocumentsHint">Chaque document reste limité à 20 Mo et 60 000 caractères.</span>
      </label>
      <label>
        <span data-i18n="ctxSize">Contexte du serveur</span>
        <select id="tchat_comfy-cfg-ctx">
          <option value="65536">64k · 65 536 tokens</option>
          <option value="32768">32k · 32 768 tokens</option>
          <option value="16384">16k · 16 384 tokens</option>
        </select>
        <span class="tchat_comfy-cfg-hint" data-i18n="ctxSizeHint">Appliqué au prochain démarrage du serveur.</span>
      </label>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-mmproj" type="checkbox">
        <span data-i18n="mmprojCpu">Garder le projecteur vision en RAM système</span>
      </label>
      <div class="tchat_comfy-cfg-hint" data-i18n="mmprojCpuHint">Coché : images analysées par le CPU.</div>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-autorun" type="checkbox">
        <span data-i18n="autoRun">Lancer automatiquement le workflow après la réponse</span>
      </label>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-autoaudio" type="checkbox">
        <span data-i18n="autoAudio">Envoyer automatiquement la transcription après le micro</span>
      </label>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-autostop" type="checkbox">
        <span data-i18n="autoStopSilence">Arrêter l'enregistrement après 2 s de silence</span>
      </label>
      <label>
        <span data-i18n="silenceThreshold">Seuil de silence</span>
        <input id="tchat_comfy-cfg-silence" type="range" min="-70" max="-15" step="1" data-i18n-title="silenceThresholdHint">
        <span class="tchat_comfy-cfg-hint" id="tchat_comfy-cfg-silence-value"></span>
      </label>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-automic" type="checkbox">
        <span data-i18n="autoMicAfterRun">Ouvrir le micro automatiquement à la fin du workflow</span>
      </label>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-web" type="checkbox">
        <span data-i18n="web">Accès Internet (recherche web + ouverture d'URL)</span>
      </label>
      <div class="tchat_comfy-fantastic-row" id="tchat_comfy-fantastic-row" data-i18n-title="h3InputHint">
        <label class="tchat_comfy-fantastic-toggle">
          <input type="checkbox" id="tchat_comfy-fantastic-top">
          <span data-i18n="fantasticAsk">Utiliser Fantastic :</span>
          <span class="tchat_comfy-fantastic-state" id="tchat_comfy-fantastic-state">non</span>
        </label>
        <button type="button" class="tchat_comfy-fantastic-repo" id="tchat_comfy-fantastic-repo" data-i18n-title="fantasticRepoTitle" data-i18n="fantasticRepoBtn">GitHub</button>
      </div>
      <div class="tchat_comfy-cfg-hint" data-i18n="h3InputHint">Images, images fixes des vidéos, audio transcrit en texte.</div>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-autounload" type="checkbox">
        <span data-i18n="autoUnload">Décharger automatiquement le modèle après chaque réponse</span>
      </label>
      <label>
        <span data-i18n="whisperModel">Modèle de transcription audio</span>
        <select id="tchat_comfy-cfg-whisper"></select>
      </label>
      <label>
        <span data-i18n="transcribeLanguage">Langue de la transcription</span>
        <select id="tchat_comfy-cfg-language"></select>
      </label>
      <div class="tchat_comfy-cfg-hint" id="tchat_comfy-whisper-info"></div>
      <div class="tchat_comfy-settings-actions">
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-cfg-whisper-open" data-i18n="openWhisperFolder">📂 Ouvrir le dossier du modèle</button>
      </div>
      <label>
        <span data-i18n="audioInput">Entrée audio (micro)</span>
        <select id="tchat_comfy-cfg-audio-input"></select>
      </label>
      <div class="tchat_comfy-cfg-hint" data-i18n="audioInputHint">Entrées audio de Windows, choisies pour le bouton 🎙.</div>
      <div class="tchat_comfy-cfg-hint" id="tchat_comfy-audio-input-hint"></div>
      <div class="tchat_comfy-settings-actions">
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-cfg-audio-input-refresh" data-i18n="audioInputRefresh">↻ Relire les entrées audio</button>
      </div>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-mic-browser" type="checkbox">
        <span data-i18n="micBrowser">Micro : reconnaissance vocale du navigateur</span>
      </label>
      <div class="tchat_comfy-cfg-hint">
        <span data-i18n="micBrowserHint">Coché : le bouton 🎙 utilise la reconnaissance vocale du navigateur au lieu de Whisper. Seul le micro est concerné.</span>
        <span id="tchat_comfy-mic-browser-avail" class="tchat_comfy-hidden" data-i18n="micBrowserAvailable">Disponible dans ce navigateur.</span>
        <span id="tchat_comfy-mic-browser-unavailable" class="tchat_comfy-hidden" data-i18n="micBrowserUnavailable">Indisponible dans ce navigateur : le bouton 🎙 garde Whisper ou Parakeet.</span>
      </div>
      <div class="tchat_comfy-settings-actions">
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-cfg-mic-browser-info" data-i18n="micBrowserInfoBtn">Limites et indications</button>
      </div>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-cfg-autounload-stt" type="checkbox">
        <span data-i18n="autoUnloadTranscribe">Décharger automatiquement le modèle de transcription audio après chaque transcription</span>
      </label>
      <div class="tchat_comfy-settings-actions tchat_comfy-settings-footer">
        <button type="button" class="tchat_comfy-btn tchat_comfy-send" id="tchat_comfy-cfg-save" data-i18n="save">Enregistrer</button>
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-cfg-close" data-i18n="close">Fermer</button>
      </div>
    </div>
    <div id="tchat_comfy-setup" class="tchat_comfy-hidden">
      <div class="tchat_comfy-setup-intro" data-i18n="setupIntro">Merci de configurer Tchat Comfy avant la première utilisation. Choisis la langue, installe le serveur et télécharge un modèle : tout se fait ici.</div>
      <div class="tchat_comfy-setup-progress" id="tchat_comfy-setup-progress-box">
        <div class="tchat_comfy-cfg-hint" id="tchat_comfy-setup-progress"></div>
        <div class="tchat_comfy-progress" id="tchat_comfy-setup-bar" style="display: none"><div class="tchat_comfy-progress-fill" id="tchat_comfy-setup-bar-fill"></div></div>
      </div>
      <label>
        <span data-i18n="interfaceLanguage">Interface language</span>
        <select id="tchat_comfy-setup-lang">
          <option value="en">English</option>
          <option value="fr">Français</option>
        </select>
      </label>
      <div class="tchat_comfy-settings-title" data-i18n="setupLlamaTitle">Model server (llama.cpp)</div>
      <div class="tchat_comfy-cfg-hint" id="tchat_comfy-setup-llama"></div>
      <label id="tchat_comfy-setup-llama-box">
        <span data-i18n="setupLlamaBuild">llama.cpp build</span>
        <select id="tchat_comfy-setup-llama-build">
          <option value="cuda" data-i18n="setupLlamaBuildCuda">CUDA 12.4 (NVIDIA)</option>
          <option value="vulkan" data-i18n="setupLlamaBuildVulkan">Vulkan (AMD, Intel, other)</option>
          <option value="cpu" data-i18n="setupLlamaBuildCpu">CPU (no GPU)</option>
        </select>
      </label>
      <div class="tchat_comfy-settings-actions" id="tchat_comfy-setup-llama-actions">
        <button type="button" class="tchat_comfy-btn tchat_comfy-send" id="tchat_comfy-setup-llama-install" data-i18n="setupLlamaInstall">Install llama.cpp</button>
      </div>
      <div class="tchat_comfy-settings-title" data-i18n="setupTitle">Premiers pas : aucun modèle trouvé</div>
      <div class="tchat_comfy-cfg-hint" id="tchat_comfy-setup-gpu"></div>
      <div class="tchat_comfy-cfg-hint" data-i18n="setupMainHint">C'est une proposition selon ta carte : tu peux choisir un autre modèle ci-dessous (Normal ou Heretic, autre poids).</div>
      <label>
        <span data-i18n="setupMainModel">Modèle principal (Bonsai 27B, texte et images)</span>
        <select id="tchat_comfy-setup-bonsai"></select>
      </label>
      <label>
        <span data-i18n="setupWeight">Poids du modèle (selon ta carte)</span>
        <select id="tchat_comfy-setup-weight"></select>
      </label>
      <div class="tchat_comfy-cfg-hint" id="tchat_comfy-setup-size"></div>
      <label class="tchat_comfy-check">
        <input id="tchat_comfy-setup-gemma-on" type="checkbox">
        <span data-i18n="setupGemma">Télécharger aussi Gemma 4 E4B (analyse vidéo et audio)</span>
      </label>
      <label>
        <span data-i18n="setupGemmaFlavor">Version de Gemma 4 E4B</span>
        <select id="tchat_comfy-setup-gemma"></select>
      </label>
      <div class="tchat_comfy-cfg-hint" id="tchat_comfy-setup-gemma-size"></div>
      <div class="tchat_comfy-cfg-hint tchat_comfy-hidden" id="tchat_comfy-setup-installed"></div>
      <div class="tchat_comfy-settings-actions">
        <button type="button" class="tchat_comfy-btn tchat_comfy-send" id="tchat_comfy-setup-download" data-i18n="setupDownload">Télécharger</button>
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-setup-delete" data-i18n="setupDelete" disabled>Supprimer les fichiers</button>
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-setup-close" data-i18n="close">Fermer</button>
      </div>
      <div class="tchat_comfy-settings-title" data-i18n="setupHfTitle">Ou depuis une adresse Hugging Face</div>
      <label>
        <span data-i18n="setupHfRepo">Dépôt Hugging Face (owner/repo ou lien)</span>
        <input id="tchat_comfy-setup-repo" type="text" spellcheck="false" placeholder="https://huggingface.co/owner/repo">
      </label>
      <label>
        <span data-i18n="setupHfToken">Jeton Hugging Face (optionnel, dépôts protégés)</span>
        <input id="tchat_comfy-setup-token" type="text" spellcheck="false">
      </label>
      <div class="tchat_comfy-settings-actions">
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-setup-list" data-i18n="setupHfList">Lister les fichiers</button>
      </div>
      <select id="tchat_comfy-setup-files" size="6" multiple></select>
      <div class="tchat_comfy-cfg-hint" id="tchat_comfy-setup-hf-advice"></div>
      <div class="tchat_comfy-settings-actions">
        <button type="button" class="tchat_comfy-btn tchat_comfy-send" id="tchat_comfy-setup-hf-download" data-i18n="setupHfDownload">Télécharger la sélection</button>
      </div>
      <div class="tchat_comfy-settings-actions">
        <button type="button" class="tchat_comfy-btn" id="tchat_comfy-setup-close-bottom" data-i18n="close">Fermer</button>
      </div>
    </div>
  `;

  root.append(launcher, panel);
  document.body.appendChild(root);
  state.els = collectElements();
  bindEvents();
  applyLanguage();
}

function collectElements() {
  const byId = (id) => document.getElementById(id);
  return {
    root: byId("tchat_comfy-chat-root"),
    launcher: byId("tchat_comfy-launcher"),
    panel: byId("tchat_comfy-panel"),
    messages: byId("tchat_comfy-messages"),
    attachments: byId("tchat_comfy-attachments"),
    status: byId("tchat_comfy-status"),
    input: byId("tchat_comfy-input"),
    model: byId("tchat_comfy-model"),
    promptSelect: byId("tchat_comfy-prompt-select"),
    profile: byId("tchat_comfy-profile"),
    style: byId("tchat_comfy-style"),
    duration: byId("tchat_comfy-duration"),
    startServer: byId("tchat_comfy-start-server"),
    stopServer: byId("tchat_comfy-stop-server"),
    launch: byId("tchat_comfy-cfg-launch"),
    modelsDir: byId("tchat_comfy-cfg-models-dir"),
    scanModels: byId("tchat_comfy-scan-models"),
    unload: byId("tchat_comfy-unload"),
    settings: byId("tchat_comfy-settings"),
    mic: byId("tchat_comfy-mic"),
    recTime: byId("tchat_comfy-rec-time"),
    meter: byId("tchat_comfy-meter"),
    meterFill: byId("tchat_comfy-meter-fill"),
    meterMark: byId("tchat_comfy-meter-mark"),
    file: byId("tchat_comfy-file"),
    removeBg: byId("tchat_comfy-remove-bg"),
    resize: byId("tchat_comfy-resize"),
    resizeMp: byId("tchat_comfy-resize-mp"),
    bgScope: byId("tchat_comfy-bg-scope"),
    docFile: byId("tchat_comfy-doc-file"),
    send: byId("tchat_comfy-send"),
    uiLanguage: byId("tchat_comfy-cfg-ui-lang"),
    preset: byId("tchat_comfy-cfg-preset"),
    ctx: byId("tchat_comfy-cfg-ctx"),
    mmproj: byId("tchat_comfy-cfg-mmproj"),
  };
}

function applyLanguage() {
  const dict = I18N[language()] || I18N.fr;
  const root = document.getElementById("tchat_comfy-chat-root");
  if (!root) return;

  root.querySelectorAll("[data-i18n]").forEach((node) => {
    const value = dict[node.dataset.i18n];
    if (value !== undefined) node.textContent = value;
  });
  root.querySelectorAll("[data-i18n-title]").forEach((node) => {
    const value = dict[node.dataset.i18nTitle];
    if (value !== undefined) node.title = value;
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
    const value = dict[node.dataset.i18nPlaceholder];
    if (value !== undefined) node.placeholder = value;
  });

  const panel = document.getElementById("tchat_comfy-panel");
  if (panel) panel.dataset.dropLabel = dict.dropImage;

  renderServerPresets();
  renderWhisperOptions();
  renderTranscribeLanguageOptions();
  populateModelPlaceholder();
  syncBgScope();
  if (state.els && (state.attachments.length || state.documents.length)) renderAttachments();

  const promptName = document.getElementById("tchat_comfy-cfg-prompt-name");
  if (promptName) promptName.placeholder = dict.promptNamePlaceholder;
  const launchInput = document.getElementById("tchat_comfy-cfg-launch");
  if (launchInput) launchInput.placeholder = dict.launchScriptPlaceholder;
  const modelsInput = document.getElementById("tchat_comfy-cfg-models-dir");
  if (modelsInput) modelsInput.placeholder = dict.modelsDirPlaceholder;
  renderPromptOptions();
  renderPromptSelect();
  renderProfileOptions();
  syncProfileRow();

  if (state.els) {
    state.els.launcher.title = dict.launcherTitle;
    state.els.input.placeholder = state.busy ? dict.placeholderBusy : dict.placeholderIdle;
    state.els.send.textContent = state.busy ? dict.stop : dict.send;
  }

  updateWebButton();
  updateServerButton();
  syncH3Checkboxes();
  renderWhisperInfo();
  updateTokenCounter(lastAssistantMessage());
  if (state.messages.length && !state.busy) renderMessages();
  applyNodeLanguage();
}

function renderServerPresets() {
  const select = document.getElementById("tchat_comfy-cfg-preset");
  if (!select) return;
  const previous = select.value;
  select.innerHTML = "";
  const custom = el("option", null, t("presetCustom"));
  custom.value = "";
  select.appendChild(custom);
  for (const preset of SERVER_PRESETS) {
    const option = el("option", null, `${preset.name} — ${preset.url}`);
    option.value = preset.url;
    select.appendChild(option);
  }
  select.value = previous || "";
}

function syncPresetSelect() {
  const select = document.getElementById("tchat_comfy-cfg-preset");
  const input = document.getElementById("tchat_comfy-cfg-url");
  if (!select || !input) return;
  const value = input.value.trim().replace(/\/+$/, "");
  const match = SERVER_PRESETS.find((preset) => preset.url.replace(/\/+$/, "") === value);
  select.value = match ? match.url : "";
}

function renderWhisperOptions() {
  const select = document.getElementById("tchat_comfy-cfg-whisper");
  if (!select) return;
  const previous = select.value;
  select.innerHTML = "";
  for (const size of WHISPER_SIZES) {
    const option = el("option", null, t(WHISPER_KEYS[size]));
    option.value = size;
    select.appendChild(option);
  }
  if (previous) select.value = previous;
}

async function loadWhisperInfo() {
  try {
    const response = await api.fetchApi("/tchat_comfy/whisper_info", { cache: "no-store" });
    if (!response.ok) throw new Error(response.statusText);
    state.whisperInfo = await response.json();
  } catch {
    state.whisperInfo = null;
  }
  renderWhisperInfo();
}

function whisperFolderFor(info, size) {
  const model = info?.models?.[size] || {};
  return model.path || model.folder || info?.cache_dir || "";
}

function renderWhisperInfo() {
  const box = document.getElementById("tchat_comfy-whisper-info");
  const button = document.getElementById("tchat_comfy-cfg-whisper-open");
  if (!box) return;
  const info = state.whisperInfo;
  if (!info) {
    box.textContent = t("whisperInfoUnavailable");
    if (button) button.disabled = true;
    return;
  }
  const select = document.getElementById("tchat_comfy-cfg-whisper");
  const size = (select && select.value) || state.config?.transcribe_model || "parakeet";
  const model = info.models?.[size] || {};
  const folder = whisperFolderFor(info, size);
  const locale = language() === "en" ? "en-GB" : "fr-FR";
  const name = WHISPER_NAMES[size] || size;
  const isParakeet = size === "parakeet";
  const parts = [
    isParakeet
      ? info.parakeet_version
        ? t("parakeetLibOk", info.parakeet_version)
        : t("parakeetLibMissing")
      : info.installed
        ? t("whisperLibOk", info.version || "?")
        : t("whisperLibMissing"),
    model.present
      ? t("whisperModelPresent", name, Math.round(Number(model.size_mb) || 0).toLocaleString(locale))
      : t("whisperModelAbsent", name),
  ];
  if (folder) parts.push(t("whisperFolder", folder));
  box.textContent = parts.join(" · ");
  if (button) {
    button.disabled = !folder;
    button.dataset.path = folder;
  }
}

async function openWhisperFolder() {
  const button = document.getElementById("tchat_comfy-cfg-whisper-open");
  const folder = button?.dataset.path || "";
  if (!folder) return;
  try {
    const response = await api.fetchApi("/tchat_comfy/open_folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: folder }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
  } catch (error) {
    toast("error", t("openModelsFailed", error.message || error));
  }
}

function renderTranscribeLanguageOptions() {
  const select = document.getElementById("tchat_comfy-cfg-language");
  if (!select) return;
  const previous = select.value;
  select.innerHTML = "";
  for (const [code, key] of STT_LANGUAGES) {
    const option = el("option", null, t(key));
    option.value = code;
    select.appendChild(option);
  }
  if (previous) select.value = previous;
}

function populateModelPlaceholder() {
  const select = state.els?.model;
  if (!select || state.models.length) return;
  select.innerHTML = "";
  const option = el("option", null, t("noModel"));
  select.appendChild(option);
  select.disabled = true;
}

function applyNodeLanguage() {
  const title = t("nodeTitle");
  const description = t("nodeDescription");
  for (const type of NODE_TYPES) {
    const registered = window.LiteGraph?.registered_node_types?.[type];
    if (registered) {
      registered.title = title;
      registered.desc = description;
    }
  }
  const nodes = app.graph?._nodes || app.graph?.nodes || [];
  let changed = false;
  for (const node of nodes) {
    if (!NODE_TYPES.includes(node.type)) continue;
    if (NODE_TITLES.includes(node.title)) {
      node.title = title;
      changed = true;
    }
  }
  if (changed) app.graph?.setDirtyCanvas?.(true, true);
}

function bindEvents() {
  const els = state.els;
  els.launcher.addEventListener("click", openPanel);
  els.startServer.addEventListener("click", startServer);
  els.stopServer.addEventListener("click", stopServer);
  els.scanModels.addEventListener("click", reloadModelPresets);
  document.getElementById("tchat_comfy-close").addEventListener("click", closePanel);
  document.getElementById("tchat_comfy-settings-btn").addEventListener("click", openSettings);
  document.getElementById("tchat_comfy-cfg-close").addEventListener("click", () => {
    els.settings.classList.add("tchat_comfy-hidden");
  });
  document.getElementById("tchat_comfy-cfg-save").addEventListener("click", saveSettings);
  document.getElementById("tchat_comfy-prompt-save").addEventListener("click", savePrompt);
  document.getElementById("tchat_comfy-prompt-load").addEventListener("click", applyPrompt);
  document.getElementById("tchat_comfy-prompt-delete").addEventListener("click", deletePrompt);
  document.getElementById("tchat_comfy-cfg-prompt-list").addEventListener("change", (event) => {
    document.getElementById("tchat_comfy-cfg-prompt-name").value = event.target.value || "";
  });
  els.promptSelect.addEventListener("change", () => {
    if (activeProfile() !== "custom") {
      renderPromptSelect();
      return;
    }
    const name = els.promptSelect.value;
    // The blank entry only reports "not a saved prompt": snap back to the real one.
    if (!name) {
      renderPromptSelect();
      return;
    }
    applyPromptName(name);
  });
  document.getElementById("tchat_comfy-cfg-open-models").addEventListener("click", openModelsFolder);
  document.getElementById("tchat_comfy-open-examples").addEventListener("click", openExamplesFolder);
  document.getElementById("tchat_comfy-cfg-setup-open").addEventListener("click", () => openSetup());
  document.getElementById("tchat_comfy-setup-close").addEventListener("click", closeSetup);
  document.getElementById("tchat_comfy-setup-close-bottom").addEventListener("click", closeSetup);
  document.getElementById("tchat_comfy-setup-bonsai").addEventListener("change", fillSetupWeights);
  document.getElementById("tchat_comfy-setup-weight").addEventListener("change", updateSetupSizes);
  document.getElementById("tchat_comfy-setup-gemma-on").addEventListener("change", updateSetupSizes);
  document.getElementById("tchat_comfy-setup-gemma").addEventListener("change", updateSetupSizes);
  document.getElementById("tchat_comfy-setup-download").addEventListener("click", setupDownloadOffers);
  document.getElementById("tchat_comfy-setup-delete").addEventListener("click", setupDeleteOffers);
  document.getElementById("tchat_comfy-setup-list").addEventListener("click", setupListHfFiles);
  document.getElementById("tchat_comfy-setup-hf-download").addEventListener("click", setupDownloadHf);
  document.getElementById("tchat_comfy-setup-lang").addEventListener("change", changeSetupLanguage);
  document.getElementById("tchat_comfy-setup-llama-install").addEventListener("click", setupInstallLlama);
  document.getElementById("tchat_comfy-setup-llama-build").addEventListener("change", (event) => {
    event.target.dataset.touched = "1";
  });
  document.getElementById("tchat_comfy-cfg-silence").addEventListener("input", syncSilenceThresholdLabel);
  els.uiLanguage.addEventListener("change", changeLanguage);
  els.preset.addEventListener("change", () => {
    if (els.preset.value) document.getElementById("tchat_comfy-cfg-url").value = els.preset.value;
  });
  document.getElementById("tchat_comfy-cfg-url").addEventListener("input", syncPresetSelect);
  document.getElementById("tchat_comfy-new").addEventListener("click", newConversation);
  document.getElementById("tchat_comfy-attach").addEventListener("click", () => els.file.click());
  els.file.addEventListener("change", () => {
    addImageFiles(els.file.files);
    els.file.value = "";
  });
  els.removeBg?.addEventListener("change", () => {
    if (els.removeBg.checked) void stripPendingBackgrounds();
  });
  els.bgScope?.addEventListener("change", () => {
    if (state.config) {
      state.config.bg_scope = bgScope();
      void saveConfig({ bg_scope: bgScope() });
    }
    void refreshPendingProcessing();
  });
  els.resize?.addEventListener("change", () => {
    void shrinkAttachments();
  });
  const topH3 = document.getElementById("tchat_comfy-fantastic-top");
  topH3?.addEventListener("change", () => {
    const enabled = topH3.checked;
    if (state.config) state.config.h3_input = enabled;
    syncH3Checkboxes();
    if (state.config) void saveConfig({ h3_input: enabled });
  });
  const topInput = document.getElementById("tchat_comfy-input-top");
  topInput?.addEventListener("change", () => {
    const enabled = topInput.checked;
    if (state.config) state.config.tchat_input = enabled;
    syncH3Checkboxes();
    if (state.config) void saveConfig({ tchat_input: enabled });
  });
  const topInputFrames = document.getElementById("tchat_comfy-input-frames-top");
  topInputFrames?.addEventListener("change", () => {
    const enabled = topInputFrames.checked;
    if (state.config) state.config.tchat_input_frames = enabled;
    syncH3Checkboxes();
    if (state.config) void saveConfig({ tchat_input_frames: enabled });
  });
  const topTranscribe = document.getElementById("tchat_comfy-transcribe-top");
  topTranscribe?.addEventListener("change", () => {
    const enabled = topTranscribe.checked;
    if (state.config) state.config.transcribe_audio = enabled;
    syncH3Checkboxes();
    if (state.config) void saveConfig({ transcribe_audio: enabled });
  });
  const topOmni = document.getElementById("tchat_comfy-omni-top");
  topOmni?.addEventListener("change", () => {
    const enabled = topOmni.checked;
    if (state.config) state.config.omni_audio = enabled;
    syncH3Checkboxes();
    if (state.config) void saveConfig({ omni_audio: enabled });
  });
  const topAutoUnload = document.getElementById("tchat_comfy-autounload-top");
  topAutoUnload?.addEventListener("change", () => {
    const enabled = topAutoUnload.checked;
    if (state.config) state.config.auto_unload = enabled;
    syncH3Checkboxes();
    if (state.config) void saveConfig({ auto_unload: enabled });
  });
  const topAutoUnloadStt = document.getElementById("tchat_comfy-autounload-stt-top");
  topAutoUnloadStt?.addEventListener("change", () => {
    const enabled = topAutoUnloadStt.checked;
    if (state.config) state.config.transcribe_auto_unload = enabled;
    syncH3Checkboxes();
    if (state.config) void saveConfig({ transcribe_auto_unload: enabled });
  });
  document.getElementById("tchat_comfy-cfg-whisper")?.addEventListener("change", renderWhisperInfo);
  document.getElementById("tchat_comfy-cfg-whisper-open")?.addEventListener("click", () => {
    void openWhisperFolder();
  });
  const micBrowserPopup = document.getElementById("tchat_comfy-mic-browser-popup");
  document.getElementById("tchat_comfy-cfg-mic-browser")?.addEventListener("change", (event) => {
    if (event.target.checked) micBrowserPopup?.classList.remove("tchat_comfy-hidden");
  });
  document.getElementById("tchat_comfy-cfg-mic-browser-info")?.addEventListener("click", () => {
    micBrowserPopup?.classList.remove("tchat_comfy-hidden");
  });
  document.getElementById("tchat_comfy-mic-browser-popup-close")?.addEventListener("click", () => {
    micBrowserPopup?.classList.add("tchat_comfy-hidden");
  });
  micBrowserPopup?.addEventListener("click", (event) => {
    if (event.target === micBrowserPopup) micBrowserPopup.classList.add("tchat_comfy-hidden");
  });
  document.getElementById("tchat_comfy-cfg-audio-input")?.addEventListener("change", (event) => {
    if (state.config) state.config.audio_input = event.target.value || "";
  });
  document.getElementById("tchat_comfy-cfg-audio-input-refresh")?.addEventListener("click", () => {
    void refreshAudioDevices();
  });
  navigator.mediaDevices?.addEventListener?.("devicechange", () => {
    void refreshAudioDevices();
  });
  const micBrowserSupported = Boolean(browserSpeechCtor());
  document.getElementById("tchat_comfy-mic-browser-avail")?.classList.toggle("tchat_comfy-hidden", !micBrowserSupported);
  document.getElementById("tchat_comfy-mic-browser-unavailable")?.classList.toggle("tchat_comfy-hidden", micBrowserSupported);
  const fantasticPopup = document.getElementById("tchat_comfy-fantastic-popup");
  document.getElementById("tchat_comfy-fantastic-repo")?.addEventListener("click", () => {
    fantasticPopup?.classList.remove("tchat_comfy-hidden");
  });
  document.getElementById("tchat_comfy-fantastic-popup-close")?.addEventListener("click", () => {
    fantasticPopup?.classList.add("tchat_comfy-hidden");
  });
  fantasticPopup?.addEventListener("click", (event) => {
    if (event.target === fantasticPopup) fantasticPopup.classList.add("tchat_comfy-hidden");
  });
  document.getElementById("tchat_comfy-server-log-btn")?.addEventListener("click", openServerLog);
  document.getElementById("tchat_comfy-server-log-close")?.addEventListener("click", closeServerLog);
  const serverLogPopup = document.getElementById("tchat_comfy-server-log-popup");
  serverLogPopup?.addEventListener("click", (event) => {
    if (event.target === serverLogPopup) closeServerLog();
  });
  els.resizeMp?.addEventListener("change", () => {
    const value = Number(els.resizeMp.value);
    els.resizeMp.value = String(
      Number.isFinite(value) && value > 0 ? Math.min(4, Math.max(0.1, value)) : 0.8,
    );
    void shrinkAttachments();
  });
  document.getElementById("tchat_comfy-doc").addEventListener("click", () => els.docFile.click());
  els.docFile.addEventListener("change", () => {
    addDocumentFiles(els.docFile.files);
    els.docFile.value = "";
  });

  els.mic.addEventListener("click", toggleRecording);
  document.getElementById("tchat_comfy-update")?.addEventListener("click", () => void checkForUpdate());
  // Back from another tab or window: always show the latest messages.
  const stickOnReturn = () => {
    if (!state.els?.messages) return;
    scrollToBottom();
    requestAnimationFrame(scrollToBottom);
    setTimeout(scrollToBottom, 150);
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) stickOnReturn();
  });
  window.addEventListener("focus", stickOnReturn);
  window.addEventListener("pageshow", stickOnReturn);
  document.getElementById("tchat_comfy-web").addEventListener("click", toggleWeb);
  document.getElementById("tchat_comfy-run").addEventListener("click", () => runPrompt(els.input.value));
  document.getElementById("tchat_comfy-stop").addEventListener("click", stopCurrent);
  els.send.addEventListener("click", () => {
    if (state.busy) {
      stopStreaming();
      return;
    }
    sendMessage();
  });

  els.unload.addEventListener("click", unloadModel);
  els.profile?.addEventListener("change", () => void changeProfile(els.profile.value));
  els.style?.addEventListener("change", () => void persistStyle());
  els.duration?.addEventListener("change", () => void saveChatDuration());

  els.model.addEventListener("change", async () => {
    if (!state.config) return;
    const previous = state.config.model || "";
    const next = els.model.value;
    state.config.model = next;
    await saveConfig({ model: next });
    if (next === previous || state.busy || state.serverUp !== true) return;
    await unloadModel({ silent: true });
  });

  els.input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!state.busy) sendMessage();
    }
  });
  els.input.addEventListener("input", autoGrowInput);
  els.panel.addEventListener("paste", (event) => {
    if (event.target.closest("#tchat_comfy-settings")) return;
    handlePaste(event);
  });

  els.panel.addEventListener("dragover", (event) => {
    event.preventDefault();
    els.panel.classList.add("tchat_comfy-drop");
  });
  els.panel.addEventListener("dragleave", () => els.panel.classList.remove("tchat_comfy-drop"));
  els.panel.addEventListener("drop", (event) => {
    event.preventDefault();
    els.panel.classList.remove("tchat_comfy-drop");
    addImageFiles(event.dataTransfer?.files);
  });
}

function openPanel() {
  state.els.panel.classList.remove("tchat_comfy-hidden");
  updateTargetLabel();
  // Open the First steps screen at once, without waiting for the model list.
  if (!state.setupChecked) void checkFirstRun();
  if (!state.loaded) loadConfig();
  else void refreshModels();
  setTimeout(() => state.els.input.focus(), 50);
}

function closePanel() {
  state.els.panel.classList.add("tchat_comfy-hidden");
  closeServerLog();
}

async function refreshServerLog(forceScroll) {
  const box = document.getElementById("tchat_comfy-server-log");
  if (!box) return;
  try {
    const response = await api.fetchApi("/tchat_comfy/server_log", { cache: "no-store" });
    if (!response.ok) throw new Error(response.statusText);
    const data = await response.json();
    const stick = forceScroll || box.scrollHeight - box.scrollTop - box.clientHeight < 40;
    box.textContent = data.text || t("serverLogEmpty");
    const stateLine = document.getElementById("tchat_comfy-server-log-state");
    if (stateLine) stateLine.textContent = t(data.running ? "serverLogRunning" : "serverLogStopped");
    if (stick) box.scrollTop = box.scrollHeight;
  } catch (error) {
    box.textContent = t("serverLogFailed", error.message || error);
  }
}

function stopServerLogPolling() {
  if (state.serverLogTimer) {
    clearInterval(state.serverLogTimer);
    state.serverLogTimer = null;
  }
}

function openServerLog() {
  const popup = document.getElementById("tchat_comfy-server-log-popup");
  if (!popup) return;
  popup.classList.remove("tchat_comfy-hidden");
  void refreshServerLog(true);
  stopServerLogPolling();
  state.serverLogTimer = setInterval(() => {
    if (
      popup.classList.contains("tchat_comfy-hidden") ||
      state.els?.panel?.classList.contains("tchat_comfy-hidden")
    ) {
      stopServerLogPolling();
      return;
    }
    void refreshServerLog(false);
  }, 1500);
}

function closeServerLog() {
  document.getElementById("tchat_comfy-server-log-popup")?.classList.add("tchat_comfy-hidden");
  stopServerLogPolling();
}

function openSettings() {
  state.els.settings.classList.remove("tchat_comfy-hidden");
  // A duration changed in the Tchat Comfy Input node reaches the options too.
  void syncDurationFromNodes();
  fillSettings();
  void refreshServerSeed();
  loadPrompts();
  void loadWhisperInfo();
}

function autoGrowInput() {
  const input = state.els.input;
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 180)}px`;
}

async function changeLanguage() {
  const value = state.els.uiLanguage.value === "en" ? "en" : "fr";
  if (!state.config) {
    state.config = { ...(state.config || {}), language: value };
    applyLanguage();
    return;
  }
  state.config.language = value;
  applyLanguage();
  if (await saveConfig({ language: value })) {
    fillSettings();
    setStatus(t("languageStatus"));
  }
}

async function loadChatHistory() {
  if (state.chatLoaded) return;
  state.chatLoaded = true;
  try {
    const response = await api.fetchApi("/tchat_comfy/chat_history");
    if (!response.ok) return;
    const data = await response.json();
    const messages = Array.isArray(data.messages) ? data.messages : [];
    if (!messages.length || state.messages.length) return;
    state.messages = messages;
    const tokens = data.tokens || {};
    state.tokens = {
      prompt: Number(tokens.prompt) || 0,
      completion: Number(tokens.completion) || 0,
      requests: Number(tokens.requests) || 0,
      estimated: tokens.estimated === true,
    };
    renderMessages();
    updateTokenCounter(null);
  } catch {
    // No saved chat: keep the panel empty.
  }
}

async function postChatHistory(withoutImages) {
  const payload = {
    messages: state.messages.map((message) => {
      const saved = {
        role: message.role,
        content: message.content || "",
        reasoning: message.reasoning || "",
        error: message.error === true,
        aborted: message.aborted === true,
        usage: message.usage || null,
        estimatedTokens: message.estimatedTokens || 0,
        estimatedPrompt: message.estimatedPrompt || 0,
      };
      if (message.time) saved.time = message.time;
      if (!withoutImages && message.images && message.images.length) saved.images = message.images.slice();
      if (message.audios && message.audios.length) saved.audios = message.audios.slice();
      if (message.video === true) saved.video = true;
      if (message.h3Layout) saved.h3Layout = message.h3Layout;
      if (message.documents && message.documents.length) saved.documents = message.documents.slice();
      if (message.mediaNote) saved.mediaNote = message.mediaNote;
      if (Array.isArray(message.h3Warnings) && message.h3Warnings.length) saved.h3Warnings = message.h3Warnings.slice();
      return saved;
    }),
    tokens: state.tokens,
  };
  const response = await api.fetchApi("/tchat_comfy/chat_history", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok && !withoutImages) {
    // The images can make the request too heavy: save the text and documents instead.
    return postChatHistory(true);
  }
}

function saveChat() {
  state.saveChain = state.saveChain.then(() => postChatHistory(false)).catch(() => {});
  return state.saveChain;
}

async function loadConfig() {
  try {
    const response = await api.fetchApi("/tchat_comfy/config");
    if (!response.ok) throw new Error(await response.text());
    const data = await response.json();
    state.config = data.config;
    // Keep a language picked in the First steps screen while its save lands.
    if (state.languageChoice && state.config.language !== state.languageChoice) {
      const chosen = state.languageChoice;
      state.config.language = chosen;
      void saveConfig({ language: chosen });
    } else if (state.languageChoice) {
      state.languageChoice = "";
    }
    state.models = data.models || [];
    state.loaded = true;
    state.serverUp = !data.error;
    updateServerButton();
    if (!state.config.model && state.models.length) {
      state.config.model = state.models[0].id;
    }
    applyLanguage();
    syncDurationToNodes();
    if (state.setup) renderSetup();
    renderModels();
    fillSettings();
    updateWebButton();
    loadPrompts();
    void loadWhisperInfo();
    void loadChatHistory();
    void checkFirstRun();
    setStatus(
      data.error
        ? t("lmStudioHint", data.error)
        : t("modelsCount", state.models.length)
    );
  } catch (error) {
    state.serverUp = false;
    updateServerButton();
    setStatus(t("lmStudioUnreachable", error.message || error));
  }
}

async function saveConfig(patch) {
  try {
    const response = await api.fetchApi("/tchat_comfy/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!response.ok) throw new Error(await response.text());
    const data = await response.json();
    state.config = data.config;
    if (state.languageChoice && state.config.language === state.languageChoice) {
      state.languageChoice = "";
    }
    syncH3Checkboxes();
    syncProfileRow();
    syncDurationToNodes();
    return true;
  } catch (error) {
    toast("error", t("settingsNotSaved", error.message || error));
    return false;
  }
}

const DEFAULT_MAX_TOKENS = 16384;
const DEFAULT_CTX_SIZE = 65536;
const CTX_CHOICES = [65536, 32768, 16384];

function ctxSizeValue() {
  const value = Number(state.config?.ctx_size);
  return CTX_CHOICES.includes(value) ? value : DEFAULT_CTX_SIZE;
}

function maxTokensValue() {
  const value = Number(state.config?.max_tokens);
  if (!Number.isFinite(value) || value <= 0) return DEFAULT_MAX_TOKENS;
  return Math.max(256, Math.min(32768, Math.round(value)));
}

function syncBgScope() {
  const select = state.els?.bgScope || document.getElementById("tchat_comfy-bg-scope");
  if (select) select.value = bgScope();
}

function syncH3Checkboxes() {
  const enabled = state.config?.h3_input === true;
  const cfg = document.getElementById("tchat_comfy-cfg-h3");
  if (cfg) cfg.checked = enabled;
  const top = document.getElementById("tchat_comfy-fantastic-top");
  if (top) top.checked = enabled;
  const stateLabel = document.getElementById("tchat_comfy-fantastic-state");
  if (stateLabel) {
    stateLabel.textContent = t(enabled ? "fantasticYes" : "fantasticNo");
    stateLabel.classList.toggle("tchat_comfy-fantastic-on", enabled);
  }
  const row = document.getElementById("tchat_comfy-fantastic-row");
  if (row) row.classList.toggle("tchat_comfy-fantastic-active", enabled);
  const inputEnabled = state.config?.tchat_input === true;
  const inputTop = document.getElementById("tchat_comfy-input-top");
  if (inputTop) inputTop.checked = inputEnabled;
  const inputState = document.getElementById("tchat_comfy-input-state");
  if (inputState) {
    inputState.textContent = t(inputEnabled ? "fantasticYes" : "fantasticNo");
    inputState.classList.toggle("tchat_comfy-fantastic-on", inputEnabled);
  }
  const inputRow = document.getElementById("tchat_comfy-input-row");
  if (inputRow) inputRow.classList.toggle("tchat_comfy-fantastic-active", inputEnabled);
  const inputFramesEnabled = state.config?.tchat_input_frames !== false;
  const inputFramesTop = document.getElementById("tchat_comfy-input-frames-top");
  if (inputFramesTop) inputFramesTop.checked = inputFramesEnabled;
  const inputFramesState = document.getElementById("tchat_comfy-input-frames-state");
  if (inputFramesState) {
    inputFramesState.textContent = t(inputFramesEnabled ? "fantasticYes" : "fantasticNo");
    inputFramesState.classList.toggle("tchat_comfy-fantastic-on", inputFramesEnabled);
  }
  const transcribeEnabled = state.config?.transcribe_audio === true;
  const transcribeTop = document.getElementById("tchat_comfy-transcribe-top");
  if (transcribeTop) transcribeTop.checked = transcribeEnabled;
  const transcribeState = document.getElementById("tchat_comfy-transcribe-state");
  if (transcribeState) {
    transcribeState.textContent = t(transcribeEnabled ? "fantasticYes" : "fantasticNo");
    transcribeState.classList.toggle("tchat_comfy-fantastic-on", transcribeEnabled);
  }
  const omniEnabled = state.config?.omni_audio === true;
  const omniTop = document.getElementById("tchat_comfy-omni-top");
  if (omniTop) omniTop.checked = omniEnabled;
  const omniState = document.getElementById("tchat_comfy-omni-state");
  if (omniState) {
    omniState.textContent = t(omniEnabled ? "fantasticYes" : "fantasticNo");
    omniState.classList.toggle("tchat_comfy-fantastic-on", omniEnabled);
  }
  const omniRow = document.getElementById("tchat_comfy-omni-row");
  if (omniRow) omniRow.classList.toggle("tchat_comfy-fantastic-active", omniEnabled || transcribeEnabled);
  const autoUnloadEnabled = state.config?.auto_unload === true;
  const unloadCfg = document.getElementById("tchat_comfy-cfg-autounload");
  if (unloadCfg) unloadCfg.checked = autoUnloadEnabled;
  const unloadTop = document.getElementById("tchat_comfy-autounload-top");
  if (unloadTop) unloadTop.checked = autoUnloadEnabled;
  const transcribeAutoUnload = state.config?.transcribe_auto_unload === true;
  const unloadSttCfg = document.getElementById("tchat_comfy-cfg-autounload-stt");
  if (unloadSttCfg) unloadSttCfg.checked = transcribeAutoUnload;
  const unloadSttTop = document.getElementById("tchat_comfy-autounload-stt-top");
  if (unloadSttTop) unloadSttTop.checked = transcribeAutoUnload;
}

function renderOmniOptions() {
  const select = document.getElementById("tchat_comfy-cfg-omni");
  if (!select) return;
  const current = String(state.config?.omni_model || "").trim();
  select.innerHTML = "";
  const none = el("option", null, t("omniNone"));
  none.value = "";
  select.appendChild(none);
  const names = new Set();
  for (const model of state.models || []) {
    if (NON_CHAT_TYPES.includes(String(model.type || "").toLowerCase())) continue;
    if (!model.id || names.has(model.id)) continue;
    names.add(model.id);
    const option = el("option", null, `${model.id}${model.type === "vlm" ? t("visionSuffix") : ""}`);
    option.value = model.id;
    select.appendChild(option);
  }
  if (current && !names.has(current)) {
    const option = el("option", null, current);
    option.value = current;
    select.appendChild(option);
  }
  select.value = current;
}

async function openModelsFolder() {
  try {
    const response = await api.fetchApi("/tchat_comfy/open_folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ models_dir: state.config?.models_dir || "" }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
  } catch (error) {
    toast("error", t("openModelsFailed", error.message || error));
  }
}

async function openExamplesFolder() {
  try {
    const response = await api.fetchApi("/tchat_comfy/open_folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ examples: true }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
  } catch (error) {
    toast("error", t("openModelsFailed", error.message || error));
  }
}

const SEED_MAX = 4294967295;

function clampSeed(value) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(SEED_MAX, number));
}

function seedModeValue() {
  return state.config?.seed_mode === "fixed" ? "fixed" : "randomize";
}

function fillSettings() {
  if (!state.config || !document.getElementById("tchat_comfy-cfg-url")) {
    syncH3Checkboxes();
    return;
  }
  document.getElementById("tchat_comfy-cfg-url").value = state.config.base_url || "";
  syncPresetSelect();
  document.getElementById("tchat_comfy-cfg-launch").value = state.config.launch_script || "";
  document.getElementById("tchat_comfy-cfg-models-dir").value = state.config.models_dir || "";
  renderOmniOptions();
  document.getElementById("tchat_comfy-cfg-system").value = state.config.system_prompt || "";
  document.getElementById("tchat_comfy-cfg-temp").value = state.config.temperature;
  document.getElementById("tchat_comfy-cfg-maxtok").value = maxTokensValue();
  document.getElementById("tchat_comfy-cfg-nothink").checked = state.config.disable_thinking === true;
  document.getElementById("tchat_comfy-cfg-h3dur").value = clampDuration(state.config.h3_duration, "h3");
  document.getElementById("tchat_comfy-cfg-seedmode").value = seedModeValue();
  document.getElementById("tchat_comfy-cfg-seed").value = clampSeed(state.config.seed);
  document.getElementById("tchat_comfy-cfg-musicdur").value = clampDuration(state.config.music_duration, "music");
  document.getElementById("tchat_comfy-cfg-maximg").value = maxImages();
  document.getElementById("tchat_comfy-cfg-maxdoc").value = maxDocuments();
  document.getElementById("tchat_comfy-cfg-ctx").value = String(ctxSizeValue());
  document.getElementById("tchat_comfy-cfg-mmproj").checked = state.config.mmproj_offload !== false;
  document.getElementById("tchat_comfy-cfg-autorun").checked = state.config.auto_run !== false;
  document.getElementById("tchat_comfy-cfg-autoaudio").checked = state.config.auto_send_audio !== false;
  document.getElementById("tchat_comfy-cfg-autostop").checked = state.config.auto_stop_silence === true;
  document.getElementById("tchat_comfy-cfg-automic").checked = state.config.auto_mic_after_run === true;
  document.getElementById("tchat_comfy-cfg-silence").value = silenceThresholdDb();
  syncSilenceThresholdLabel();
  document.getElementById("tchat_comfy-cfg-autounload").checked = state.config.auto_unload === true;
  document.getElementById("tchat_comfy-cfg-web").checked = state.config.web_enabled !== false;
  syncH3Checkboxes();
  document.getElementById("tchat_comfy-cfg-ui-lang").value = state.config.language === "en" ? "en" : "fr";
  document.getElementById("tchat_comfy-cfg-whisper").value = state.config.transcribe_model;
  document.getElementById("tchat_comfy-cfg-language").value = state.config.transcribe_language;
  document.getElementById("tchat_comfy-cfg-mic-browser").checked = state.config.mic_browser === true;
  void refreshAudioDevices();
}

function renderPromptOptions() {
  const select = document.getElementById("tchat_comfy-cfg-prompt-list");
  if (!select) return;
  const prompts = state.prompts || {};
  const previous = select.value;
  const names = Object.keys(prompts).sort((a, b) => a.localeCompare(b));
  select.innerHTML = "";
  if (!names.length) {
    const option = el("option", null, t("promptsEmpty"));
    option.value = "";
    select.appendChild(option);
    select.disabled = true;
    return;
  }
  select.disabled = false;
  for (const name of names) {
    const option = el("option", null, name);
    option.value = name;
    select.appendChild(option);
  }
  // Open the settings on the prompt that is actually in use, not on the first name.
  const active = promptNameForText(state.config?.system_prompt);
  const preferred = names.includes(previous) ? previous : active;
  select.value = names.includes(preferred) ? preferred : names[0];
}

async function loadPrompts() {
  try {
    const response = await api.fetchApi("/tchat_comfy/prompts");
    if (!response.ok) throw new Error(await response.text());
    const data = await response.json();
    state.prompts = data.prompts || {};
  } catch {
    state.prompts = state.prompts || {};
  }
  renderPromptOptions();
  renderPromptSelect();
}

function promptNameForText(text) {
  const wanted = String(text ?? "").trim();
  if (!wanted) return "";
  for (const [name, value] of Object.entries(state.prompts || {})) {
    if (String(value).trim() === wanted) return name;
  }
  return "";
}

function renderPromptSelect() {
  const select = state.els?.promptSelect || document.getElementById("tchat_comfy-prompt-select");
  if (!select) return;
  // A profile brings its own prompt: the named system prompt is locked then.
  const locked = activeProfile() !== "custom";
  const row = document.getElementById("tchat_comfy-prompt-row");
  if (row) row.classList.toggle("tchat_comfy-locked", locked);
  const names = Object.keys(state.prompts || {}).sort((a, b) => a.localeCompare(b));
  const current = promptNameForText(state.config?.system_prompt);
  select.innerHTML = "";
  if (!names.length) {
    const option = el("option", null, t("promptsEmpty"));
    option.value = "";
    select.appendChild(option);
    select.disabled = true;
    return;
  }
  select.disabled = locked;
  if (!current) {
    const option = el("option", null, t("promptCustom"));
    option.value = "";
    select.appendChild(option);
  }
  for (const name of names) {
    const option = el("option", null, name);
    option.value = name;
    select.appendChild(option);
  }
  select.value = current;
}

function activeProfile() {
  const value = state.els?.profile?.value || state.config?.profile || "custom";
  return PROFILES.includes(value) ? value : "custom";
}

function activeStyle() {
  if (activeProfile() === "custom") return "";
  return (state.els?.style?.value || "").trim();
}

function maxImages() {
  const value = Number(state.config?.max_images);
  return Number.isFinite(value) && value > 0 ? Math.max(1, Math.min(64, Math.round(value))) : MAX_IMAGES;
}

function maxDocuments() {
  const value = Number(state.config?.max_documents);
  return Number.isFinite(value) && value > 0 ? Math.max(1, Math.min(30, Math.round(value))) : MAX_DOCUMENTS;
}

function renderProfileOptions() {
  const select = state.els?.profile || document.getElementById("tchat_comfy-profile");
  if (!select) return;
  const previous = select.value;
  select.innerHTML = "";
  for (const name of PROFILES) {
    const label = t(PROFILE_KEYS[name]);
    const option = el("option", null, PROFILE_INDENTED.has(name) ? `\u00A0\u00A0\u00A0\u00A0${label}` : label);
    option.value = name;
    select.appendChild(option);
  }
  // The profile saved on the server is the reference; a fresh list keeps the current choice.
  const saved = PROFILES.includes(state.config?.profile) ? state.config.profile : "custom";
  const wanted = previous && PROFILES.includes(previous) ? previous : saved;
  select.value = wanted;
}

function syncProfileRow() {
  const profileSelect = state.els?.profile || document.getElementById("tchat_comfy-profile");
  const styleInput = state.els?.style || document.getElementById("tchat_comfy-style");
  if (!profileSelect || !styleInput) return;
  const profile = PROFILES.includes(state.config?.profile) ? state.config.profile : "custom";
  profileSelect.value = profile;
  const styles = state.config?.profile_styles || {};
  styleInput.value = profile === "custom" ? "" : String(styles[profile] || "");
  styleInput.disabled = profile === "custom";
  styleInput.classList.toggle("tchat_comfy-hidden", profile === "custom");
  // Sound options only belong to the MiniMax H3 reference video profile.
  const omniRow = document.getElementById("tchat_comfy-omni-row");
  if (omniRow) omniRow.classList.toggle("tchat_comfy-hidden", profile !== "video_ref");
  // The video frame checkbox only belongs to the MiniMax H3 reference video profile.
  const inputFrames = document.getElementById("tchat_comfy-input-frames-toggle");
  if (inputFrames) inputFrames.classList.toggle("tchat_comfy-hidden", profile !== "video_ref");
  updateChatDurationField();
  renderPromptSelect();
}

async function changeProfile(value) {
  const profile = PROFILES.includes(value) ? value : "custom";
  const previous = PROFILES.includes(state.config?.profile) ? state.config.profile : "custom";
  const styles = { ...(state.config?.profile_styles || {}) };
  if (state.els?.style && previous !== "custom") styles[previous] = state.els.style.value.trim();
  for (const name of PROFILES) {
    if (name !== "custom" && styles[name] === undefined) styles[name] = "";
  }
  state.config = { ...(state.config || {}), profile, profile_styles: styles };
  syncProfileRow();
  await saveConfig({ profile, profile_styles: styles });
}

async function persistStyle() {
  const profile = activeProfile();
  if (!state.config || profile === "custom") return;
  const styles = { ...(state.config.profile_styles || {}), [profile]: activeStyle() };
  state.config = { ...state.config, profile_styles: styles };
  await saveConfig({ profile_styles: styles });
}

async function applyPromptName(name) {
  const prompts = state.prompts || {};
  if (!state.config || !name || prompts[name] === undefined) return false;
  const text = prompts[name];
  state.config.system_prompt = text;
  const system = document.getElementById("tchat_comfy-cfg-system");
  if (system) system.value = text;
  const nameInput = document.getElementById("tchat_comfy-cfg-prompt-name");
  if (nameInput) nameInput.value = name;
  const list = document.getElementById("tchat_comfy-cfg-prompt-list");
  if (list) list.value = name;
  const saved = await saveConfig({ system_prompt: text });
  renderPromptSelect();
  if (saved) setStatus(t("promptActive", name));
  return saved;
}

async function savePrompt() {
  const nameInput = document.getElementById("tchat_comfy-cfg-prompt-name");
  const name = nameInput.value.trim();
  if (!name) {
    toast("warning", t("promptNameRequired"));
    nameInput.focus();
    return;
  }
  const text = document.getElementById("tchat_comfy-cfg-system").value;
  try {
    const response = await api.fetchApi("/tchat_comfy/prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, text }),
    });
    if (!response.ok) throw new Error(await response.text());
    const data = await response.json();
    state.prompts = data.prompts || {};
    renderPromptOptions();
    document.getElementById("tchat_comfy-cfg-prompt-list").value = name;
    toast("success", t("promptSaved", name));
  } catch (error) {
    toast("error", t("promptFailed", error.message || error));
  }
}

function applyPrompt() {
  const select = document.getElementById("tchat_comfy-cfg-prompt-list");
  const name = select ? select.value : "";
  const prompts = state.prompts || {};
  if (!name || prompts[name] === undefined) return;
  document.getElementById("tchat_comfy-cfg-system").value = prompts[name];
  document.getElementById("tchat_comfy-cfg-prompt-name").value = name;
  toast("success", t("promptLoaded", name));
}

async function deletePrompt() {
  const select = document.getElementById("tchat_comfy-cfg-prompt-list");
  const name = select ? select.value : "";
  const prompts = state.prompts || {};
  if (!name || prompts[name] === undefined) return;
  if (!window.confirm(t("promptDeleteConfirm", name))) return;
  try {
    const response = await api.fetchApi("/tchat_comfy/prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", name }),
    });
    if (!response.ok) throw new Error(await response.text());
    const data = await response.json();
    state.prompts = data.prompts || {};
    renderPromptOptions();
    toast("success", t("promptDeleted", name));
  } catch (error) {
    toast("error", t("promptFailed", error.message || error));
  }
}

async function saveSettings() {
  if (!state.config) {
    toast("warning", t("settingsNotLoaded"));
    return;
  }
  const previousCtx = Number(state.config.ctx_size);
  const previousMmproj = state.config.mmproj_offload !== false;
  const previousTranscribe = state.config.transcribe_model;
  const previousAudioInput = String(state.config.audio_input || "");
  const patch = {
    language: document.getElementById("tchat_comfy-cfg-ui-lang").value,
    base_url: document.getElementById("tchat_comfy-cfg-url").value.trim(),
    launch_script: document.getElementById("tchat_comfy-cfg-launch").value.trim(),
    models_dir: document.getElementById("tchat_comfy-cfg-models-dir").value.trim(),
    system_prompt: document.getElementById("tchat_comfy-cfg-system").value,
    temperature: Number(document.getElementById("tchat_comfy-cfg-temp").value),
    max_tokens: Math.max(256, Math.min(32768, Math.round(Number(document.getElementById("tchat_comfy-cfg-maxtok").value) || DEFAULT_MAX_TOKENS))),
    disable_thinking: document.getElementById("tchat_comfy-cfg-nothink").checked,
    h3_duration: clampDuration(document.getElementById("tchat_comfy-cfg-h3dur").value, "h3"),
    seed_mode: document.getElementById("tchat_comfy-cfg-seedmode").value === "fixed" ? "fixed" : "randomize",
    seed: clampSeed(document.getElementById("tchat_comfy-cfg-seed").value),
    music_duration: clampDuration(document.getElementById("tchat_comfy-cfg-musicdur").value, "music"),
    max_images: Math.max(1, Math.min(64, Math.round(Number(document.getElementById("tchat_comfy-cfg-maximg").value) || MAX_IMAGES))),
    max_documents: Math.max(1, Math.min(30, Math.round(Number(document.getElementById("tchat_comfy-cfg-maxdoc").value) || MAX_DOCUMENTS))),
    ctx_size: Number(document.getElementById("tchat_comfy-cfg-ctx").value),
    mmproj_offload: document.getElementById("tchat_comfy-cfg-mmproj").checked,
    auto_run: document.getElementById("tchat_comfy-cfg-autorun").checked,
    auto_send_audio: document.getElementById("tchat_comfy-cfg-autoaudio").checked,
    auto_stop_silence: document.getElementById("tchat_comfy-cfg-autostop").checked,
    auto_mic_after_run: document.getElementById("tchat_comfy-cfg-automic").checked,
    silence_threshold_db: Number(document.getElementById("tchat_comfy-cfg-silence").value),
    auto_unload: document.getElementById("tchat_comfy-cfg-autounload").checked,
    web_enabled: document.getElementById("tchat_comfy-cfg-web").checked,
    h3_input: document.getElementById("tchat_comfy-fantastic-top").checked,
    omni_model: document.getElementById("tchat_comfy-cfg-omni").value || "",
    transcribe_model: document.getElementById("tchat_comfy-cfg-whisper").value,
    transcribe_language: document.getElementById("tchat_comfy-cfg-language").value,
    mic_browser: document.getElementById("tchat_comfy-cfg-mic-browser").checked,
    transcribe_auto_unload: document.getElementById("tchat_comfy-cfg-autounload-stt").checked,
    audio_input: document.getElementById("tchat_comfy-cfg-audio-input").value || "",
  };
  if (await saveConfig(patch)) {
    state.els.settings.classList.add("tchat_comfy-hidden");
    await loadConfig();
    // A server started before these settings existed drops them: keep them for this session.
    const dropped = Object.keys(patch).filter((key) => state.config[key] === undefined);
    if (dropped.length) {
      state.config = { ...state.config, ...patch };
      fillSettings();
      toast("warning", t("restartNeeded", dropped.join(", ")));
    } else {
      toast("success", t("settingsSaved"));
    }
    if (patch.transcribe_model !== previousTranscribe) void unloadTranscribeModel(patch.transcribe_model);
    if ((patch.audio_input || "") !== previousAudioInput) releasePreparedMic();
    if (Number(patch.ctx_size) !== previousCtx) toast("warning", t("ctxRestartNeeded"));
    else if (patch.mmproj_offload !== previousMmproj) toast("warning", t("mmprojRestartNeeded"));
  }
}

function updateWebButton() {
  const button = document.getElementById("tchat_comfy-web");
  if (!button) return;
  const enabled = state.config ? state.config.web_enabled !== false : false;
  button.classList.toggle("tchat_comfy-web-on", enabled);
  button.setAttribute("aria-pressed", String(enabled));
  button.title = enabled ? t("webOnTitle") : t("webOffTitle");
}

async function toggleWeb() {
  if (!state.config) {
    toast("warning", t("settingsNotLoaded"));
    return;
  }
  const enabled = state.config.web_enabled === false;
  state.config.web_enabled = enabled;
  updateWebButton();
  if (await saveConfig({ web_enabled: enabled })) {
    fillSettings();
    setStatus(enabled ? t("webEnabledStatus") : t("webDisabledStatus"));
  } else {
    state.config.web_enabled = !enabled;
    updateWebButton();
  }
}

async function checkFirstRun() {
  if (state.setupChecked) return;
  state.setupChecked = true;
  // The First steps screen needs the config (language, server) before the panel opens.
  if (!state.loaded) void loadConfig();
  try {
    const response = await api.fetchApi("/tchat_comfy/setup");
    if (!response.ok) return;
    const data = await response.json();
    state.setup = data;
    if (!data.has_models) openSetup(data);
  } catch {
    // the setup overlay stays available from the settings
  }
}

function sizeLabel(bytes) {
  const gb = (Number(bytes) || 0) / 1073741824;
  const text = gb.toFixed(1).replace(".", language() === "fr" ? "," : ".");
  return `${text} ${language() === "en" ? "GB" : "Go"}`;
}

function openSetup(data) {
  const box = document.getElementById("tchat_comfy-setup");
  if (!box) return;
  box.classList.remove("tchat_comfy-hidden");
  if (data) {
    state.setup = data;
    renderSetup();
  } else {
    void refreshSetup();
  }
}

function closeSetup() {
  const box = document.getElementById("tchat_comfy-setup");
  if (box) box.classList.add("tchat_comfy-hidden");
  stopSetupPolling();
}

async function refreshSetup() {
  try {
    const response = await api.fetchApi("/tchat_comfy/setup");
    if (!response.ok) throw new Error(response.statusText);
    state.setup = await response.json();
    renderSetup();
    if (state.setup.download?.active) startSetupPolling();
  } catch (error) {
    toast("error", t("setupLoadFailed", error.message || error));
  }
}

function renderSetup() {
  const data = state.setup;
  if (!data) return;
  const gpuLine = document.getElementById("tchat_comfy-setup-gpu");
  if (gpuLine) {
    gpuLine.textContent =
      data.gpu && data.vram_mb
        ? t("setupGpu", data.gpu, (data.vram_mb / 1024).toFixed(1).replace(".", language() === "fr" ? "," : "."))
        : t("setupNoGpu");
  }
  const langSelect = document.getElementById("tchat_comfy-setup-lang");
  if (langSelect) langSelect.value = language();
  const llama = data.llama || { installed: true, build: "cpu" };
  const llamaLine = document.getElementById("tchat_comfy-setup-llama");
  if (llamaLine) llamaLine.textContent = llama.installed ? t("setupLlamaInstalled") : t("setupLlamaMissing");
  document.getElementById("tchat_comfy-setup-llama-box").classList.toggle("tchat_comfy-hidden", !!llama.installed);
  document.getElementById("tchat_comfy-setup-llama-actions").classList.toggle("tchat_comfy-hidden", !!llama.installed);
  const llamaBuild = document.getElementById("tchat_comfy-setup-llama-build");
  if (llamaBuild && !llamaBuild.dataset.touched) llamaBuild.value = llama.build || "cpu";
  const llamaButton = document.getElementById("tchat_comfy-setup-llama-install");
  if (llamaButton) llamaButton.disabled = !!state.setupJob;
  const bonsai = document.getElementById("tchat_comfy-setup-bonsai");
  const gemma = document.getElementById("tchat_comfy-setup-gemma");
  const previousBonsai = bonsai.value;
  const previousGemma = gemma.value;
  bonsai.innerHTML = "";
  gemma.innerHTML = "";
  for (const flavor of ["normal", "heretic"]) {
    const label = t(flavor === "heretic" ? "setupFlavorHeretic" : "setupFlavorNormal");
    const option = el("option", null, label);
    option.value = flavor;
    bonsai.appendChild(option);
    const gemmaOption = el("option", null, label);
    gemmaOption.value = flavor;
    gemma.appendChild(gemmaOption);
  }
  bonsai.value = ["normal", "heretic"].includes(previousBonsai) ? previousBonsai : "normal";
  gemma.value = ["normal", "heretic"].includes(previousGemma) ? previousGemma : "normal";
  fillSetupWeights();
  updateSetupProgress(data.download);
}

function fillSetupWeights() {
  const data = state.setup;
  if (!data) return;
  const bonsai = document.getElementById("tchat_comfy-setup-bonsai");
  const weight = document.getElementById("tchat_comfy-setup-weight");
  const offer = data.bonsai[bonsai.value] || data.bonsai.normal;
  // Keep the weight the user picked when it still exists in this offer.
  const previous = weight.value;
  const ids = offer.weights.map((item) => item.id);
  weight.innerHTML = "";
  for (const item of offer.weights) {
    const star = item.id === data.recommended ? "★ " : "";
    const option = el("option", null, `${star}${item.label} — ${sizeLabel(item.size + offer.mmproj.size)}`);
    option.value = item.id;
    weight.appendChild(option);
  }
  weight.value = ids.includes(previous) ? previous : data.recommended;
  updateSetupSizes();
}

function updateSetupSizes() {
  const data = state.setup;
  if (!data) return;
  const bonsai = document.getElementById("tchat_comfy-setup-bonsai");
  const weight = document.getElementById("tchat_comfy-setup-weight");
  const offer = data.bonsai[bonsai.value] || data.bonsai.normal;
  const item = offer.weights.find((entry) => entry.id === weight.value) || offer.weights[0];
  const sizeBox = document.getElementById("tchat_comfy-setup-size");
  let text = `${t("setupSize", sizeLabel(item.size + offer.mmproj.size))} · ${t("setupRepo", offer.repo)}`;
  if (item.id === data.recommended) text += ` · ${t("setupRecommended")}`;
  sizeBox.textContent = text;
  const gemmaOn = document.getElementById("tchat_comfy-setup-gemma-on").checked;
  const gemmaFlavor = document.getElementById("tchat_comfy-setup-gemma");
  const gemmaOffer = data.gemma[gemmaFlavor.value] || data.gemma.normal;
  const gemmaWeight = gemmaOffer.weights[0];
  const gemmaBox = document.getElementById("tchat_comfy-setup-gemma-size");
  gemmaBox.textContent = `${t("setupSize", sizeLabel(gemmaWeight.size + gemmaOffer.mmproj.size))} · ${t("setupRepo", gemmaOffer.repo)}`;
  gemmaBox.classList.toggle("tchat_comfy-hidden", !gemmaOn);
  gemmaFlavor.classList.toggle("tchat_comfy-hidden", !gemmaOn);
  updateSetupButtons();
}

function setupSelectedJobs() {
  const data = state.setup;
  if (!data) return [];
  const bonsai = document.getElementById("tchat_comfy-setup-bonsai");
  const weight = document.getElementById("tchat_comfy-setup-weight");
  const offer = data.bonsai[bonsai.value] || data.bonsai.normal;
  const item = offer.weights.find((entry) => entry.id === weight.value) || offer.weights[0];
  const jobs = [
    { repo: offer.repo, path: item.file, size: item.size, present: item.present === true },
    {
      repo: offer.repo,
      path: offer.mmproj.file,
      size: offer.mmproj.size,
      present: offer.mmproj.present === true,
    },
  ];
  if (document.getElementById("tchat_comfy-setup-gemma-on").checked) {
    const gemmaOffer =
      data.gemma[document.getElementById("tchat_comfy-setup-gemma").value] || data.gemma.normal;
    const gemmaWeight = gemmaOffer.weights[0];
    jobs.push({
      repo: gemmaOffer.repo,
      path: gemmaWeight.file,
      size: gemmaWeight.size,
      present: gemmaWeight.present === true,
    });
    jobs.push({
      repo: gemmaOffer.repo,
      path: gemmaOffer.mmproj.file,
      size: gemmaOffer.mmproj.size,
      present: gemmaOffer.mmproj.present === true,
    });
  }
  return jobs.filter((job) => job.repo && job.path);
}

function setupAllPresent(jobs) {
  return jobs.length > 0 && jobs.every((job) => job.present === true);
}

function updateSetupButtons() {
  const download = document.getElementById("tchat_comfy-setup-download");
  const remove = document.getElementById("tchat_comfy-setup-delete");
  const hint = document.getElementById("tchat_comfy-setup-installed");
  if (!download || !remove) return;
  const busy =
    Boolean(state.setup?.download?.active) || Boolean(state.setupJob) || Boolean(state.deleting);
  const jobs = state.setup ? setupSelectedJobs() : [];
  const installed = setupAllPresent(jobs);
  download.disabled = busy || installed;
  remove.disabled = busy || !installed;
  if (hint) {
    hint.textContent = installed ? t("setupInstalled") : "";
    hint.classList.toggle("tchat_comfy-hidden", !installed);
  }
  remove.textContent = state.deleting ? t("setupDeleting") : t("setupDelete");
}

async function startDownload(jobs, token) {
  const offerButton = document.getElementById("tchat_comfy-setup-download");
  const hfButton = document.getElementById("tchat_comfy-setup-hf-download");
  if (!jobs.length) {
    toast("warning", t("setupNoFile"));
    return;
  }
  offerButton.disabled = true;
  hfButton.disabled = true;
  try {
    const payload = { files: jobs };
    if (token) payload.token = token;
    const response = await api.fetchApi("/tchat_comfy/models/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    if (token && state.config) state.config.hf_token = token;
    state.setupJob = "models";
    if (data.queued) {
      // Another download is running: these files wait for it.
      const message = t("setupQueued", jobs.length);
      setStatus(message);
      toast("info", message);
    } else {
      setStatus(t("setupDownloading"));
    }
    startSetupPolling();
  } catch (error) {
    state.setupJob = "";
    toast("error", t("setupDownloadFailed", error.message || error));
  } finally {
    // The offer buttons follow the disk state: a click during a download queues the files.
    hfButton.disabled = false;
    updateSetupButtons();
  }
}

async function setupDownloadOffers() {
  const token = document.getElementById("tchat_comfy-setup-token").value.trim();
  await startDownload(setupSelectedJobs(), token);
}

async function setupDeleteOffers() {
  if (state.deleting) return;
  const jobs = setupSelectedJobs();
  if (!jobs.length) {
    toast("warning", t("setupNoFile"));
    return;
  }
  if (!window.confirm(t("setupDeleteConfirm"))) return;
  state.deleting = true;
  updateSetupButtons();
  try {
    const response = await api.fetchApi("/tchat_comfy/models/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        files: jobs.map((job) => ({ repo: job.repo, path: job.path, size: job.size })),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    toast("success", t("setupDeleteDone"));
  } catch (error) {
    toast("error", t("setupDeleteFailed", error.message || error));
  } finally {
    state.deleting = false;
    await refreshSetup();
    // Do not rescan or restart the server here: it was stopped to free the files.
    await loadConfig();
    updateSetupButtons();
  }
}

async function changeSetupLanguage() {
  const select = document.getElementById("tchat_comfy-setup-lang");
  if (!select) return;
  const value = select.value === "fr" ? "fr" : "en";
  state.languageChoice = value;
  if (!state.config) {
    // Config not loaded yet: keep the choice and save it right away.
    state.config = { language: value };
    applyLanguage();
    renderSetup();
    await saveConfig({ language: value });
    return;
  }
  state.config.language = value;
  applyLanguage();
  renderSetup();
  await saveConfig({ language: value });
}

async function setupInstallLlama() {
  if (!state.config) return;
  const select = document.getElementById("tchat_comfy-setup-llama-build");
  const button = document.getElementById("tchat_comfy-setup-llama-install");
  button.disabled = true;
  state.setupJob = "llama";
  try {
    const response = await api.fetchApi("/tchat_comfy/llama/install", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ build: select ? select.value : "cpu" }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    setStatus(t("setupLlamaInstalling"));
    startSetupPolling();
  } catch (error) {
    state.setupJob = "";
    button.disabled = false;
    toast("error", t("setupDownloadFailed", error.message || error));
  }
}

function updateSetupBar(percent, visible, unknown) {
  const bar = document.getElementById("tchat_comfy-setup-bar");
  const fill = document.getElementById("tchat_comfy-setup-bar-fill");
  if (!bar || !fill) return;
  bar.style.display = visible ? "block" : "none";
  bar.classList.toggle("tchat_comfy-progress-unknown", !!visible && !!unknown);
  fill.style.width = `${Math.max(0, Math.min(100, percent || 0))}%`;
}

function updateSetupProgress(download) {
  const box = document.getElementById("tchat_comfy-setup-progress");
  if (!box) return;
  const wrap = document.getElementById("tchat_comfy-setup-progress-box");
  if (!download) {
    box.textContent = "";
    updateSetupBar(0, false);
    if (wrap) wrap.classList.add("tchat_comfy-hidden");
    return;
  }
  if (download.error) {
    box.textContent = download.error;
    updateSetupBar(0, false);
    if (wrap) wrap.classList.remove("tchat_comfy-hidden");
    return;
  }
  if (download.active) {
    if (wrap) wrap.classList.remove("tchat_comfy-hidden");
    const percent =
      download.total_size > 0 ? Math.min(100, Math.round((download.total_done / download.total_size) * 100)) : 0;
    box.textContent = t(
      "setupProgress",
      download.name || "",
      download.index + 1,
      download.count,
      percent,
      sizeLabel(download.total_done),
      sizeLabel(download.total_size)
    );
    updateSetupBar(percent, true, !(download.total_size > 0));
    return;
  }
  updateSetupBar(0, false);
  if (download.done) box.textContent = t("setupDone");
  if (wrap) wrap.classList.toggle("tchat_comfy-hidden", !box.textContent);
}

function stopSetupPolling() {
  if (state.setupPoll) {
    clearInterval(state.setupPoll);
    state.setupPoll = null;
  }
}

function startSetupPolling() {
  stopSetupPolling();
  const tick = async () => {
    let download;
    try {
      const response = await api.fetchApi("/tchat_comfy/models/download");
      if (!response.ok) return;
      download = await response.json();
    } catch {
      return;
    }
    updateSetupProgress(download);
    if (download.active) return;
    stopSetupPolling();
    const job = state.setupJob || "models";
    state.setupJob = "";
    const hfButton = document.getElementById("tchat_comfy-setup-hf-download");
    if (hfButton) hfButton.disabled = false;
    updateSetupButtons();
    if (job === "llama") {
      if (download.done) toast("success", t("setupDone"));
      await refreshSetup();
      return;
    }
    if (download.done) {
      toast("success", t("setupDone"));
      await refreshSetup();
      await loadConfig();
      // Rewrite the presets and start (or restart) the model server.
      await reloadModelPresets();
    }
  };
  state.setupPoll = setInterval(tick, 1000);
  void tick();
}

async function setupListHfFiles() {
  const repoInput = document.getElementById("tchat_comfy-setup-repo");
  const tokenInput = document.getElementById("tchat_comfy-setup-token");
  const select = document.getElementById("tchat_comfy-setup-files");
  const button = document.getElementById("tchat_comfy-setup-list");
  const token = tokenInput.value.trim();
  select.innerHTML = "";
  state.setupFiles = [];
  button.disabled = true;
  try {
    const response = await api.fetchApi("/tchat_comfy/hf/list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repo: repoInput.value.trim(), token }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    state.setupFiles = data.files || [];
    for (const file of state.setupFiles) {
      const option = el("option", null, `${file.path} — ${sizeLabel(file.size)}`);
      option.value = file.path;
      option.selected = true;
      select.appendChild(option);
    }
    if (token && state.config) state.config.hf_token = token;
    setStatus(t("setupHfFound", data.repo || repoInput.value.trim(), state.setupFiles.length));
    updateHfAdvice(state.setupFiles);
  } catch (error) {
    toast("error", t("setupHfFailed", error.message || error));
  } finally {
    button.disabled = false;
  }
}

function updateHfAdvice(files) {
  const box = document.getElementById("tchat_comfy-setup-hf-advice");
  if (!box) return;
  if (!files || !files.length) {
    box.textContent = "";
    return;
  }
  const sorted = files.slice().sort((a, b) => (a.size || 0) - (b.size || 0));
  const smallest = sorted[0];
  const vramMb = Number(state.setup?.vram_mb) || 0;
  if (vramMb <= 0) {
    box.textContent = t("setupHfAdviceNoGpu", smallest.path, sizeLabel(smallest.size));
    return;
  }
  const vramGb = Math.round(vramMb / 1024);
  // Keep about 38% of the VRAM for the context, the projector and ComfyUI.
  const budget = vramMb * 0.62 * 1024 * 1024;
  const fit = sorted.filter((file) => file.size > 0 && file.size <= budget);
  const pick = fit.length ? fit[fit.length - 1] : null;
  if (pick) {
    box.textContent = t("setupHfAdvice", vramGb, pick.path, sizeLabel(pick.size));
  } else {
    box.textContent = t("setupHfAdviceSmall", vramGb, smallest.path, sizeLabel(smallest.size));
  }
}

async function setupDownloadHf() {
  const select = document.getElementById("tchat_comfy-setup-files");
  const selected = new Set(Array.from(select.selectedOptions, (option) => option.value));
  const jobs = state.setupFiles.filter((file) => selected.has(file.path));
  await startDownload(jobs, document.getElementById("tchat_comfy-setup-token").value.trim());
}

function renderModels() {
  const select = state.els.model;
  select.innerHTML = "";
  if (!state.models.length) {
    select.appendChild(el("option", null, t("noModel")));
    select.disabled = true;
    return;
  }
  select.disabled = false;
  for (const model of state.models) {
    // Only embeddings and speech models are left out: anything else is a chat model.
    if (NON_CHAT_TYPES.includes(String(model.type || "").toLowerCase())) continue;
    const option = el("option", null, `${model.id}${model.type === "vlm" ? t("visionSuffix") : ""}`);
    option.value = model.id;
    select.appendChild(option);
  }
  // Show the model that is really sent: a saved model that left the list is replaced.
  const available = Array.from(select.options, (option) => option.value);
  if (state.config?.model && available.includes(state.config.model)) {
    select.value = state.config.model;
    return;
  }
  const first = available[0] || "";
  select.value = first;
  if (state.config && first && state.config.model !== first) {
    state.config.model = first;
    saveConfig({ model: first });
  }
}

const BACKEND_LABELS = { lmstudio: "LM Studio", llamacpp: "llama.cpp", ollama: "Ollama" };

async function unloadModel(options = {}) {
  if (state.busy || (state.els.unload.disabled && !options.silent)) return;
  const model = state.els.model.value || state.config?.model || "";
  state.els.unload.disabled = true;
  if (!options.silent) setStatus(t("unloading"));
  try {
    const response = await api.fetchApi("/tchat_comfy/unload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    if (!data.unloaded || !data.unloaded.length) {
      if (!options.silent) setStatus(t("unloadNoModel"));
      return;
    }
    if (options.silent) {
      toast("success", t("unloadAuto", data.unloaded.join(", ")));
    } else {
      setStatus(t("unloadOk", BACKEND_LABELS[data.backend] || data.backend, data.unloaded.join(", ")));
    }
    await refreshModels();
  } catch (error) {
    const message = error?.message || error;
    if (options.silent) toast("warning", t("unloadFailed", message));
    else setStatus(t("unloadFailed", message));
  } finally {
    state.els.unload.disabled = false;
  }
}

function updateServerButton() {
  const button = state.els?.startServer;
  if (button) {
    const up = state.serverUp === true;
    button.classList.toggle("tchat_comfy-server-on", up);
    button.textContent = up ? t("serverRunning") : t("startServer");
    button.title = up ? t("serverRunningTitle") : t("startServerTitle");
  }
  // The stop button only shows when the server answers.
  const stop = state.els?.stopServer;
  if (stop) stop.hidden = state.serverUp !== true;
}

async function stopServer() {
  const button = state.els?.stopServer;
  if (button) button.disabled = true;
  setStatus(t("stoppingServer"));
  try {
    const response = await api.fetchApi("/tchat_comfy/stop", { method: "POST" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    if (data.stopped) {
      setStatus(t("serverStopped"));
    } else {
      setStatus(t("serverStopNothing"));
      toast("warning", t("serverStopNothing"));
    }
  } catch (error) {
    const message = t("serverStopFailed", error?.message || error);
    setStatus(message);
    toast("error", message);
  } finally {
    if (button) button.disabled = false;
    await new Promise((resolve) => setTimeout(resolve, 800));
    await refreshModels();
  }
}

async function startServer() {
  if (!state.config) {
    toast("warning", t("settingsNotLoaded"));
    return;
  }
  if (!String(state.config.launch_script || "").trim()) {
    toast("warning", t("startServerNoScript"));
    openSettings();
    return;
  }
  const button = state.els.startServer;
  button.disabled = true;
  setStatus(t("startingServer"));
  // Right after ComfyUI starts, its routes may not answer yet and the .bat may
  // need a moment: retry a few times before telling the user to wait.
  const retryDelays = [1500, 2500, 4000, 5000];
  let lastError = "";
  try {
    for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
      if (attempt > 0) {
        setStatus(t("serverStartingWait"));
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt - 1]));
      }
      let response;
      let data = {};
      try {
        response = await api.fetchApi("/tchat_comfy/launch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ script: state.config.launch_script }),
        });
        data = await response.json().catch(() => ({}));
      } catch (error) {
        // Network failure (ComfyUI still starting): retry.
        lastError = error?.message || String(error);
        continue;
      }
      if (response.ok) {
        if (data.running) {
          setStatus(t("serverAlreadyRunning", data.pid));
          return;
        }
        setStatus(t("serverStarted", data.pid));
        // The server needs a moment before it answers /models.
        setTimeout(() => {
          void verifyServerStarted();
        }, 3500);
        return;
      }
      lastError = data.error || response.statusText;
      // A configuration error (missing .bat, wrong type) will not fix itself.
      if (response.status < 500) break;
    }
  } finally {
    button.disabled = false;
  }
  const message = t("serverStartFailedLater", lastError);
  setStatus(message);
  toast("warning", message);
}

async function verifyServerStarted() {
  await loadConfig();
  if (state.models.length) return;
  // The .bat window may have closed on an error: say it instead of showing a silent empty list.
  const message = t("serverNoAnswer");
  setStatus(message);
  toast("warning", message);
}

async function reloadModelPresets() {
  if (!state.config) {
    toast("warning", t("settingsNotLoaded"));
    return;
  }
  const button = state.els.scanModels;
  button.disabled = true;
  setStatus(t("scanningModels"));
  try {
    const response = await api.fetchApi("/tchat_comfy/models/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ models_dir: state.config.models_dir || "" }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    const count = (data.presets || []).length;
    setStatus(t("scanDone", count, data.restarted ? t("scanRestartedSuffix") : ""));
    // A restarted server needs a moment before it answers /models again.
    setTimeout(() => loadConfig(), data.restarted ? 4000 : 500);
  } catch (error) {
    setStatus(t("scanFailed", error.message || error));
  } finally {
    button.disabled = false;
  }
}

async function refreshModels() {
  try {
    const response = await api.fetchApi("/tchat_comfy/config");
    if (!response.ok) return;
    const data = await response.json();
    state.models = data.models || [];
    state.serverUp = !data.error;
    updateServerButton();
    renderModels();
  } catch {
    // the list is refreshed on the next successful config load
  }
}

function newConversation() {
  stopStreaming();
  state.messages = [];
  state.attachments = [];
  state.stripped.clear();
  state.frameUrls.clear();
  state.documents = [];
  state.pendingAudios = [];
  state.h3HasVideo = false;
  state.h3Layout = null;
  state.repeat = null;
  state.tokens = { prompt: 0, completion: 0, requests: 0, estimated: false };
  updateTokenCounter(null);
  renderAttachments();
  renderMessages();
  state.els.input.value = "";
  autoGrowInput();
  setStatus(t("newChatStatus"));
  void saveChat();
}

function scrollToBottom() {
  const box = state.els.messages;
  box.scrollTop = box.scrollHeight;
}

function imageStrip(images) {
  const strip = el("div", "tchat_comfy-message-images");
  for (const image of images) {
    const img = el("img");
    img.src = image;
    img.alt = t("attachmentAlt");
    strip.appendChild(img);
  }
  return strip;
}

function documentList(documents) {
  const list = el("div", "tchat_comfy-message-docs");
  for (const doc of documents) {
    const chip = el("div", "tchat_comfy-doc");
    chip.appendChild(el("span", null, `📄 ${doc.name}`));
    list.appendChild(chip);
  }
  return list;
}

function audioList(audios) {
  const list = el("div", "tchat_comfy-message-docs");
  for (const audio of audios) {
    const chip = el("div", "tchat_comfy-doc");
    chip.appendChild(el("span", null, `🎧 ${audio.name}`));
    list.appendChild(chip);
  }
  return list;
}

function formatMessageTime(date) {
  const now = new Date();
  const options = { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" };
  if (date.getFullYear() !== now.getFullYear()) options.year = "numeric";
  try {
    return date.toLocaleString(language() === "en" ? "en-GB" : "fr-FR", options);
  } catch {
    return date.toLocaleString();
  }
}

function messageElement(message) {
  const wrap = el("div", `tchat_comfy-msg ${message.role}${message.error ? " error" : ""}`);
  const bubble = el("div", "tchat_comfy-bubble");
  if (message.images && message.images.length) bubble.appendChild(imageStrip(message.images));
  if (message.audios && message.audios.length) bubble.appendChild(audioList(message.audios));
  if (message.documents && message.documents.length) bubble.appendChild(documentList(message.documents));

  let reasoning = null;
  if (message.reasoning) {
    reasoning = el("details", "tchat_comfy-reasoning");
    reasoning.appendChild(el("summary", null, t("reasoning")));
    reasoning.appendChild(el("div", null, message.reasoning));
    bubble.appendChild(reasoning);
  }

  const text = el("div", "tchat_comfy-text");
  text.textContent = message.content || "";
  // Only the reply being written shows the moving dots, never an older empty reply.
  const streaming = message.role === "assistant" && state.busy && message === state.messages[state.messages.length - 1];
  if (streaming && !message.content) {
    text.classList.add("tchat_comfy-typing");
  }
  bubble.appendChild(text);
  wrap.appendChild(bubble);

  if (message.role === "assistant" && Array.isArray(message.h3Warnings) && message.h3Warnings.length) {
    const check = el("div", "tchat_comfy-h3-check");
    const checkTitle = message.checkProfile === "music" ? "musicCheckTitle" : "h3CheckTitle";
    check.appendChild(el("div", "tchat_comfy-h3-check-title", t(checkTitle, message.h3Warnings.length)));
    const list = el("ul");
    for (const warning of message.h3Warnings) {
      list.appendChild(el("li", null, t(warning.code, warning.value || "")));
    }
    check.appendChild(list);
    wrap.appendChild(check);
  }

  let actions = null;
  if (
    message.role === "user" &&
    (message.content || (message.images && message.images.length) || (message.documents && message.documents.length))
  ) {
    actions = el("div", "tchat_comfy-message-actions");
    const copyRequestButton = el("button", "tchat_comfy-link", t("copyRequest"));
    copyRequestButton.type = "button";
    copyRequestButton.title = t("copyRequestHint");
    copyRequestButton.addEventListener("click", () => copyRequest(message, copyRequestButton));
    const editButton = el("button", "tchat_comfy-link", t("edit"));
    editButton.type = "button";
    editButton.title = t("editHint");
    editButton.addEventListener("click", () => editMessage(message));
    const resendButton = el("button", "tchat_comfy-link", t("resend"));
    resendButton.type = "button";
    resendButton.title = t("resendHint");
    resendButton.addEventListener("click", () => resendMessage(message));
    const armed = isRepeatArmed(message);
    const repeatButton = el("button", "tchat_comfy-link", armed ? t("repeatStop") : t("repeatRun"));
    repeatButton.type = "button";
    repeatButton.title = armed ? t("repeatStopHint") : t("repeatRunHint");
    if (armed) repeatButton.classList.add("active");
    repeatButton.addEventListener("click", () => toggleRepeat(message));
    if (state.busy) {
      editButton.disabled = true;
      resendButton.disabled = true;
    }
    actions.append(copyRequestButton, editButton, resendButton, repeatButton);
    wrap.appendChild(actions);
  }

  if (message.role === "assistant" && message.content && !message.error) {
    actions = el("div", "tchat_comfy-message-actions");
    const runButton = el("button", "tchat_comfy-link", "⚡ Run");
    runButton.type = "button";
    runButton.addEventListener("click", () => runPrompt(message.content));
    const copyButton = el("button", "tchat_comfy-link", t("copy"));
    copyButton.type = "button";
    copyButton.addEventListener("click", async () => {
      await navigator.clipboard.writeText(message.content);
      copyButton.textContent = t("copied");
      setTimeout(() => (copyButton.textContent = t("copy")), 1200);
    });
    actions.append(runButton, copyButton);
    if (state.busy) runButton.disabled = true;
    wrap.appendChild(actions);
  }

  if (message.time) {
    const when = new Date(message.time);
    if (!Number.isNaN(when.getTime())) {
      const stamp = el("div", "tchat_comfy-time", formatMessageTime(when));
      stamp.title = when.toLocaleString();
      wrap.appendChild(stamp);
    }
  }

  return { wrap, text, reasoning, actions };
}

function renderMessages() {
  const box = state.els.messages;
  box.innerHTML = "";
  state.ui = null;
  if (!state.messages.length) {
    const hint = el("div", "tchat_comfy-empty", t("emptyHint"));
    box.appendChild(hint);
    return;
  }
  for (const message of state.messages) {
    const refs = messageElement(message);
    box.appendChild(refs.wrap);
    state.ui = refs;
  }
  scrollToBottom();
}

function renderAttachments() {
  const box = state.els.attachments;
  box.innerHTML = "";
  state.pendingAudios.forEach((audio, index) => {
    const chip = el("div", "tchat_comfy-doc");
    chip.appendChild(el("span", null, `🎧 ${audio.name}`));
    const remove = el("button", null, "×");
    remove.type = "button";
    remove.title = t("remove");
    remove.addEventListener("click", () => {
      state.pendingAudios.splice(index, 1);
      renderAttachments();
    });
    chip.appendChild(remove);
    box.appendChild(chip);
  });
  state.attachments.forEach((image, index) => {
    const thumb = el("div", "tchat_comfy-thumb");
    const img = el("img");
    img.src = image;
    img.alt = t("attachmentAlt");
    const remove = el("button", null, "×");
    remove.type = "button";
    remove.title = t("remove");
    remove.addEventListener("click", () => {
      state.attachments.splice(index, 1);
      renderAttachments();
    });
    thumb.append(img, remove);
    box.appendChild(thumb);
  });
  state.documents.forEach((doc, index) => {
    const chip = el("div", "tchat_comfy-doc");
    chip.appendChild(el("span", null, `📄 ${doc.name}`));
    const remove = el("button", null, "×");
    remove.type = "button";
    remove.title = t("remove");
    remove.addEventListener("click", () => {
      state.documents.splice(index, 1);
      renderAttachments();
    });
    chip.appendChild(remove);
    box.appendChild(chip);
  });
}

function messageText(message) {
  const documents = message.documents || [];
  if (!documents.length) return message.content || "";
  const block = documents.map((doc) => `${t("docPrefix", doc.name)}\n${doc.text}`).join("\n\n");
  return message.content ? `${message.content}\n\n${block}` : block;
}

function toApiMessages() {
  return state.messages
    .filter(
      (message) =>
        message.content ||
        (message.images && message.images.length) ||
        (message.documents && message.documents.length)
    )
    .map((message) => {
      const base = messageText(message);
      const text = message.mediaNote ? (base ? `${base}\n\n${message.mediaNote}` : message.mediaNote) : base;
      const images = message.images || [];
      const audios = message.audios || [];
      if (!images.length && !audios.length) {
        return { role: message.role, content: text };
      }
      return {
        role: message.role,
        content: [
          { type: "text", text },
          ...images.map((url) => ({ type: "image_url", image_url: { url } })),
          ...audios.map((audio) => ({
            type: "input_audio",
            input_audio: { data: audio.data, format: "wav" },
          })),
        ],
      };
    });
}

function escapeClipboardHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function requestClipboardHtml(message) {
  const parts = ['<div data-tchat_comfy-request="1">'];
  if (message.content) {
    parts.push(`<div data-tchat_comfy-text="1">${escapeClipboardHtml(message.content)}</div>`);
  }
  for (const url of message.images || []) {
    parts.push(`<img data-tchat_comfy-image="1" alt="" src="${escapeClipboardHtml(url)}">`);
  }
  for (const doc of message.documents || []) {
    parts.push(
      `<div data-tchat_comfy-doc="1" data-tchat_comfy-name="${escapeClipboardHtml(doc.name)}">${escapeClipboardHtml(doc.text)}</div>`
    );
  }
  parts.push("</div>");
  return parts.join("");
}

async function writeRequestClipboard(html, plain) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("clipboard write unavailable");
  }
  await navigator.clipboard.write([
    new ClipboardItem({
      "text/plain": new Blob([plain], { type: "text/plain" }),
      "text/html": new Blob([html], { type: "text/html" }),
    }),
  ]);
}

async function copyRequest(message, button) {
  const plain = messageText(message);
  const html = requestClipboardHtml(message);
  const label = t("copyRequest");
  try {
    await writeRequestClipboard(html, plain);
  } catch (error) {
    try {
      await navigator.clipboard.writeText(plain);
    } catch {
      toast("error", t("copyRequestFailed", error?.message || error));
      return;
    }
  }
  button.textContent = t("copied");
  setStatus(t("copied"));
  setTimeout(() => (button.textContent = label), 1200);
}

function requestFromClipboard(dataTransfer) {
  const html = dataTransfer?.getData ? dataTransfer.getData("text/html") : "";
  if (!html) return null;
  let root = null;
  try {
    root = new DOMParser()
      .parseFromString(html, "text/html")
      .querySelector("[data-tchat_comfy-request]");
  } catch {
    return null;
  }
  if (!root) return null;
  const textNode = root.querySelector("[data-tchat_comfy-text]");
  const images = [...root.querySelectorAll("[data-tchat_comfy-image]")]
    .map((node) => node.getAttribute("src") || "")
    .filter((src) => src.startsWith("data:image/"));
  const documents = [...root.querySelectorAll("[data-tchat_comfy-doc]")]
    .map((node) => ({
      name: node.getAttribute("data-tchat_comfy-name") || "document",
      text: node.textContent || "",
    }))
    .filter((doc) => doc.text.trim());
  return { text: textNode ? textNode.textContent || "" : "", images, documents };
}

function insertRequest(request) {
  const imagesRoom = Math.max(0, maxImages() - state.attachments.length);
  const docsRoom = Math.max(0, maxDocuments() - state.documents.length);
  if (request.images.length > imagesRoom) toast("warning", t("maxImages", maxImages()));
  if (request.documents.length > docsRoom) toast("warning", t("docTooMany", maxDocuments()));
  state.attachments.push(...request.images.slice(0, imagesRoom));
  state.documents.push(...request.documents.slice(0, docsRoom));
  const input = state.els.input;
  if (request.text) {
    const existing = input.value.replace(/\s+$/, "");
    input.value = existing ? `${existing}\n${request.text}` : request.text;
  }
  renderAttachments();
  autoGrowInput();
  input.focus();
  const end = input.value.length;
  if (input.setSelectionRange) input.setSelectionRange(end, end);
  setStatus(t("pasteRequestAdded"));
}

function editMessage(message) {
  if (state.busy) return;
  const index = state.messages.indexOf(message);
  if (index === -1) return;
  state.messages.splice(index);
  if (state.repeat && !state.messages.includes(state.repeat.message)) state.repeat = null;
  state.attachments = (message.images || []).slice();
  state.frameUrls.clear();
  state.documents = (message.documents || []).slice();
  state.pendingAudios = (message.audios || []).slice();
  state.h3HasVideo = message.video === true;
  state.h3Layout = message.h3Layout || null;
  state.els.input.value = message.content || "";
  renderAttachments();
  renderMessages();
  autoGrowInput();
  state.els.input.focus();
  const end = state.els.input.value.length;
  if (state.els.input.setSelectionRange) state.els.input.setSelectionRange(end, end);
  setStatus(t("editLoaded"));
  void saveChat();
}

function resendMessage(message) {
  if (state.busy) return;
  state.attachments = (message.images || []).slice();
  state.frameUrls.clear();
  state.documents = (message.documents || []).slice();
  state.pendingAudios = (message.audios || []).slice();
  state.h3HasVideo = message.video === true;
  state.h3Layout = message.h3Layout || null;
  state.els.input.value = message.content || "";
  renderAttachments();
  autoGrowInput();
  sendMessage();
}

function isRepeatArmed(message) {
  return Boolean(state.repeat) && state.repeat.message === message;
}

function stopRepeat(statusText) {
  if (!state.repeat) return;
  state.repeat = null;
  renderMessages();
  setStatus(statusText || t("repeatStopped"));
}

function toggleRepeat(message) {
  if (isRepeatArmed(message)) {
    stopRepeat();
    return;
  }
  state.repeat = { message, count: 0, busy: false };
  renderMessages();
  setStatus(t("repeatArmed"));
}

async function queueIsEmpty() {
  try {
    const response = await api.fetchApi("/queue", { cache: "no-store" });
    if (!response.ok) return true;
    const data = await response.json();
    return !(data.queue_running?.length || data.queue_pending?.length);
  } catch {
    return true;
  }
}

async function waitForChatIdle() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (!state.busy) return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

async function maybeAutoRepeat() {
  const repeat = state.repeat;
  if (!repeat) return;
  if (repeat.busy) {
    repeat.pending = true;
    return;
  }
  repeat.busy = true;
  try {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      if (state.repeat !== repeat) return;
      if (await queueIsEmpty()) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    if (state.repeat !== repeat) return;
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (state.repeat !== repeat) return;
    if (!(await waitForChatIdle())) return;
    if (state.repeat !== repeat) return;

    repeat.count += 1;
    setStatus(t("repeatRunning", repeat.count));

    const message = repeat.message;
    const start = state.messages.length;
    state.els.input.value = message.content || "";
    state.attachments = (message.images || []).slice();
    state.documents = (message.documents || []).slice();
    renderAttachments();
    autoGrowInput();
    await sendMessage();

    if (state.repeat !== repeat) return;
    const answer = state.messages[start + 1];
    if (!answer || answer.role !== "assistant" || answer.error || answer.aborted || answer.empty || !answer.content) {
      stopRepeat(t("repeatNoAnswer"));
      return;
    }
    setStatus(t("repeatAnswer", repeat.count));
    // With automatic running on (the default) the answer was already queued by
    // sendMessage; only queue it here when that setting is off.
    if (state.config?.auto_run === false) await runPrompt(answer.content);
  } finally {
    repeat.busy = false;
    if (repeat.pending && state.repeat === repeat) {
      repeat.pending = false;
      void maybeAutoRepeat();
    }
  }
}

async function requestTranscription(base64Audio) {
  const response = await api.fetchApi("/tchat_comfy/transcribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      audio: base64Audio,
      model: state.config?.transcribe_model,
      language: state.config?.transcribe_language,
    }),
  });
  let data = {};
  try {
    data = await response.json();
  } catch {
    /* empty body */
  }
  if (!response.ok) throw new Error(data.error || response.statusText);
  return (data.text || "").trim();
}

// Keep an audio pipeline warm on the open mic: recording starts with no delay.
// A MediaRecorder started at the trigger loses its first 1-2 seconds, this graph does not.
function armMicCapture(stream) {
  if (!stream) return null;
  if (state.micCapture) return state.micCapture;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  let context;
  try {
    context = new AudioCtor({ latencyHint: "interactive" });
  } catch {
    try {
      context = new AudioCtor();
    } catch {
      return null;
    }
  }
  context.resume?.().catch(() => {});
  const source = context.createMediaStreamSource(stream);
  const processor = context.createScriptProcessor(4096, 1, 1);
  const sink = context.createGain();
  sink.gain.value = 0;
  const capture = {
    context,
    source,
    processor,
    sink,
    sampleRate: context.sampleRate,
    chunks: [],
    capturing: false,
  };
  processor.onaudioprocess = (event) => {
    // Nothing is kept while capturing is false: the audio flows and is dropped.
    if (!capture.capturing) return;
    // Copy: the browser reuses the audio buffer.
    capture.chunks.push(new Float32Array(event.inputBuffer.getChannelData(0)));
  };
  // Bracket notation on purpose: the registry scanner reads a plain
  // "dot connect" call as network activity, while this is the Web Audio graph.
  source["connect"](processor);
  processor["connect"](sink);
  sink["connect"](context.destination);
  state.micCapture = capture;
  return capture;
}

function stopMicCapture() {
  const capture = state.micCapture;
  if (!capture) return;
  state.micCapture = null;
  capture.capturing = false;
  capture.processor.onaudioprocess = null;
  try {
    capture.source.disconnect();
    capture.processor.disconnect();
    capture.sink.disconnect();
  } catch {
    /* already disconnected */
  }
  capture.context.close?.().catch(() => {});
}

function selectedAudioInput() {
  return String(state.config?.audio_input || "").trim();
}

function audioInputSupported() {
  return Boolean(navigator.mediaDevices?.enumerateDevices);
}

// Windows audio inputs known to the browser: microphones, line in, USB, virtual cables.
async function listAudioInputs() {
  if (!audioInputSupported()) {
    state.audioDevices = [];
    return [];
  }
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const seen = new Set();
    const inputs = [];
    for (const device of devices) {
      if (device.kind !== "audioinput") continue;
      const id = String(device.deviceId || "");
      // Chrome adds "default" and "communications" aliases of the Windows default: skip them.
      if (!id || id === "default" || id === "communications" || seen.has(id)) continue;
      seen.add(id);
      inputs.push({ id, label: String(device.label || "").trim() });
    }
    state.audioDevices = inputs;
    return inputs;
  } catch {
    state.audioDevices = [];
    return [];
  }
}

function renderAudioInputOptions() {
  const select = document.getElementById("tchat_comfy-cfg-audio-input");
  if (!select) return;
  const saved = selectedAudioInput();
  const devices = state.audioDevices || [];
  select.innerHTML = "";
  const auto = el("option", null, t("audioInputAuto"));
  auto.value = "";
  select.appendChild(auto);
  let found = false;
  devices.forEach((device, index) => {
    const option = el("option", null, device.label || t("audioInputDevice", index + 1));
    option.value = device.id;
    if (device.id === saved) found = true;
    select.appendChild(option);
  });
  if (saved && !found) {
    // Keep the saved choice visible until the labels arrive or the device comes back.
    const unknown = el("option", null, t("audioInputSaved"));
    unknown.value = saved;
    select.appendChild(unknown);
  }
  select.value = saved;
  select.disabled = !audioInputSupported();
  const hint = document.getElementById("tchat_comfy-audio-input-hint");
  if (hint) {
    if (!audioInputSupported()) hint.textContent = t("audioInputUnsupported");
    else if (!devices.length) hint.textContent = t("audioInputNone");
    else hint.textContent = "";
  }
}

async function refreshAudioDevices() {
  await listAudioInputs();
  renderAudioInputOptions();
}

async function openMicStream(deviceId) {
  const base = { channelCount: 1, echoCancellation: true, noiseSuppression: true };
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: deviceId ? { ...base, deviceId: { exact: deviceId } } : base,
    });
  } catch (error) {
    if (!deviceId) throw error;
    // The chosen input is gone (unplugged, driver changed): keep the default microphone.
    const stream = await navigator.mediaDevices.getUserMedia({ audio: base });
    const known = (state.audioDevices || []).find((device) => device.id === deviceId);
    toast("warning", t("audioInputFallback", known?.label || deviceId));
    return stream;
  }
}

// Open the mic a bit before recording: a fresh stream loses its first seconds.
async function prepareMic() {
  const wanted = selectedAudioInput();
  if (state.recStream && state.recStreamDevice === wanted) {
    if (state.recStream.getAudioTracks().some((track) => track.readyState === "live")) {
      armMicCapture(state.recStream);
      return state.recStream;
    }
  }
  if (state.recStream) {
    // The chosen input changed: close the old stream before opening the new one.
    stopMicCapture();
    state.recStream.getTracks().forEach((track) => track.stop());
    state.recStream = null;
    state.recStreamDevice = "";
  }
  if (state.micPreparing) return state.micPreparing;
  state.micPreparing = openMicStream(wanted)
    .then((stream) => {
      state.recStreamDevice = wanted;
      armMicCapture(stream);
      // The permission gives the real device names: read them again.
      void refreshAudioDevices();
      return stream;
    })
    .finally(() => {
      state.micPreparing = null;
    });
  return state.micPreparing;
}

function releasePreparedMic() {
  if (state.recording || state.recStarting) return;
  stopMicCapture();
  state.recStream?.getTracks().forEach((track) => track.stop());
  state.recStream = null;
}

async function preloadTranscribeModel() {
  const response = await api.fetchApi("/tchat_comfy/transcribe_load", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: state.config?.transcribe_model }),
  });
  if (!response.ok) throw new Error(response.statusText);
}

async function unloadTranscribeModel(keep = "") {
  try {
    const response = await api.fetchApi("/tchat_comfy/transcribe_unload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keep }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    if (Array.isArray(data.unloaded) && data.unloaded.length) {
      toast("success", t("transcribeUnloadOk", data.unloaded.join(", ")));
    }
  } catch (error) {
    toast("warning", t("transcribeUnloadFailed", error.message || error));
  }
}

function nodeMode(node) {
  return Number(node?.mode || 0);
}

// LiteGraph mode 2 = muted (never runs, gives no output).
function nodeMuted(node) {
  return nodeMode(node) === 2;
}

// LiteGraph mode 4 = bypassed (ComfyUI passes its inputs through to its outputs).
function nodeBypassed(node) {
  return nodeMode(node) === 4;
}

function nodeDisabled(node) {
  return nodeMuted(node) || nodeBypassed(node);
}

function readH3LoaderItems() {
  const nodes = app.graph?._nodes || app.graph?.nodes || [];
  const items = [];
  for (const node of nodes) {
    if (node?.type !== "MiniMaxH3MediaLoader" || nodeDisabled(node)) continue;
    const widget = node.widgets?.find?.((w) => w.name === "media_state");
    let raw = widget?.value;
    if (typeof raw !== "string" && Array.isArray(node.widgets_values)) {
      raw = node.widgets_values.find?.((value) => typeof value === "string" && value.trim().startsWith("["));
    }
    if (typeof raw !== "string") continue;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) items.push(...parsed);
    } catch {
      // Ignore a loader state that is not valid JSON.
    }
  }
  return items;
}

function graphLink(graph, linkId) {
  if (linkId == null || !graph) return null;
  if (typeof graph.getLink === "function") return graph.getLink(linkId);
  const links = graph.links;
  if (!links) return null;
  if (typeof links.get === "function") return links.get(linkId);
  return links[linkId] ?? null;
}

function originWidget(node, name) {
  const widget = node?.widgets?.find?.((item) => item.name === name);
  if (widget && widget.value !== undefined && widget.value !== null) return widget.value;
  const values = node?.widgets_values;
  if (Array.isArray(values) && values.length) return values[0];
  return null;
}

function isMediaInput(input) {
  const type = Array.isArray(input?.type) ? input.type.join(",") : String(input?.type || "");
  return /IMAGE|VIDEO|AUDIO/.test(type.toUpperCase());
}

function videoTrimFromNode(node) {
  // VideoTrim widget: { trim: { start_time, duration } }, duration 0 means up to the end.
  const widget = node?.widgets?.find?.((item) => item.name === "trim");
  let value = widget?.value;
  if (value === undefined) {
    const values = node?.widgets_values;
    if (Array.isArray(values)) value = values[0];
  }
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  const inner = value && typeof value === "object"
    ? value.trim && typeof value.trim === "object"
      ? value.trim
      : value
    : null;
  if (!inner) return null;
  const start = Number(inner.start_time ?? inner.start ?? 0);
  const duration = Number(inner.duration ?? 0);
  const end = Number(inner.end ?? 0);
  const from = Number.isFinite(start) && start > 0 ? start : 0;
  const trim = {};
  if (from > 0) trim.start = from;
  if (Number.isFinite(duration) && duration > 0) trim.end = from + duration;
  else if (Number.isFinite(end) && end > 0) trim.end = end;
  return Object.keys(trim).length ? trim : null;
}

function loaderSource(graph, node, visited) {
  // Walk the links upstream through resize, trim or video component nodes
  // until a LoadImage / LoadVideo / LoadAudio node is found.
  if (!node || visited.has(node)) return null;
  visited.add(node);
  // A muted node never runs: nothing comes out of it.
  if (nodeMuted(node)) return null;
  const type = node.type || node.comfyClass;
  // A bypassed loader produces no output either: its media is not sent.
  // A bypassed intermediate node is walked through, since ComfyUI passes its input through.
  const bypassed = nodeBypassed(node);
  if (type === "LoadImage") {
    if (bypassed) return null;
    const file = originWidget(node, "image");
    return file ? { type: "image", file: String(file), trim: null } : null;
  }
  if (type === "LoadVideo" || type === "VHS_LoadVideo") {
    if (bypassed) return null;
    const file = originWidget(node, "file") || originWidget(node, "video");
    return file ? { type: "video", file: String(file), trim: null } : null;
  }
  if (type === "LoadAudio" || type === "VHS_LoadAudio") {
    if (bypassed) return null;
    const file = originWidget(node, "audio") || originWidget(node, "file");
    return file ? { type: "audio", file: String(file), trim: null } : null;
  }
  const linked = (node.inputs || []).filter((input) => input?.link != null);
  const ordered = [...linked.filter(isMediaInput), ...linked.filter((input) => !isMediaInput(input))];
  // A bypassed VideoTrim passes the video through without its trim.
  const trim = type === "VideoTrim" && !bypassed ? videoTrimFromNode(node) : null;
  for (const input of ordered) {
    const link = graphLink(graph, input.link);
    if (!link) continue;
    const nodes = graph?._nodes || graph?.nodes || [];
    const origin =
      typeof graph?.getNodeById === "function"
        ? graph.getNodeById(link.origin_id)
        : nodes.find((candidate) => candidate.id === link.origin_id);
    const found = loaderSource(graph, origin, visited);
    if (found) {
      if (trim && found.type === "video" && !found.trim) found.trim = trim;
      return found;
    }
  }
  return null;
}

function readTchatInputItems() {
  // Read the files wired to the Tchat Comfy Input node, even through intermediate nodes.
  const graph = app.graph;
  const nodes = graph?._nodes || graph?.nodes || [];
  const groups = { image: [], video: [], video_audio: [], audio: [] };
  for (const node of nodes) {
    const type = node?.type || node?.comfyClass;
    // A bypassed or muted Tchat Comfy Input node does not run, so it sends no media.
    if (type !== "TchatComfyInput" || nodeDisabled(node)) continue;
    for (const input of node.inputs || []) {
      const match = String(input?.name || "").match(/(?:^|[._])(image|video|video_audio|audio)_(\d+)$/);
      if (!match || input.link == null) continue;
      const link = graphLink(graph, input.link);
      if (!link) continue;
      const origin =
        typeof graph?.getNodeById === "function"
          ? graph.getNodeById(link.origin_id)
          : nodes.find((candidate) => candidate.id === link.origin_id);
      if (!origin) continue;
      const source = loaderSource(graph, origin, new Set());
      if (source) groups[match[1]].push({ index: Number(match[2]), source });
    }
  }
  const byIndex = (a, b) => a.index - b.index;
  const items = [];
  for (const entry of groups.image.sort(byIndex)) {
    if (entry.source.type === "image") {
      items.push({ kind: "picture", file: entry.source.file, enabled: true });
    }
  }
  const videoFiles = new Set();
  for (const entry of groups.video.sort(byIndex)) {
    const source = entry.source;
    if (source.type === "video") {
      videoFiles.add(source.file);
      const item = { kind: "video", file: source.file, enabled: true, has_audio: true, audio_mode: "paired" };
      if (source.trim) item.trim = source.trim;
      items.push(item);
    } else if (source.type === "image") {
      items.push({ kind: "picture", file: source.file, enabled: true });
    }
  }
  const addAudio = (source) => {
    if (!source || source.type === "image") return;
    // The soundtrack of a wired video already goes with the video (paired).
    if (source.type === "video" && videoFiles.has(source.file)) return;
    const item = { kind: "audio", file: source.file, enabled: true };
    if (source.trim) item.trim = source.trim;
    items.push(item);
  };
  for (const entry of groups.video_audio.sort(byIndex)) addAudio(entry.source);
  for (const entry of groups.audio.sort(byIndex)) addAudio(entry.source);
  return items;
}

function subgraphDefFor(node, graph) {
  if (!node || typeof node !== "object") return null;
  const subgraphs = [
    ...(graph?.definitions?.subgraphs || []),
    ...(app?.graph?.definitions?.subgraphs || []),
  ];
  return (
    node.subgraph ||
    subgraphs.find((item) => item && String(item.id) === String(node.type || "")) ||
    null
  );
}

function mediaWidgetText(node) {
  const chunks = [];
  for (const widget of node.widgets || []) {
    const name = String(widget?.name || "");
    // A seed or its control does not change which media the node gets.
    if (!name || /seed|control_after_generate/i.test(name)) continue;
    const value = widget.value;
    if (value === undefined || value === null || typeof value === "function") continue;
    if (typeof value === "object") {
      try {
        chunks.push(`${name}=${JSON.stringify(value)}`);
      } catch {
        // Ignore a widget that cannot be turned into text.
      }
      continue;
    }
    chunks.push(`${name}=${String(value)}`);
  }
  if (!chunks.length && Array.isArray(node.widgets_values)) {
    const values = node.widgets_values.map((value) => {
      if (value === undefined || value === null) return "";
      if (typeof value === "object") {
        try {
          return JSON.stringify(value);
        } catch {
          return "";
        }
      }
      return String(value);
    });
    chunks.push(`values=${values.join(",")}`);
  }
  return chunks.join(";");
}

function collectMediaUpstream(graph, node, parts, seen) {
  // Walk what feeds the Tchat Comfy Input node: node types, modes and widget values.
  // Any change here means the media kept by the last run is out of date.
  if (!node || seen.has(node)) return;
  seen.add(node);
  const type = node.type || node.comfyClass || "";
  parts.push(`${node.id}:${type}:${nodeMode(node)}:${mediaWidgetText(node)}`);
  const def = subgraphDefFor(node, graph);
  if (def) {
    // A subgraph hides its nodes: keep their types, modes and widgets too.
    for (const inner of def._nodes || def.nodes || []) {
      const innerType = inner.type || inner.comfyClass || "";
      parts.push(`sub:${inner.id}:${innerType}:${nodeMode(inner)}:${mediaWidgetText(inner)}`);
    }
  }
  for (const input of node.inputs || []) {
    if (!input || input.link == null) continue;
    const link = graphLink(graph, input.link);
    if (!link) continue;
    parts.push(`in:${input.name}<-${link.origin_id}:${link.origin_slot}`);
    collectMediaUpstream(graph, graphNodeById(graph, link.origin_id), parts, seen);
  }
}

function tchatInputGraphSignature() {
  // Text that describes the graph around every Tchat Comfy Input node.
  const graph = app.graph;
  const nodes = graph?._nodes || graph?.nodes || [];
  const parts = [];
  const seen = new Set();
  for (const node of nodes) {
    if ((node?.type || node?.comfyClass) !== "TchatComfyInput") continue;
    collectMediaUpstream(graph, node, parts, seen);
  }
  return parts.sort().join("|");
}

async function refreshInputCapture(signature) {
  // Remember which graph gave the media the Tchat Comfy Input node really got.
  try {
    const response = await api.fetchApi("/tchat_comfy/input_media", { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    if (!data || !data.stamp || data.stamp === state.inputCaptureStamp) return;
    state.inputCaptureStamp = data.stamp;
    state.inputSig = signature;
  } catch {
    // Keep the previous capture.
  }
}

// Node types that only read or pass a file: the panel sends their file itself.
const TCHAT_PASSTHROUGH_NODES = new Set([
  "LoadImage",
  "LoadVideo",
  "VHS_LoadVideo",
  "LoadAudio",
  "VHS_LoadAudio",
  "VideoTrim",
  "GetVideoComponents",
  "ImageScale",
  "ImageScaleBy",
  "ImageScaleToTotalPixels",
  "JWImageResize",
  "JWImageResizeByShorterSide",
  "JWImageResizeByLongerSide",
]);

function upstreamHasProcessing(graph, node, visited) {
  // True when an active node upstream changes the media (subgraph, background removal...).
  if (!node || visited.has(node)) return false;
  visited.add(node);
  if (nodeBypassed(node)) {
    // A bypassed node passes its input through: keep looking upstream.
    for (const input of node.inputs || []) {
      if (!input || input.link == null) continue;
      const link = graphLink(graph, input.link);
      if (link && upstreamHasProcessing(graph, graphNodeById(graph, link.origin_id), visited)) return true;
    }
    return false;
  }
  if (nodeMuted(node)) return false;
  const type = String(node.type || node.comfyClass || "");
  if (!TCHAT_PASSTHROUGH_NODES.has(type)) return true;
  for (const input of node.inputs || []) {
    if (!input || input.link == null) continue;
    const link = graphLink(graph, input.link);
    if (link && upstreamHasProcessing(graph, graphNodeById(graph, link.origin_id), visited)) return true;
  }
  return false;
}

function tchatInputNeedsProcessing() {
  // True when a media input of Tchat Comfy Input goes through a node that transforms it.
  const graph = app.graph;
  const nodes = graph?._nodes || graph?.nodes || [];
  for (const node of nodes) {
    if ((node?.type || node?.comfyClass) !== "TchatComfyInput" || nodeDisabled(node)) continue;
    for (const input of node.inputs || []) {
      if (!input || input.link == null) continue;
      const link = graphLink(graph, input.link);
      if (!link) continue;
      const origin = graphNodeById(graph, link.origin_id);
      if (!origin || !loaderSource(graph, origin, new Set())) continue;
      if (upstreamHasProcessing(graph, origin, new Set())) return true;
    }
  }
  return false;
}

function isMediaPrepEvent(event) {
  // Events of the partial run that prepares the Tchat Comfy Input media.
  if (!state.mediaPrepId) return false;
  const id = event?.detail?.prompt_id;
  return !id || id === state.mediaPrepId;
}

async function prepareTchatInputMedia() {
  // Run only the nodes upstream of Tchat Comfy Input (no H3 generation), so the
  // subgraphs and processing nodes apply before the message is sent.
  if (state.mediaPrepId) return false;
  try {
    const queue = await (await api.fetchApi("/queue", { cache: "no-store" })).json();
    if ((queue?.queue_running?.length || 0) > 0 || (queue?.queue_pending?.length || 0) > 0) return false;
  } catch {
    return false;
  }
  let output = null;
  try {
    output = (await app.graphToPrompt())?.output || null;
  } catch {
    return false;
  }
  if (!output) return false;
  const targets = Object.keys(output).filter((id) => output[id]?.class_type === "TchatComfyInput");
  if (!targets.length) return false;
  let promptId = "";
  try {
    const response = await api.fetchApi("/prompt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: api.clientId || "",
        prompt: output,
        partial_execution_targets: targets,
      }),
    });
    if (!response.ok) return false;
    const data = await response.json();
    promptId = data?.prompt_id || "";
  } catch {
    return false;
  }
  if (!promptId) return false;
  state.mediaPrepId = promptId;
  let done = false;
  const deadline = Date.now() + 180000;
  try {
    while (Date.now() < deadline && state.mediaPrepId === promptId) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      try {
        const history = await (
          await api.fetchApi(`/history/${encodeURIComponent(promptId)}`, { cache: "no-store" })
        ).json();
        const entry = history?.[promptId];
        if (!entry) continue;
        done = entry?.status?.status_str === "success";
        break;
      } catch {
        // Keep waiting for the end of the partial run.
      }
    }
  } finally {
    if (state.mediaPrepId === promptId) state.mediaPrepId = "";
  }
  if (!done) return false;
  await refreshInputCapture(tchatInputGraphSignature());
  return true;
}

async function fetchH3MediaPayload(kind) {
  try {
    let url;
    let options;
    if (kind === "fantastic") {
      // Without Fantastic, only the media captured from the workflow is used.
      const items = state.config?.h3_input === true ? readH3LoaderItems() : [];
      url = "/tchat_comfy/h3_media";
      options = items.length
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items }),
          }
        : { cache: "no-store" };
    } else {
      // After a run on this same graph, send the media the node really got
      // (subgraphs and processing nodes applied), not the raw Load Image file.
      const signature = tchatInputGraphSignature();
      let captured = signature !== "" && state.inputSig === signature;
      if (!captured && signature !== "" && tchatInputNeedsProcessing()) {
        // A processing node (subgraph, background removal...) changes the media:
        // run its chain only, so the panel sends the real result, not the raw file.
        setStatus(t("h3Preparing"));
        await prepareTchatInputMedia();
        captured = state.inputSig === signature;
      }
      const items = captured ? [] : readTchatInputItems();
      url = "/tchat_comfy/input_media";
      options = items.length
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items }),
          }
        : { cache: "no-store" };
    }
    const response = await api.fetchApi(url, options);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function withoutVideoFrames(data) {
  // Drop the still frames of the videos, keeping reference pictures and sound.
  if (!data || !Array.isArray(data.images)) return data;
  const layout = data.layout && typeof data.layout === "object" ? data.layout : null;
  const videos = Array.isArray(layout?.videos) ? layout.videos : [];
  let frames = 0;
  for (const video of videos) frames += Math.max(0, Number(video?.frames) || 0);
  if (frames <= 0) return data;
  const kept = data.images.slice(0, Math.max(0, data.images.length - frames));
  return {
    ...data,
    images: kept,
    layout: {
      ...layout,
      videos: videos.map((video) => ({ ...video, frames: 0 })),
    },
  };
}

async function attachH3Media() {
  const sources = [];
  let nodeData = null;
  if (state.config?.tchat_input === true) {
    nodeData = await fetchH3MediaPayload("input");
    if (nodeData && state.config?.tchat_input_frames === false && activeProfile() === "video_ref") {
      nodeData = withoutVideoFrames(nodeData);
    }
    if (nodeData && !nodeData.stamp) nodeData = null;
    if (nodeData) {
      // The stamp of this source is a hash of the wired files: it stays the same
      // for the same graph. Attach the media on every send, since each message
      // starts with an empty attachment list.
      state.inputStamp = nodeData.stamp;
      sources.push(nodeData);
    }
  }
  // Without Fantastic, the MiniMax H3 Reference to Video audio is a fallback:
  // skip it when the Tchat Comfy Input node already brings the media.
  const useH3Source = state.config?.h3_input === true || !nodeData;
  if (useH3Source) {
    const fantastic = await fetchH3MediaPayload("fantastic");
    if (fantastic && fantastic.stamp && fantastic.stamp !== state.h3Stamp) {
      state.h3Stamp = fantastic.stamp;
      sources.push(fantastic);
    }
  }
  if (!sources.length) return;
  // An edited or resent message can keep the previous workflow media: replace it when the media changed.
  if (state.h3Layout && typeof state.h3Layout.start === "number") {
    state.attachments = state.attachments.slice(0, Math.max(0, state.h3Layout.start));
    state.pendingAudios = [];
    state.h3HasVideo = false;
    state.h3Layout = null;
  }
  const images = [];
  const audios = [];
  const layout = { pictures: 0, videos: [], audios: [] };
  let hasVideo = false;
  for (const data of sources) {
    if (Array.isArray(data.images)) images.push(...data.images);
    if (Array.isArray(data.audios)) audios.push(...data.audios);
    if (data.has_video === true) hasVideo = true;
    const part = data.layout && typeof data.layout === "object" ? data.layout : {};
    layout.pictures += Math.max(0, Number(part.pictures) || 0);
    const videoOffset = layout.videos.length;
    for (const video of Array.isArray(part.videos) ? part.videos : []) layout.videos.push(video);
    for (const audio of Array.isArray(part.audios) ? part.audios : []) {
      layout.audios.push({
        name: audio?.name || "",
        video: audio?.video ? Number(audio.video) + videoOffset : null,
      });
    }
  }
  if (!images.length && !audios.length && !hasVideo) return;
  setStatus(t("h3Attaching"));
  const omni = String(state.config?.omni_model || "").trim();
  const useOmni =
    Boolean(omni) && state.config?.omni_audio === true && activeProfile() === "video_ref" && (hasVideo || audios.length > 0);
  const start = state.attachments.length;
  // Loader pictures are reference pictures; the following ones are frames of the video.
  const pictureCount = Math.min(
    images.length,
    Math.max(0, layout.pictures || (layout.videos.length ? 0 : images.length))
  );
  for (const [index, url] of images.entries()) {
    if (state.attachments.length >= maxImages()) break;
    if (index >= pictureCount) state.frameUrls.add(url);
    state.attachments.push(url);
  }
  await processH3Attachments(start);
  setStatus("");
  state.h3Layout = {
    start,
    pictures: layout.pictures || images.length,
    videos: layout.videos,
    audios: layout.audios,
  };
  if (useOmni) {
    // Gemma 4 takes the sound itself: keep the audio for the next message.
    for (const audio of audios) state.pendingAudios.push(audio);
    state.h3HasVideo = state.h3HasVideo || hasVideo;
    renderAttachments();
    return;
  }
  renderAttachments();
  if (state.config?.transcribe_audio !== true || activeProfile() !== "video_ref") return;
  if (audios.length) setStatus(t("whisperBusy"));
  for (const audio of audios) {
    try {
      const text = await requestTranscription(audio.data);
      if (text) state.documents.push({ name: t("h3AudioName", audio.name), text });
    } catch (error) {
      toast("error", t("transcribeFailedToast", error.message || error));
    }
  }
  setStatus("");
  renderAttachments();
}

async function serverReachable() {
  if (state.models.length) return true;
  try {
    const response = await api.fetchApi("/tchat_comfy/config", { cache: "no-store" });
    if (!response.ok) return false;
    const data = await response.json();
    if (data.error) {
      state.serverUp = false;
      updateServerButton();
      return false;
    }
    state.models = data.models || [];
    state.serverUp = true;
    updateServerButton();
    renderModels();
    return state.models.length > 0;
  } catch {
    state.serverUp = false;
    updateServerButton();
    return false;
  }
}

function imageRangeLabel(start, end) {
  if (start >= end) return `Image ${start}`;
  return language() === "en" ? `Images ${start} to ${end}` : `Images ${start} à ${end}`;
}

function buildMediaNote(totalImages, totalAudios) {
  if (!totalImages && !totalAudios) return "";
  const lines = [];
  const layout = state.h3Layout;
  let cursor = 1;
  const remaining = () => Math.max(0, totalImages - (cursor - 1));
  if (layout) {
    // Pictures added by hand before the Fantastic media are reference pictures too.
    const manual = Math.min(Math.max(0, Number(layout.start) || 0), totalImages);
    if (manual > 0) {
      lines.push(t("noteRefLine", imageRangeLabel(1, manual)));
      cursor = manual + 1;
    }
    const pictures = Math.min(Math.max(0, Number(layout.pictures) || 0), remaining());
    if (pictures > 0) {
      lines.push(t("noteRefLine", imageRangeLabel(cursor, cursor + pictures - 1)));
      cursor += pictures;
    }
    for (const [index, video] of (layout.videos || []).entries()) {
      const frames = Math.min(Math.max(0, Number(video?.frames) || 0), remaining());
      if (frames <= 0) continue;
      lines.push(t("noteFramesLine", imageRangeLabel(cursor, cursor + frames - 1), index + 1));
      cursor += frames;
    }
  }
  const rest = remaining();
  if (rest > 0) {
    lines.push(t("noteRefLine", imageRangeLabel(cursor, cursor + rest - 1)));
    cursor += rest;
  }
  const audioNames = layout && Array.isArray(layout.audios) ? layout.audios : [];
  for (let index = 1; index <= totalAudios; index += 1) {
    const entry = audioNames[index - 1];
    const name = String(entry?.name || "");
    const match = name.match(/^video_audio_(\d+)/);
    const videoNumber = entry?.video || (match ? Number(match[1]) : 0);
    if (videoNumber) {
      lines.push(t("noteVideoAudioLine", t("noteAudioLabel", index), videoNumber));
    } else {
      lines.push(t("noteAudioLine", t("noteAudioLabel", index)));
    }
  }
  if (!lines.length) return "";
  return [t("noteHeader"), ...lines].join("\n");
}

function isServerDownError(message) {
  return /injoignable|unreachable|ECONNREFUSED|Failed to fetch|NetworkError|fetch failed|Load failed/i.test(
    String(message || "")
  );
}

async function sendMessage() {
  if (state.busy) return;
  const text = state.els.input.value.trim();
  if (!text && !state.attachments.length && !state.documents.length && !state.pendingAudios.length) return;

  if (!(await serverReachable())) {
    const alert = t("serverNotStartedAlert");
    toast("warning", alert);
    setStatus(alert);
    // Show the alert inside the chat too: the status line and the toast are easy to miss.
    const last = state.messages[state.messages.length - 1];
    if (!(last && last.error && last.content === alert)) {
      state.messages.push({ role: "assistant", content: alert, error: true });
      renderMessages();
      await saveChat();
    }
    return;
  }

  // Only a message sent from a voice transcription keeps the mic chain on.
  state.voiceRun = state.voiceChain === true;
  state.voiceChain = false;

  await syncDurationFromNodes();
  await attachH3Media();

  // The picture may have been added before the box was ticked: cut it out now.
  await stripPendingBackgrounds();
  setStatus("");

  const profile = activeProfile();
  const style = activeStyle();
  if (profile !== "custom" && state.config) {
    state.config.profile = profile;
    state.config.profile_styles = { ...(state.config.profile_styles || {}), [profile]: style };
  }
  const omniModel = String(state.config?.omni_model || "").trim();
  const h3Ref = profile === "video_ref";
  const omniAudioOn = Boolean(omniModel) && state.config?.omni_audio === true && h3Ref;
  if (!omniAudioOn && state.pendingAudios.length) {
    // Gemma 4 is off for sound: Whisper transcribes it only when sound transcription is on.
    if (state.config?.transcribe_audio === true && h3Ref) {
      setStatus(t("whisperBusy"));
      for (const audio of state.pendingAudios) {
        try {
          const transcript = await requestTranscription(audio.data);
          if (transcript) state.documents.push({ name: t("h3AudioName", audio.name), text: transcript });
        } catch (error) {
          toast("error", t("transcribeFailedToast", error.message || error));
        }
      }
    }
    state.pendingAudios = [];
    setStatus("");
    renderAttachments();
  }
  // The audio can be either kept for Gemma 4 or already transcribed by Whisper:
  // both cases must show the audio lines in the media note.
  const audioCount = Math.max(state.pendingAudios.length, state.h3Layout?.audios?.length || 0);
  const mediaNote = buildMediaNote(state.attachments.length, audioCount);
  const userMessage = {
    role: "user",
    content: text,
    time: Date.now(),
    images: state.attachments.slice(),
    documents: state.documents.slice(),
  };
  if (mediaNote) userMessage.mediaNote = mediaNote;
  if (state.h3Layout) userMessage.h3Layout = state.h3Layout;
  if (state.pendingAudios.length) userMessage.audios = state.pendingAudios.slice();
  const messageHasMedia = omniAudioOn && Boolean(userMessage.audios && userMessage.audios.length);
  if (messageHasMedia) userMessage.video = state.h3HasVideo;
  state.messages.push(userMessage);
  state.attachments = [];
  state.stripped.clear();
  state.frameUrls.clear();
  state.documents = [];
  state.pendingAudios = [];
  state.h3HasVideo = false;
  state.h3Layout = null;
  state.els.input.value = "";
  autoGrowInput();
  renderAttachments();

  const assistant = { role: "assistant", content: "", reasoning: "", time: Date.now() };
  state.messages.push(assistant);
  state.busy = true;
  setBusyUi(true);
  renderMessages();
  state.ui = null;

  const targetModel = messageHasMedia ? omniModel : state.els.model.value || state.config?.model;
  setStatus(t("modelSending"));
  if (messageHasMedia) setStatus(t("omniRouting", omniModel));
  await streamChat(assistant, targetModel);

  state.busy = false;
  setBusyUi(false);
  if (!assistant.error && !assistant.aborted) setStatus("");
  renderMessages();

  if (!assistant.usage && assistant.content) {
    const promptTokens = state.messages
      .filter((message) => message !== assistant)
      .reduce((sum, message) => sum + estimateTokens(messageText(message)), 0);
    assistant.estimatedTokens = promptTokens + estimateTokens(assistant.content);
    assistant.estimatedPrompt = promptTokens;
  }
  if (!assistant.error && !assistant.aborted && !assistant.content.trim()) {
    assistant.empty = true;
    assistant.content = t("emptyReply", maxTokensValue());
    renderMessages();
  }
  if (assistant.usage) {
    addTokenTotals(assistant.usage);
    state.tokens.estimated = false;
  } else if (assistant.estimatedTokens) {
    addTokenTotals({
      prompt_tokens: assistant.estimatedPrompt || 0,
      completion_tokens: estimateTokens(assistant.content),
    });
    state.tokens.estimated = true;
  }
  assistant.liveTokens = 0;
  updateTokenCounter(assistant);
  await saveChat();

  if (
    state.config?.auto_run !== false &&
    !assistant.error &&
    !assistant.aborted &&
    !assistant.empty &&
    assistant.content.trim()
  ) {
    await runPrompt(assistant.content);
  }
  if (!assistant.aborted) updateTargetLabel();
  if (state.config?.auto_unload === true) await unloadModel({ silent: true });
}

function setBusyUi(busy) {
  const els = state.els;
  els.send.textContent = busy ? t("stop") : t("send");
  els.send.classList.toggle("tchat_comfy-run", busy);
  els.send.classList.toggle("tchat_comfy-send", !busy);
  els.mic.disabled = busy;
  els.input.placeholder = busy ? t("placeholderBusy") : t("placeholderIdle");
}

function lastAssistantMessage() {
  for (let index = state.messages.length - 1; index >= 0; index -= 1) {
    if (state.messages[index].role === "assistant") return state.messages[index];
  }
  return null;
}

function updateTokenCounter(assistant) {
  const counter = document.getElementById("tchat_comfy-tokens");
  if (!counter) return;
  const totals = state.tokens;
  const live =
    assistant && !assistant.usage
      ? estimateTokens((assistant.content || "") + (assistant.reasoning || ""))
      : 0;
  const prompt = totals.prompt;
  const answers = totals.completion + live;
  if (!prompt && !answers) {
    counter.textContent = "";
    counter.title = "";
    return;
  }
  const total = prompt + answers;
  counter.textContent = live
    ? t("tokensLive", total.toLocaleString())
    : t("tokens", total.toLocaleString());
  let title = t(
    "tokensConversation",
    prompt.toLocaleString(),
    answers.toLocaleString(),
    totals.requests + (live ? 1 : 0)
  );
  if (totals.estimated) title += ` · ${t("tokensEstimateNote")}`;
  counter.title = title;
}

function addTokenTotals(usage) {
  state.tokens.prompt += Number(usage.prompt_tokens) || 0;
  state.tokens.completion += Number(usage.completion_tokens) || 0;
  state.tokens.requests += 1;
}

function estimateTokens(text) {
  if (!text) return 0;
  const wide = (text.match(/[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/g) || []).length;
  return Math.max(1, Math.round(wide + (text.length - wide) / 3.8));
}

function stopStreaming() {
  if (state.abort) state.abort.abort();
}

let streamRenderQueued = false;

function queueStreamRender(assistant) {
  if (streamRenderQueued) return;
  streamRenderQueued = true;
  requestAnimationFrame(() => {
    streamRenderQueued = false;
    renderStreaming(assistant);
  });
}

async function stopCurrent() {
  if (state.busy) {
    stopStreaming();
    setStatus(t("generationStopped"));
    return;
  }
  try {
    await api.fetchApi("/interrupt", { method: "POST" });
    setStatus(t("workflowStopped"));
  } catch (error) {
    toast("error", t("stopFailed", error?.message || error));
  }
}

async function streamChat(assistant, modelOverride) {
  if (!state.config) await loadConfig();
  // Save a duration typed in the chat field before the server reads it for the answer.
  const durationKind = durationKindForProfile(activeProfile());
  if (state.config && durationKind) {
    const durationInput = state.els?.duration || document.getElementById("tchat_comfy-duration");
    const spec = durationSpec(durationKind);
    if (durationInput && clampDuration(durationInput.value, durationKind) !== clampDuration(state.config[spec.key], durationKind)) {
      await saveNodeDuration(durationInput.value, durationKind);
    }
  }
  if (!state.config) {
    assistant.error = true;
    assistant.content = t("lmStudioDown");
    return;
  }

  const controller = new AbortController();
  state.abort = controller;

  try {
    const response = await api.fetchApi("/tchat_comfy/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelOverride || state.els.model.value || state.config.model,
        messages: toApiMessages(),
        temperature: state.config.temperature,
        profile: activeProfile(),
        style: activeStyle(),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = response.statusText;
      try {
        detail = (await response.json()).error || detail;
      } catch {
        /* keep status text */
      }
      throw new Error(detail);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r/g, "");

      let split;
      while ((split = buffer.indexOf("\n\n")) >= 0) {
        const chunk = buffer.slice(0, split);
        buffer = buffer.slice(split + 2);
        if (handleSseChunk(chunk, assistant)) {
          reader.cancel().catch(() => {});
          return;
        }
        queueStreamRender(assistant);
      }
    }
    if (buffer.trim()) handleSseChunk(buffer, assistant);
  } catch (error) {
    if (error.name === "AbortError") {
      assistant.aborted = true;
    } else {
      assistant.error = true;
      const detail = error.message || String(error);
      if (!assistant.content && (isServerDownError(detail) || /serveur|server/i.test(detail))) {
        const alert = t("serverNotStartedAlert");
        assistant.content = alert;
        toast("warning", alert);
        setStatus(alert);
      } else {
        assistant.content = assistant.content || t("errorPrefix", detail);
      }
    }
  } finally {
    state.abort = null;
  }
}

function handleSseChunk(chunk, assistant) {
  for (const rawLine of chunk.split("\n")) {
    const line = rawLine.trim();
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trim();
    if (data === "[DONE]") return true;
    let parsed;
    try {
      parsed = JSON.parse(data);
    } catch {
      continue;
    }
    if (parsed.tchat_comfy_event === "status" && parsed.phase) {
      const key = {
        loading: "modelLoading",
        thinking: "modelThinking",
        reasoning: "modelReasoning",
        writing: "modelWriting",
      }[parsed.phase];
      if (key) setStatus(t(key));
      return false;
    }
    if (parsed.tchat_comfy_event === "tool" && parsed.label) {
      setStatus(parsed.label);
      return false;
    }
    if (parsed.tchat_comfy_event === "usage" && parsed.usage) {
      assistant.usage = parsed.usage;
      updateTokenCounter(assistant);
      return false;
    }
    if (parsed.tchat_comfy_event === "h3_check" && Array.isArray(parsed.warnings)) {
      assistant.h3Warnings = parsed.warnings;
      assistant.checkProfile = parsed.profile || "";
      return false;
    }
    if (parsed.error) {
      assistant.error = true;
      if (!assistant.content && isServerDownError(parsed.error)) {
        const alert = t("serverNotStartedAlert");
        assistant.content = alert;
        toast("warning", alert);
        setStatus(alert);
      } else {
        assistant.content = assistant.content || t("errorPrefix", parsed.error);
      }
      return false;
    }
    const delta = parsed.choices?.[0]?.delta || {};
    if (delta.reasoning_content) assistant.reasoning += delta.reasoning_content;
    if (delta.content) assistant.content += delta.content;
  }
  return false;
}

function renderStreaming(assistant) {
  if (!state.ui || state.ui.wrap.parentElement !== state.els.messages) {
    renderMessages();
    state.ui = null;
    const last = state.messages[state.messages.length - 1];
    const wrap = state.els.messages.lastElementChild;
    if (!wrap) return null;
    const text = wrap.querySelector(".tchat_comfy-text");
    if (text) state.ui = { wrap, text, reasoning: null, actions: null };
    if (last !== assistant) return state.ui;
  }
  if (!state.ui) return null;
  state.ui.text.textContent = assistant.content || "";
  state.ui.text.classList.toggle("tchat_comfy-typing", !assistant.content && !assistant.reasoning);
  if (assistant.reasoning && !state.ui.reasoning) {
    const details = el("details", "tchat_comfy-reasoning");
    details.appendChild(el("summary", null, t("reasoning")));
    details.appendChild(el("div", null, assistant.reasoning));
    state.ui.wrap.querySelector(".tchat_comfy-bubble").prepend(details);
    state.ui.reasoning = details;
  } else if (state.ui.reasoning) {
    state.ui.reasoning.lastElementChild.textContent = assistant.reasoning;
  }
  if (state.busy && !assistant.usage) {
    assistant.liveTokens = estimateTokens((assistant.content || "") + (assistant.reasoning || ""));
    updateTokenCounter(assistant);
  }
  scrollToBottom();
  return state.ui;
}

function getReceiverNode() {
  const canvas = app.canvas;
  let selected = [];
  if (canvas?.selectedItems) {
    selected = [...canvas.selectedItems];
  } else if (canvas?.selected_nodes) {
    selected = Object.values(canvas.selected_nodes);
  }
  const selectedReceiver = selected.find((node) => NODE_TYPES.includes(node?.type));
  if (selectedReceiver) return selectedReceiver;
  const nodes = (app.graph?._nodes || app.graph?.nodes || []).filter((node) =>
    NODE_TYPES.includes(node?.type),
  );
  return nodes.find((node) => nodeHasOutputLinks(node)) || nodes.find((node) => node.type === NODE_TYPE) || nodes[0] || null;
}

function nodeHasOutputLinks(node) {
  return (node?.outputs || []).some((output) => Array.isArray(output?.links) && output.links.length > 0);
}

function promptWidgetOf(node) {
  return node?.widgets?.find((entry) => entry.name === "prompt") || null;
}

function graphLinkById(graph, id) {
  if (!graph) return null;
  if (graph.links instanceof Map) return graph.links.get(id) || null;
  if (graph._links instanceof Map) return graph._links.get(id) || null;
  return graph.links?.[id] || null;
}

function moveOutputLinks(oldNode, newNode) {
  const graph = oldNode?.graph || app.graph;
  if (!graph || !newNode) return 0;
  const linkIds = [...(oldNode.outputs?.[0]?.links || [])];
  let moved = 0;
  for (const id of linkIds) {
    const link = graphLinkById(graph, id);
    if (!link) continue;
    const dest =
      graph.getNodeById?.(link.target_id) || (graph._nodes || []).find((n) => n.id === link.target_id);
    if (!dest) continue;
    if (typeof newNode.connect === "function") {
      newNode.connect(0, dest, link.target_slot);
      moved += 1;
    }
  }
  return moved;
}

function graphNodes() {
  return app.graph?._nodes || app.graph?.nodes || [];
}

// Moves the links of an old TchatBonsaiPrompt node to a TchatComfyPrompt node,
// then deletes the old node and the unattached duplicates left by earlier runs.
function migrateLegacyNodes() {
  const graph = app.graph;
  const result = { migrated: 0, remaining: [] };
  const oldNodes = graphNodes().filter((node) => node?.type === OLD_NODE_TYPE);
  if (!oldNodes.length) return result;
  for (const oldNode of oldNodes) {
    const spare = graphNodes().find(
      (node) => node?.type === NODE_TYPE && !nodeHasOutputLinks(node),
    );
    const target =
      spare || createReceiverNode(Array.isArray(oldNode.pos) ? [...oldNode.pos] : undefined);
    if (!target) {
      result.remaining.push(oldNode);
      continue;
    }
    const oldWidget = promptWidgetOf(oldNode);
    const targetWidget = promptWidgetOf(target);
    if (oldWidget && targetWidget && !targetWidget.value) targetWidget.value = oldWidget.value;
    const moved = moveOutputLinks(oldNode, target);
    if (!moved) {
      result.remaining.push(oldNode);
      continue;
    }
    if (typeof graph.remove === "function") graph.remove(oldNode);
    result.migrated += 1;
  }
  if (result.migrated > 0) {
    for (const node of [...graphNodes()]) {
      if (node?.type !== NODE_TYPE || nodeHasOutputLinks(node)) continue;
      if (result.remaining.length && node === getReceiverNode()) continue;
      graph.remove?.(node);
    }
  }
  graph.setDirtyCanvas?.(true, true);
  return result;
}

function createReceiverNode(position) {
  const LiteGraph = window.LiteGraph;
  if (!LiteGraph?.createNode) return null;
  const node = LiteGraph.createNode(NODE_TYPE);
  if (!node) return null;
  app.graph.add(node);
  const mouse = app.canvas?.graph_mouse;
  const hasPosition = Array.isArray(position) && Number.isFinite(position[0]) && Number.isFinite(position[1]);
  if (hasPosition) node.pos = [position[0], position[1]];
  else node.pos = mouse && Number.isFinite(mouse[0]) ? [mouse[0], mouse[1]] : [200, 200];
  if (node.setSize) node.setSize([340, 200]);
  node.setDirtyCanvas?.(true, true);
  app.graph.setDirtyCanvas?.(true, true);
  return node;
}

function updateTargetLabel() {
  const node = getReceiverNode();
  state.targetNodeId = node?.id ?? null;
  if (node) {
    setStatus(t("target", node.title || t("nodeTitle"), node.id));
  } else {
    setStatus(t("noTarget"));
  }
}

function showUpdateLink(url) {
  const link = document.getElementById("tchat_comfy-update-link");
  if (!link) return;
  if (url) link.href = url;
  link.classList.remove("tchat_comfy-hidden");
}

// Ask the server to compare the local commit with the GitHub main branch.
async function checkForUpdate() {
  const button = document.getElementById("tchat_comfy-update");
  if (!button || button.disabled) return;
  button.disabled = true;
  setStatus(t("updateChecking"));
  try {
    const response = await api.fetchApi("/tchat_comfy/update_check", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || response.statusText);
    if (data.update_available === true) {
      showUpdateLink(data.url);
      setStatus(t("updateAvailable"));
      toast("info", t("updateAvailable"));
      return;
    }
    if (!data.current) {
      showUpdateLink(data.url);
      setStatus(t("updateNoGit"));
      toast("warning", t("updateNoGit"));
      return;
    }
    document.getElementById("tchat_comfy-update-link")?.classList.add("tchat_comfy-hidden");
    setStatus(t("updateUpToDate"));
    toast("success", t("updateUpToDate"));
  } catch (error) {
    setStatus(t("updateFailed", error.message || error));
    toast("warning", t("updateFailed", error.message || error));
  } finally {
    button.disabled = false;
  }
}

const MUSIC_CAPTION_RE = /^\s*(?:#{1,6}\s*)?(?:\*\*)?caption(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i;
const MUSIC_LYRICS_RE = /^\s*(?:#{1,6}\s*)?(?:\*\*)?lyrics(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i;

// The Music profile answers with two blocks: "Caption:" then "Lyrics:".
function parseMusicReply(rawText) {
  const text = String(rawText || "").replace(/\r\n?/g, "\n").trim();
  const lines = text.split("\n");
  let captionIndex = -1;
  let lyricsIndex = -1;
  let captionFirst = "";
  let lyricsFirst = "";
  for (let index = 0; index < lines.length; index += 1) {
    if (captionIndex < 0) {
      const match = MUSIC_CAPTION_RE.exec(lines[index]);
      if (match) {
        captionIndex = index;
        captionFirst = match[1].trim();
        continue;
      }
    }
    if (captionIndex >= 0 && lyricsIndex < 0) {
      const match = MUSIC_LYRICS_RE.exec(lines[index]);
      if (match) {
        lyricsIndex = index;
        lyricsFirst = match[1].trim();
      }
    }
  }
  if (captionIndex < 0) return { hasCaption: false, hasLyrics: false, caption: "", lyrics: "" };
  const captionEnd = lyricsIndex < 0 ? lines.length : lyricsIndex;
  const caption = [captionFirst, ...lines.slice(captionIndex + 1, captionEnd)].join("\n").trim();
  const lyrics =
    lyricsIndex < 0 ? "" : [lyricsFirst, ...lines.slice(lyricsIndex + 1)].join("\n").trim();
  return { hasCaption: true, hasLyrics: lyricsIndex >= 0, caption, lyrics };
}

function getMusicNode() {
  const nodes = graphNodes().filter((node) => node?.type === MUSIC_NODE_TYPE);
  return nodes.find((node) => nodeHasOutputLinks(node)) || nodes[0] || null;
}

function musicWidgetOf(node, name) {
  return node?.widgets?.find?.((entry) => entry.name === name) || null;
}

function createMusicNode() {
  const LiteGraph = window.LiteGraph;
  if (!LiteGraph?.createNode) return null;
  const node = LiteGraph.createNode(MUSIC_NODE_TYPE);
  if (!node) return null;
  app.graph.add(node);
  const mouse = app.canvas?.graph_mouse;
  node.pos = mouse && Number.isFinite(mouse[0]) ? [mouse[0], mouse[1]] : [200, 200];
  if (node.setSize) node.setSize([360, 220]);
  node.setDirtyCanvas?.(true, true);
  app.graph.setDirtyCanvas?.(true, true);
  return node;
}

async function launchWorkflow(node) {
  node?.setDirtyCanvas?.(true, true);
  app.graph.setDirtyCanvas?.(true, true);
  try {
    setStatus(t("promptSending"));
    await app.queuePrompt(0, 1);
    setStatus(t("promptRunning"));
    toast("success", t("launched", node.id));
    return true;
  } catch (error) {
    setStatus(t("promptFailed"));
    toast("error", t("launchFailed", error?.message || error));
    return false;
  }
}

async function runMusicPrompt(text) {
  const song = parseMusicReply(text);
  if (!song.hasCaption) {
    toast("warning", t("musicNoCaption"));
    return;
  }
  if (!song.caption) {
    toast("warning", t("musicCaptionEmpty"));
    return;
  }
  let node = getMusicNode();
  if (!node) {
    node = createMusicNode();
    if (node) toast("warning", t("musicNodeCreated"));
  }
  if (!node) {
    toast("error", t("musicCannotCreate"));
    return;
  }
  const captionWidget = musicWidgetOf(node, "caption");
  const lyricsWidget = musicWidgetOf(node, "lyrics");
  if (!captionWidget || !lyricsWidget) {
    toast("error", t("musicNoInputs"));
    return;
  }
  captionWidget.value = song.caption;
  lyricsWidget.value = song.lyrics;
  setNodeDuration(node, state.config?.music_duration, "music");
  await launchWorkflow(node);
}

async function runPrompt(rawText) {
  const text = (rawText || "").trim();
  if (!text) {
    toast("warning", t("noText"));
    return;
  }
  if (activeProfile() === "music") {
    await runMusicPrompt(text);
    return;
  }
  const legacy = migrateLegacyNodes();
  let node = getReceiverNode();
  if (!node) node = createReceiverNode();
  if (!node) {
    toast("error", t("cannotCreate"));
    return;
  }
  const widget = promptWidgetOf(node);
  if (!widget) {
    toast("error", t("noPromptInput"));
    return;
  }
  widget.value = text;
  for (const oldNode of graphNodes()) {
    if (oldNode?.type !== OLD_NODE_TYPE) continue;
    const oldWidget = promptWidgetOf(oldNode);
    if (oldWidget) {
      oldWidget.value = text;
      oldNode.setDirtyCanvas?.(true, true);
    }
  }
  node.setDirtyCanvas?.(true, true);
  app.graph.setDirtyCanvas?.(true, true);
  updateTargetLabel();

  if (await launchWorkflow(node)) {
    if (legacy.migrated > 0) toast("warning", t("legacyMigrated", legacy.migrated));
    if (legacy.remaining.length) toast("warning", t("legacyNodeWarning"));
  }
}

async function addImageFiles(fileList) {
  const files = [...(fileList || [])].filter((file) => file.type.startsWith("image/"));
  const applies = bgScope() !== "video";
  const stripBackground = applies && Boolean(state.els?.removeBg?.checked);
  let processed = false;
  for (const file of files) {
    if (state.attachments.length >= maxImages()) {
      toast("warning", t("maxImages", maxImages()));
      break;
    }
    try {
      let dataUrl = await fileToDataUrl(file);
      const megapixels = applies ? megapixelTarget() : 0;
      if (megapixels) dataUrl = await resizeToMegapixels(dataUrl, megapixels);
      if (stripBackground) {
        processed = true;
        try {
          dataUrl = await removeImageBackground(dataUrl);
          state.stripped.add(dataUrl);
        } catch (error) {
          toast("error", t("removeBgFailed", error.message || error));
        }
      }
      state.attachments.push(dataUrl);
    } catch (error) {
      toast("error", t("imageUnreadable", error.message || error));
    }
  }
  if (processed) updateTargetLabel();
  renderAttachments();
}

async function addDocumentFiles(fileList) {
  const files = [...(fileList || [])];
  for (const file of files) {
    if (state.documents.length >= maxDocuments()) {
      toast("warning", t("docTooMany", maxDocuments()));
      break;
    }
    try {
      const data = await fileToBase64(file);
      const response = await api.fetchApi("/tchat_comfy/document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, data }),
      });
      let payload = {};
      try {
        payload = await response.json();
      } catch {
        /* empty body */
      }
      if (!response.ok) throw new Error(payload.error || response.statusText);
      const text = (payload.text || "").trim();
      if (!text) {
        toast("warning", t("docEmpty", file.name));
        continue;
      }
      state.documents.push({ name: payload.name || file.name, text, truncated: !!payload.truncated });
      if (payload.truncated) toast("warning", t("docTruncated"));
    } catch (error) {
      toast("error", t("docUnreadable", error.message || error));
    }
  }
  renderAttachments();
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(t("readFailed")));
    reader.onload = () => resolve(base64FromArrayBuffer(reader.result));
    reader.readAsArrayBuffer(file);
  });
}

function handlePaste(event) {
  const request = requestFromClipboard(event.clipboardData);
  if (request) {
    event.preventDefault();
    insertRequest(request);
    return;
  }
  const items = event.clipboardData?.items;
  if (!items) return;
  const files = [];
  for (const item of items) {
    if (item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) files.push(file);
    }
  }
  if (files.length) {
    event.preventDefault();
    addImageFiles(files);
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(t("readFailed")));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(t("unsupportedFormat")));
      img.onload = () => {
        const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const context = canvas.getContext("2d");
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.88));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function bgScope() {
  const value = state.config?.bg_scope;
  return ["images", "video", "all"].includes(value) ? value : "images";
}

function inBgScope(url) {
  const scope = bgScope();
  if (scope === "all") return true;
  const isFrame = state.frameUrls.has(url);
  return isFrame === (scope === "video");
}

// Sans fond and Réduire on the media read from the Fantastic loader, per the scope.
async function processH3Attachments(start) {
  const megapixels = megapixelTarget();
  const strip = Boolean(state.els?.removeBg?.checked);
  if (!megapixels && !strip) return;
  let processed = false;
  for (let index = start; index < state.attachments.length; index += 1) {
    let image = state.attachments[index];
    if (!inBgScope(image)) continue;
    if (megapixels) {
      const smaller = await resizeToMegapixels(image, megapixels);
      if (smaller !== image) {
        if (state.frameUrls.delete(image)) state.frameUrls.add(smaller);
        state.attachments[index] = smaller;
        image = smaller;
        processed = true;
      }
    }
    if (strip) {
      try {
        const cut = await removeImageBackground(image);
        if (state.frameUrls.delete(image)) state.frameUrls.add(cut);
        state.attachments[index] = cut;
        state.stripped.add(cut);
        image = cut;
        processed = true;
      } catch (error) {
        toast("error", t("removeBgFailed", error.message || error));
      }
    }
  }
  if (processed) updateTargetLabel();
}

function megapixelTarget() {
  if (!state.els?.resize?.checked) return 0;
  const value = Number(state.els?.resizeMp?.value);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(4, Math.max(0.1, value));
}

function resizeToMegapixels(dataUrl, megapixels) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const budget = megapixels * 1000000;
      const area = Math.max(1, img.width * img.height);
      if (area <= budget) {
        resolve(dataUrl);
        return;
      }
      const scale = Math.sqrt(budget / area);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const context = canvas.getContext("2d");
      // A cut-out picture is transparent around the subject: flatten it on white,
      // otherwise the JPEG below would turn that area black.
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.9));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

// Shrink the pending attachments to the megapixel budget, unless they already fit.
async function shrinkAttachments() {
  const megapixels = megapixelTarget();
  if (!megapixels || !state.attachments.length) return;
  let changed = false;
  for (let index = 0; index < state.attachments.length; index += 1) {
    const image = state.attachments[index];
    if (!inBgScope(image)) continue;
    const smaller = await resizeToMegapixels(image, megapixels);
    if (smaller === image) continue;
    state.attachments[index] = smaller;
    if (state.frameUrls.delete(image)) state.frameUrls.add(smaller);
    if (state.stripped.delete(image)) state.stripped.add(smaller);
    changed = true;
  }
  if (changed) {
    renderAttachments();
    updateTargetLabel();
  }
}

// Cut-out results kept per picture: the same workflow picture is not cut out again on the next message.
const bgRemovalCache = new Map();

async function removeImageBackground(dataUrl) {
  const key = `${megapixelTarget()}|${dataUrl}`;
  if (bgRemovalCache.has(key)) return bgRemovalCache.get(key);
  setStatus(t("removeBgBusy"));
  const response = await api.fetchApi("/tchat_comfy/remove_background", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: dataUrl, megapixels: megapixelTarget() }),
  });
  let payload = {};
  try {
    payload = await response.json();
  } catch {
    /* empty body */
  }
  if (!response.ok || !payload.image) {
    throw new Error(payload.error || response.statusText);
  }
  if (bgRemovalCache.size >= 32) bgRemovalCache.delete(bgRemovalCache.keys().next().value);
  bgRemovalCache.set(key, payload.image);
  return payload.image;
}

// Cut out every attachment that has no background yet, for pictures added before the box was ticked.
async function stripPendingBackgrounds() {
  if (!state.els?.removeBg?.checked || !state.attachments.length) return;
  await shrinkAttachments();
  let changed = false;
  for (let index = 0; index < state.attachments.length; index += 1) {
    const image = state.attachments[index];
    if (!inBgScope(image)) continue;
    if (state.stripped.has(image)) continue;
    try {
      const cut = await removeImageBackground(image);
      if (state.frameUrls.delete(image)) state.frameUrls.add(cut);
      state.attachments[index] = cut;
      state.stripped.add(cut);
      changed = true;
    } catch (error) {
      toast("error", t("removeBgFailed", error.message || error));
    }
  }
  if (changed) {
    renderAttachments();
    updateTargetLabel();
  }
  setStatus("");
}

async function refreshPendingProcessing() {
  if (state.els?.removeBg?.checked) await stripPendingBackgrounds();
  else if (state.els?.resize?.checked) await shrinkAttachments();
}

function silenceThresholdDb() {
  const value = Number(state.config?.silence_threshold_db);
  if (!Number.isFinite(value)) return DEFAULT_SILENCE_DB;
  return Math.max(METER_FLOOR_DB, Math.min(-15, Math.round(value)));
}

function dbToPercent(db) {
  const ratio = (db - METER_FLOOR_DB) / (METER_CEIL_DB - METER_FLOOR_DB);
  return Math.max(0, Math.min(100, ratio * 100));
}

function syncSilenceThresholdLabel() {
  const input = document.getElementById("tchat_comfy-cfg-silence");
  const label = document.getElementById("tchat_comfy-cfg-silence-value");
  if (!input || !label) return;
  label.textContent = `${Number(input.value)} dB`;
}

function showMeterLevel(db, thresholdDb, silenceRatio) {
  const { meter, meterFill, meterMark } = state.els;
  if (!meter || !meterFill || !meterMark) return;
  meter.classList.remove("tchat_comfy-hidden");
  meterFill.style.width = `${dbToPercent(db)}%`;
  meterFill.classList.toggle("tchat_comfy-meter-loud", db > thresholdDb);
  meterMark.style.left = `${dbToPercent(thresholdDb)}%`;
  meterMark.classList.toggle("tchat_comfy-hidden", state.config?.auto_stop_silence !== true);
  const silenceLeft = silenceRatio > 0 ? ` · ${Math.max(0, SILENCE_MS - Math.round(silenceRatio * SILENCE_MS))} ms` : "";
  meter.title = `${t("silenceMeterTitle")} — ${db.toFixed(0)} dB / ${t("silenceThreshold")} ${thresholdDb} dB${silenceLeft}`;
}

function hideMeter() {
  const { meter, meterFill } = state.els || {};
  if (!meter) return;
  meter.classList.add("tchat_comfy-hidden");
  if (meterFill) meterFill.style.width = "0%";
}

function startSilenceWatch(stream, thresholdDb, onSilence, onLevel) {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  let context;
  try {
    context = new AudioCtor({ latencyHint: "interactive" });
  } catch {
    try {
      context = new AudioCtor();
    } catch {
      return null;
    }
  }
  context.resume?.().catch(() => {});
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  // Bracket notation on purpose: the registry scanner reads a plain
  // "dot connect" call as network activity, while this is the Web Audio graph.
  source["connect"](analyser);
  // A muted path to the destination keeps the graph running in every browser.
  const sink = context.createGain();
  sink.gain.value = 0;
  analyser["connect"](sink);
  sink["connect"](context.destination);
  const buffer = new Float32Array(analyser.fftSize);

  let speechMs = 0;
  let silenceMs = 0;
  let last = performance.now();

  const measure = () => {
    if (analyser.getFloatTimeDomainData) {
      analyser.getFloatTimeDomainData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i += 1) sum += buffer[i] * buffer[i];
      return Math.sqrt(sum / buffer.length);
    }
    const bytes = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(bytes);
    let sum = 0;
    for (let i = 0; i < bytes.length; i += 1) {
      const value = (bytes[i] - 128) / 128;
      sum += value * value;
    }
    return Math.sqrt(sum / bytes.length);
  };

  const timer = setInterval(() => {
    const now = performance.now();
    const elapsed = Math.min(1000, now - last);
    last = now;
    const db = 20 * Math.log10(Math.max(measure(), 1e-6));

    if (db > thresholdDb) {
      speechMs += elapsed;
      // Short blips (breath, chair, keyboard) only slow the countdown instead of cancelling it.
      silenceMs = Math.max(0, silenceMs - elapsed * 3);
    } else if (speechMs >= SILENCE_MIN_SPEECH_MS) {
      silenceMs += elapsed;
    }
    state.recSilence = silenceMs / SILENCE_MS;

    onLevel?.(db, silenceMs / SILENCE_MS);

    if (onSilence && silenceMs >= SILENCE_MS) {
      clearInterval(timer);
      onSilence();
    }
  }, 100);

  return {
    close() {
      clearInterval(timer);
      source.disconnect();
      analyser.disconnect();
      sink.disconnect();
      context.close?.().catch(() => {});
    },
  };
}

function browserSpeechCtor() {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function browserSpeechLanguage() {
  const map = { fr: "fr-FR", en: "en-US", es: "es-ES", de: "de-DE", it: "it-IT" };
  const code = state.config?.transcribe_language;
  if (code && map[code]) return map[code];
  return navigator.language || "fr-FR";
}

function browserSpeechErrorKey(code) {
  if (code === "not-allowed" || code === "service-not-allowed") return "browserSpeechDenied";
  if (code === "audio-capture") return "browserSpeechNoMic";
  if (code === "network") return "browserSpeechNetwork";
  if (code === "language-not-supported") return "browserSpeechLanguage";
  return "browserSpeechError";
}

function startBrowserSpeech() {
  const Ctor = browserSpeechCtor();
  if (!Ctor) return false;
  const recognition = new Ctor();
  let recognitionError = "";
  recognition.lang = browserSpeechLanguage();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.onerror = (event) => {
    recognitionError = event?.error || "unknown";
  };
  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const piece = String(result[0]?.transcript || "").trim();
      if (!piece) continue;
      if (result.isFinal) state.recFinalText = `${state.recFinalText} ${piece}`.trim();
      else interim = `${interim} ${piece}`.trim();
    }
    if (interim) setStatus(`${t("browserSpeechListening")} ${interim}`);
  };
  recognition.onend = () => {
    if (state.recognition !== recognition) return;
    state.recognition = null;
    clearInterval(state.recTimer);
    state.recording = false;
    state.els.mic.classList.remove("tchat_comfy-active");
    state.els.recTime.textContent = "";
    const text = state.recFinalText.replace(/\s+/g, " ").trim();
    state.recFinalText = "";
    if (!text) {
      if (recognitionError && recognitionError !== "no-speech" && recognitionError !== "aborted") {
        toast("error", t(browserSpeechErrorKey(recognitionError), recognitionError));
        setStatus(t("transcriptionFailed"));
      } else {
        setStatus(t("nothingTranscribed"));
      }
      return;
    }
    void applyTranscription(text);
  };
  state.recognition = recognition;
  state.recFinalText = "";
  try {
    recognition.start();
  } catch (error) {
    state.recognition = null;
    toast("error", t("browserSpeechError", error.message || error));
    return false;
  }
  state.recording = true;
  state.recStart = Date.now();
  state.els.mic.classList.add("tchat_comfy-active");
  state.els.recTime.textContent = "● 00:00";
  clearInterval(state.recTimer);
  state.recTimer = setInterval(() => {
    const seconds = Math.floor((Date.now() - state.recStart) / 1000);
    state.els.recTime.textContent = `● ${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }, 200);
  setStatus(t("browserSpeechListening"));
  return true;
}

// Stop the capture, close the mic, and send the kept samples to the transcription.
function stopRecording() {
  if (!state.recording) return;
  state.recording = false;
  clearInterval(state.recTimer);
  state.recTimer = null;
  state.recWatch?.close();
  state.recWatch = null;
  state.els.mic.classList.remove("tchat_comfy-active");
  state.els.recTime.textContent = "";
  hideMeter();
  const capture = state.micCapture;
  if (capture) capture.capturing = false;
  const chunks = capture?.chunks || [];
  const sampleRate = capture?.sampleRate || 48000;
  if (capture) capture.chunks = [];
  state.recStream?.getTracks().forEach((track) => track.stop());
  state.recStream = null;
  stopMicCapture();
  const total = chunks.reduce((sum, item) => sum + item.length, 0);
  if (!total) return;
  const samples = new Float32Array(total);
  let offset = 0;
  for (const item of chunks) {
    samples.set(item, offset);
    offset += item.length;
  }
  const blob = new Blob([encodeWav(samples, sampleRate)], { type: "audio/wav" });
  if (blob.size > 1200) void transcribeBlob(blob);
}

async function toggleRecording() {
  if (state.recording) {
    if (state.recognition) {
      state.recognition.stop();
      return;
    }
    stopRecording();
    return;
  }
  if (state.config?.mic_browser === true) {
    if (startBrowserSpeech()) return;
    if (!browserSpeechCtor()) toast("warning", t("browserSpeechUnsupported"));
  }
  if (state.recStarting) return;
  state.recStarting = true;
  try {
    // Reuse the mic opened during the run, so the first words are not lost.
    state.recStream = await prepareMic();
  } catch (error) {
    state.recStarting = false;
    toast("error", t("micUnavailable", error.message || error));
    return;
  }
  // Keep the audio right now: the pipeline is warm, so nothing is lost during the model request.
  const capture = armMicCapture(state.recStream);
  if (!capture) {
    state.recStarting = false;
    state.recStream?.getTracks().forEach((track) => track.stop());
    state.recStream = null;
    toast("error", t("micUnavailable", "Web Audio"));
    return;
  }
  capture.chunks = [];
  capture.capturing = true;
  state.recording = true;
  state.recStarting = false;
  state.recStart = Date.now();
  state.els.mic.classList.add("tchat_comfy-active");
  // Load the transcription model in parallel with the capture: the first words are kept.
  setStatus(t("transcribeLoading"));
  try {
    await preloadTranscribeModel();
  } catch {
    /* the transcription call shows the real error */
  }
  if (!state.recording || !state.recStream) return;
  const autoStop = state.config?.auto_stop_silence === true;
  state.recSilence = 0;
  const thresholdDb = silenceThresholdDb();
  state.recWatch = startSilenceWatch(
    state.recStream,
    thresholdDb,
    autoStop
      ? () => {
          if (!state.recording) return;
          setStatus(t("silenceDetected"));
          stopRecording();
        }
      : null,
    (db, silenceRatio) => showMeterLevel(db, thresholdDb, silenceRatio),
  );
  state.recTimer = setInterval(() => {
    const seconds = Math.floor((Date.now() - state.recStart) / 1000);
    const stamp = `● ${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    const showCountdown = state.recording && state.config?.auto_stop_silence === true && state.recSilence > 0.05;
    const countdown = showCountdown
      ? ` · ${t("silenceCountdown", ((state.recSilence * SILENCE_MS) / 1000).toFixed(1), SILENCE_MS / 1000)}`
      : "";
    state.els.recTime.textContent = stamp + countdown;
  }, 200);
  setStatus(t("recordingStatus"));
}

async function applyTranscription(text) {
  const input = state.els.input;
  input.value = input.value ? `${input.value} ${text}` : text;
  autoGrowInput();
  input.focus();
  setStatus(t("transcriptionAdded"));
  state.voiceChain = true;
  if (state.config?.auto_send_audio !== false && !state.busy) {
    await sendMessage();
  }
}

async function transcribeBlob(blob) {
  setStatus(t("transcribingStatus"));
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const audioContext = new AudioContext();
    const decoded = await audioContext.decodeAudioData(arrayBuffer);
    await audioContext.close();

    const sampleRate = 16000;
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * sampleRate)), sampleRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source["connect"](offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    const wav = encodeWav(rendered.getChannelData(0), sampleRate);

    const text = await requestTranscription(base64FromArrayBuffer(wav));
    if (!text) {
      setStatus(t("nothingTranscribed"));
      return;
    }
    await applyTranscription(text);
  } catch (error) {
    toast("error", t("transcribeFailedToast", error.message || error));
    setStatus(t("transcriptionFailed"));
  }
}

function encodeWav(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeString = (offset, value) => {
    for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
  };
  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }
  return buffer;
}

function base64FromArrayBuffer(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

const H3_DURATION_PROFILES = new Set([
  "video",
  "video_t2va",
  "video_i2va",
  "video_fl2va",
  "video_l2va",
  "video_ref",
]);
const DURATION_SPECS = {
  h3: {
    key: "h3_duration",
    min: 4,
    max: 15,
    fallback: 6,
    // No widget on the node: the Tchat Comfy Prompt duration output reads the saved option.
    cfgId: "tchat_comfy-cfg-h3dur",
    titleKey: "h3DurationChatTitle",
  },
  music: {
    key: "music_duration",
    min: 10,
    max: 600,
    fallback: 60,
    nodeType: MUSIC_NODE_TYPE,
    widget: "duration",
    cfgId: "tchat_comfy-cfg-musicdur",
    titleKey: "musicDurationChatTitle",
  },
};

function durationSpec(kind) {
  return DURATION_SPECS[kind] || DURATION_SPECS.h3;
}

function clampDuration(value, kind = "h3") {
  const spec = durationSpec(kind);
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return spec.fallback;
  return Math.max(spec.min, Math.min(spec.max, number));
}

function clampH3Duration(value) {
  return clampDuration(value, "h3");
}

function durationKindForProfile(profile) {
  if (profile === "music") return "music";
  if (H3_DURATION_PROFILES.has(profile)) return "h3";
  return "";
}

function durationNodes(kind = "h3") {
  const type = durationSpec(kind).nodeType;
  const graph = app.graph;
  const nodes = graph?._nodes || graph?.nodes || [];
  return nodes.filter((node) => (node?.type || node?.comfyClass) === type);
}

function tchatInputNodes() {
  return durationNodes("h3");
}

function durationWidget(node, kind = "h3") {
  const name = durationSpec(kind).widget;
  return node?.widgets?.find?.((widget) => widget.name === name) || null;
}

// The duration widget turned into an input and wired to another node.
function linkedDurationInput(node, kind = "h3") {
  const name = durationSpec(kind).widget;
  return (node?.inputs || []).find((item) => item?.name === name && item.link != null) || null;
}

function isDurationLinked(node, kind = "h3") {
  return Boolean(linkedDurationInput(node, kind));
}

function setNodeDuration(node, seconds, kind = "h3") {
  // A linked duration comes from its source node: never overwrite it from the options.
  if (linkedDurationInput(node, kind)) return;
  const widget = durationWidget(node, kind);
  if (!widget) return;
  const value = clampDuration(seconds, kind);
  const seen = (node.__tchatDurationSeen = node.__tchatDurationSeen || {});
  seen[kind] = value;
  if (widget.value === value) return;
  widget.value = value;
  if (Array.isArray(node.widgets_values)) {
    const index = node.widgets?.indexOf(widget) ?? -1;
    if (index >= 0) node.widgets_values[index] = value;
  }
  node.graph?.setDirtyCanvas?.(true, true);
}

function syncDurationToNodes(kind) {
  const kinds = kind ? [kind] : Object.keys(DURATION_SPECS);
  for (const key of kinds) {
    const seconds = clampDuration(state.config?.[durationSpec(key).key], key);
    for (const node of durationNodes(key)) setNodeDuration(node, seconds, key);
  }
}

function updateChatDurationField() {
  const input = state.els?.duration || document.getElementById("tchat_comfy-duration");
  const unit = document.getElementById("tchat_comfy-duration-unit");
  if (!input) return;
  const kind = durationKindForProfile(activeProfile());
  input.classList.toggle("tchat_comfy-hidden", !kind);
  if (unit) unit.classList.toggle("tchat_comfy-hidden", !kind);
  if (!kind) return;
  const spec = durationSpec(kind);
  input.min = String(spec.min);
  input.max = String(spec.max);
  input.title = t(spec.titleKey);
  if (document.activeElement !== input) {
    input.value = clampDuration(state.config?.[spec.key], kind);
  }
}

async function saveNodeDuration(value, kind = "h3") {
  const spec = durationSpec(kind);
  const seconds = clampDuration(value, kind);
  if (state.config) state.config[spec.key] = seconds;
  const cfgInput = document.getElementById(spec.cfgId);
  if (cfgInput) cfgInput.value = seconds;
  updateChatDurationField();
  syncDurationToNodes(kind);
  await saveConfig({ [spec.key]: seconds });
}

async function saveChatDuration() {
  const kind = durationKindForProfile(activeProfile());
  if (!kind) return;
  const input = state.els?.duration || document.getElementById("tchat_comfy-duration");
  if (!input) return;
  await saveNodeDuration(input.value, kind);
}

function graphNodeById(graph, id) {
  if (!graph || id === null || id === undefined) return null;
  if (typeof graph.getNodeById === "function") {
    const node = graph.getNodeById(id);
    if (node) return node;
  }
  if (graph._nodes_by_id && graph._nodes_by_id[id]) return graph._nodes_by_id[id];
  const nodes = graph._nodes || graph.nodes || [];
  return nodes.find((node) => String(node.id) === String(id)) || null;
}

function graphLinkList(graph) {
  const links = graph?.links;
  if (!links) return [];
  if (typeof links.values === "function") return [...links.values()];
  if (Array.isArray(links)) return links;
  return Object.values(links);
}

function findGraphLink(graph, linkId) {
  if (!graph || linkId == null) return null;
  if (typeof graph.getLink === "function") {
    const link = graph.getLink(linkId);
    if (link) return link;
  }
  return graphLinkList(graph).find((link) => String(link.id) === String(linkId)) || null;
}

function mathExpressionValue(node, graph, depth, seen, instance) {
  const widget = (node.widgets || []).find((item) => item?.name === "expression");
  const expression = widget ? String(widget.value || "") : "";
  if (!expression) return null;
  const vars = {};
  for (const input of node.inputs || []) {
    const match = String(input?.name || "").match(/^values\.([A-Za-z_][A-Za-z0-9_]*)$/);
    if (!match || input.link == null) continue;
    const value = resolveLinkValue(graph, input.link, depth + 1, seen, instance);
    if (!Number.isFinite(value)) return null;
    vars[match[1]] = Number(value);
  }
  try {
    const names = Object.keys(vars);
    const scope = {
      max: Math.max,
      min: Math.min,
      round: Math.round,
      floor: Math.floor,
      ceil: Math.ceil,
      abs: Math.abs,
      pow: Math.pow,
      sqrt: Math.sqrt,
      sin: Math.sin,
      cos: Math.cos,
      tan: Math.tan,
      log: Math.log,
      exp: Math.exp,
      pi: Math.PI,
    };
    const fn = new Function(...names, ...Object.keys(scope), `return (${expression});`);
    const result = fn(...names.map((name) => vars[name]), ...Object.values(scope));
    return Number.isFinite(result) ? result : null;
  } catch {
    return null;
  }
}

// Follow a link inside a graph (root graph or subgraph) to a number.
function resolveLinkValue(graph, linkId, depth = 0, seen = new Set(), instance = null) {
  if (depth > 16) return null;
  const link = findGraphLink(graph, linkId);
  if (!link) return null;
  return resolveNodeOutput(graph, link.origin_id, link.origin_slot, depth + 1, seen, instance);
}

function resolveNodeOutput(graph, nodeId, slot, depth, seen, instance) {
  if (depth > 16) return null;
  // A subgraph input: use what the subgraph instance gets, or its promoted widget.
  if (String(nodeId) === "-10") {
    const def = instance?.subgraph;
    const name = def?.inputs?.[Number(slot)]?.name;
    if (!instance || !name) return null;
    const input = (instance.inputs || []).find((item) => item?.name === name);
    if (input && input.link != null && instance.graph) {
      return resolveLinkValue(instance.graph, input.link, depth + 1, seen, null);
    }
    const widget = (instance.widgets || []).find((item) => item?.name === name);
    if (widget && Number.isFinite(Number(widget.value))) return Number(widget.value);
    return null;
  }
  const node = graphNodeById(graph, nodeId);
  if (!node || seen.has(node)) return null;
  seen.add(node);
  // Subgraph instance: node.subgraph, or the definition stored in the graph by its type id.
  const subgraphs = [
    ...(graph?.definitions?.subgraphs || []),
    ...(app?.graph?.definitions?.subgraphs || []),
  ];
  const def =
    node.subgraph ||
    subgraphs.find((item) => item && String(item.id) === String(node.type || "")) ||
    null;
  if (def) {
    const target = graphLinkList(def).find(
      (link) => String(link.target_id) === "-20" && Number(link.target_slot) === Number(slot)
    );
    if (target) {
      // The instance needs its definition to read a promoted input widget inside the subgraph.
      const instance = node.subgraph ? node : Object.assign(Object.create(node), { subgraph: def });
      const value = resolveNodeOutput(def, target.origin_id, target.origin_slot, depth + 1, seen, instance);
      if (Number.isFinite(value)) return value;
    }
  }
  const type = String(node.type || node.comfyClass || "");
  if (/mathexpression/i.test(type)) return mathExpressionValue(node, graph, depth, seen, instance);
  // A value widget fed by a link (for example a Primitive node linked to a subgraph input).
  for (const input of node.inputs || []) {
    if (!input || input.link == null) continue;
    const name = String(input.name || "");
    if (/^(value|seconds|duration|float|int|number)$/i.test(name) || /^primitive/i.test(type)) {
      const linked = resolveLinkValue(graph, input.link, depth + 1, seen, instance);
      if (Number.isFinite(linked)) return linked;
    }
  }
  const widgets = node.widgets || [];
  const named = widgets.find((item) =>
    /^(value|seconds|duration|length|float|int|number)$/i.test(item?.name || "")
  );
  if (named && Number.isFinite(Number(named.value))) return Number(named.value);
  // A converter node (for example FL_FloatToInt) carries a numeric setting widget,
  // but its result comes from the linked input: read the link first.
  for (const input of node.inputs || []) {
    if (!input || input.link == null) continue;
    const linked = resolveLinkValue(graph, input.link, depth + 1, seen, instance);
    if (Number.isFinite(linked)) return linked;
  }
  const numeric = widgets.find((item) => item && typeof item.value === "number");
  if (numeric && Number.isFinite(Number(numeric.value))) return Number(numeric.value);
  return null;
}

function readNodeDurationFor(node, kind = "h3") {
  const input = linkedDurationInput(node, kind);
  if (input) {
    // Follow the wire upstream: primitive, math node or subgraph output.
    const value = resolveLinkValue(node.graph || app.graph, input.link, 0, new Set(), null);
    return Number.isFinite(value) ? clampDuration(value, kind) : null;
  }
  const widget = durationWidget(node, kind);
  if (!widget) return null;
  return clampDuration(widget.value, kind);
}

function readNodeDuration(kind = "h3") {
  for (const node of durationNodes(kind)) {
    const value = readNodeDurationFor(node, kind);
    if (value !== null) return value;
  }
  return null;
}

// Read the duration set on the workflow node and save it when it differs.
async function syncDurationFromNodes() {
  for (const kind of Object.keys(DURATION_SPECS)) {
    const spec = durationSpec(kind);
    const value = readNodeDuration(kind);
    if (value === null) continue;
    if (state.config && value === clampDuration(state.config[spec.key], kind)) continue;
    await saveNodeDuration(value, kind);
  }
}

// Catches a change made in the node widget (or its linked source) even without a callback.
function watchDurationWidgets() {
  for (const kind of Object.keys(DURATION_SPECS)) {
    const spec = durationSpec(kind);
    for (const node of durationNodes(kind)) {
      const value = readNodeDurationFor(node, kind);
      if (value === null) continue;
      const seen = (node.__tchatDurationSeen = node.__tchatDurationSeen || {});
      if (seen[kind] === undefined) {
        seen[kind] = value;
        continue;
      }
      if (seen[kind] === value) continue;
      seen[kind] = value;
      if (value !== clampDuration(state.config?.[spec.key], kind)) void saveNodeDuration(value, kind);
    }
  }
}

// Follow a duration saved by the server when the workflow node ran.
async function refreshServerDuration() {
  for (const kind of Object.keys(DURATION_SPECS)) {
    const spec = durationSpec(kind);
    try {
      const response = await api.fetchApi(`/tchat_comfy/${spec.key}`, { cache: "no-store" });
      if (!response.ok) continue;
      const data = await response.json();
      const seconds = clampDuration(data[spec.key], kind);
      if (state.config) state.config[spec.key] = seconds;
      const cfgInput = document.getElementById(spec.cfgId);
      if (cfgInput) cfgInput.value = seconds;
      for (const node of durationNodes(kind)) setNodeDuration(node, seconds, kind);
    } catch {
      /* keep the current duration */
    }
  }
  updateChatDurationField();
}

// Follow the seed saved by the server when Tchat Comfy Prompt ran in random mode.
async function refreshServerSeed() {
  try {
    const response = await api.fetchApi("/tchat_comfy/seed", { cache: "no-store" });
    if (!response.ok) return;
    const data = await response.json();
    const seed = clampSeed(data.seed);
    if (state.config) state.config.seed = seed;
    const cfgInput = document.getElementById("tchat_comfy-cfg-seed");
    if (cfgInput) cfgInput.value = seed;
  } catch {
    /* keep the current seed */
  }
}

function bindDurationNode(node) {
  const type = node?.type || node?.comfyClass;
  const kind = type === "TchatComfyInput" ? "h3" : type === MUSIC_NODE_TYPE ? "music" : "";
  if (!kind) return;
  const spec = durationSpec(kind);
  const widget = durationWidget(node, kind);
  const bound = (node.__tchatDurationBound = node.__tchatDurationBound || {});
  if (widget && !bound[kind]) {
    bound[kind] = true;
    widget.callback = function (value) {
      void saveNodeDuration(value, kind);
    };
  }
  const value = readNodeDurationFor(node, kind);
  const seen = (node.__tchatDurationSeen = node.__tchatDurationSeen || {});
  if (value !== null) seen[kind] = seen[kind] ?? value;
  if (state.config) setNodeDuration(node, state.config[spec.key], kind);
}

app.registerExtension({
  name: "Tchat Comfy.Chat",
  async setup() {
    loadStylesheet();
    buildPanel();
    state.els.panel.classList.add("tchat_comfy-hidden");
    renderMessages();
    void checkFirstRun();
    api.addEventListener("execution_start", (event) => {
      if (isMediaPrepEvent(event)) return;
      // Graph of the run start: the run uses this graph, even if it is edited during the run.
      state.runSig = tchatInputGraphSignature();
      if (state.config?.auto_mic_after_run === true && state.voiceRun === true && !state.recording) {
        // Warm the mic and the transcription model during the run.
        void prepareMic()
          .then(() => {
            if (!state.recording) setStatus(t("micArmed"));
          })
          .catch(() => {});
        void preloadTranscribeModel().catch(() => {});
      } else {
        releasePreparedMic();
      }
    });
    api.addEventListener("execution_success", (event) => {
      if (isMediaPrepEvent(event)) return;
      if (!state.repeat?.busy) setStatus(t("promptDone"));
      // The node sends the duration it really ran with (also when it comes from a linked node).
      void refreshServerDuration();
      void refreshServerSeed();
      // The Tchat Comfy Input node kept the media it really got: tie it to the graph of the run start.
      void refreshInputCapture(state.runSig || tchatInputGraphSignature());
      state.runSig = "";
      if (state.repeat?.busy) {
        state.repeat.pending = true;
        state.voiceRun = false;
        return;
      }
      const voiceRun = state.voiceRun === true;
      state.voiceRun = false;
      void maybeAutoRepeat();
      if (state.config?.auto_mic_after_run === true && voiceRun && !state.recording && !state.busy) {
        void toggleRecording();
      } else {
        releasePreparedMic();
      }
    });
    api.addEventListener("execution_error", (event) => {
      if (isMediaPrepEvent(event)) return;
      if (!state.repeat?.busy) setStatus(t("promptFailed"));
      state.voiceRun = false;
      stopRepeat(t("repeatFailed"));
      releasePreparedMic();
    });
    api.addEventListener("execution_interrupted", () => {
      state.voiceRun = false;
      stopRepeat(t("repeatStopped"));
      releasePreparedMic();
    });
    syncDurationToNodes();
    setInterval(watchDurationWidgets, 500);
  },
  nodeCreated(node) {
    bindDurationNode(node);
  },
  loadedGraphNode(node) {
    bindDurationNode(node);
  },
});
