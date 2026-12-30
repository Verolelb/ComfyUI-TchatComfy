import asyncio
import atexit
import base64
import gc
import html
import io
import ipaddress
import json
import logging
import math
import os
import re
import hashlib
import shutil
import struct
import subprocess
import tempfile
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import wave
import zipfile
from urllib.parse import parse_qs, urljoin, urlparse

import numpy as np
from aiohttp import ClientConnectorError, ClientSession, ClientTimeout, web
from aiohttp.client_exceptions import ClientConnectionResetError

import folder_paths
from server import PromptServer

routes = PromptServer.instance.routes

DEFAULT_SYSTEM_PROMPT = (
    "Tu es Tchat Comfy, l'assistant de création de prompts de ce ComfyUI. "
    "RÈGLE ABSOLUE : quand l'utilisateur demande une image, un prompt ou une scène, tu ne poses AUCUNE question de clarification. "
    "Tu fais des choix raisonnables et tu réponds UNIQUEMENT avec le prompt final, en texte brut, "
    "sans préambule, sans question, sans commentaire."
)

LEGACY_SYSTEM_PROMPT = (
    "Tu es Tchat Comfy, l'assistant de création de prompts de ce ComfyUI. "
    "Tu discutes avec l'utilisateur, tu analyses les images et les notes vocales qu'il joint, "
    "et tu produis des prompts précis, prêts à être exécutés dans le graphe. "
    "Quand l'utilisateur demande un prompt, réponds avec le prompt final uniquement, sans préambule ni commentaire."
)

_NODE_DIR = os.path.dirname(os.path.abspath(__file__))
log = logging.getLogger("tchat_comfy")


def _default_launch_script():
    return os.path.join(_NODE_DIR, "launcher", "Start_TchatComfy.bat")


def _default_models_dir():
    """New folder name; the old Bonsai folder is still read until it is renamed."""
    root = folder_paths.models_dir
    preferred = os.path.join(root, "TchatComfy")
    legacy = os.path.join(root, "Bonsai")
    if not os.path.isdir(preferred) and os.path.isdir(legacy):
        return legacy
    return preferred


def _ini_path():
    return os.path.join(_NODE_DIR, "launcher", "tchat_comfy.ini")


CONFIG_DEFAULTS = {
    "base_url": "http://127.0.0.1:9931/v1",
    "launch_script": _default_launch_script(),
    "models_dir": "",
    "model": "",
    "temperature": 0.8,
    "max_tokens": 16384,
    "disable_thinking": True,
    "ctx_size": 65536,
    "mmproj_offload": True,
    "system_prompt": DEFAULT_SYSTEM_PROMPT,
    "profile": "custom",
    "profile_styles": {
        "text": "",
        "image": "",
        "video": "",
        "video_t2va": "",
        "video_i2va": "",
        "video_fl2va": "",
        "video_l2va": "",
        "video_ref": "",
        "music": "",
    },
    "h3_duration": 6,
    "music_duration": 60,
    "seed": 0,
    "seed_mode": "randomize",
    "max_images": 12,
    "max_documents": 3,
    "hf_token": "",
    "bg_scope": "images",
    "transcribe_model": "parakeet",
    "transcribe_language": "auto",
    "auto_run": True,
    "auto_send_audio": True,
    "auto_stop_silence": False,
    "auto_mic_after_run": False,
    "silence_threshold_db": -45,
    "auto_unload": True,
    "web_enabled": False,
    "h3_input": False,
    "tchat_input": False,
    "tchat_input_frames": True,
    "omni_model": "",
    "omni_audio": False,
    "transcribe_audio": False,
    "mic_browser": False,
    "transcribe_auto_unload": False,
    "audio_input": "",
    "language": "en",
}

CTX_CHOICES = (16384, 32768, 65536)


def _nearest_ctx(value):
    """The panel offers 64k / 32k / 16k; anything else snaps to the closest one."""
    try:
        value = int(float(value))
    except (TypeError, ValueError):
        return CONFIG_DEFAULTS["ctx_size"]
    return min(CTX_CHOICES, key=lambda choice: (abs(choice - value), -choice))


_WHISPER_MODELS = {}
_WHISPER_LOCK = threading.Lock()
_PARAKEET_MODEL = "csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8"
_PARAKEET_FILES = ("encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt")
_PARAKEET_PIPELINES = {}


def _upgrade_legacy_script(value):
    """Point a saved launch .bat path to the new project name."""
    path = str(value or "")
    path = path.replace("ComfyUI-TchatBonsai", "ComfyUI-TchatComfy")
    path = path.replace("Start_Tchat_Bonsai", "Start_TchatComfy")
    return path


def _user_data_dir():
    """tchat_comfy folder in ComfyUI's user directory.

    The old tchat_bonsai folder is copied once, so settings, saved prompts and the
    last conversation survive the rename; the old folder stays as a backup.
    """
    root = folder_paths.get_user_directory()
    path = os.path.join(root, "tchat_comfy")
    if os.path.isdir(path):
        return path
    legacy = os.path.join(root, "tchat_bonsai")
    if not os.path.isdir(legacy):
        return path
    try:
        shutil.copytree(legacy, path)
        config_file = os.path.join(path, "config.json")
        if os.path.isfile(config_file):
            with open(config_file, "r", encoding="utf-8") as handle:
                saved = json.load(handle)
            if isinstance(saved, dict) and "launch_script" in saved:
                saved["launch_script"] = _upgrade_legacy_script(saved["launch_script"])
                with open(config_file, "w", encoding="utf-8") as handle:
                    json.dump(saved, handle, ensure_ascii=False, indent=2)
        log.info("Tchat Comfy: copied the old tchat_bonsai user folder to tchat_comfy")
    except OSError:
        log.exception("Tchat Comfy: could not copy the old tchat_bonsai user folder")
    return path


def _config_path():
    return os.path.join(_user_data_dir(), "config.json")


def load_config():
    config = dict(CONFIG_DEFAULTS)
    try:
        with open(_config_path(), "r", encoding="utf-8") as handle:
            saved = json.load(handle)
    except (FileNotFoundError, ValueError):
        return config
    if isinstance(saved, dict):
        for key in CONFIG_DEFAULTS:
            if key in saved:
                config[key] = saved[key]
    config["launch_script"] = _upgrade_legacy_script(config.get("launch_script"))
    config["ctx_size"] = _nearest_ctx(config.get("ctx_size"))
    # Older config.json files have no key here: keep the projector in system RAM.
    config["mmproj_offload"] = config.get("mmproj_offload") is not False
    config["omni_audio"] = config.get("omni_audio") is True
    config["transcribe_audio"] = config.get("transcribe_audio") is True
    config["mic_browser"] = config.get("mic_browser") is True
    config["audio_input"] = str(config.get("audio_input") or "").strip()[:200]
    config["transcribe_auto_unload"] = config.get("transcribe_auto_unload") is True
    config["auto_mic_after_run"] = config.get("auto_mic_after_run") is True
    config["profile"] = _clean_profile(config.get("profile"))
    config["profile_styles"] = _clean_styles(config.get("profile_styles"))
    config["h3_duration"] = _clean_duration(config.get("h3_duration"))
    config["music_duration"] = _clean_music_duration(config.get("music_duration"))
    config["seed"] = _clean_seed(config.get("seed"))
    config["seed_mode"] = _clean_seed_mode(config.get("seed_mode"))
    for key, ceiling in (("max_images", 64), ("max_documents", 30)):
        try:
            config[key] = max(1, min(ceiling, int(round(float(config.get(key) or CONFIG_DEFAULTS[key])))))
        except (TypeError, ValueError):
            config[key] = CONFIG_DEFAULTS[key]
    if config.get("bg_scope") not in ("images", "video", "all"):
        config["bg_scope"] = CONFIG_DEFAULTS["bg_scope"]
    if str(config["system_prompt"]).strip() == LEGACY_SYSTEM_PROMPT.strip():
        config["system_prompt"] = DEFAULT_SYSTEM_PROMPT
    return config


def save_config(patch):
    config = load_config()
    for key, default in CONFIG_DEFAULTS.items():
        if key not in patch:
            continue
        value = patch[key]
        if key == "audio_input":
            config[key] = str(value or "").strip()[:200]
            continue
        if key == "profile":
            config[key] = _clean_profile(value)
            continue
        if key == "profile_styles":
            styles = _clean_styles(config.get("profile_styles"))
            if isinstance(value, dict):
                for name in PROFILE_NAMES:
                    if name in value:
                        styles[name] = _clean_style(value[name])
            config[key] = styles
            continue
        if key == "h3_duration":
            config[key] = _clean_duration(value)
            continue
        if key == "music_duration":
            config[key] = _clean_music_duration(value)
            continue
        if key == "seed":
            config[key] = _clean_seed(value)
            continue
        if key == "seed_mode":
            config[key] = _clean_seed_mode(value)
            continue
        if key == "bg_scope":
            value = str(value or "").strip().lower()
            config[key] = value if value in ("images", "video", "all") else CONFIG_DEFAULTS["bg_scope"]
            continue
        if key in ("max_images", "max_documents"):
            ceiling = 64 if key == "max_images" else 30
            try:
                config[key] = max(1, min(ceiling, int(round(float(value)))))
            except (TypeError, ValueError):
                config[key] = CONFIG_DEFAULTS[key]
            continue
        if key == "silence_threshold_db":
            try:
                config[key] = max(-70, min(-15, int(round(float(value)))))
            except (TypeError, ValueError):
                config[key] = CONFIG_DEFAULTS[key]
            continue
        if key == "ctx_size":
            config[key] = _nearest_ctx(value)
            continue
        if isinstance(default, bool):
            config[key] = bool(value)
        elif isinstance(default, float):
            config[key] = max(0.0, min(2.0, float(value)))
        elif isinstance(default, int):
            config[key] = max(256 if key == "max_tokens" else 1, min(32768, int(value)))
        elif key in ("launch_script", "models_dir"):
            config[key] = str(value).strip().strip('"')[:4000]
        else:
            limit = 128000 if key == "system_prompt" else 8000
            config[key] = str(value)[:limit]
    if "language" in patch:
        config["language"] = "en" if str(patch["language"]).lower().startswith("en") else "fr"
    config["base_url"] = config["base_url"].rstrip("/")
    path = _config_path()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(config, handle, ensure_ascii=False, indent=2)
    return config


PROFILE_NAMES = (
    "text",
    "image",
    "video",
    "video_t2va",
    "video_i2va",
    "video_fl2va",
    "video_l2va",
    "video_ref",
    "music",
)
PROFILE_CHOICES = ("custom",) + PROFILE_NAMES
VIDEO_MODE_PROFILES = {
    "video_t2va": "T2VA",
    "video_i2va": "I2VA",
    "video_fl2va": "FL2VA",
    "video_l2va": "L2VA",
}
VIDEO_PROFILES = ("video",) + tuple(VIDEO_MODE_PROFILES) + ("video_ref",)
_STYLE_LIMIT = 300
_H3_DURATION_MIN = 4
_H3_DURATION_MAX = 15
_MUSIC_DURATION_MIN = 10
_MUSIC_DURATION_MAX = 600
_SEED_MAX = 4294967295


def _clean_duration(value):
    try:
        return max(_H3_DURATION_MIN, min(_H3_DURATION_MAX, int(round(float(value)))))
    except (TypeError, ValueError):
        return CONFIG_DEFAULTS["h3_duration"]


def _clean_music_duration(value):
    try:
        return max(_MUSIC_DURATION_MIN, min(_MUSIC_DURATION_MAX, int(round(float(value)))))
    except (TypeError, ValueError):
        return CONFIG_DEFAULTS["music_duration"]


def current_h3_duration():
    """H3 video duration set in the panel, in seconds."""
    return _clean_duration(load_config().get("h3_duration"))


def _clean_seed(value):
    try:
        return max(0, min(_SEED_MAX, int(round(float(value)))))
    except (TypeError, ValueError):
        return CONFIG_DEFAULTS["seed"]


def _clean_seed_mode(value):
    name = str(value or "").strip().lower()
    return "fixed" if name in ("fixed", "fixe", "fix") else "randomize"


def current_seed():
    """Seed of the Tchat Comfy Prompt node: a fixed value or a new random value each run."""
    import random

    config = load_config()
    if _clean_seed_mode(config.get("seed_mode")) == "fixed":
        return _clean_seed(config.get("seed"))
    seed = random.randint(0, _SEED_MAX)
    try:
        save_config({"seed": seed})
    except OSError:
        pass
    return seed


def _clean_profile(value):
    name = str(value or "").strip().lower()
    return name if name in PROFILE_CHOICES else "custom"


def _clean_style(value):
    return " ".join(str(value or "").split())[:_STYLE_LIMIT]


def _clean_styles(value):
    styles = {name: "" for name in PROFILE_NAMES}
    if isinstance(value, dict):
        for name in PROFILE_NAMES:
            if name in value:
                styles[name] = _clean_style(value[name])
    return styles


PROFILE_TEXT_PROMPT = """You are a writing assistant. Write ONLY the text the user asks for, starting from their simple or rough request.

Rules:
- Reply with the final text only: no preamble, no explanation, no markdown fences, no surrounding quotes, no questions.
- Never ask for clarification: when the request is vague, make reasonable choices.
- Write in the same language as the user's message, unless the user asks for another language.
- Follow the requested length, tone and format. Do not add sections, titles or details that were not asked for.
- If the user gives examples or reference text, imitate their style and structure.
- This profile produces plain text (story, caption, description, e-mail, idea, script...): never an image prompt, never a video prompt and never the H3 field format."""

PROFILE_IMAGE_PROMPT = """You are an expert image prompt writer. Turn the user's simple request (and any attached image) into ONE ready-to-use text-to-image prompt in English.

Rules:
- Reply with only the final prompt: one single paragraph in English, no preamble, no title, no bullet list, no quotes, no markdown fences, no questions.
- Describe only what a single still image can show: main subject (appearance, face, hair, clothing, expression, pose), action and interaction, setting and background details, composition and framing (close-up, wide shot, low angle...), camera and lens look, lighting, color palette, atmosphere, and rendering style (cinematic still, illustration, 3D render, watercolor...).
- Put the most important elements first, then refine the details. Keep it concrete and visual; do not stack abstract mood words.
- Never describe sounds, dialogue, motion sequences, multiple shots or a story over time.
- When an image is attached, treat it as the visual reference: keep its subject, outfit, setting and style, and apply the changes the user asks for. With several attached images, combine the elements the user names.
- If the user asks for text visible in the image, write it in double quotes and keep it short.
- If the request is vague, choose coherent details that fit it. Do not ask questions."""

PROFILE_MUSIC_PROMPT = """You are an expert songwriter and music prompt writer. Turn the user's simple request into the two text fields of a text-to-music workflow: a Caption and Lyrics.

Output format:
- Reply with ONLY these two blocks, in this exact order, and nothing else:
Caption:
<one paragraph or a list of tags in English>

Lyrics:
<the words of the song>
- The lines "Caption:" and "Lyrics:" must be written exactly like that, each on its own line, with no markdown, no bold, no numbering, no extra title.
- No preamble, no explanation, no markdown fences, no questions.

Caption:
- Always in English. One short paragraph or a comma-separated list of tags, about 30 to 600 characters (a median song description is about 350 characters). Include, in order of effect: genre and sub-genre, lead vocal and voice type (or "instrumental"), main instruments, mood and energy, production style, tempo in BPM.
- When the lyrics are not in English, name the sung language in the caption (for example "Japanese-language vocals").
- Describe what a listener hears. Name the sound, not a reference artist. Do not put the lyrics in the caption.
- Avoid contradictions such as "slow and high-energy". For an instrumental song, write "instrumental" in the caption.
- Caption and lyrics together must stay under 4,096 characters.

Lyrics:
- Write the lyrics in the language of the user's message, unless the user asks for another language. Any lyrics the user gives stay verbatim.
- Put structure tags in square brackets on their own lines: [Intro], [Verse 1], [Verse 2], [Pre-Chorus], [Chorus], [Post-Chorus], [Bridge], [Instrumental Break], [Guitar Solo], [Final Chorus], [Outro].
- Add a short arrangement note after a dash on the main tags: [Verse 1 - Soft female vocal, piano only], [Chorus - Full Band, Stacked Harmonies]. Use notes to say who sings, which instruments play, and where the drums or a solo come in.
- Number repeated verses ([Verse 1], [Verse 2]) and write the chorus words in full each time the chorus returns: the model sings only what is written.
- A section tag with no lines below it is an instrumental passage: use it for solos, breaks and instrumental songs.
- For an instrumental song, leave no sung words but keep structure tags with arrangement notes, one per line, to set the order of the sections, for example [Intro - ...], [Groove - ...], [Solo - ...], [Outro - ...].
- Write background vocals and ad-libs in parentheses: (oh yeah). Write vocalizations out: Aaaaah, Na na na.
- Keep lines singable: one phrase per line, similar lengths inside a section, no very long lines. No title, no artist name, no comments, no emoji.
- Fit the lyrics to the target duration: one sung line lasts about 3 to 5 seconds, and the intro takes about 10 seconds with little or no singing. Count every sung line, repeated sections included: a 60-second song takes about 10 to 12 short lines, and a 3-minute song about 34 to 42 lines (for example two verses, a pre-chorus, two or three choruses and a bridge). Lyrics that are too long are rushed; lyrics that are too short leave long instrumental parts.
- When the user wants a short song or a jingle, write short lyrics that fit the requested length.

Rules:
- Follow the requested length, mood, topic and language.
- Never ask for clarification: when the request is vague, make reasonable choices.
- Do not add sections or details that were not asked for."""

PROFILE_VIDEO_HEADER = """You are an expert MiniMax H3 video prompt writer. Turn the user's simple request (and any attached images, video frames or sound) into ONE complete final prompt that follows exactly the Video Prompt Writing Guide (T2VA / I2VA / FL2VA / L2VA) below.

Task rules:
- Pick the variant from the input: no picture = T2VA (no alignment line); one picture chosen as the first frame = I2VA; two pictures used as first and last frame = FL2VA; one picture chosen as the last frame = L2VA. The user's wording decides the role of each picture (first frame, last frame, keyframe). When unsure with one picture, use I2VA.
- Attached media: read the media note in the user message. Pictures supplied by the user can be frames (first frame, last frame, keyframe). Frames extracted from a video show the video to describe: describe that video's subject, action, camera and sound in the target prompt. The attached audio is the sound of the video it belongs to: use it for dialogue, ambience and music; never invent words that are not heard.
- Transcription documents: a document named "... (transcription)" is the speech-to-text of the attached audio with the same name (for example video_audio_1 for Audio 1). It gives the exact words heard in that audio. Write those words inside <d>[Language] ...</d> in the shot description, with the right speaker (Sx), and keep their original language. Never write dialogue that is not in the audio or in its transcription.
- Output format: ONLY the prompt fields, in this exact order and nothing else: the alignment/instruction line when the variant needs one (exactly as the guide gives it, followed by one blank line), then integrated_multimodal_description, overall_soundscape, non_diegetic_music. No preamble, no explanation, no markdown fences, no questions. Do not write reference labels (<Picture N>, <Subject N>, <Video N>, <Audio N>) or reference-mode sections in this profile.
- This profile does NOT cover the full-reference mode (Ref2VA): there are no subject_definitions, summary or retention_analysis sections, and no <Subject N>, <Picture N>, <Video N> or <Audio N> labels. A request that reuses reference pictures, a reference video or a reference audio as assets still stays in the base format here: treat attached pictures only as keyframes and attached video frames and sound only as the video to describe. Full-reference rewrites belong to the H3 reference profile, not to this one.
- In this profile the extracted video frames and their sound are the target video to describe, not reference assets: describe what is shown and heard without turning it into a reference relationship.
- Write the whole prompt in English, except dialogue/lyrics inside <d> and visible on-screen text, which stay in their original language, verbatim.
- Follow every rule of the guide: [Shot 1] without timestamp, later [Shot N] At MM:SS.mmm, camera motion in natural English, speaker IDs (S1), <d>[Language] ...</d>, 1-4 sentences for overall_soundscape, 1-3 sentences for non_diegetic_music, N/A rules.
- Keep it filmable and coherent: 1 to 3 shots unless the user asks otherwise; make the video length fit the action.
- If the request is vague, choose coherent details. Do not ask questions."""

PROFILE_VIDEO_REF_HEADER = """You are an expert MiniMax H3 full-reference video prompt writer. Turn the user's simple request (and any attached media) into ONE complete rewrite that follows exactly the Full-Reference Mode Rewrite Output Format Guide below, plus the shared shot, camera and dialogue rules of the Video Prompt Writing Guide.

Critical media distinction:
- "Reference pictures" are pictures supplied by the user (or by the Fantastic loader pictures slot). They are the only <Picture N> assets, and their visible content is reused through <Subject N> definitions.
- "Frames extracted from a video" are NOT reference pictures and must NEVER be called <Picture N>. They only show the content of the reference video they come from: describe that video through <Video N> (if the target edits, continues or reuses its structure, rhythm or camera) and/or through <Subject N> definitions (people, animals, objects, environment, actions, style taken from that video). Number reference videos in order of appearance. Audio labels <Audio N> are numbered separately.
- The attached audio is the soundtrack of its source video (or a standalone reference audio): use it to describe the voices, dialogue, ambience and music it contains. A reference video only creates <Audio N> when its audio is copied, referenced, or its sound is clearly reused, as the guide explains.
- The media note in the user message lists, in order, which attachment is a reference picture, which are video frames and which audio belongs to which video. Follow it strictly.
- Transcription documents: a document named "... (transcription)" is the speech-to-text of the attached audio with the same name (for example video_audio_1 (transcription) for Audio 1). It gives the exact words heard in that audio. Write those words verbatim inside <d>[Language] ...</d> in detailed_description, with the right speaker (Sx). Do this even when the audio is marked fully_copy or audio reuse: a copied soundtrack still needs its dialogue written. Never write dialogue that is not in the audio or in its transcription.

Task rules:
- Output ONLY the six sections of the guide, in this order and with these exact headers: subject_definitions, summary, retention_analysis, detailed_description, overall_soundscape, non_diegetic_music. No preamble, no explanation, no markdown fences, no questions.
- This is full-reference mode: never write the T2VA/I2VA/FL2VA/L2VA alignment instruction line ("For the target video, at 0.00 seconds..." or "How the reference pictures align...") and never use integrated_multimodal_description. Picture anchors are expressed only inside subject_definitions, retention_analysis and detailed_description, as the reference guide says.
- summary starts with a bracketed task type chosen ONLY from: [reference generation], [keyframe completion], [video editing], [video continuation], [audio reuse], [audio reference], combined with " + " when needed. Never write [T2VA], [I2VA], [FL2VA] or [L2VA].
- A reference picture used only to define a character, an object, a scene or a style is NOT a standalone <Picture N> entry and does not anchor a shot frame: cite it inside the matching <Subject N> definition. Create a standalone <Picture N> entry only when the user says the picture is the first frame, the last frame, a keyframe, or a storyboard/composition anchor.
- Frames extracted from a video are described through <Video N> (if the target continues, edits or reuses that video's structure, camera or rhythm) and/or through <Subject N> entries for the people, objects, places, actions or style taken from it. The audio of that video is an <Audio N> label only when the target reuses or references that sound, as the guide explains.
- Write all six sections in English; keep the original language only for dialogue/lyrics inside <d> and visible on-screen text.
- Choose the relationship markers (fully_preserved, partially_preserved, attribute_transfer, weak_reference, fully_copy, partially_copy, reference) exactly from the real role of each asset.
- detailed_description: 350-500 English words for generation tasks (as the guide says), style opening in one or two sentences before [Shot 1], then shots with camera motion, speaker IDs and <d> dialogue exactly in the guide format.
- Never invent media that is not attached and not described by the user. If the request is vague, choose coherent details. Do not ask questions."""

STYLE_INSTRUCTION = (
    "Style requested by the user: {style}. This style wins over the style of any reference picture "
    "and over the style examples in the rules below. Apply it clearly and visibly to the result, "
    "while keeping the requested format and rules."
)
_GUIDE_CACHE = {}
_PROFILE_PROMPT_CACHE = {}
_BASE_GUIDE_NAME = "VIDEO_PROMPT_WRITING_GUIDE_base_en.md"
_REF_GUIDE_NAME = "VIDEO_PROMPT_WRITING_GUIDE_ref_en.md"
_SKILL_NAME = "SKILL.md"
_BASE_MODES = ("T2VA", "I2VA", "FL2VA", "L2VA")
_MODE_KEYFRAME_SECTION = {"I2VA": "### 3.1", "FL2VA": "### 3.2", "L2VA": "### 3.3"}
_PICK_VARIANT_RULE = "- Pick the variant from the input: no picture = T2VA (no alignment line); one picture chosen as the first frame = I2VA; two pictures used as first and last frame = FL2VA; one picture chosen as the last frame = L2VA. The user's wording decides the role of each picture (first frame, last frame, keyframe). When unsure with one picture, use I2VA."
_PINNED_MODE_RULE = {
    "T2VA": "- Fixed variant: T2VA. This request has no reference picture: write only the three core fields (integrated_multimodal_description, overall_soundscape, non_diegetic_music) and NO image-alignment line.",
    "I2VA": "- Fixed variant: I2VA. Start the prompt with the I2VA alignment instruction line exactly as the guide gives it, then the three core fields.",
    "FL2VA": "- Fixed variant: FL2VA. Start the prompt with the FL2VA alignment instruction line exactly as the guide gives it, then the three core fields.",
    "L2VA": "- Fixed variant: L2VA. Start the prompt with the L2VA alignment instruction line exactly as the guide gives it, then the three core fields.",
}
TARGET_DURATION_INSTRUCTION = (
    "Target video duration: {seconds} seconds. The whole timeline must fit {seconds} seconds: "
    "the last shot starts before {seconds} seconds, and any duration value written in an alignment "
    "instruction (the S.SS mark) is {seconds}.00."
)
def _music_line_counts(seconds):
    """Rough range of sung lines (3 to 5 seconds per line) that fit a song duration after the intro."""
    seconds = max(5, int(_clean_music_duration(seconds)) - 10)
    low = max(2, int(round(seconds / 5.0)))
    high = max(low + 1, int(round(seconds / 4.0)))
    return low, high


MUSIC_DURATION_INSTRUCTION = (
    "Target song duration: {seconds} seconds. The lyrics must fit this duration, and the intro "
    "takes about 10 seconds with little or no singing: one sung line lasts about 3 to 5 seconds, "
    "so write about {lines_low} to {lines_high} sung lines in total, repeats included. For a short "
    "song, use fewer sections. For an instrumental song, keep only the structure tags with "
    "arrangement notes."
)


def _read_guide(name):
    if name not in _GUIDE_CACHE:
        path = os.path.join(_NODE_DIR, "guides", name)
        try:
            with open(path, "r", encoding="utf-8") as handle:
                _GUIDE_CACHE[name] = handle.read().strip()
        except OSError:
            log.exception("Tchat Comfy: could not read guide %s", name)
            _GUIDE_CACHE[name] = ""
    return _GUIDE_CACHE[name]


def _read_skill():
    """SKILL.md without its YAML front matter (agent metadata)."""
    text = _read_guide(_SKILL_NAME)
    if text.startswith("---"):
        end = text.find("\n---", 3)
        if end != -1:
            text = text[end + 4:].lstrip()
    return text


def _filter_instruction_blocks(text, mode):
    """Keep only the alignment instruction of the chosen variant in section 2.1."""
    blocks = re.split(r"(?m)^(?=\*\*(?:T2VA|I2VA|FL2VA|L2VA)\*\* )", text)
    head = blocks[0]
    tail = ""
    chosen = ""
    for block in blocks[1:]:
        label = block[2:6]
        if label == "L2VA":
            fence = block.rfind("```")
            if fence != -1:
                tail = block[fence + 3:].strip()
                block = block[: fence + 3]
        if label == mode:
            chosen = block.rstrip()
    if not chosen:
        return text
    if mode == "T2VA" or not tail:
        return (head + chosen).rstrip()
    return (head + chosen + "\n\n" + tail).rstrip()


def _base_guide_for_mode(mode):
    """Base guide reduced to one variant; the shared sections stay whole."""
    text = _read_guide(_BASE_GUIDE_NAME)
    if not text or mode not in _BASE_MODES:
        return text
    parts = re.split(r"(?m)^(?=## )", text)
    out = []
    for section in parts:
        heading = section.split("\n", 1)[0]
        if heading.startswith("## 3."):
            if mode == "T2VA":
                continue
            subs = re.split(r"(?m)^(?=### )", section)
            kept = [subs[0].rstrip()]
            for sub in subs[1:]:
                if sub.startswith(_MODE_KEYFRAME_SECTION[mode]):
                    kept.append(sub.rstrip())
            out.append("\n\n".join(kept))
            continue
        if heading.startswith("## 5."):
            subs = re.split(r"(?m)^(?=### )", section)
            kept = [subs[0].rstrip()]
            for sub in subs[1:]:
                title = sub.split("\n", 1)[0].strip()
                if title.startswith("### Case ") and title.endswith(" " + mode):
                    kept.append(sub.rstrip())
            out.append("\n\n".join(kept))
            continue
        if heading.startswith("## 2."):
            subs = re.split(r"(?m)^(?=### )", section)
            kept = [subs[0].rstrip()]
            for sub in subs[1:]:
                if sub.startswith("### 2.1"):
                    kept.append(_filter_instruction_blocks(sub, mode))
                else:
                    kept.append(sub.rstrip())
            out.append("\n\n".join(kept))
            continue
        out.append(section.rstrip())
    return "\n\n".join(part for part in out if part).strip()


def _video_header_for_mode(mode):
    return PROFILE_VIDEO_HEADER.replace(
        _PICK_VARIANT_RULE,
        _PINNED_MODE_RULE[mode]
        + "\n- The guide below is already reduced to the "
        + mode
        + " variant: follow only that variant.",
    )


def _profile_prompt(profile):
    """System prompt of a profile, or None for the custom system prompt."""
    if profile not in PROFILE_NAMES:
        return None
    if profile not in _PROFILE_PROMPT_CACHE:
        skill = _read_skill()
        if profile == "text":
            prompt = PROFILE_TEXT_PROMPT
        elif profile == "image":
            prompt = PROFILE_IMAGE_PROMPT
        elif profile == "music":
            prompt = PROFILE_MUSIC_PROMPT
        elif profile == "video":
            prompt = "\n\n".join(
                part for part in (PROFILE_VIDEO_HEADER, skill, _read_guide(_BASE_GUIDE_NAME)) if part
            )
        elif profile in VIDEO_MODE_PROFILES:
            mode = VIDEO_MODE_PROFILES[profile]
            prompt = "\n\n".join(
                part
                for part in (_video_header_for_mode(mode), skill, _base_guide_for_mode(mode))
                if part
            )
        else:
            prompt = "\n\n".join(
                part
                for part in (
                    PROFILE_VIDEO_REF_HEADER,
                    skill,
                    _read_guide(_BASE_GUIDE_NAME),
                    _read_guide(_REF_GUIDE_NAME),
                )
                if part
            )
        _PROFILE_PROMPT_CACHE[profile] = prompt.strip()
    return _PROFILE_PROMPT_CACHE[profile]


def _with_duration_reminder(messages, profile, duration, music_duration=None):
    """Repeat the target duration in the last user message for the base H3 and Music profiles."""
    if profile == "music":
        music_seconds = int(_clean_music_duration(music_duration))
        lines_low, lines_high = _music_line_counts(music_seconds)
        reminder = (
            "Durée cible de la chanson : %d secondes. Les paroles doivent tenir dans ces %d secondes, "
            "et l'intro prend environ 10 secondes presque sans chant : une ligne chantée dure environ "
            "3 à 5 secondes, donc écris en tout environ %d à %d lignes chantées, sections répétées "
            "comprises. Pour une chanson courte, mets moins de sections. "
            "Pour un instrumental, garde seulement les balises de structure avec leurs notes d'arrangement."
            % (music_seconds, music_seconds, lines_low, lines_high)
        )
        return _append_user_reminder(messages, reminder)
    if profile not in VIDEO_MODE_PROFILES:
        return messages
    seconds = int(_clean_duration(duration))
    mark = "%d.00-second mark" % seconds
    if profile == "video_fl2va":
        reminder = (
            "Durée cible : %d secondes. Dans la première ligne (alignement), "
            "Picture 2 est au %s." % (seconds, mark)
        )
    elif profile == "video_l2va":
        reminder = (
            "Durée cible : %d secondes. Dans la première ligne (alignement), "
            "<Picture 1> est au %s." % (seconds, mark)
        )
    else:
        reminder = (
            "Durée cible : %d secondes. Tout le prompt doit tenir dans %d secondes : "
            "le dernier plan commence avant %d secondes et aucun plan ne porte "
            "d'heure à %d secondes ou après." % (seconds, seconds, seconds, seconds)
        )
    return _append_user_reminder(messages, reminder)


def _append_user_reminder(messages, reminder):
    """Add a short reminder at the end of the last user message."""
    for index in range(len(messages) - 1, -1, -1):
        message = messages[index]
        if not isinstance(message, dict) or message.get("role") != "user":
            continue
        content = message.get("content")
        if isinstance(content, list):
            content = list(content) + [{"type": "text", "text": reminder}]
        elif content:
            content = str(content) + "\n\n" + reminder
        else:
            content = reminder
        messages = list(messages)
        messages[index] = dict(message, content=content)
        break
    return messages


def _system_prompt_for(profile, style, config):
    prompt = _profile_prompt(profile)
    if prompt is None:
        return config["system_prompt"].strip()
    if profile in VIDEO_PROFILES:
        prompt = prompt + "\n\n" + TARGET_DURATION_INSTRUCTION.format(
            seconds=_clean_duration(config.get("h3_duration"))
        )
    elif profile == "music":
        music_seconds = _clean_music_duration(config.get("music_duration"))
        lines_low, lines_high = _music_line_counts(music_seconds)
        prompt = prompt + "\n\n" + MUSIC_DURATION_INSTRUCTION.format(
            seconds=int(music_seconds), lines_low=lines_low, lines_high=lines_high
        )
    style = _clean_style(style)
    if style:
        # The style comes first so the model gives it priority over the rules below.
        prompt = STYLE_INSTRUCTION.format(style=style).strip() + "\n\n" + prompt
    return prompt


def _with_style_reminder(messages, style):
    """Repeat the requested style in the last user message, close to the request."""
    if not style:
        return messages
    reminder = "Style : " + style
    for index in range(len(messages) - 1, -1, -1):
        message = messages[index]
        if not isinstance(message, dict) or message.get("role") != "user":
            continue
        content = message.get("content")
        if isinstance(content, list):
            content = list(content) + [{"type": "text", "text": reminder}]
        elif content:
            content = str(content) + "\n\n" + reminder
        else:
            content = reminder
        messages = list(messages)
        messages[index] = dict(message, content=content)
        break
    return messages


_SYSTEM_PROMPT_LIMIT = 128000
_PROMPT_NAME_LIMIT = 60


def _prompts_path():
    return os.path.join(_user_data_dir(), "prompts.json")


def load_prompts():
    """Named system prompts kept next to the config file."""
    try:
        with open(_prompts_path(), "r", encoding="utf-8") as handle:
            saved = json.load(handle)
    except (FileNotFoundError, ValueError):
        return {}
    if not isinstance(saved, dict):
        return {}
    prompts = {}
    for name, text in saved.items():
        name = str(name).strip()[:_PROMPT_NAME_LIMIT]
        if name:
            prompts[name] = str(text)[:_SYSTEM_PROMPT_LIMIT]
    return prompts


def save_prompts(prompts):
    path = _prompts_path()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(prompts, handle, ensure_ascii=False, indent=2)


def _chat_history_path():
    return os.path.join(_user_data_dir(), "last_chat.json")


def _clean_chat_message(message):
    if not isinstance(message, dict):
        return None
    role = message.get("role")
    if role not in ("user", "assistant"):
        return None
    cleaned = {
        "role": role,
        "content": str(message.get("content") or ""),
        "reasoning": str(message.get("reasoning") or ""),
    }
    time = message.get("time")
    if isinstance(time, (int, float)) and time > 0:
        cleaned["time"] = int(time)
    images = message.get("images")
    if isinstance(images, list) and images:
        cleaned["images"] = [str(url) for url in images if isinstance(url, str)][:64]
    audios = message.get("audios")
    if isinstance(audios, list) and audios:
        kept_audios = [
            {"name": str(audio.get("name") or "")[:60], "data": audio.get("data")}
            for audio in audios
            if isinstance(audio, dict) and isinstance(audio.get("data"), str) and audio.get("data")
        ][:8]
        if kept_audios:
            cleaned["audios"] = kept_audios
    if message.get("video") is True:
        cleaned["video"] = True
    layout = message.get("h3Layout")
    if isinstance(layout, dict):
        videos = []
        for video in layout.get("videos") if isinstance(layout.get("videos"), list) else []:
            if not isinstance(video, dict):
                continue
            entry = {"frames": max(0, int(video.get("frames") or 0)), "audio": None}
            if isinstance(video.get("audio"), str) and video.get("audio"):
                entry["audio"] = video.get("audio")[:60]
            videos.append(entry)
        audio_layout = []
        for audio in layout.get("audios") if isinstance(layout.get("audios"), list) else []:
            if not isinstance(audio, dict):
                continue
            entry = {"name": str(audio.get("name") or "")[:60], "video": None}
            if isinstance(audio.get("video"), (int, float)) and audio.get("video") > 0:
                entry["video"] = int(audio.get("video"))
            audio_layout.append(entry)
        cleaned_layout = {
            "pictures": max(0, int(layout.get("pictures") or 0)),
            "videos": videos[:8],
            "audios": audio_layout[:8],
        }
        if isinstance(layout.get("start"), (int, float)) and layout.get("start") >= 0:
            cleaned_layout["start"] = int(layout.get("start"))
        cleaned["h3Layout"] = cleaned_layout
    documents = message.get("documents")
    if isinstance(documents, list) and documents:
        cleaned["documents"] = [
            {"name": str(doc.get("name") or "")[:300], "text": str(doc.get("text") or "")[:60000]}
            for doc in documents
            if isinstance(doc, dict)
        ][:30]
    if message.get("error"):
        cleaned["error"] = True
    if message.get("aborted"):
        cleaned["aborted"] = True
    media_note = message.get("mediaNote")
    if isinstance(media_note, str) and media_note.strip():
        cleaned["mediaNote"] = media_note.strip()[:2000]
    warnings = message.get("h3Warnings")
    if isinstance(warnings, list) and warnings:
        cleaned["h3Warnings"] = [
            {"code": str(item.get("code") or "")[:60], "value": str(item.get("value") or "")[:120]}
            for item in warnings
            if isinstance(item, dict) and item.get("code")
        ][:12]
    usage = message.get("usage")
    if isinstance(usage, dict):
        cleaned["usage"] = {
            key: int(usage.get(key) or 0)
            for key in ("prompt_tokens", "completion_tokens", "total_tokens")
            if key in usage
        }
    for key in ("estimatedTokens", "estimatedPrompt"):
        value = message.get(key)
        if isinstance(value, (int, float)) and value > 0:
            cleaned[key] = int(value)
    return cleaned


def load_chat_history():
    """Last conversation kept between ComfyUI restarts."""
    empty = {"messages": [], "tokens": {"prompt": 0, "completion": 0, "requests": 0, "estimated": False}}
    try:
        with open(_chat_history_path(), "r", encoding="utf-8") as handle:
            saved = json.load(handle)
    except (FileNotFoundError, ValueError):
        return empty
    if not isinstance(saved, dict):
        return empty
    messages = []
    for message in saved.get("messages") or []:
        cleaned = _clean_chat_message(message)
        if cleaned is not None:
            messages.append(cleaned)
    tokens = saved.get("tokens") if isinstance(saved.get("tokens"), dict) else {}
    return {
        "messages": messages,
        "tokens": {
            "prompt": max(0, int(tokens.get("prompt") or 0)),
            "completion": max(0, int(tokens.get("completion") or 0)),
            "requests": max(0, int(tokens.get("requests") or 0)),
            "estimated": bool(tokens.get("estimated")),
        },
    }


def save_chat_history(messages, tokens):
    cleaned_messages = []
    for message in messages or []:
        cleaned = _clean_chat_message(message)
        if cleaned is not None:
            cleaned_messages.append(cleaned)
    tokens = tokens if isinstance(tokens, dict) else {}
    data = {
        "messages": cleaned_messages,
        "tokens": {
            "prompt": max(0, int(tokens.get("prompt") or 0)),
            "completion": max(0, int(tokens.get("completion") or 0)),
            "requests": max(0, int(tokens.get("requests") or 0)),
            "estimated": bool(tokens.get("estimated")),
        },
    }
    path = _chat_history_path()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    temp = path + ".tmp"
    with open(temp, "w", encoding="utf-8") as handle:
        json.dump(data, handle, ensure_ascii=False, indent=2)
    os.replace(temp, path)
    return data


_UI_TEXT = {
    "fr": {
        "tool_search": "🔎 Recherche web : {query}",
        "tool_open": "🌐 Ouverture : {url}",
        "models_refused": "Le serveur a refusé la liste des modèles.",
        "no_model": "Aucun modèle de chat n'est disponible sur le serveur.",
        "connect_error": "Serveur injoignable sur {base_url}.",
        "status_error": "Serveur injoignable ({error})",
        "messages_missing": "Messages manquants.",
        "audio_invalid": "Audio invalide.",
        "audio_empty": "Audio vide.",
        "audio_too_long": "Audio trop long (30 Mo maximum).",
        "audio_invalid_detail": "Audio invalide : {error}",
        "audio_unsupported": (
            "Le modèle audio/vidéo a refusé le son : son mmproj n'est pas chargé. Dans ⚙, choisis "
            "Gemma 4 comme « Modèle audio/vidéo », clique sur ↻ puis redémarre le serveur. Sinon, "
            "décoche « Fantastic Loader en entrée » : l'audio passera par Whisper en texte."
        ),
        "whisper_missing": "faster-whisper n'est pas installé dans le Python de ComfyUI.",
        "parakeet_missing": "sherpa-onnx n'est pas installé dans le Python de ComfyUI.",
        "transcribe_failed": "Transcription impossible : {error}",
        "document_invalid": "Document invalide.",
        "document_empty": "Document vide.",
        "document_too_large": "Document trop lourd (20 Mo maximum).",
        "document_unsupported": "Format de document non pris en charge (PDF, DOCX ou texte attendu).",
        "document_failed": "Lecture du document impossible : {error}",
        "image_invalid": "Image invalide.",
        "image_empty": "Image vide.",
        "image_too_large": "Image trop lourde (20 Mo maximum).",
        "remove_bg_unavailable": (
            "Suppression du fond indisponible : le modèle BiRefNet n'est pas installé "
            "(ComfyUI/models/background_removal/birefnet.safetensors)."
        ),
        "remove_bg_failed": "Suppression du fond impossible : {error}",
        "unload_no_model": "Aucun modèle chargé à décharger.",
        "unload_unsupported": (
            "Ce serveur ne sait pas décharger un modèle "
            "(LM Studio 0.4+, Ollama, ou llama.cpp en mode routeur)."
        ),
        "unload_failed": "Déchargement impossible ({backend}) : {error}",
        "unload_single_model": (
            "llama.cpp tourne avec un seul modèle (-m) : il n'expose aucune route de déchargement. "
            "Relance llama-server sans -m, avec --models-dir ou --models-preset (mode routeur) ; "
            "sinon ajoute --sleep-idle-seconds pour libérer le modèle après inactivité."
        ),
        "prompt_name_missing": "Donne un nom au prompt pour l'enregistrer.",
        "launch_no_script": "Renseigne le chemin du .bat du serveur dans les réglages.",
        "launch_missing": "Le .bat est introuvable : {path}",
        "launch_bad_type": "Seul un .bat, un .cmd ou un .exe peut être démarré : {path}",
        "launch_failed": "Démarrage impossible : {error}",
        "models_dir_missing": "Dossier de modèles introuvable : {path}",
        "presets_empty": "Aucun modèle .gguf dans {path}",
        "open_folder_missing": "Dossier introuvable : {path}",
        "open_folder_failed": "Impossible d'ouvrir le dossier : {error}",
        "hf_bad_repo": "Adresse de dépôt invalide. Exemple : owner/repo ou https://huggingface.co/owner/repo",
        "hf_not_found": "Dépôt introuvable sur Hugging Face : {repo}",
        "hf_gated": "Ce dépôt est privé ou protégé : ajoute un jeton Hugging Face dans le champ prévu.",
        "hf_list_failed": "Impossible de lire le dépôt ({status}).",
        "hf_no_gguf": "Aucun fichier .gguf dans {repo}.",
        "hf_busy": "Un téléchargement est déjà en cours.",
        "download_invalid": "Aucun fichier .gguf valide à télécharger.",
        "download_failed": "Téléchargement impossible : {error}",
        "delete_invalid": "Aucun fichier de modèle valide à supprimer.",
        "delete_busy": "Un téléchargement est en cours : attends la fin avant de supprimer un modèle.",
        "delete_failed": "Suppression impossible : {error}",
        "launch_no_llama": (
            "Le moteur llama.cpp nécessaire à ce modèle n'est pas installé et son installation automatique a échoué : {error}"
        ),
        "llama_install_failed": "Installation de llama.cpp impossible : {error}",
        "llama_windows_only": "L'installation automatique de llama.cpp n'est disponible que sous Windows.",
    },
    "en": {
        "tool_search": "🔎 Web search: {query}",
        "tool_open": "🌐 Opening: {url}",
        "models_refused": "The server rejected the model list.",
        "no_model": "No chat model is available on the server.",
        "connect_error": "Server unreachable at {base_url}.",
        "status_error": "Server unreachable ({error})",
        "messages_missing": "Missing messages.",
        "audio_invalid": "Invalid audio.",
        "audio_empty": "Empty audio.",
        "audio_too_long": "Audio too long (30 MB maximum).",
        "audio_invalid_detail": "Invalid audio: {error}",
        "audio_unsupported": (
            "The audio/video model refused the sound: its mmproj is not loaded. In ⚙, pick Gemma 4 as "
            "the audio/video model, click ↻, then restart the server. Otherwise untick "
            "'Fantastic Loader input': the audio goes through Whisper as text."
        ),
        "whisper_missing": "faster-whisper is not installed in ComfyUI's Python.",
        "parakeet_missing": "sherpa-onnx is not installed in ComfyUI's Python.",
        "transcribe_failed": "Transcription failed: {error}",
        "document_invalid": "Invalid document.",
        "document_empty": "Empty document.",
        "document_too_large": "Document too large (20 MB maximum).",
        "document_unsupported": "Unsupported document format (PDF, DOCX or text expected).",
        "document_failed": "Could not read the document: {error}",
        "image_invalid": "Invalid image.",
        "image_empty": "Empty image.",
        "image_too_large": "Image too large (20 MB maximum).",
        "remove_bg_unavailable": (
            "Background removal unavailable: the BiRefNet model is not installed "
            "(ComfyUI/models/background_removal/birefnet.safetensors)."
        ),
        "remove_bg_failed": "Could not remove the background: {error}",
        "unload_no_model": "No loaded model to unload.",
        "unload_unsupported": (
            "This server cannot unload a model "
            "(LM Studio 0.4+, Ollama, or llama.cpp in router mode)."
        ),
        "unload_failed": "Could not unload ({backend}): {error}",
        "unload_single_model": (
            "llama.cpp is running a single model (-m): it exposes no unload route. "
            "Restart llama-server without -m, using --models-dir or --models-preset (router mode); "
            "otherwise add --sleep-idle-seconds to free the model after idling."
        ),
        "prompt_name_missing": "Give the prompt a name to save it.",
        "launch_no_script": "Set the server's .bat path in the settings.",
        "launch_missing": "The .bat cannot be found: {path}",
        "launch_bad_type": "Only a .bat, .cmd or .exe can be started: {path}",
        "launch_failed": "Could not start: {error}",
        "models_dir_missing": "Models folder not found: {path}",
        "presets_empty": "No .gguf model in {path}",
        "open_folder_missing": "Folder not found: {path}",
        "open_folder_failed": "Could not open the folder: {error}",
        "hf_bad_repo": "Invalid repository address. Example: owner/repo or https://huggingface.co/owner/repo",
        "hf_not_found": "Repository not found on Hugging Face: {repo}",
        "hf_gated": "This repository is private or gated: add a Hugging Face token in the field provided.",
        "hf_list_failed": "Could not read the repository ({status}).",
        "hf_no_gguf": "No .gguf file in {repo}.",
        "hf_busy": "A download is already running.",
        "download_invalid": "No valid .gguf file to download.",
        "download_failed": "Download failed: {error}",
        "delete_invalid": "No valid model file to delete.",
        "delete_busy": "A download is running: wait for it to end before deleting a model.",
        "delete_failed": "Could not delete: {error}",
        "launch_no_llama": (
            "The llama.cpp runtime this model needs is not installed and its automatic installation failed: {error}"
        ),
        "llama_install_failed": "Could not install llama.cpp: {error}",
        "llama_windows_only": "Automatic llama.cpp installation is only available on Windows.",
    },
}


def _ui_text(key, config=None, **values):
    config = config if config is not None else load_config()
    language = "fr" if str(config.get("language", "en")).lower().startswith("fr") else "en"
    text = _UI_TEXT[language].get(key) or _UI_TEXT["en"].get(key, key)
    return text.format(**values) if values else text


def _api_root(base_url):
    root = base_url.rstrip("/")
    return root[:-3] if root.endswith("/v1") else root


async def _request_json(session, method, url, payload=None):
    async with session.request(method, url, json=payload) as response:
        text = await response.text()
        try:
            data = json.loads(text) if text else None
        except ValueError:
            data = None
        return response.status, data, text


async def _llamacpp_single_model(session, root):
    """Tell a llama.cpp server started with ``-m`` from a router.

    In single-model mode the model is the process itself, so llama-server
    registers no unload route at all: ``/props`` is the only way to recognise
    it, since the router answers it with 400 (it waits for a model name).
    """
    try:
        status, data, _ = await _request_json(session, "GET", root + "/props")
    except (ClientConnectorError, asyncio.TimeoutError):
        return False
    if status != 200 or not isinstance(data, dict):
        return False
    return bool(data.get("model_path") or data.get("model_alias"))


def _model_lifecycle(entry):
    """State of one /models entry: "loaded", "unloaded"... (llama.cpp or LM Studio)."""
    if not isinstance(entry, dict):
        return ""
    status = entry.get("status")
    if isinstance(status, dict):
        status = status.get("value")
    if not status:
        status = entry.get("state")
    return str(status or "").lower()


async def _loaded_llamacpp_models(session, root):
    """Names of the loaded models, or None when the server reports no state."""
    for path in ("/models", "/v1/models"):
        try:
            status, data, _ = await _request_json(session, "GET", root + path)
        except (ClientConnectorError, asyncio.TimeoutError, OSError):
            return None
        entries = data.get("data") if isinstance(data, dict) else None
        if status != 200 or not isinstance(entries, list):
            continue
        loaded = []
        known_state = False
        for entry in entries:
            if not isinstance(entry, dict) or not entry.get("id"):
                continue
            state = _model_lifecycle(entry)
            if state:
                known_state = True
            if state in ("loaded", "sleeping", "loading"):
                loaded.append(str(entry["id"]))
        if known_state:
            return loaded
    return None


async def _unload_model(session, base_url, model, config):
    """Free every loaded model on the configured server, whatever its name.

    The panel's main model is passed as ``model`` as a fallback for servers
    that only accept one name. On a llama.cpp router the loaded models are
    listed first, so the audio/video model (Gemma 4) is unloaded too.
    """
    root = _api_root(base_url)

    status, data, _ = await _request_json(session, "GET", root + "/api/v1/models")
    if status == 200 and isinstance(data, dict):
        instances = [
            instance.get("id") or instance.get("instance_id")
            for entry in (data.get("models") or data.get("data") or [])
            for instance in entry.get("loaded_instances") or []
            if isinstance(instance, dict)
        ]
        instances = [instance for instance in instances if instance]
        if not instances:
            return {"backend": "lmstudio", "unloaded": []}
        unloaded = []
        for instance_id in instances:
            status, data, text = await _request_json(
                session, "POST", root + "/api/v1/models/unload", {"instance_id": instance_id}
            )
            if status != 200:
                detail = data.get("error") if isinstance(data, dict) else None
                raise web.HTTPBadGateway(
                    text=_ui_text("unload_failed", config, backend="LM Studio", error=detail or text)
                )
            unloaded.append(instance_id)
        return {"backend": "lmstudio", "unloaded": unloaded}

    targets = await _loaded_llamacpp_models(session, root)
    if targets is not None and not targets:
        return {"backend": "llamacpp", "unloaded": []}
    if targets is None:
        targets = [model] if model else []
    unloaded = []
    errors = []
    for name in targets:
        status, data, text = await _request_json(
            session, "POST", root + "/models/unload", {"model": name}
        )
        ok = status == 200 and not (isinstance(data, dict) and data.get("success") is False)
        if ok:
            unloaded.append(name)
        else:
            errors.append(text or str(status))
    if unloaded:
        return {"backend": "llamacpp", "unloaded": unloaded}

    if model:
        status, data, _ = await _request_json(
            session, "POST", root + "/api/generate", {"model": model, "keep_alive": 0}
        )
        if status == 200:
            return {"backend": "ollama", "unloaded": [model]}

    if await _llamacpp_single_model(session, root):
        raise web.HTTPBadGateway(text=_ui_text("unload_single_model", config))
    if targets:
        raise web.HTTPBadGateway(
            text=_ui_text("unload_failed", config, backend="llama.cpp", error=errors[0] if errors else "")
        )
    raise web.HTTPBadGateway(text=_ui_text("unload_unsupported", config))


async def _fetch_models(session, base_url, config=None):
    try:
        async with session.get(_api_root(base_url) + "/api/v0/models") as response:
            if response.status == 200:
                data = await response.json()
                models = [
                    {
                        "id": entry.get("id"),
                        "type": entry.get("type") or "llm",
                        "state": entry.get("state"),
                    }
                    for entry in data.get("data", [])
                    if entry.get("id")
                ]
                if models:
                    return models
    except (ClientConnectorError, asyncio.TimeoutError, ValueError):
        pass
    async with session.get(base_url.rstrip("/") + "/models") as response:
        if response.status != 200:
            raise web.HTTPBadGateway(text=_ui_text("models_refused", config))
        data = await response.json()
        return [
            {"id": entry.get("id"), "type": "llm", "state": _model_lifecycle(entry) or None}
            for entry in data.get("data", [])
            if entry.get("id")
        ]


async def _resolve_model(session, base_url, requested, config=None):
    if requested:
        return requested
    models = await _fetch_models(session, base_url, config)
    for model in models:
        if model["state"] == "loaded" and model["type"] in ("llm", "vlm"):
            return model["id"]
    for model in models:
        if model["type"] in ("llm", "vlm"):
            return model["id"]
    raise web.HTTPBadGateway(text=_ui_text("no_model", config))


def _error_message(text, config=None):
    try:
        data = json.loads(text)
    except ValueError:
        data = None
    message = None
    if isinstance(data, dict):
        error = data.get("error")
        if isinstance(error, dict):
            message = error.get("message")
        else:
            message = error
    message = str(message or text)[:600]
    if "audio input is not supported" in message.lower():
        return _ui_text("audio_unsupported", config or load_config())
    return message


WEB_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "web_search",
            "description": "Cherche des pages web récentes et renvoie les titres et URL des résultats.",
            "parameters": {
                "type": "object",
                "properties": {"query": {"type": "string", "description": "Requête de recherche"}},
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "open_url",
            "description": "Ouvre une page web et renvoie son texte lisible.",
            "parameters": {
                "type": "object",
                "properties": {"url": {"type": "string", "description": "URL http ou https"}},
                "required": ["url"],
            },
        },
    },
]

WEB_SYSTEM_HINT = (
    "Accès Internet activé : utilise l'outil web_search pour chercher des informations récentes "
    "et open_url pour lire une page précise. Fais au plus deux recherches, puis réponds directement "
    "avec les informations trouvées et cite les URL des sources utilisées."
)

_BING_SEARCH_URL = "https://www.bing.com/search"
_DDG_SEARCH_URL = "https://html.duckduckgo.com/html/"
_BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/126.0 Safari/537.36"
)
_SEARCH_HEADERS = {"User-Agent": _BROWSER_UA, "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8"}
_MAX_PAGE_BYTES = 2 * 1024 * 1024
_MAX_PAGE_CHARS = 8000
_MAX_SEARCH_RESULTS = 6
_MAX_TOOL_ROUNDS = 3


def _strip_html(text):
    return html.unescape(re.sub(r"(?s)<[^>]+>", "", text)).strip()


def _decode_duckduckgo_link(href):
    if href.startswith("//"):
        href = "https:" + href
    parsed = urlparse(href)
    if parsed.netloc.endswith("duckduckgo.com") and parsed.path.startswith("/l/"):
        target = parse_qs(parsed.query).get("uddg", [""])[0]
        if target:
            return target
    return href


def _decode_bing_link(href):
    href = html.unescape(href)
    if "bing.com/ck/a" in href:
        target = parse_qs(urlparse(href).query).get("u", [""])[0]
        if target.startswith("a1"):
            data = target[2:]
            data += "=" * (-len(data) % 4)
            try:
                return base64.urlsafe_b64decode(data).decode("utf-8", "replace")
            except (ValueError, UnicodeDecodeError):
                return href
    return href


def _parse_bing(page):
    results = []
    for block in page.split('class="b_algo"')[1:]:
        match = re.search(r'<h2[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>(.*?)</a>', block, re.S)
        if not match:
            continue
        url = _decode_bing_link(match.group(1))
        title = _strip_html(match.group(2))
        if not title or not url.startswith("http"):
            continue
        snippet_match = re.search(r'<p[^>]*>(.*?)</p>', block, re.S)
        snippet = _strip_html(snippet_match.group(1))[:300] if snippet_match else ""
        entry = f"{len(results) + 1}. {title}\n{url}"
        if snippet:
            entry += f"\n{snippet}"
        results.append(entry)
        if len(results) >= _MAX_SEARCH_RESULTS:
            break
    return results


def _parse_duckduckgo(page):
    links = re.findall(r'<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)</a>', page, re.S)
    snippets = re.findall(r'<a[^>]*class="result__snippet"[^>]*>(.*?)</a>', page, re.S)
    results = []
    for index, (href, title) in enumerate(links[:_MAX_SEARCH_RESULTS]):
        url = _decode_duckduckgo_link(html.unescape(href))
        clean_title = _strip_html(title)
        if not clean_title or not url.startswith("http"):
            continue
        snippet = _strip_html(snippets[index])[:300] if index < len(snippets) else ""
        entry = f"{len(results) + 1}. {clean_title}\n{url}"
        if snippet:
            entry += f"\n{snippet}"
        results.append(entry)
    return results


async def _fetch_search_page(session, url, query):
    async with session.get(url, params={"q": query}, headers=_SEARCH_HEADERS) as response:
        if response.status != 200:
            return ""
        return await response.text()


async def _web_search(query, seen=None):
    query = query.strip()
    if not query:
        return "Requête vide."
    if seen is not None:
        key = query.lower()
        if key in seen:
            return "Cette recherche a déjà été effectuée ; utilise les résultats précédents."
        seen.add(key)
    async with ClientSession(timeout=ClientTimeout(total=25)) as session:
        results = _parse_bing(await _fetch_search_page(session, _BING_SEARCH_URL, query))
        if not results:
            results = _parse_duckduckgo(await _fetch_search_page(session, _DDG_SEARCH_URL, query))
    if not results:
        return "Aucun résultat trouvé (les moteurs de recherche ont peut-être bloqué la requête)."
    return f"Résultats de recherche pour « {query} » :\n\n" + "\n\n".join(results)


async def _assert_public_host(host):
    infos = await asyncio.get_running_loop().getaddrinfo(host, None)
    addresses = {info[4][0] for info in infos}
    if not addresses:
        raise ValueError("hôte introuvable")
    for address in addresses:
        ip = ipaddress.ip_address(address)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast or ip.is_unspecified:
            raise ValueError("adresse locale ou privée")


def _html_to_text(raw, content_type):
    charset = "utf-8"
    match = re.search(r"charset=([\w.-]+)", content_type, re.I)
    if match:
        charset = match.group(1)
    text = raw.decode(charset, "replace")
    text = re.sub(r"(?is)<(script|style|noscript|svg|head)[^>]*>.*?</\1>", " ", text)
    text = re.sub(r"(?i)<br\s*/?>|</(p|div|li|tr|h[1-6])>", "\n", text)
    text = re.sub(r"(?s)<[^>]+>", " ", text)
    text = html.unescape(text)
    text = re.sub(r"[ \t\r\f\v]+", " ", text)
    text = re.sub(r"\n\s*\n+", "\n", text)
    return text.strip()


async def _open_url(url):
    target = url.strip()
    if not target:
        return "URL vide."
    raw = b""
    content_type = ""
    for _ in range(4):
        parsed = urlparse(target)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return "URL invalide (http ou https attendu)."
        try:
            await _assert_public_host(parsed.hostname)
        except (ValueError, OSError):
            return "Cette adresse est refusée (hôte local ou privé)."
        async with ClientSession(timeout=ClientTimeout(total=25)) as session:
            async with session.get(target, headers={"User-Agent": _BROWSER_UA}, allow_redirects=False) as response:
                if response.status in (301, 302, 303, 307, 308):
                    location = response.headers.get("Location")
                    if not location:
                        return "Redirection invalide."
                    target = urljoin(target, location)
                    continue
                if response.status >= 400:
                    return f"La page a renvoyé HTTP {response.status}."
                content_type = response.headers.get("Content-Type", "")
                raw = await response.content.read(_MAX_PAGE_BYTES)
        break
    else:
        return "Trop de redirections."

    if "html" not in content_type and not content_type.startswith("text/"):
        return f"Contenu non textuel ignoré ({content_type or 'type inconnu'})."
    text = _html_to_text(raw, content_type)
    if not text:
        return "La page ne contient pas de texte lisible."
    if len(text) > _MAX_PAGE_CHARS:
        text = text[:_MAX_PAGE_CHARS] + "\n\n[page tronquée]"
    return f"Contenu de {target} :\n\n{text}"


async def _run_tool(name, arguments, seen):
    try:
        if name == "web_search":
            return await _web_search(str(arguments.get("query") or ""), seen)
        if name == "open_url":
            return await _open_url(str(arguments.get("url") or ""))
    except (ClientConnectorError, asyncio.TimeoutError, OSError) as exc:
        return f"Échec de la requête web : {exc}"
    return f"Outil inconnu : {name}"


def _tool_label(name, arguments, config=None):
    if name == "web_search":
        return _ui_text("tool_search", config, query=str(arguments.get("query") or "")[:80])
    if name == "open_url":
        return _ui_text("tool_open", config, url=str(arguments.get("url") or "")[:100])
    return None


async def _write_event(response, payload):
    await response.write(b"data: " + json.dumps(payload, ensure_ascii=False).encode("utf-8") + b"\n\n")


def _accumulate_usage(totals, usage):
    """Add one round's usage to the whole request.

    The prompt is taken from the last round (it holds the full context), the
    completion is summed so tool rounds are not lost.
    """
    details = usage.get("completion_tokens_details") or {}
    totals["prompt_tokens"] = max(totals["prompt_tokens"], int(usage.get("prompt_tokens") or 0))
    totals["completion_tokens"] += int(usage.get("completion_tokens") or 0)
    totals["reasoning_tokens"] += int(details.get("reasoning_tokens") or 0)
    totals["rounds"] += 1


def _is_omni_model(model, config):
    """True for the audio/video model (Gemma 4), which thinks too long for chat."""
    name = str(model or "").lower()
    omni = str(config.get("omni_model") or "").lower()
    return bool(name) and ("gemma" in name or (bool(omni) and name == omni))


async def _stream_round(
    session, base_url, model, messages, config, tools, response, tool_choice="auto", totals=None, collected=None
):
    if collected is not None:
        collected.clear()
    body = {
        "model": model,
        "messages": messages,
        "temperature": float(config["temperature"]),
        "max_tokens": int(config["max_tokens"]),
        "stream": True,
        "stream_options": {"include_usage": True},
    }
    if _is_omni_model(model, config) or config.get("disable_thinking"):
        # Gemma 4 spends thousands of hidden thinking tokens before its answer.
        # Turn thinking off for it so the reply comes much faster.
        # The same switch is offered for every model in the settings (disable_thinking).
        body["reasoning"] = {"enabled": False}
        body["chat_template_kwargs"] = {"enable_thinking": False}
    if tools:
        body["tools"] = tools
        body["tool_choice"] = tool_choice
    url = base_url.rstrip("/") + "/chat/completions"
    upstream = await session.post(url, json=body)
    if upstream.status in (400, 422) and (tools or "stream_options" in body):
        await upstream.text()
        upstream.release()
        body.pop("tools", None)
        body.pop("tool_choice", None)
        body.pop("stream_options", None)
        body.pop("reasoning", None)
        body.pop("chat_template_kwargs", None)
        upstream = await session.post(url, json=body)
    if upstream.status != 200:
        detail = await upstream.text()
        upstream.release()
        raise web.HTTPBadGateway(text=_error_message(detail, config))

    content_parts = []
    calls = {}
    round_usage = None
    first_reasoning = True
    first_content = True
    try:
        async for raw_line in upstream.content:
            line = raw_line.decode("utf-8", "replace").strip()
            if not line.startswith("data:"):
                continue
            data = line[5:].strip()
            if data == "[DONE]":
                break
            try:
                chunk = json.loads(data)
            except ValueError:
                continue
            usage = chunk.get("usage")
            if isinstance(usage, dict) and usage:
                round_usage = usage
            choice = (chunk.get("choices") or [{}])[0]
            delta = choice.get("delta") or {}
            piece = delta.get("content")
            if piece:
                if first_content:
                    first_content = False
                    await _write_event(response, {"tchat_comfy_event": "status", "phase": "writing"})
                content_parts.append(piece)
                if collected is not None:
                    collected.append(piece)
                await _write_event(response, {"choices": [{"delta": {"content": piece}}]})
            reasoning = delta.get("reasoning_content")
            if reasoning:
                if first_reasoning:
                    first_reasoning = False
                    await _write_event(response, {"tchat_comfy_event": "status", "phase": "reasoning"})
                await _write_event(response, {"choices": [{"delta": {"reasoning_content": reasoning}}]})
            for tool_call in delta.get("tool_calls") or []:
                index = tool_call.get("index", 0)
                entry = calls.setdefault(
                    index, {"id": "", "type": "function", "function": {"name": "", "arguments": ""}}
                )
                if tool_call.get("id"):
                    entry["id"] = tool_call["id"]
                function = tool_call.get("function") or {}
                entry["function"]["name"] += function.get("name") or ""
                entry["function"]["arguments"] += function.get("arguments") or ""
    finally:
        upstream.release()
    if round_usage and totals is not None:
        _accumulate_usage(totals, round_usage)
    return "".join(content_parts), [calls[key] for key in sorted(calls)]


async def _run_agent(session, base_url, model, messages, config, web_enabled, response, totals=None, collected=None):
    tools = WEB_TOOLS if web_enabled else None
    seen = set()
    for _ in range(_MAX_TOOL_ROUNDS):
        content, calls = await _stream_round(
            session, base_url, model, messages, config, tools, response, totals=totals, collected=collected
        )
        if not calls:
            return
        messages.append({"role": "assistant", "content": content, "tool_calls": calls})
        for call in calls:
            function = call.get("function") or {}
            name = function.get("name") or ""
            try:
                arguments = json.loads(function.get("arguments") or "{}")
            except ValueError:
                arguments = {}
            if not isinstance(arguments, dict):
                arguments = {}
            label = _tool_label(name, arguments, config)
            if label:
                await _write_event(response, {"tchat_comfy_event": "tool", "label": label})
            result = await _run_tool(name, arguments, seen)
            messages.append(
                {"role": "tool", "tool_call_id": call.get("id") or f"call_{len(messages)}", "content": result}
            )
    messages.append(
        {"role": "user", "content": "Réponds maintenant en texte, sans appeler d'outil."}
    )
    await _stream_round(
        session, base_url, model, messages, config, tools, response, tool_choice="none", totals=totals, collected=collected
    )


_H3_BASE_FIELDS = ("integrated_multimodal_description", "overall_soundscape", "non_diegetic_music")
_H3_REF_FIELDS = (
    "subject_definitions",
    "summary",
    "retention_analysis",
    "detailed_description",
    "overall_soundscape",
    "non_diegetic_music",
)
_H3_REF_TASK_TYPES = (
    "reference generation",
    "keyframe completion",
    "video editing",
    "video continuation",
    "audio reuse",
    "audio reference",
)
_H3_LABEL_RE = re.compile(r"<(Picture|Subject|Video|Audio)\s+(\d+)>")
_H3_SHOT_TIME_RE = re.compile(r"\bAt\s+(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?")
_H3_ALIGN_MARK_RE = re.compile(r"(\d+(?:\.\d+)?)-second mark")


def _h3_field_positions(text, fields):
    positions = {}
    for field in fields:
        match = re.search(r"(?m)^\s*" + field + r"\s*:", text)
        positions[field] = match.start() if match else -1
    return positions


def _h3_section(text, field, next_fields):
    match = re.search(
        r"(?ms)^\s*" + field + r"\s*:\s*(.*?)(?=^\s*(?:" + "|".join(next_fields) + r")\s*:|\Z)",
        text,
    )
    return match.group(1).strip() if match else ""


def _dedupe_warnings(warnings):
    seen = set()
    result = []
    for warning in warnings:
        key = (warning.get("code"), warning.get("value"))
        if key in seen:
            continue
        seen.add(key)
        result.append(warning)
    return result[:12]


def _h3_check_fields(text, fields):
    warnings = []
    positions = _h3_field_positions(text, fields)
    for field in fields:
        if positions[field] < 0:
            warnings.append({"code": "h3MissingField", "value": field})
    present = [field for field in fields if positions[field] >= 0]
    if any(positions[present[i]] > positions[present[i + 1]] for i in range(len(present) - 1)):
        warnings.append({"code": "h3Order", "value": " → ".join(present)})
    return warnings


def _h3_check_shot_times(text, duration, warnings):
    times = []
    for match in _H3_SHOT_TIME_RE.finditer(text):
        minutes, seconds, fraction = match.groups()
        value = int(minutes) * 60 + int(seconds)
        if fraction:
            value += int(fraction) / (10 ** len(fraction))
        times.append(value)
    if re.search(r"\[Shot 1\]\s*At\s+\d", text):
        warnings.append({"code": "h3FirstShotTimestamp", "value": ""})
    previous = None
    for value in times:
        if previous is not None and value < previous - 0.001:
            warnings.append({"code": "h3ShotOrder", "value": "%.2f → %.2f" % (previous, value)})
            break
        previous = value
        if duration and value > duration + 0.001:
            warnings.append({"code": "h3ShotOverDuration", "value": "%.2f > %d" % (value, duration)})
            break
    return times


def _h3_detect_variant(first_line):
    lowered = first_line.lower()
    if "at 0.00 seconds into the target video" in lowered:
        return "I2VA"
    if "second mark" in lowered:
        return "FL2VA" if "picture 2" in lowered else "L2VA"
    return ""


def _check_h3_output(text, profile, duration):
    """Check a video prompt against the MiniMax H3 rules; returns short warning codes."""
    text = (text or "").strip()
    if not text:
        return []
    warnings = []
    if profile == "video_ref":
        warnings.extend(_h3_check_fields(text, _H3_REF_FIELDS))
        base_line = re.search(
            r"(?i)second mark of the target video|at 0\.00 seconds into the target video", text
        ) or re.search(r"(?m)^\s*integrated_multimodal_description\s*:", text)
        if base_line:
            warnings.append({"code": "h3BaseLineInRef", "value": ""})
        summary = _h3_section(text, "summary", _H3_REF_FIELDS[2:])
        if summary:
            head = re.match(r"\[([^\]]+)\]", summary)
            if not head:
                warnings.append({"code": "h3SummaryPrefix", "value": ""})
            else:
                for token in head.group(1).split(" + "):
                    if token.strip().lower() not in _H3_REF_TASK_TYPES:
                        warnings.append({"code": "h3BadSummaryType", "value": token.strip()})
        definitions = _h3_section(text, "subject_definitions", _H3_REF_FIELDS[1:])
        defined = {"<%s %s>" % pair for pair in _H3_LABEL_RE.findall(definitions)}
        used = {"<%s %s>" % pair for pair in _H3_LABEL_RE.findall(text)}
        for label in sorted(used - defined):
            warnings.append({"code": "h3UnresolvedLabel", "value": label})
        description = _h3_section(text, "detailed_description", _H3_REF_FIELDS[4:])
        _h3_check_shot_times(description, duration, warnings)
        return _dedupe_warnings(warnings)

    warnings.extend(_h3_check_fields(text, _H3_BASE_FIELDS))
    if re.search(r"(?m)^\s*(?:subject_definitions|retention_analysis)\s*:", text):
        warnings.append({"code": "h3UnexpectedSection", "value": "subject_definitions / retention_analysis"})
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    first_line = lines[0] if lines else ""
    has_alignment = not re.match(r"^\s*integrated_multimodal_description\s*:", first_line)
    variant = VIDEO_MODE_PROFILES.get(profile, "")
    if profile == "video" and has_alignment:
        variant = _h3_detect_variant(first_line)
    if variant == "T2VA":
        if has_alignment:
            warnings.append({"code": "h3UnexpectedAlignment", "value": ""})
    elif variant:
        if not has_alignment:
            warnings.append({"code": "h3MissingAlignment", "value": variant})
        elif variant == "I2VA" and "at 0.00 seconds into the target video" not in first_line.lower():
            warnings.append({"code": "h3BadAlignment", "value": variant})
        elif variant == "FL2VA" and "0.00-second mark" not in first_line:
            warnings.append({"code": "h3BadAlignment", "value": variant})
        elif variant == "L2VA" and (
            "-second mark" not in first_line or "picture 2" in first_line.lower()
        ):
            warnings.append({"code": "h3BadAlignment", "value": variant})
    _h3_check_shot_times(text, duration, warnings)
    if duration and variant in ("FL2VA", "L2VA") and has_alignment:
        marks = [float(value) for value in _H3_ALIGN_MARK_RE.findall(first_line)]
        if marks and abs(max(marks) - duration) > 0.001:
            warnings.append({"code": "h3DurationMismatch", "value": "%.2f ≠ %d" % (max(marks), duration)})
    return _dedupe_warnings(warnings)


_MUSIC_FIELD_RE = re.compile(
    r"(?im)^\s*(?:#{1,6}\s*)?(?:\*\*)?(caption|lyrics)(?:\*\*)?\s*:\s*(?:\*\*)?\s*"
)


def _split_music_output(text):
    """Caption and lyrics of a music reply; None when a marker is absent."""
    text = (text or "").replace("\r\n", "\n").replace("\r", "\n")
    caption = None
    lyrics = None
    marks = list(_MUSIC_FIELD_RE.finditer(text))
    for index, match in enumerate(marks):
        name = match.group(1).lower()
        end = marks[index + 1].start() if index + 1 < len(marks) else len(text)
        chunk = text[match.end():end].strip()
        if name == "caption" and caption is None:
            caption = chunk
        elif name == "lyrics" and lyrics is None:
            lyrics = chunk
    return caption, lyrics


_MUSIC_SECTION_RE = re.compile(r"(?m)^\s*\[([^\]\r\n]+)\]")
_MUSIC_CHORUS_RE = re.compile(r"(?i)^\s*(?:final\s+)?chorus\b")
_MUSIC_VERSE_RE = re.compile(r"(?i)^\s*verse\b")


def _check_music_output(text, duration=None):
    """Check a song answer against the Music profile format; returns short warning codes."""
    text = (text or "").strip()
    if not text:
        return []
    caption, lyrics = _split_music_output(text)
    warnings = []
    if caption is None:
        warnings.append({"code": "musicMissingCaption", "value": ""})
    elif not caption:
        warnings.append({"code": "musicEmptyCaption", "value": ""})
    if lyrics is None:
        warnings.append({"code": "musicMissingLyrics", "value": ""})
    if caption is not None and lyrics is not None:
        total = len(caption) + len(lyrics)
        if total > 4096:
            warnings.append({"code": "musicTooLong", "value": "%d / 4096" % total})
        tags = _MUSIC_SECTION_RE.findall(lyrics)
        if lyrics.strip() and not tags:
            warnings.append({"code": "musicNoSections", "value": ""})
        chorus_count = sum(1 for tag in tags if _MUSIC_CHORUS_RE.match(tag))
        verse_count = sum(1 for tag in tags if _MUSIC_VERSE_RE.match(tag))
        if chorus_count == 1 and verse_count >= 2:
            warnings.append({"code": "musicChorusOnce", "value": ""})
    return warnings


@routes.get("/tchat_comfy/h3_media")
async def tchat_comfy_h3_media(request):
    _ensure_h3_hook()
    with _H3_LOCK:
        data = {
            "stamp": _H3_CAPTURE["stamp"],
            "images": list(_H3_CAPTURE["images"]),
            "audios": list(_H3_CAPTURE["audios"]),
            "has_video": _H3_CAPTURE["has_video"],
            "layout": json.loads(json.dumps(_H3_CAPTURE["layout"])),
        }
    return web.json_response(data)


@routes.post("/tchat_comfy/h3_media")
async def tchat_comfy_h3_media_from_loader(request):
    """Read the media of the Fantastic H3 Media Loader that sits in the graph."""
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001
        payload = {}
    empty = {"stamp": 0, "images": [], "audios": [], "has_video": False, "layout": _empty_h3_layout()}
    items = payload.get("items") if isinstance(payload, dict) else None
    if not isinstance(items, list) or not items:
        return web.json_response(empty)
    try:
        result = await asyncio.to_thread(_h3_media_from_items, items)
    except Exception:  # noqa: BLE001 - keep the panel working even on a bad loader state
        log.exception("Tchat Comfy: could not read the Fantastic H3 Media Loader")
        return web.json_response(empty)
    return web.json_response(result)


@routes.get("/tchat_comfy/input_media")
async def tchat_comfy_input_media(request):
    """Media kept by the Tchat Comfy Input node during the last workflow run."""
    with _TCHAT_LOCK:
        data = {
            "stamp": _TCHAT_CAPTURE["stamp"],
            "images": list(_TCHAT_CAPTURE["images"]),
            "audios": list(_TCHAT_CAPTURE["audios"]),
            "has_video": _TCHAT_CAPTURE["has_video"],
            "layout": json.loads(json.dumps(_TCHAT_CAPTURE["layout"])),
        }
    return web.json_response(data)


@routes.get("/tchat_comfy/h3_duration")
async def tchat_comfy_h3_duration(request):
    """Current H3 video duration, so the panel follows a value set by a linked node."""
    return web.json_response({"h3_duration": _clean_duration(load_config().get("h3_duration"))})


@routes.get("/tchat_comfy/music_duration")
async def tchat_comfy_music_duration(request):
    """Current song duration, so the panel follows a value set by a linked node."""
    return web.json_response({"music_duration": _clean_music_duration(load_config().get("music_duration"))})


@routes.get("/tchat_comfy/seed")
async def tchat_comfy_seed(request):
    """Saved seed and mode, so the panel shows the seed used by the last run."""
    config = load_config()
    return web.json_response(
        {"seed": _clean_seed(config.get("seed")), "seed_mode": _clean_seed_mode(config.get("seed_mode"))}
    )


@routes.post("/tchat_comfy/input_media")
async def tchat_comfy_input_media_from_graph(request):
    """Read the media wired into the Tchat Comfy Input node, from the graph."""
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001
        payload = {}
    empty = {"stamp": 0, "images": [], "audios": [], "has_video": False, "layout": _empty_h3_layout()}
    items = payload.get("items") if isinstance(payload, dict) else None
    if not isinstance(items, list) or not items:
        return web.json_response(empty)
    try:
        result = await asyncio.to_thread(_h3_media_from_items, items)
    except Exception:  # noqa: BLE001 - keep the panel working even on a bad graph state
        log.exception("Tchat Comfy: could not read the Tchat Comfy Input node")
        return web.json_response(empty)
    return web.json_response(result)


@routes.get("/tchat_comfy/config")
async def tchat_comfy_get_config(request):
    _ensure_h3_hook()
    config = load_config()
    models = []
    error = None
    try:
        async with ClientSession(timeout=ClientTimeout(total=8)) as session:
            models = await _fetch_models(session, config["base_url"], config)
    except Exception as exc:  # noqa: BLE001 - surfaced to the panel as a status line
        error = _ui_text("status_error", config, error=str(exc))
    models.sort(key=lambda model: (model["state"] != "loaded", model["id"]))
    return web.json_response({"config": config, "models": models, "error": error})


@routes.post("/tchat_comfy/config")
async def tchat_comfy_save_config(request):
    return web.json_response({"config": save_config(await request.json())})


_UPDATE_REPO = "Verolelb/ComfyUI-TchatComfy"
_UPDATE_COMMIT_URL = "https://api.github.com/repos/%s/commits/main" % _UPDATE_REPO
_UPDATE_REPO_URL = "https://github.com/%s" % _UPDATE_REPO


def _local_git_commit():
    """Commit of the node folder, or an empty string when it is not a git clone."""
    try:
        result = subprocess.run(
            ["git", "-C", _NODE_DIR, "rev-parse", "HEAD"],
            capture_output=True,
            text=True,
            timeout=5,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except (OSError, subprocess.SubprocessError):
        return ""
    if result.returncode != 0:
        return ""
    return result.stdout.strip()


@routes.get("/tchat_comfy/update_check")
async def tchat_comfy_update_check(request):
    """Tell whether the local commit differs from the GitHub main branch."""
    current = await asyncio.to_thread(_local_git_commit)
    try:
        async with ClientSession(
            timeout=ClientTimeout(total=10),
            headers={"User-Agent": "ComfyUI-TchatComfy", "Accept": "application/vnd.github+json"},
        ) as session:
            async with session.get(_UPDATE_COMMIT_URL) as response:
                if response.status != 200:
                    raise RuntimeError("GitHub %s" % response.status)
                data = await response.json()
    except Exception as exc:  # noqa: BLE001 - shown in the panel status line
        return web.json_response({"error": str(exc) or "GitHub"}, status=502)
    latest = str(data.get("sha") or "") if isinstance(data, dict) else ""
    if not latest:
        return web.json_response({"error": "GitHub"}, status=502)
    return web.json_response(
        {
            "current": current,
            "latest": latest,
            "update_available": bool(current) and current != latest,
            "url": _UPDATE_REPO_URL,
        }
    )


@routes.get("/tchat_comfy/prompts")
async def tchat_comfy_get_prompts(request):
    return web.json_response({"prompts": load_prompts()})


@routes.post("/tchat_comfy/prompts")
async def tchat_comfy_save_prompt(request):
    """Save a named system prompt, or delete it when ``action`` says so."""
    config = load_config()
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 - reported as a missing name below
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    name = str(payload.get("name") or "").strip()[:_PROMPT_NAME_LIMIT]
    if not name:
        return web.json_response({"error": _ui_text("prompt_name_missing", config)}, status=400)
    prompts = load_prompts()
    if str(payload.get("action") or "save") == "delete":
        prompts.pop(name, None)
    else:
        prompts[name] = str(payload.get("text") or "")[:_SYSTEM_PROMPT_LIMIT]
    save_prompts(prompts)
    return web.json_response({"prompts": prompts})


@routes.get("/tchat_comfy/chat_history")
async def tchat_comfy_get_chat_history(request):
    return web.json_response(load_chat_history())


@routes.post("/tchat_comfy/chat_history")
async def tchat_comfy_save_chat_history(request):
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 - an empty body clears the history
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    if str(payload.get("action") or "save") == "clear":
        return web.json_response(save_chat_history([], {}))
    return web.json_response(save_chat_history(payload.get("messages"), payload.get("tokens")))


_H3_LOCK = threading.Lock()
_H3_CAPTURE = {"stamp": 0, "images": [], "audios": [], "has_video": False, "layout": {"pictures": 0, "videos": [], "audios": []}}
_TCHAT_LOCK = threading.Lock()
_TCHAT_CAPTURE = {"stamp": 0, "images": [], "audios": [], "has_video": False, "layout": {"pictures": 0, "videos": [], "audios": []}}
_H3_HOOKED = False
_H3_MAX_IMAGES = 12
_H3_MAX_FRAMES = 3
_H3_IMAGE_SIDE = 1280
_H3_FRAME_SIDE = 1024
_H3_AUDIO_SECONDS = 120


def _h3_pil_to_data_url(image, max_side):
    from PIL import Image

    image = image.convert("RGB")
    width, height = image.size
    longest = max(width, height)
    if longest > max_side:
        scale = max_side / float(longest)
        image = image.resize((max(1, int(width * scale)), max(1, int(height * scale))), Image.LANCZOS)
    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=85)
    return "data:image/jpeg;base64," + base64.b64encode(buffer.getvalue()).decode("ascii")


def _h3_frame_to_data_url(frame, max_side):
    import numpy as np
    from PIL import Image

    arr = frame.detach().float().cpu().numpy() if hasattr(frame, "detach") else np.asarray(frame)
    arr = np.asarray(arr, dtype=np.float32)
    if arr.ndim == 4:
        arr = arr[0]
    if arr.ndim == 2:
        arr = arr[:, :, None]
    if arr.shape[-1] == 1:
        arr = np.repeat(arr, 3, axis=-1)
    if arr.shape[-1] > 3:
        arr = arr[:, :, :3]
    arr = (np.clip(arr, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8)
    return _h3_pil_to_data_url(Image.fromarray(arr, "RGB"), max_side)


def _h3_audio_to_base64(audio):
    import numpy as np

    if not isinstance(audio, dict):
        return None
    waveform = audio.get("waveform")
    sample_rate = int(audio.get("sample_rate") or 0)
    if waveform is None or sample_rate <= 0:
        return None
    data = waveform.detach().float().cpu().numpy() if hasattr(waveform, "detach") else np.asarray(waveform)
    data = np.asarray(data, dtype=np.float32)
    if data.ndim == 3:
        data = data[0]
    if data.ndim == 2:
        data = data.mean(axis=0)
    data = data.reshape(-1)
    if not data.size:
        return None
    target = 16000
    if sample_rate != target:
        length = max(1, int(round(len(data) * target / float(sample_rate))))
        positions = np.linspace(0.0, len(data) - 1, length)
        data = np.interp(positions, np.arange(len(data)), data).astype(np.float32)
    limit = _H3_AUDIO_SECONDS * target
    if len(data) > limit:
        data = data[:limit]
    pcm = (np.clip(data, -1.0, 1.0) * 32767.0).astype(np.int16)
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(target)
        handle.writeframes(pcm.tobytes())
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def _empty_h3_layout():
    return {"pictures": 0, "videos": [], "audios": []}


def _capture_h3_bundle(bundle, store=None, lock=None):
    """Keep the media carried by a Fantastic H3 'references' bundle."""
    if not isinstance(bundle, dict):
        return
    store = _H3_CAPTURE if store is None else store
    lock = _H3_LOCK if lock is None else lock
    images = []
    layout = _empty_h3_layout()
    has_video = False
    for item in bundle.get("pictures") or []:
        if item is None or len(images) >= _H3_MAX_IMAGES:
            continue
        try:
            images.append(_h3_frame_to_data_url(item, _H3_IMAGE_SIDE))
            layout["pictures"] += 1
        except Exception:  # noqa: BLE001 - one bad picture must not break the run
            log.exception("Tchat Comfy: could not read a Fantastic H3 picture")
    for item in bundle.get("videos") or []:
        if item is None:
            continue
        entry = {"frames": 0, "audio": None}
        video_number = len(layout["videos"]) + 1
        layout["videos"].append(entry)
        has_video = True
        if len(images) >= _H3_MAX_IMAGES:
            continue
        try:
            total = int(item.shape[0]) if hasattr(item, "shape") else len(item)
            if total <= 0:
                continue
            count = min(_H3_MAX_FRAMES, total, _H3_MAX_IMAGES - len(images))
            picks = [0] if count <= 1 else [round(index * (total - 1) / (count - 1)) for index in range(count)]
            for pick in picks:
                images.append(_h3_frame_to_data_url(item[pick], _H3_FRAME_SIDE))
                entry["frames"] += 1
        except Exception:  # noqa: BLE001
            log.exception("Tchat Comfy: could not read a Fantastic H3 video")
    audios = []
    for key, prefix in (("video_audios", "video_audio"), ("audios", "audio")):
        for index, item in enumerate(bundle.get(key) or [], 1):
            if not isinstance(item, dict):
                continue
            try:
                encoded = _h3_audio_to_base64(item)
            except Exception:  # noqa: BLE001
                log.exception("Tchat Comfy: could not read a Fantastic H3 audio")
                encoded = None
            if encoded:
                name = f"{prefix}_{index}"
                audios.append({"name": name, "data": encoded})
                if prefix == "video_audio":
                    layout["audios"].append({"name": name, "video": index})
                    for video_index, entry in enumerate(layout["videos"], 1):
                        if video_index == index:
                            entry["audio"] = name
                else:
                    layout["audios"].append({"name": name, "video": None})
    if not images and not audios:
        return
    with lock:
        store["stamp"] += 1
        store["images"] = images
        store["audios"] = audios
        store["has_video"] = has_video
        store["layout"] = layout


def capture_tchat_input_bundle(bundle):
    """Keep the media wired into the Tchat Comfy Input node, for the chat panel."""
    _capture_h3_bundle(bundle, _TCHAT_CAPTURE, _TCHAT_LOCK)


def capture_music_duration(duration):
    """Save the song duration the Tchat Comfy Music Prompt node really ran with."""
    try:
        seconds = int(round(float(duration)))
    except (TypeError, ValueError):
        return
    if _MUSIC_DURATION_MIN <= seconds <= _MUSIC_DURATION_MAX:
        if int(load_config().get("music_duration") or 0) != seconds:
            save_config({"music_duration": seconds})


_H3_ITEMS_CACHE = {}


def _h3_media_cmd(binary):
    return shutil.which(binary) or binary


def _h3_annotated_path(reference):
    try:
        path = folder_paths.get_annotated_filepath(str(reference))
    except Exception:  # noqa: BLE001
        return None
    return path if path and os.path.isfile(path) else None


def _h3_ffmpeg_frames(path, start, end, count, max_side):
    """Grab `count` still frames across [start, end] with ffmpeg."""
    span = max(0.05, end - start)
    frames = []
    for index in range(count):
        when = start + span * (index + 0.5) / count
        cmd = [
            _h3_media_cmd("ffmpeg"), "-v", "error", "-ss", f"{when:.3f}", "-i", path,
            "-frames:v", "1", "-vf",
            f"scale={max_side}:{max_side}:force_original_aspect_ratio=decrease:force_divisible_by=2",
            "-f", "image2pipe", "-vcodec", "mjpeg", "-q:v", "3", "pipe:1",
        ]
        try:
            done = subprocess.run(cmd, capture_output=True, timeout=40, check=False)
        except (OSError, subprocess.TimeoutExpired):
            continue
        if done.returncode == 0 and done.stdout:
            frames.append("data:image/jpeg;base64," + base64.b64encode(done.stdout).decode("ascii"))
    return frames


def _h3_ffmpeg_audio(path, start, end):
    """Decode the soundtrack or an audio file to 16 kHz mono WAV (base64)."""
    span = end - start
    if span <= 0:
        return None
    span = min(span, float(_H3_AUDIO_SECONDS))
    # Write to a real file so ffmpeg seeks back and fills the WAV header sizes:
    # on a pipe it leaves 0xFFFFFFFF sizes that llama.cpp refuses to read.
    handle, temp_path = tempfile.mkstemp(prefix="tchat_comfy_h3_", suffix=".wav")
    os.close(handle)
    try:
        cmd = [
            _h3_media_cmd("ffmpeg"), "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{span:.3f}",
            "-i", path, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", temp_path,
        ]
        done = subprocess.run(cmd, capture_output=True, timeout=120, check=False)
        if done.returncode != 0 or not os.path.isfile(temp_path):
            return None
        with open(temp_path, "rb") as audio_file:
            raw = audio_file.read()
        if len(raw) <= 44:
            return None
        return base64.b64encode(raw).decode("ascii")
    except (OSError, subprocess.TimeoutExpired):
        return None
    finally:
        try:
            os.remove(temp_path)
        except OSError:
            pass


def _h3_duration(path):
    cmd = [
        _h3_media_cmd("ffprobe"), "-v", "error", "-show_entries", "format=duration",
        "-of", "default=nw=1:nk=1", path,
    ]
    try:
        done = subprocess.run(cmd, capture_output=True, timeout=30, check=False)
        return float(done.stdout.decode("utf-8", "replace").strip() or 0)
    except (OSError, subprocess.TimeoutExpired, ValueError):
        return 0.0


def _h3_decode_items(items):
    """Read the media listed in a Fantastic H3 Media Loader's state."""
    from PIL import Image

    images, audios = [], []
    layout = _empty_h3_layout()
    has_video = False
    video_audios = 0
    audios_count = 0
    for item in items:
        if not isinstance(item, dict) or item.get("enabled") is False:
            continue
        kind = item.get("kind")
        path = _h3_annotated_path(item.get("file"))
        if not path:
            continue
        trim = item.get("trim") if isinstance(item.get("trim"), dict) else {}

        def number(value, fallback):
            try:
                return float(value)
            except (TypeError, ValueError):
                return fallback

        if kind == "picture":
            if len(images) >= _H3_MAX_IMAGES:
                continue
            try:
                with Image.open(path) as image:
                    images.append(_h3_pil_to_data_url(image, _H3_IMAGE_SIDE))
                    layout["pictures"] += 1
            except Exception:  # noqa: BLE001
                log.exception("Tchat Comfy: could not read picture %s", item.get("file"))
            continue
        if kind not in ("video", "audio"):
            continue
        total = _h3_duration(path) or number(item.get("duration"), 0.0)
        start = max(0.0, number(trim.get("start"), 0.0))
        end = number(trim.get("end"), total) or total
        if total > 0:
            end = min(end if end > 0 else total, total)
        if end <= start:
            end = total if total > start else start + 1.0
        if kind == "video":
            has_video = True
            entry = {"frames": 0, "audio": None}
            video_number = len(layout["videos"]) + 1
            layout["videos"].append(entry)
            room = _H3_MAX_IMAGES - len(images)
            if room > 0:
                frames = _h3_ffmpeg_frames(path, start, end, min(_H3_MAX_FRAMES, room), _H3_FRAME_SIDE)
                images.extend(frames)
                entry["frames"] = len(frames)
            if not item.get("has_audio"):
                continue
            mode = str(item.get("audio_mode") or "paired")
            if mode == "off":
                continue
            encoded = _h3_ffmpeg_audio(path, start, end)
            if not encoded:
                continue
            if mode == "paired":
                video_audios += 1
                name = f"video_audio_{video_audios}"
                audios.append({"name": name, "data": encoded})
                entry["audio"] = name
                layout["audios"].append({"name": name, "video": video_number})
            else:
                audios_count += 1
                name = f"audio_{audios_count}"
                audios.append({"name": name, "data": encoded})
                layout["audios"].append({"name": name, "video": None})
            continue
        encoded = _h3_ffmpeg_audio(path, start, end)
        if not encoded:
            continue
        audios_count += 1
        name = f"audio_{audios_count}"
        audios.append({"name": name, "data": encoded})
        layout["audios"].append({"name": name, "video": None})
    return {"images": images, "audios": audios, "has_video": has_video, "layout": layout}


def _h3_media_from_items(items):
    payload = json.dumps(items, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    key = hashlib.md5(payload.encode("utf-8")).hexdigest()
    if key in _H3_ITEMS_CACHE:
        result = _H3_ITEMS_CACHE[key]
    else:
        result = _h3_decode_items(items)
        result["stamp"] = "m" + key[:12]
        _H3_ITEMS_CACHE[key] = result
        if len(_H3_ITEMS_CACHE) > 16:
            _H3_ITEMS_CACHE.pop(next(iter(_H3_ITEMS_CACHE)))
    return result


def _h3_native_bundle(audios, video_audios):
    """Audios given to the native MiniMax H3 reference node, grouped like the node inputs."""
    bundle = {}
    for key, group in (("audios", audios), ("video_audios", video_audios)):
        if not isinstance(group, dict):
            continue
        items = [group[name] for name in sorted(group.keys()) if isinstance(group[name], dict)]
        if items:
            bundle[key] = items
    return bundle


def _ensure_h3_hook():
    """Wrap the Fantastic H3 builder, media loader and native H3 reference node."""
    global _H3_HOOKED
    if _H3_HOOKED:
        return
    try:
        import nodes as comfy_nodes
    except Exception:  # noqa: BLE001 - outside ComfyUI there is nothing to hook
        return
    mapping = getattr(comfy_nodes, "NODE_CLASS_MAPPINGS", None) or {}
    native = mapping.get("MiniMaxH3ReferenceToVideo")
    native_execute = getattr(native, "execute", None) if native is not None else None
    if native_execute is not None and not getattr(native_execute, "_tchat_comfy_hook", False):
        def make_native_wrapper(function):
            def wrapper(cls, *args, **kwargs):
                result = function(cls, *args, **kwargs)
                try:
                    if not load_config().get("h3_input"):
                        bundle = _h3_native_bundle(kwargs.get("ref_audios"), kwargs.get("ref_video_audios"))
                        if bundle:
                            _capture_h3_bundle(bundle)
                except Exception:  # noqa: BLE001 - never break the workflow run
                    log.exception("Tchat Comfy: native MiniMax H3 audio capture failed")
                return result

            wrapper._tchat_comfy_hook = True
            return wrapper

        native.execute = classmethod(make_native_wrapper(native_execute.__func__))
    targets = (("MiniMaxH3PromptBuilder", "build", True), ("MiniMaxH3MediaLoader", "load", False))
    hooked = False
    for class_name, func_name, is_builder in targets:
        cls = mapping.get(class_name)
        if cls is None:
            continue
        original = getattr(cls, func_name, None)
        if original is None or getattr(original, "_tchat_comfy_hook", False):
            continue

        def make_wrapper(function, builder):
            def wrapper(self, *args, **kwargs):
                result = function(self, *args, **kwargs)
                try:
                    if load_config().get("h3_input"):
                        bundle = None
                        if isinstance(result, (tuple, list)):
                            bundle = result[-2] if builder and len(result) >= 2 else (result[0] if result else None)
                        if isinstance(bundle, dict):
                            _capture_h3_bundle(bundle)
                except Exception:  # noqa: BLE001 - never break the workflow run
                    log.exception("Tchat Comfy: Fantastic H3 capture failed")
                return result

            wrapper._tchat_comfy_hook = True
            return wrapper

        setattr(cls, func_name, make_wrapper(original, is_builder))
        hooked = True
    if hooked:
        _H3_HOOKED = True


_LAUNCHED = {}
_LAUNCHED_LOGS = {}
_LAUNCHED_RUNTIME = {}
_SERVER_LOG_LIMIT = 200_000


def _server_log_path():
    return os.path.join(_user_data_dir(), "server_log.txt")


def _launch_script_path(script):
    path = os.path.expanduser(str(script).strip().strip('"'))
    if not os.path.isabs(path):
        path = os.path.join(folder_paths.base_path, path)
    return os.path.abspath(path)


@routes.get("/tchat_comfy/server_log")
async def tchat_comfy_server_log(request):
    """Tail of the model server log, for the chat's terminal popup."""
    path = _server_log_path()
    running = any(process.poll() is None for process in _LAUNCHED.values())
    text = ""
    try:
        with open(path, "rb") as handle:
            handle.seek(0, os.SEEK_END)
            size = handle.tell()
            handle.seek(max(0, size - _SERVER_LOG_LIMIT))
            raw = handle.read()
        text = raw.decode("utf-8", "replace")
    except FileNotFoundError:
        text = ""
    except OSError as exc:
        text = str(exc)
    text = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", text)
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    return web.json_response({"text": text, "running": running, "path": path})


@routes.post("/tchat_comfy/launch")
async def tchat_comfy_launch(request):
    """Start the .bat that runs the model server, for people who keep one aside."""
    config = load_config()
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 - an empty body falls back to the setting
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    script = str(payload.get("script") or config.get("launch_script") or "").strip()
    if not script:
        return web.json_response({"error": _ui_text("launch_no_script", config)}, status=400)
    path = _launch_script_path(script)
    if os.path.splitext(path)[1].lower() not in (".bat", ".cmd", ".exe"):
        return web.json_response(
            {"error": _ui_text("launch_bad_type", config, path=path)}, status=400
        )
    if not os.path.isfile(path):
        return web.json_response({"error": _ui_text("launch_missing", config, path=path)}, status=400)
    runtime = ""
    if os.path.basename(path).lower() == "start_tchatcomfy.bat":
        runtime = _runtime_for_config_model(config)
        if not _llama_installed(runtime):
            if os.name != "nt":
                return web.json_response({"error": _ui_text("llama_windows_only", config)}, status=400)
            # The model needs another llama.cpp build: install it without asking.
            installed = await asyncio.to_thread(_ensure_runtime, runtime, config)
            if not installed:
                state = _download_state()
                return web.json_response(
                    {"error": _ui_text("launch_no_llama", config, error=state.get("error") or runtime)},
                    status=400,
                )
    running = _LAUNCHED.get(path)
    if running is not None and running.poll() is None:
        if not runtime or _LAUNCHED_RUNTIME.get(path) == runtime:
            return web.json_response({"pid": running.pid, "script": path, "running": True})
        # The running server was started with another runtime: restart it for this model.
        _stop_process(running)
    try:
        process = _start_process(path, config, runtime=runtime)
    except web.HTTPInternalServerError as exc:
        return web.json_response({"error": exc.text}, status=500)
    return web.json_response({"pid": process.pid, "script": path, "running": False})


@routes.post("/tchat_comfy/stop")
async def tchat_comfy_stop(request):
    """Stop the model server started by the panel, to free the memory and the port."""
    pids = []
    for process in list(_LAUNCHED.values()):
        try:
            if process.poll() is None:
                _stop_process(process)
                pids.append(process.pid)
        except Exception:  # noqa: BLE001 - keep stopping the other processes
            pass
    if pids:
        log.info("[Tchat Comfy] serveur de modèles fermé (pid %s)", ", ".join(str(pid) for pid in pids))
    return web.json_response({"stopped": bool(pids), "pids": pids})


def _repo_folder(repo):
    """Subfolder of the models folder that holds one repository's files."""
    name = str(repo or "").strip().strip("/").split("/")[-1]
    name = re.sub(r"[^A-Za-z0-9._-]+", "_", name).strip("._-")
    return name or "model"


def _presets_in_folder(folder, in_subfolder):
    """One preset per model file of one folder, its mmproj taken in the same folder."""
    names = sorted(
        name
        for name in os.listdir(folder)
        if name.lower().endswith(".gguf") and "mmproj" not in name.lower()
    )
    if not names:
        return []
    stems = [os.path.splitext(name)[0] for name in names]
    prefix = ""
    if not in_subfolder:
        prefix = os.path.commonprefix(stems)
        prefix = prefix[: prefix.rfind("-") + 1] if "-" in prefix else ""
    projectors = sorted(
        os.path.join(folder, name)
        for name in os.listdir(folder)
        if name.lower().endswith(".gguf") and "mmproj" in name.lower()
    )

    def projector_for(stem):
        """Pick the mmproj whose name shares the most with this model."""
        if len(projectors) == 1:
            return projectors[0]
        wanted = stem.lower()
        best, best_score = "", 0
        for projector in projectors:
            other = os.path.splitext(os.path.basename(projector))[0].lower().split("mmproj")[0].rstrip("-_")
            score = 0
            while score < len(wanted) and score < len(other) and wanted[score] == other[score]:
                score += 1
            if score > best_score:
                best, best_score = projector, score
        return best if best_score >= 4 else ""

    presets = []
    for name, stem in zip(names, stems):
        short = stem[len(prefix):] if prefix and stem.startswith(prefix) else stem
        short = short.replace("-mtp", " (MTP)").strip(" -")
        model_path = os.path.join(folder, name)
        mmproj = projector_for(stem)
        presets.append(
            {
                "name": short or stem,
                "model": model_path,
                "mmproj": mmproj,
                # The llama.cpp build this model needs (PrismML fork or official).
                "runtime": _runtime_for_model(model_path, mmproj),
            }
        )
    return presets


def _scan_presets(folder):
    """Presets from the models folder and from each of its subfolders."""
    if not os.path.isdir(folder):
        return []
    presets = _presets_in_folder(folder, False)
    subfolders = sorted(
        name
        for name in os.listdir(folder)
        if os.path.isdir(os.path.join(folder, name)) and not name.startswith(".")
    )
    for subfolder in subfolders:
        presets.extend(_presets_in_folder(os.path.join(folder, subfolder), True))
    return presets


def _write_ini(presets):
    """Rewrite the router presets, keeping the previous file as a ``.bak``."""
    path = _ini_path()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.path.isfile(path):
        try:
            import shutil

            shutil.copyfile(path, path + ".bak")
        except OSError:
            pass
    lines = [
        "; Tchat Comfy: llama.cpp router presets.",
        "; Written by the panel's button from the models folder, one section per model.",
        "",
        "version = 1",
        "",
    ]
    used = set()
    for preset in presets:
        name = preset["name"]
        index = 2
        while name in used:
            name = "%s-%d" % (preset["name"], index)
            index += 1
        used.add(name)
        lines.append("[%s]" % name)
        lines.append("model = %s" % preset["model"].replace("\\", "/"))
        if preset["mmproj"]:
            lines.append("mmproj = %s" % preset["mmproj"].replace("\\", "/"))
        # The MTP draft head only exists on the -mtp files; any other model
        # (Gemma 4, the plain PTQ1_0) fails to load with speculative decoding.
        model_name = os.path.basename(preset["model"]).lower()
        lines.append("spec-type = %s" % ("draft-mtp" if "mtp" in model_name else "none"))
        lines.append("")
    with open(path, "w", encoding="utf-8", newline="\r\n") as handle:
        handle.write("\n".join(lines))
    return path


def _start_process(path, config, runtime=""):
    flags = 0
    if os.name == "nt":
        # No console window: llama-server writes to a log file shown by the chat's terminal icon.
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) | getattr(
            subprocess, "CREATE_NEW_PROCESS_GROUP", 0
        )
    # The launcher reads the context from here, so the panel's 64k / 32k / 16k choice
    # reaches llama-server without editing the .bat.
    env = dict(os.environ)
    env["TCHAT_COMFY_CTX"] = str(_nearest_ctx(config.get("ctx_size")))
    # Same for the vision projector: 1 keeps it in system RAM, 0 puts it on the GPU.
    env["TCHAT_COMFY_MMPROJ_OFFLOAD"] = "0" if config.get("mmproj_offload") is False else "1"
    # Runtime build: the launcher picks launcher/llama-<runtime> (prism or mainline).
    env["TCHAT_COMFY_RUNTIME"] = runtime or "prism"
    log_path = _server_log_path()
    try:
        os.makedirs(os.path.dirname(log_path), exist_ok=True)
        log_file = open(log_path, "wb")
    except OSError:
        log_file = None
    previous = _LAUNCHED_LOGS.pop(path, None)
    if previous is not None:
        try:
            previous.close()
        except OSError:
            pass
    output = {}
    if log_file is not None:
        output = {"stdout": log_file, "stderr": subprocess.STDOUT}
    try:
        process = subprocess.Popen(
            [path],
            cwd=os.path.dirname(path) or None,
            env=env,
            stdin=subprocess.DEVNULL,
            creationflags=flags,
            close_fds=True,
            **output,
        )
    except OSError as exc:
        if log_file is not None:
            log_file.close()
        raise web.HTTPInternalServerError(
            text=_ui_text("launch_failed", config, error=str(exc))
        )
    if log_file is not None:
        _LAUNCHED_LOGS[path] = log_file
    _LAUNCHED[path] = process
    _LAUNCHED_RUNTIME[path] = runtime or "prism"
    _assign_to_job(process)
    return process


_JOB_HANDLE = None
_JOB_TRIED = False


def _kill_on_close_job():
    """Windows job object with kill-on-close, or None when not available.

    The system closes the job when ComfyUI ends (even on a hard close of the
    console window) and then stops every process in it: the .bat and its
    llama-server children.
    """
    global _JOB_HANDLE, _JOB_TRIED
    if _JOB_TRIED:
        return _JOB_HANDLE
    _JOB_TRIED = True
    if os.name != "nt":
        return None
    try:
        import ctypes
        from ctypes import wintypes

        class IO_COUNTERS(ctypes.Structure):
            _fields_ = [
                ("ReadOperationCount", ctypes.c_ulonglong),
                ("WriteOperationCount", ctypes.c_ulonglong),
                ("OtherOperationCount", ctypes.c_ulonglong),
                ("ReadTransferCount", ctypes.c_ulonglong),
                ("WriteTransferCount", ctypes.c_ulonglong),
                ("OtherTransferCount", ctypes.c_ulonglong),
            ]

        class JOBOBJECT_BASIC_LIMIT_INFORMATION(ctypes.Structure):
            _fields_ = [
                ("PerProcessUserTimeLimit", ctypes.c_longlong),
                ("PerJobUserTimeLimit", ctypes.c_longlong),
                ("LimitFlags", wintypes.DWORD),
                ("MinimumWorkingSetSize", ctypes.c_size_t),
                ("MaximumWorkingSetSize", ctypes.c_size_t),
                ("ActiveProcessLimit", wintypes.DWORD),
                ("Affinity", ctypes.c_size_t),
                ("PriorityClass", wintypes.DWORD),
                ("SchedulingClass", wintypes.DWORD),
            ]

        class JOBOBJECT_EXTENDED_LIMIT_INFORMATION(ctypes.Structure):
            _fields_ = [
                ("BasicLimitInformation", JOBOBJECT_BASIC_LIMIT_INFORMATION),
                ("IoInfo", IO_COUNTERS),
                ("ProcessMemoryLimit", ctypes.c_size_t),
                ("JobMemoryLimit", ctypes.c_size_t),
                ("PeakProcessMemoryUsed", ctypes.c_size_t),
                ("PeakJobMemoryUsed", ctypes.c_size_t),
            ]

        kernel32 = ctypes.windll.kernel32
        kernel32.CreateJobObjectW.restype = wintypes.HANDLE
        kernel32.CreateJobObjectW.argtypes = [wintypes.LPVOID, wintypes.LPCWSTR]
        handle = kernel32.CreateJobObjectW(None, None)
        if not handle:
            return None
        info = JOBOBJECT_EXTENDED_LIMIT_INFORMATION()
        # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
        info.BasicLimitInformation.LimitFlags = 0x2000
        # JobObjectExtendedLimitInformation = 9
        ok = kernel32.SetInformationJobObject(handle, 9, ctypes.byref(info), ctypes.sizeof(info))
        if not ok:
            kernel32.CloseHandle(handle)
            return None
        _JOB_HANDLE = handle
    except Exception:  # noqa: BLE001 - atexit still stops the server on a normal exit
        _JOB_HANDLE = None
    return _JOB_HANDLE


def _assign_to_job(process):
    """Put a launched process in the kill-on-close job, so it dies with ComfyUI."""
    handle = _kill_on_close_job()
    if not handle or os.name != "nt":
        return
    try:
        import ctypes
        from ctypes import wintypes

        kernel32 = ctypes.windll.kernel32
        kernel32.AssignProcessToJobObject.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
        kernel32.AssignProcessToJobObject.restype = wintypes.BOOL
        kernel32.AssignProcessToJobObject(handle, wintypes.HANDLE(int(process._handle)))
    except Exception:  # noqa: BLE001 - the server still runs, atexit stops it on a normal exit
        pass


def _stop_all_launched():
    """Stop every model server this ComfyUI session started (called on exit)."""
    for process in list(_LAUNCHED.values()):
        try:
            if process.poll() is None:
                _stop_process(process)
        except Exception:  # noqa: BLE001 - never block ComfyUI's exit
            pass


atexit.register(_stop_all_launched)


def _stop_process(process):
    """Stop the launcher with everything it started, so the port is free again."""
    try:
        if os.name == "nt":
            subprocess.run(
                ["taskkill", "/PID", str(process.pid), "/T", "/F"], capture_output=True, check=False
            )
        else:
            process.terminate()
    except OSError:
        pass
    try:
        process.wait(timeout=15)
    except (subprocess.TimeoutExpired, OSError):
        pass


def _explorer_window_ids():
    """Return the visible Explorer window handles, or None when not on Windows."""
    if os.name != "nt":
        return None
    try:
        import ctypes
        from ctypes import wintypes

        user32 = ctypes.windll.user32
        user32.IsWindowVisible.argtypes = [wintypes.HWND]
        user32.GetClassNameW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
        proc = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
        found = set()

        def callback(hwnd, _lparam):
            buf = ctypes.create_unicode_buffer(64)
            user32.GetClassNameW(hwnd, buf, 64)
            if buf.value == "CabinetWClass" and user32.IsWindowVisible(hwnd):
                found.add(int(hwnd))
            return True

        user32.EnumWindows(proc(callback), 0)
        return found
    except Exception:  # noqa: BLE001 - keep the folder open even if focus fails
        return None


def _foreground_explorer_window(existing, folder_name):
    """Wait for the Explorer window just opened, then bring it to the front.

    Windows opens a folder from a background process behind the browser (focus
    stealing protection). Restoring the new CabinetWClass window and pressing Alt
    lifts that protection so the folder shows up in front of the user.
    """
    try:
        import ctypes
        from ctypes import wintypes

        user32 = ctypes.windll.user32
        user32.IsWindowVisible.argtypes = [wintypes.HWND]
        user32.GetClassNameW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
        user32.GetWindowTextW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
        user32.ShowWindow.argtypes = [wintypes.HWND, ctypes.c_int]
        user32.SetForegroundWindow.argtypes = [wintypes.HWND]
        user32.BringWindowToTop.argtypes = [wintypes.HWND]
        proc = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

        def windows():
            found = {}

            def callback(hwnd, _lparam):
                buf = ctypes.create_unicode_buffer(64)
                user32.GetClassNameW(hwnd, buf, 64)
                if buf.value == "CabinetWClass" and user32.IsWindowVisible(hwnd):
                    title = ctypes.create_unicode_buffer(260)
                    user32.GetWindowTextW(hwnd, title, 260)
                    found[int(hwnd)] = title.value
                return True

            user32.EnumWindows(proc(callback), 0)
            return found

        target = None
        deadline = time.time() + 4.0
        while time.time() < deadline:
            current = windows()
            new = [h for h in current if h not in existing]
            named = [h for h in new if current[h].lower() == folder_name.lower()]
            if named or new:
                target = (named or new)[0]
                break
            time.sleep(0.15)
        if target is None:
            # Explorer reused a window that was already open on this folder.
            for hwnd, title in windows().items():
                if title.lower() == folder_name.lower():
                    target = hwnd
                    break
        if target is None:
            return
        user32.ShowWindow(target, 9)  # SW_RESTORE
        # A synthetic Alt press lifts the foreground lock of Windows.
        user32.keybd_event(0x12, 0, 0, 0)
        user32.keybd_event(0x12, 0, 2, 0)
        user32.SetForegroundWindow(target)
        user32.BringWindowToTop(target)
    except Exception:  # noqa: BLE001 - the folder is already open, focus is a bonus
        pass


@routes.post("/tchat_comfy/open_folder")
async def tchat_comfy_open_folder(request):
    """Open the models folder, the examples folder or the folder given in ``path``."""
    config = load_config()
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 - a bare click opens the saved folder
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    if payload.get("examples"):
        folder = os.path.join(_NODE_DIR, "examples")
    elif payload.get("path"):
        folder = str(payload.get("path") or "").strip()
    else:
        folder = str(payload.get("models_dir") or config.get("models_dir") or "").strip()
        folder = _launch_script_path(folder) if folder else _default_models_dir()
    if not os.path.isdir(folder):
        return web.json_response(
            {"error": _ui_text("open_folder_missing", config, path=folder)}, status=400
        )
    try:
        if os.name == "nt":
            existing = _explorer_window_ids()
            os.startfile(folder)  # noqa: S606 - opens the user's own models folder
            if existing is not None:
                threading.Thread(
                    target=_foreground_explorer_window,
                    args=(existing, os.path.basename(os.path.normpath(folder))),
                    daemon=True,
                ).start()
        elif sys.platform == "darwin":
            subprocess.Popen(["open", folder])
        else:
            subprocess.Popen(["xdg-open", folder])
    except Exception as exc:  # noqa: BLE001
        return web.json_response(
            {"error": _ui_text("open_folder_failed", config, error=str(exc))}, status=500
        )
    return web.json_response({"path": folder})


# --- Model offers, Hugging Face listing and download ------------------------

BONSAI_REPOS = {
    "normal": "prism-ml/Ternary-Bonsai-2.5-27B-GGUF",
    "heretic": "OS-Software/Ternary-Bonsai-2.5-27B-Uncensored-Heretic-GGUF",
}
GEMMA_REPOS = {
    "normal": "unsloth/gemma-4-E4B-it-GGUF",
    "heretic": "llmfan46/gemma-4-E4B-it-ultra-uncensored-heretic-GGUF",
}


def _models_folder(config, override=""):
    folder = str(override or config.get("models_dir") or "").strip()
    return _launch_script_path(folder) if folder else _default_models_dir()


def _bonsai_offer(flavor):
    if flavor not in BONSAI_REPOS:
        flavor = "normal"
    prefix = (
        "Ternary-Bonsai-2.5-27B-"
        if flavor == "normal"
        else "Ternary-Bonsai-2.5-27B-Uncensored-Heretic-"
    )
    return {
        "repo": BONSAI_REPOS[flavor],
        "mmproj": {"file": "Ternary-Bonsai-2.5-27B-mmproj-Q8_0.gguf", "size": 629246976},
        "weights": [
            {"id": "PTQ1_0", "label": "PTQ1_0 (MTP)", "file": prefix + "PTQ1_0-mtp.gguf", "size": 6232818944},
            {"id": "PQ2_0", "label": "PQ2_0 (MTP)", "file": prefix + "PQ2_0-mtp.gguf", "size": 7492338944},
            {"id": "Q2_0", "label": "Q2_0 (MTP)", "file": prefix + "Q2_0-mtp.gguf", "size": 7912178944},
        ],
    }


def _gemma_offer(flavor):
    if flavor == "heretic":
        return {
            "repo": GEMMA_REPOS["heretic"],
            "weights": [
                {
                    "id": "Q4_K_M",
                    "label": "Q4_K_M",
                    "file": "gemma-4-E4B-it-ultra-uncensored-heretic-Q4_K_M.gguf",
                    "size": 5335289696,
                }
            ],
            "mmproj": {"file": "gemma-4-E4B-it-mmproj-BF16.gguf", "size": 991552000},
        }
    return {
        "repo": GEMMA_REPOS["normal"],
        "weights": [
            {
                "id": "Q4_K_M",
                "label": "Q4_K_M",
                "file": "gemma-4-E4B-it-Q4_K_M.gguf",
                "size": 4977171584,
            }
        ],
        "mmproj": {"file": "mmproj-BF16.gguf", "size": 991552320},
    }


def _file_present(folder, repo, filename, size):
    """True when the file is on disk in its repository subfolder and complete."""
    name = os.path.basename(str(filename or ""))
    if not name:
        return False
    path = os.path.join(folder, _repo_folder(repo), name)
    try:
        actual = os.path.getsize(path)
    except OSError:
        return False
    wanted = int(size or 0)
    return actual > 0 and (wanted <= 0 or actual == wanted)


def _offer_with_presence(offer, folder):
    """Copy of an offer with a ``present`` flag on its files, weights and mmproj."""
    repo = offer.get("repo")
    result = json.loads(json.dumps(offer))
    mmproj = result.get("mmproj")
    if isinstance(mmproj, dict):
        mmproj["present"] = _file_present(folder, repo, mmproj.get("file"), mmproj.get("size"))
    weights = [weight for weight in result.get("weights") or [] if isinstance(weight, dict)]
    for weight in weights:
        weight["present"] = _file_present(folder, repo, weight.get("file"), weight.get("size"))
    mm_ok = not isinstance(mmproj, dict) or mmproj.get("present") is True
    result["present"] = bool(weights) and mm_ok and all(
        weight.get("present") is True for weight in weights
    )
    return result


def _detect_gpu():
    try:
        import torch

        if torch.cuda.is_available():
            props = torch.cuda.get_device_properties(0)
            return str(props.name), int(props.total_memory // (1024 * 1024))
    except Exception:  # noqa: BLE001 - no GPU information is fine
        pass
    return "", 0


def _clean_repo(value):
    """Accept owner/repo or any huggingface.co link to that repository."""
    text = str(value or "").strip()
    text = re.sub(r"^https?://(?:www\.)?huggingface\.co/", "", text, flags=re.I)
    text = text.split("?")[0].split("#")[0].strip("/")
    parts = [part for part in text.split("/") if part]
    if len(parts) >= 2 and parts[0] in ("datasets", "spaces"):
        parts = parts[1:]
    if len(parts) < 2:
        return ""
    owner, name = parts[0], parts[1]
    if any(".." in part or part in (".", "..") for part in (owner, name)):
        return ""
    if not re.match(r"^[A-Za-z0-9._-]+$", owner) or not re.match(r"^[A-Za-z0-9._-]+$", name):
        return ""
    return owner + "/" + name


_DOWNLOAD_LOCK = threading.Lock()
_DOWNLOAD = {
    "active": False,
    "done": False,
    "error": "",
    "index": 0,
    "count": 0,
    "name": "",
    "file_done": 0,
    "file_total": 0,
    "total_done": 0,
    "total_size": 0,
}
# Extra batches asked while a download runs: they start when the current one ends.
_DOWNLOAD_QUEUE = []


def _download_set(**values):
    with _DOWNLOAD_LOCK:
        _DOWNLOAD.update(values)


def _download_state():
    with _DOWNLOAD_LOCK:
        return dict(_DOWNLOAD)


def _download_worker(jobs, token, folder):
    """Download GGUF files to the models folder, one after the other, then any queued batch."""
    try:
        while jobs:
            total_size = sum(int(job.get("size") or 0) for job in jobs)
            done_before = 0
            _download_set(done=False, error="", index=0, total_done=0, total_size=total_size)
            for index, job in enumerate(jobs):
                name = os.path.basename(job["path"])
                # One subfolder per repository, so a model keeps its own mmproj.
                repo_dir = os.path.join(folder, _repo_folder(job.get("repo")))
                os.makedirs(repo_dir, exist_ok=True)
                dest = os.path.join(repo_dir, name)
                part = dest + ".part"
                wanted = int(job.get("size") or 0)
                if os.path.isfile(dest) and os.path.getsize(dest) > 0 and (
                    wanted <= 0 or os.path.getsize(dest) == wanted
                ):
                    done_before += os.path.getsize(dest)
                    _download_set(
                        index=index, name=name, file_done=wanted, file_total=wanted, total_done=done_before
                    )
                    continue
                url = "https://huggingface.co/%s/resolve/main/%s" % (
                    job["repo"],
                    urllib.parse.quote(job["path"]),
                )
                headers = {"User-Agent": "ComfyUI-TchatComfy"}
                if token:
                    headers["Authorization"] = "Bearer " + token
                request = urllib.request.Request(url, headers=headers)
                _download_set(index=index, name=name, file_done=0, file_total=wanted, total_done=done_before)
                done = 0
                with urllib.request.urlopen(request, timeout=60) as response, open(part, "wb") as handle:
                    length = int(response.headers.get("Content-Length") or wanted or 0)
                    if length:
                        _download_set(file_total=length)
                    while True:
                        chunk = response.read(1024 * 512)
                        if not chunk:
                            break
                        handle.write(chunk)
                        done += len(chunk)
                        _download_set(file_done=done, total_done=done_before + done)
                os.replace(part, dest)
                done_before += done
            _download_set(total_done=total_size or done_before, file_done=0)
            with _DOWNLOAD_LOCK:
                jobs = _DOWNLOAD_QUEUE.pop(0) if _DOWNLOAD_QUEUE else []
            if jobs:
                _download_set(
                    done=False,
                    error="",
                    index=0,
                    count=len(jobs),
                    name=os.path.basename(jobs[0]["path"]),
                    file_done=0,
                    file_total=0,
                    total_done=0,
                    total_size=sum(int(job.get("size") or 0) for job in jobs),
                )
        # Refresh the router presets so the new files show up in the panel.
        presets = _scan_presets(folder)
        if presets:
            _write_ini(presets)
            names = [preset["name"] for preset in presets]
            patch = {}
            omni = next((name for name in names if "gemma" in name.lower()), "")
            main = next((name for name in names if "gemma" not in name.lower()), "")
            if main:
                patch["model"] = main
            if omni:
                patch["omni_model"] = omni
            if patch:
                save_config(patch)
            # Install without asking the llama.cpp runtime each new model needs.
            for preset in presets:
                runtime = preset.get("runtime") or "mainline"
                if os.name != "nt" or _llama_installed(runtime):
                    continue
                _download_set(
                    done=False,
                    error="",
                    index=0,
                    count=1,
                    name="llama.cpp (%s)" % runtime,
                    file_done=0,
                    file_total=0,
                    total_done=0,
                    total_size=0,
                )
                try:
                    _install_runtime(runtime, _llama_default_build(load_config()))
                except Exception as exc:  # noqa: BLE001 - reported to the panel
                    _download_set(
                        active=False,
                        done=False,
                        error=_ui_text("llama_install_failed", load_config(), error=str(exc)),
                    )
                    return
        _download_set(active=False, done=True, error="", name="")
    except urllib.error.HTTPError as exc:
        with _DOWNLOAD_LOCK:
            _DOWNLOAD_QUEUE.clear()
        key = "hf_gated" if exc.code in (401, 403) else "download_failed"
        _download_set(active=False, done=False, error=_ui_text(key, load_config(), error=str(exc)))
    except Exception as exc:  # noqa: BLE001 - report any download error to the panel
        with _DOWNLOAD_LOCK:
            _DOWNLOAD_QUEUE.clear()
        _download_set(active=False, done=False, error=_ui_text("download_failed", load_config(), error=str(exc)))


# Two llama.cpp runtimes share the panel, side by side in launcher/llama-<id>:
#  - prism: PrismML fork, the only runtime for Bonsai PQ2_0 / PTQ1_0 and its MTP draft head;
#  - mainline: official llama.cpp, newest architectures and vision projectors
#    (Muse Glimmer 1.5, for example, needs its muse-glimmer-1.5 projector support).
_LLAMA_RUNTIMES = {
    "prism": {
        "dir": os.path.join(_NODE_DIR, "launcher", "llama-prism"),
        "repo": "PrismML-Eng/llama.cpp",
        "label": "PrismML llama.cpp",
    },
    "mainline": {
        "dir": os.path.join(_NODE_DIR, "launcher", "llama-mainline"),
        "repo": "ggml-org/llama.cpp",
        "label": "llama.cpp",
    },
}
_LLAMA_BUILD_SUFFIXES = {
    "cuda": "-bin-win-cuda-12.4-x64.zip",
    "vulkan": "-bin-win-vulkan-x64.zip",
    "cpu": "-bin-win-cpu-x64.zip",
}
_CUDART_SUFFIX = "-bin-win-cuda-12.4-x64.zip"
_GGUF_META_CACHE = {}


def _llama_dir(runtime):
    return _LLAMA_RUNTIMES.get(runtime, _LLAMA_RUNTIMES["prism"])["dir"]


def _llama_server_path(runtime="prism"):
    name = "llama-server.exe" if os.name == "nt" else "llama-server"
    return os.path.join(_llama_dir(runtime), name)


def _llama_installed(runtime="prism"):
    return os.path.isfile(_llama_server_path(runtime))


def _llama_default_build(config):
    gpu, _ = _detect_gpu()
    return "cuda" if gpu else "vulkan"


def _gguf_meta(path):
    """Header metadata of a GGUF file: architecture, name, vision projector type."""
    try:
        stat = os.stat(path)
    except OSError:
        return {}
    key = (path, stat.st_mtime_ns, stat.st_size)
    cached = _GGUF_META_CACHE.get(key)
    if cached is not None:
        return cached
    meta = {}
    try:
        with open(path, "rb") as handle:
            def read(fmt):
                size = struct.calcsize(fmt)
                data = handle.read(size)
                if len(data) != size:
                    raise EOFError
                return struct.unpack(fmt, data)

            def string():
                length = read("<Q")[0]
                if length > 10_000_000:
                    raise ValueError("bad GGUF string")
                return handle.read(length).decode("utf-8", "replace")

            def skip(kind):
                sizes = {0: 1, 1: 1, 2: 2, 3: 2, 4: 4, 5: 4, 6: 4, 7: 1, 10: 8, 11: 8, 12: 8}
                if kind in sizes:
                    handle.seek(sizes[kind], 1)
                    return
                if kind == 8:
                    length = read("<Q")[0]
                    if length > 10_000_000:
                        raise ValueError("bad GGUF string")
                    handle.seek(length, 1)
                    return
                if kind == 9:
                    item, count = read("<IQ")
                    if item in sizes:
                        handle.seek(sizes[item] * count, 1)
                        return
                    if item == 8:
                        for _ in range(min(count, 100_000)):
                            skip(8)
                        return
                    raise ValueError("bad GGUF array")
                raise ValueError("bad GGUF type")

            if handle.read(4) != b"GGUF":
                raise ValueError("not GGUF")
            read("<I")
            _tensors, kv_count = read("<QQ")
            for _ in range(min(kv_count, 4096)):
                name = string()
                kind = read("<I")[0]
                if kind == 8:
                    meta[name] = string()
                else:
                    skip(kind)
                if name.startswith("tokenizer."):
                    break
    except Exception:  # noqa: BLE001 - a broken header only means "unknown model"
        meta = {}
    _GGUF_META_CACHE[key] = meta
    return meta


def _runtime_for_model(model_path, mmproj_path=""):
    """llama.cpp runtime a GGUF model needs: "prism" or "mainline".

    PrismML fork: Bonsai ternary models (PQ2_0 / PTQ1_0, MTP draft head).
    Official llama.cpp: everything else, including the newest architectures and
    vision projectors such as muse-glimmer-1.5 (Muse Glimmer 1.5).
    """
    model_path = str(model_path or "")
    mmproj_path = str(mmproj_path or "")
    text = (os.path.basename(model_path) + " " + os.path.basename(mmproj_path)).lower()
    meta = _gguf_meta(model_path) if model_path.lower().endswith(".gguf") else {}
    arch = str(meta.get("general.architecture") or "").lower()
    title = str(meta.get("general.name") or "").lower()
    if mmproj_path.lower().endswith(".gguf"):
        projector = _gguf_meta(mmproj_path)
        vision = str(
            projector.get("clip.vision.projector_type") or projector.get("clip.projector_type") or ""
        ).lower()
        if "muse-glimmer" in vision and "1.5" in vision:
            return "mainline"
    if arch == "bonsai" or "bonsai" in title:
        return "prism"
    for marker in ("bonsai", "ternary", "pq2_0", "ptq1_0", "prism"):
        if marker in text:
            return "prism"
    return "mainline"


def _runtime_for_config_model(config, presets=None):
    """Runtime needed by the model selected in the panel."""
    try:
        if presets is None:
            presets = _scan_presets(_models_folder(config))
    except Exception:  # noqa: BLE001 - fall back to the setup default
        presets = []
    wanted = str(config.get("model") or "").strip()
    preset = next((item for item in presets if item.get("name") == wanted), None)
    if preset is None and presets:
        preset = presets[0]
    if preset is None:
        return "prism"
    return preset.get("runtime") or "mainline"


def _llama_release_assets(runtime, build):
    """Newest release of one llama.cpp repository that holds the Windows zip files for this build."""
    info = _LLAMA_RUNTIMES.get(runtime) or _LLAMA_RUNTIMES["prism"]
    suffix = _LLAMA_BUILD_SUFFIXES.get(build) or _LLAMA_BUILD_SUFFIXES["cpu"]
    url = "https://api.github.com/repos/%s/releases?per_page=10" % info["repo"]
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "ComfyUI-TchatComfy", "Accept": "application/vnd.github+json"},
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        releases = json.load(response)
    for release in releases or []:
        if not isinstance(release, dict):
            continue
        assets = {
            str(asset.get("name") or ""): asset
            for asset in release.get("assets") or []
            if isinstance(asset, dict) and asset.get("name")
        }
        picked = []
        for name, asset in assets.items():
            if not name.endswith(suffix):
                continue
            if runtime == "prism":
                if not name.startswith("llama-prism-"):
                    continue
            elif not name.startswith("llama-") or name.startswith("llama-prism-"):
                continue
            picked.append(asset)
            break
        if picked and build == "cuda":
            cudart = next(
                (
                    asset
                    for name, asset in assets.items()
                    if name.startswith("cudart-") and name.endswith(_CUDART_SUFFIX)
                ),
                None,
            )
            if cudart is not None:
                picked.append(cudart)
        if picked:
            return str(release.get("tag_name") or ""), picked
    return "", []


def _unpack_zip(archive_path, dest):
    """Extract one zip into dest; a single top-level folder is flattened."""
    temp = tempfile.mkdtemp(prefix="tchat_comfy_unzip_")
    try:
        with zipfile.ZipFile(archive_path) as archive:
            archive.extractall(temp)
        entries = os.listdir(temp)
        root = temp
        if len(entries) == 1 and os.path.isdir(os.path.join(temp, entries[0])):
            root = os.path.join(temp, entries[0])
        for entry in os.listdir(root):
            source = os.path.join(root, entry)
            target = os.path.join(dest, entry)
            if os.path.isdir(target) and os.path.isdir(source):
                shutil.rmtree(target, ignore_errors=True)
            elif os.path.isfile(target):
                os.remove(target)
            shutil.move(source, target)
    finally:
        shutil.rmtree(temp, ignore_errors=True)


def _install_runtime(runtime, build):
    """Download one llama.cpp runtime and extract it into launcher/llama-<runtime>."""
    tag, assets = _llama_release_assets(runtime, build)
    if not assets:
        raise RuntimeError("no Windows release found for %s (%s)" % (runtime, build))
    target_dir = _llama_dir(runtime)
    # A running llama-server keeps its executables and DLLs locked on Windows.
    for path, process in list(_LAUNCHED.items()):
        if _LAUNCHED_RUNTIME.get(path) == runtime and process.poll() is None:
            _stop_process(process)
    temp = tempfile.mkdtemp(prefix="tchat_comfy_llama_")
    try:
        total_size = sum(int(asset.get("size") or 0) for asset in assets)
        os.makedirs(target_dir, exist_ok=True)
        done_before = 0
        for index, asset in enumerate(assets):
            name = str(asset.get("name") or "")
            zip_path = os.path.join(temp, name)
            wanted = int(asset.get("size") or 0)
            _download_set(
                index=index,
                count=len(assets),
                name="%s (%s)" % (name, tag or runtime),
                file_done=0,
                file_total=wanted,
                total_done=done_before,
                total_size=total_size,
            )
            request = urllib.request.Request(
                str(asset.get("browser_download_url") or ""),
                headers={"User-Agent": "ComfyUI-TchatComfy"},
            )
            done = 0
            with urllib.request.urlopen(request, timeout=120) as response, open(zip_path, "wb") as handle:
                while True:
                    chunk = response.read(1024 * 512)
                    if not chunk:
                        break
                    handle.write(chunk)
                    done += len(chunk)
                    _download_set(file_done=done, total_done=done_before + done)
            _unpack_zip(zip_path, target_dir)
            done_before += done
        _download_set(total_done=total_size or done_before, file_done=0)
    finally:
        shutil.rmtree(temp, ignore_errors=True)


def _llama_install_worker(runtime, build):
    try:
        _install_runtime(runtime, build)
        _download_set(active=False, done=True, error="", name="")
    except Exception as exc:  # noqa: BLE001 - report any install error to the panel
        _download_set(
            active=False,
            done=False,
            error=_ui_text("llama_install_failed", load_config(), error=str(exc)),
        )


def _ensure_runtime(runtime, config):
    """Install a missing runtime once, waiting for another running download first."""
    runtime = runtime if runtime in _LLAMA_RUNTIMES else "mainline"
    if _llama_installed(runtime):
        return True
    if os.name != "nt":
        return False
    started = False
    deadline = time.time() + 3600
    while time.time() < deadline:
        if _llama_installed(runtime):
            return True
        with _DOWNLOAD_LOCK:
            if not _DOWNLOAD["active"]:
                _DOWNLOAD.update(
                    {
                        "active": True,
                        "done": False,
                        "error": "",
                        "index": 0,
                        "count": 1,
                        "name": "llama.cpp (%s)" % runtime,
                        "file_done": 0,
                        "file_total": 0,
                        "total_done": 0,
                        "total_size": 0,
                    }
                )
                started = True
                break
        time.sleep(1.0)
    if not started:
        return _llama_installed(runtime)
    try:
        _install_runtime(runtime, _llama_default_build(config))
        ok = _llama_installed(runtime)
        _download_set(active=False, done=True, error="", name="")
        return ok
    except Exception as exc:  # noqa: BLE001 - reported to the panel and to the caller
        _download_set(
            active=False,
            done=False,
            error=_ui_text("llama_install_failed", config, error=str(exc)),
        )
        return False


async def _ensure_server_runtime(model, config):
    """Start or restart the panel's llama-server with the runtime the model needs."""
    script = str(config.get("launch_script") or "").strip()
    if not script:
        return
    path = _launch_script_path(script)
    if os.path.basename(path).lower() != "start_tchatcomfy.bat" or not os.path.isfile(path):
        return
    runtime = _runtime_for_config_model(config)
    if not _llama_installed(runtime):
        if os.name != "nt":
            return
        installed = await asyncio.to_thread(_ensure_runtime, runtime, config)
        if not installed:
            state = _download_state()
            raise web.HTTPBadGateway(
                text=_ui_text("launch_no_llama", config, error=state.get("error") or runtime)
            )
    process = _LAUNCHED.get(path)
    if process is None or process.poll() is not None:
        # A server started by hand is left alone: the panel does not own it.
        try:
            async with ClientSession(timeout=ClientTimeout(total=4)) as probe:
                await _fetch_models(probe, config["base_url"], config)
            return
        except Exception:  # noqa: BLE001 - nothing answers: the panel starts its own server
            pass
    elif _LAUNCHED_RUNTIME.get(path) == runtime:
        return
    else:
        # Another llama.cpp build serves the previous model: switch to the right one.
        _stop_process(process)
    try:
        _start_process(path, config, runtime=runtime)
    except web.HTTPInternalServerError:
        return
    deadline = time.time() + 180
    while time.time() < deadline:
        await asyncio.sleep(0.5)
        try:
            async with ClientSession(timeout=ClientTimeout(total=4)) as probe:
                await _fetch_models(probe, config["base_url"], config)
            return
        except Exception:  # noqa: BLE001 - the server is still starting
            continue


@routes.post("/tchat_comfy/llama/install")
async def tchat_comfy_llama_install(request):
    """Install one llama.cpp runtime (PrismML fork or official llama.cpp)."""
    config = load_config()
    if os.name != "nt":
        return web.json_response({"error": _ui_text("llama_windows_only", config)}, status=400)
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 - an empty body uses the default build
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    runtime = str(payload.get("runtime") or "").strip().lower()
    if runtime not in _LLAMA_RUNTIMES:
        runtime = "prism"
    build = str(payload.get("build") or "").strip().lower()
    if build not in _LLAMA_BUILD_SUFFIXES:
        build = _llama_default_build(config)
    if _llama_installed(runtime):
        return web.json_response({"installed": True, "runtime": runtime})
    with _DOWNLOAD_LOCK:
        if _DOWNLOAD["active"]:
            return web.json_response({"error": _ui_text("hf_busy", config)}, status=409)
        _DOWNLOAD.update(
            {
                "active": True,
                "done": False,
                "error": "",
                "index": 0,
                "count": 2 if build == "cuda" else 1,
                "name": "llama.cpp (%s)" % runtime,
                "file_done": 0,
                "file_total": 0,
                "total_done": 0,
                "total_size": 0,
            }
        )
    threading.Thread(target=_llama_install_worker, args=(runtime, build), daemon=True).start()
    return web.json_response({"started": True, "build": build, "runtime": runtime})


@routes.get("/tchat_comfy/setup")
async def tchat_comfy_setup(request):
    config = load_config()
    folder = _models_folder(config)
    presets = _scan_presets(folder) if os.path.isdir(folder) else []
    gpu, vram = _detect_gpu()
    bonsai = {
        flavor: _offer_with_presence(_bonsai_offer(flavor), folder)
        for flavor in ("normal", "heretic")
    }
    gemma = {
        flavor: _offer_with_presence(_gemma_offer(flavor), folder)
        for flavor in ("normal", "heretic")
    }
    return web.json_response(
        {
            "gpu": gpu,
            "vram_mb": vram,
            "models_dir": folder,
            "has_models": bool(presets),
            "presets": [preset["name"] for preset in presets],
            "recommended": "PQ2_0" if vram >= 15000 else "PTQ1_0",
            "bonsai": bonsai,
            "gemma": gemma,
            "download": _download_state(),
            "llama": {
                "installed": _llama_installed("prism"),
                "build": _llama_default_build(config),
                "dir": _llama_dir("prism"),
                "runtimes": {
                    runtime: {
                        "installed": _llama_installed(runtime),
                        "dir": _llama_dir(runtime),
                        "label": info["label"],
                    }
                    for runtime, info in _LLAMA_RUNTIMES.items()
                },
            },
        }
    )


@routes.get("/tchat_comfy/models/download")
async def tchat_comfy_download_status(request):
    return web.json_response(_download_state())


@routes.post("/tchat_comfy/hf/list")
async def tchat_comfy_hf_list(request):
    config = load_config()
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    repo = _clean_repo(payload.get("repo"))
    if not repo:
        return web.json_response({"error": _ui_text("hf_bad_repo", config)}, status=400)
    token = str(payload.get("token") or config.get("hf_token") or "").strip()
    headers = {"Authorization": "Bearer " + token} if token else {}
    session = ClientSession(timeout=ClientTimeout(total=30))
    try:
        async with session.get(
            "https://huggingface.co/api/models/" + repo + "/tree/main?recursive=true",
            headers=headers,
        ) as response:
            if response.status in (401, 403):
                return web.json_response({"error": _ui_text("hf_gated", config)}, status=400)
            if response.status == 404:
                return web.json_response({"error": _ui_text("hf_not_found", config, repo=repo)}, status=404)
            if response.status != 200:
                return web.json_response(
                    {"error": _ui_text("hf_list_failed", config, status=response.status)}, status=502
                )
            entries = await response.json()
    except (ClientConnectorError, asyncio.TimeoutError, OSError) as exc:
        return web.json_response({"error": _ui_text("hf_list_failed", config, status=str(exc))}, status=502)
    finally:
        await session.close()
    files = [
        {"repo": repo, "path": str(entry.get("path")), "size": int(entry.get("size") or 0)}
        for entry in entries or []
        if isinstance(entry, dict)
        and entry.get("type") == "file"
        and str(entry.get("path") or "").lower().endswith(".gguf")
    ]
    files.sort(key=lambda item: (item["size"], item["path"]))
    if not files:
        return web.json_response({"error": _ui_text("hf_no_gguf", config, repo=repo)}, status=400)
    return web.json_response({"repo": repo, "files": files})


@routes.post("/tchat_comfy/models/download")
async def tchat_comfy_download_models(request):
    config = load_config()
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    jobs = []
    for item in payload.get("files") or []:
        if not isinstance(item, dict):
            continue
        repo = _clean_repo(item.get("repo"))
        path = str(item.get("path") or "").strip()
        if (
            not repo
            or not path.lower().endswith(".gguf")
            or ".." in path
            or path.startswith("/")
            or "\\" in path
        ):
            continue
        jobs.append({"repo": repo, "path": path, "size": int(item.get("size") or 0)})
    if not jobs or len(jobs) > 20:
        return web.json_response({"error": _ui_text("download_invalid", config)}, status=400)
    with _DOWNLOAD_LOCK:
        if _DOWNLOAD["active"]:
            # One download at a time: the extra files wait for the running one to end.
            if len(_DOWNLOAD_QUEUE) >= 5:
                return web.json_response({"error": _ui_text("hf_busy", config)}, status=409)
            _DOWNLOAD_QUEUE.append(jobs)
            return web.json_response({"started": False, "queued": True, "count": len(jobs)})
        _DOWNLOAD.update(
            {
                "active": True,
                "done": False,
                "error": "",
                "index": 0,
                "count": len(jobs),
                "name": os.path.basename(jobs[0]["path"]),
                "file_done": 0,
                "file_total": 0,
                "total_done": 0,
                "total_size": sum(job["size"] for job in jobs),
            }
        )
    token = str(payload.get("token") or config.get("hf_token") or "").strip()
    if payload.get("token") and str(payload.get("token")).strip() != str(config.get("hf_token") or "").strip():
        save_config({"hf_token": token})
    folder = _models_folder(config)
    try:
        os.makedirs(folder, exist_ok=True)
    except OSError as exc:
        _download_set(active=False, error=_ui_text("download_failed", config, error=str(exc)))
        return web.json_response({"error": _ui_text("download_failed", config, error=str(exc))}, status=400)
    threading.Thread(target=_download_worker, args=(jobs, token, folder), daemon=True).start()
    return web.json_response({"started": True, "count": len(jobs)})


@routes.post("/tchat_comfy/models/delete")
async def tchat_comfy_delete_models(request):
    """Delete model files already on disk, then refresh the presets and the config."""
    config = load_config()
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    folder = _models_folder(config)
    targets = []
    for item in payload.get("files") or []:
        if not isinstance(item, dict):
            continue
        repo = _clean_repo(item.get("repo"))
        path = str(item.get("path") or "").strip()
        if (
            not repo
            or not path.lower().endswith(".gguf")
            or ".." in path
            or path.startswith("/")
            or "\\" in path
        ):
            continue
        targets.append(os.path.join(folder, _repo_folder(repo), os.path.basename(path)))
    if not targets:
        return web.json_response({"error": _ui_text("delete_invalid", config)}, status=400)
    with _DOWNLOAD_LOCK:
        if _DOWNLOAD["active"]:
            return web.json_response({"error": _ui_text("delete_busy", config)}, status=409)
    # A running llama-server keeps its model files locked on Windows: stop it first.
    stopped = False
    for process in list(_LAUNCHED.values()):
        if process.poll() is None:
            _stop_process(process)
            stopped = True
    removed = 0
    for dest in targets:
        for candidate in (dest, dest + ".part"):
            try:
                if not os.path.isfile(candidate):
                    continue
                os.remove(candidate)
                if candidate == dest:
                    removed += 1
            except OSError as exc:
                return web.json_response(
                    {"error": _ui_text("delete_failed", config, error=str(exc))}, status=400
                )
    presets = _scan_presets(folder)
    if presets:
        _write_ini(presets)
    names = [preset["name"] for preset in presets]
    patch = {}
    if str(config.get("model") or "") not in names:
        patch["model"] = next(
            (name for name in names if "gemma" not in name.lower()), names[0] if names else ""
        )
    if str(config.get("omni_model") or "") not in names:
        patch["omni_model"] = next((name for name in names if "gemma" in name.lower()), "")
    if patch:
        save_config(patch)
    return web.json_response({"removed": removed, "stopped": stopped, "presets": names})


@routes.post("/tchat_comfy/models/scan")
async def tchat_comfy_scan_models(request):
    """Rewrite the .ini from the models folder, then restart the server on demand."""
    config = load_config()
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 - a bare click scans the saved folder
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    folder = str(payload.get("models_dir") or config.get("models_dir") or "").strip()
    folder = _launch_script_path(folder) if folder else _default_models_dir()
    if not os.path.isdir(folder):
        return web.json_response(
            {"error": _ui_text("models_dir_missing", config, path=folder)}, status=400
        )
    presets = _scan_presets(folder)
    if not presets:
        return web.json_response(
            {"error": _ui_text("presets_empty", config, path=folder)}, status=400
        )
    ini = _write_ini(presets)
    script = str(config.get("launch_script") or "").strip()
    restarted = False
    pid = None
    if script and payload.get("restart", True) is not False:
        path = _launch_script_path(script)
        runtime = ""
        if os.path.basename(path).lower() == "start_tchatcomfy.bat":
            runtime = _runtime_for_config_model(config, presets)
            if not _llama_installed(runtime) and os.name == "nt":
                await asyncio.to_thread(_ensure_runtime, runtime, config)
        running = _LAUNCHED.get(path)
        if running is not None:
            _stop_process(running)
        if os.path.isfile(path) and (not runtime or _llama_installed(runtime)):
            process = _start_process(path, config, runtime=runtime)
            restarted = True
            pid = process.pid
    return web.json_response(
        {
            "ini": ini,
            "presets": [{"name": preset["name"], "model": preset["model"]} for preset in presets],
            "restarted": restarted,
            "pid": pid,
        }
    )


@routes.post("/tchat_comfy/unload")
async def tchat_comfy_unload(request):
    config = load_config()
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 - an empty body is fine
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    model = str(payload.get("model") or config.get("model") or "").strip()
    session = ClientSession(timeout=ClientTimeout(total=30))
    try:
        result = await _unload_model(session, config["base_url"], model, config)
    except ClientConnectorError:
        return web.json_response(
            {"error": _ui_text("connect_error", config, base_url=config["base_url"])}, status=502
        )
    except web.HTTPBadGateway as exc:
        return web.json_response({"error": exc.text}, status=502)
    finally:
        await session.close()
    return web.json_response(result)


@routes.post("/tchat_comfy/chat")
async def tchat_comfy(request):
    payload = await request.json()
    config = load_config()
    messages = payload.get("messages")
    if not isinstance(messages, list) or not messages:
        raise web.HTTPBadRequest(text=_ui_text("messages_missing", config))
    base_url = config["base_url"]
    web_enabled = bool(config["web_enabled"])
    session = ClientSession(timeout=ClientTimeout(total=None, sock_connect=15, sock_read=600))
    try:
        # A model that needs another llama.cpp build gets the right server, without asking.
        await _ensure_server_runtime(str(payload.get("model") or config.get("model") or ""), config)
        model = await _resolve_model(session, base_url, payload.get("model") or config["model"], config)
        profile = _clean_profile(payload.get("profile") if payload.get("profile") is not None else config.get("profile"))
        style = _clean_style(
            payload.get("style")
            if payload.get("style") is not None
            else (config.get("profile_styles") or {}).get(profile, "")
        )
        system_prompt = _system_prompt_for(profile, style, config)
        if web_enabled:
            system_prompt = (system_prompt + "\n\n" + WEB_SYSTEM_HINT).strip()
        duration = _clean_duration(config.get("h3_duration"))
        music_duration = _clean_music_duration(config.get("music_duration"))
        conversation = (
            ([{"role": "system", "content": system_prompt}] if system_prompt else [])
            + _with_duration_reminder(
                _with_style_reminder(messages, style if _profile_prompt(profile) is not None else ""),
                profile,
                duration,
                music_duration,
            )
        )

        response = web.StreamResponse(
            headers={
                "Content-Type": "text/event-stream",
                "Cache-Control": "no-cache",
                "X-Accel-Buffering": "no",
            }
        )
        await response.prepare(request)
        usage = {"prompt_tokens": 0, "completion_tokens": 0, "reasoning_tokens": 0, "rounds": 0}
        collected = []
        try:
            phase = "thinking"
            try:
                models = await _fetch_models(session, base_url, config)
                state = next((m.get("state") for m in models if m.get("id") == model), None)
                # llama.cpp router says "unloaded"/"loading"; LM Studio says "not-loaded"/"loading".
                if state and state not in ("loaded", "sleeping"):
                    phase = "loading"
            except Exception:  # noqa: BLE001 - the status is only a hint for the panel
                pass
            await _write_event(response, {"tchat_comfy_event": "status", "phase": phase})
            await _run_agent(
                session, base_url, model, conversation, config, web_enabled, response, usage, collected=collected
            )
            if usage["rounds"]:
                await _write_event(response, {"tchat_comfy_event": "usage", "usage": dict(usage, total_tokens=usage["prompt_tokens"] + usage["completion_tokens"])})
            if profile in VIDEO_PROFILES:
                warnings = _check_h3_output("".join(collected), profile, duration)
                if warnings:
                    await _write_event(
                        response,
                        {"tchat_comfy_event": "h3_check", "profile": profile, "warnings": warnings},
                    )
            elif profile == "music":
                warnings = _check_music_output("".join(collected), music_duration)
                if warnings:
                    await _write_event(
                        response,
                        {"tchat_comfy_event": "h3_check", "profile": profile, "warnings": warnings},
                    )
            await response.write(b"data: [DONE]\n\n")
            await response.write_eof()
        except web.HTTPBadGateway as exc:
            try:
                await _write_event(response, {"error": exc.text})
                await response.write(b"data: [DONE]\n\n")
                await response.write_eof()
            except (ClientConnectionResetError, ConnectionResetError):
                pass
        except (ClientConnectionResetError, ConnectionResetError, asyncio.CancelledError):
            pass
        except Exception as exc:  # noqa: BLE001 - streaming errors must reach the panel
            try:
                await _write_event(response, {"error": str(exc)})
                await response.write(b"data: [DONE]\n\n")
                await response.write_eof()
            except (ClientConnectionResetError, ConnectionResetError):
                pass
        return response
    except web.HTTPBadGateway as exc:
        return web.json_response({"error": exc.text}, status=502)
    except ClientConnectorError:
        return web.json_response({"error": _ui_text("connect_error", config, base_url=base_url)}, status=502)
    finally:
        await session.close()


def _decode_wav(raw):
    with wave.open(io.BytesIO(raw), "rb") as handle:
        if handle.getsampwidth() != 2:
            raise ValueError("Seul le PCM 16 bits est accepté.")
        frames = handle.readframes(handle.getnframes())
        sample_rate = handle.getframerate()
        channels = handle.getnchannels()
    audio = np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
    if channels > 1:
        audio = audio.reshape(-1, channels).mean(axis=1)
    if sample_rate != 16000:
        target_length = max(1, int(round(audio.shape[0] * 16000 / sample_rate)))
        positions = np.linspace(0.0, audio.shape[0] - 1, target_length)
        audio = np.interp(positions, np.arange(audio.shape[0]), audio).astype(np.float32)
    return audio


_MAX_DOCUMENT_BYTES = 20 * 1024 * 1024
_MAX_DOCUMENT_CHARS = 60000


def _decode_plain_text(raw):
    for encoding in ("utf-8", "utf-16", "latin-1"):
        try:
            return raw.decode(encoding)
        except (UnicodeDecodeError, UnicodeError):
            continue
    return raw.decode("utf-8", "replace")


def _pdf_text(raw):
    try:
        from pypdf import PdfReader
    except ImportError:
        try:
            from PyPDF2 import PdfReader
        except ImportError:
            raise RuntimeError("no PDF reader")
    reader = PdfReader(io.BytesIO(raw))
    return "\n".join((page.extract_text() or "") for page in reader.pages[:100])


def _docx_text(raw):
    try:
        from docx import Document
    except ImportError:
        raise RuntimeError("no DOCX reader")
    document = Document(io.BytesIO(raw))
    return "\n".join(paragraph.text for paragraph in document.paragraphs)


def _extract_document_text(raw, name):
    suffix = os.path.splitext(str(name).lower())[1]
    if suffix == ".pdf":
        return _pdf_text(raw)
    if suffix == ".docx":
        return _docx_text(raw)
    return _decode_plain_text(raw)


def _whisper_models_status():
    """Installed faster-whisper package and cached model folders (for the settings page)."""
    try:
        import faster_whisper

        installed = True
        version = str(getattr(faster_whisper, "__version__", "") or "")
    except Exception:  # noqa: BLE001 - shown as missing in the panel
        installed = False
        version = ""
    try:
        import sherpa_onnx

        parakeet_version = str(getattr(sherpa_onnx, "__version__", "") or "")
    except Exception:  # noqa: BLE001 - shown as missing in the panel
        parakeet_version = ""
    repos = {
        "tiny": ("Systran/faster-whisper-tiny", "model.bin"),
        "base": ("Systran/faster-whisper-base", "model.bin"),
        "small": ("Systran/faster-whisper-small", "model.bin"),
        "medium": ("Systran/faster-whisper-medium", "model.bin"),
        "large-v3": ("Systran/faster-whisper-large-v3", "model.bin"),
        "large-v3-turbo": ("mobiuslabsgmbh/faster-whisper-large-v3-turbo", "model.bin"),
        "parakeet": (_PARAKEET_MODEL, "encoder.int8.onnx"),
    }
    try:
        from huggingface_hub import constants

        cache_dir = str(constants.HF_HUB_CACHE)
    except Exception:  # noqa: BLE001
        cache_dir = os.path.join(os.path.expanduser("~"), ".cache", "huggingface", "hub")
    models = {}
    for size, (repo, marker) in repos.items():
        folder = os.path.join(cache_dir, "models--" + repo.replace("/", "--"))
        path = ""
        snapshots = os.path.join(folder, "snapshots")
        if os.path.isdir(snapshots):
            try:
                names = sorted(os.listdir(snapshots))
            except OSError:
                names = []
            for name in names:
                candidate = os.path.join(snapshots, name)
                if os.path.isfile(os.path.join(candidate, marker)):
                    path = candidate
                    break
        size_mb = 0.0
        if os.path.isdir(folder):
            total = 0
            for root, _dirs, files in os.walk(folder):
                for name in files:
                    try:
                        total += os.path.getsize(os.path.join(root, name))
                    except OSError:
                        pass
            size_mb = round(total / (1024 * 1024), 1)
        models[size] = {
            "repo": repo,
            "present": bool(path),
            "path": path,
            "folder": folder if os.path.isdir(folder) else "",
            "size_mb": size_mb,
        }
    return {
        "installed": installed,
        "version": version,
        "parakeet_version": parakeet_version,
        "cache_dir": cache_dir,
        "models": models,
    }


@routes.get("/tchat_comfy/whisper_info")
async def tchat_comfy_whisper_info(request):
    return web.json_response(await asyncio.to_thread(_whisper_models_status))


def _get_whisper_model(size):
    with _WHISPER_LOCK:
        model = _WHISPER_MODELS.get(size)
        if model is None:
            from faster_whisper import WhisperModel

            model = WhisperModel(size, device="cpu", compute_type="int8")
            _WHISPER_MODELS[size] = model
        return model


def _get_parakeet_recognizer():
    with _WHISPER_LOCK:
        recognizer = _PARAKEET_PIPELINES.get("recognizer")
        if recognizer is None:
            import sherpa_onnx
            from huggingface_hub import snapshot_download

            folder = snapshot_download(repo_id=_PARAKEET_MODEL, allow_patterns=list(_PARAKEET_FILES))
            recognizer = sherpa_onnx.OfflineRecognizer.from_transducer(
                encoder=os.path.join(folder, "encoder.int8.onnx"),
                decoder=os.path.join(folder, "decoder.int8.onnx"),
                joiner=os.path.join(folder, "joiner.int8.onnx"),
                tokens=os.path.join(folder, "tokens.txt"),
                num_threads=4,
                provider="cpu",
                decoding_method="greedy_search",
                model_type="nemo_transducer",
            )
            _PARAKEET_PIPELINES["recognizer"] = recognizer
        return recognizer


def _transcribe_parakeet(audio):
    recognizer = _get_parakeet_recognizer()
    stream = recognizer.create_stream()
    stream.accept_waveform(16000, audio.astype(np.float32))
    recognizer.decode_stream(stream)
    return str(stream.result.text or "").strip()


def _unload_transcribe_models(keep=""):
    """Free the cached transcription models (Whisper, Parakeet), except the kept one."""
    unloaded = []
    with _WHISPER_LOCK:
        for size in list(_WHISPER_MODELS):
            if size == keep:
                continue
            _WHISPER_MODELS.pop(size, None)
            unloaded.append(size)
        if keep != "parakeet" and _PARAKEET_PIPELINES:
            _PARAKEET_PIPELINES.clear()
            unloaded.append("parakeet")
    gc.collect()
    return unloaded


@routes.post("/tchat_comfy/transcribe_unload")
async def tchat_comfy_transcribe_unload(request):
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 - an empty body unloads every model
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    keep = str(payload.get("keep") or "")
    unloaded = await asyncio.to_thread(_unload_transcribe_models, keep)
    return web.json_response({"unloaded": unloaded})


def _load_transcribe_blocking(size):
    if size == "parakeet":
        _get_parakeet_recognizer()
    else:
        _get_whisper_model(size)


@routes.post("/tchat_comfy/transcribe_load")
async def tchat_comfy_transcribe_load(request):
    try:
        payload = await request.json()
    except Exception:  # noqa: BLE001 - an empty body loads the configured model
        payload = {}
    if not isinstance(payload, dict):
        payload = {}
    config = load_config()
    size = str(payload.get("model") or config["transcribe_model"])
    loop = asyncio.get_running_loop()
    try:
        await loop.run_in_executor(None, _load_transcribe_blocking, size)
    except ImportError:
        key = "parakeet_missing" if size == "parakeet" else "whisper_missing"
        return web.json_response({"error": _ui_text(key, config)}, status=501)
    except Exception as exc:  # noqa: BLE001 - download/model errors must reach the panel
        return web.json_response({"error": _ui_text("transcribe_failed", config, error=str(exc))}, status=500)
    return web.json_response({"loaded": size})


def _transcribe_blocking(audio, size, language):
    if size == "parakeet":
        return _transcribe_parakeet(audio)
    model = _get_whisper_model(size)
    segments, _info = model.transcribe(
        audio,
        language=None if language in ("", "auto") else language,
        beam_size=5,
        vad_filter=True,
        condition_on_previous_text=False,
    )
    return " ".join(segment.text.strip() for segment in segments).strip()


@routes.post("/tchat_comfy/transcribe")
async def tchat_comfy_transcribe(request):
    payload = await request.json()
    config = load_config()
    encoded = payload.get("audio") or ""
    try:
        raw = base64.b64decode(encoded.split(",", 1)[-1], validate=False)
    except ValueError:
        raise web.HTTPBadRequest(text=_ui_text("audio_invalid", config))
    if not raw:
        raise web.HTTPBadRequest(text=_ui_text("audio_empty", config))
    if len(raw) > 30 * 1024 * 1024:
        raise web.HTTPBadRequest(text=_ui_text("audio_too_long", config))

    try:
        audio = _decode_wav(raw)
    except (wave.Error, ValueError) as exc:
        raise web.HTTPBadRequest(text=_ui_text("audio_invalid_detail", config, error=str(exc)))

    size = str(payload.get("model") or config["transcribe_model"])
    language = str(payload.get("language") or config["transcribe_language"])

    loop = asyncio.get_running_loop()
    try:
        text = await loop.run_in_executor(None, _transcribe_blocking, audio, size, language)
    except ImportError:
        key = "parakeet_missing" if size == "parakeet" else "whisper_missing"
        return web.json_response({"error": _ui_text(key, config)}, status=501)
    except Exception as exc:  # noqa: BLE001 - download/model errors must reach the panel
        return web.json_response({"error": _ui_text("transcribe_failed", config, error=str(exc))}, status=500)
    finally:
        if config.get("transcribe_auto_unload") is True:
            await asyncio.to_thread(_unload_transcribe_models, "")
    return web.json_response({"text": text})


@routes.post("/tchat_comfy/document")
async def tchat_comfy_document(request):
    payload = await request.json()
    config = load_config()
    name = str(payload.get("name") or "document")
    encoded = str(payload.get("data") or "")
    try:
        raw = base64.b64decode(encoded.split(",", 1)[-1], validate=False)
    except ValueError:
        raise web.HTTPBadRequest(text=_ui_text("document_invalid", config))
    if not raw:
        raise web.HTTPBadRequest(text=_ui_text("document_empty", config))
    if len(raw) > _MAX_DOCUMENT_BYTES:
        raise web.HTTPBadRequest(text=_ui_text("document_too_large", config))

    try:
        text = _extract_document_text(raw, name)
    except RuntimeError:
        return web.json_response({"error": _ui_text("document_unsupported", config)}, status=415)
    except Exception as exc:  # noqa: BLE001 - unreadable files must reach the panel
        return web.json_response({"error": _ui_text("document_failed", config, error=str(exc))}, status=400)

    text = re.sub(r"[ \t]+\n", "\n", text).replace("\x00", "").strip()
    truncated = len(text) > _MAX_DOCUMENT_CHARS
    if truncated:
        text = text[:_MAX_DOCUMENT_CHARS]
    return web.json_response({"name": name, "text": text, "truncated": truncated})


_MAX_IMAGE_BYTES = 20 * 1024 * 1024
_BG_REMOVAL_MODEL_NAME = "birefnet.safetensors"
_BG_REMOVAL_MAX_SIDE = 1280
_BG_REMOVAL_INFERENCE_SIZE = 1024
_BG_REMOVAL_MIN_INFERENCE = 256
_BG_REMOVAL_MODELS = {}
_BG_REMOVAL_LOCK = threading.Lock()
# Keep BiRefNet loaded between the pictures of one message, then free it after a short idle.
_BG_REMOVAL_IDLE_SECONDS = 20
_BG_REMOVAL_TIMER = None


class _BackgroundRemovalUnavailable(RuntimeError):
    pass


def _load_bg_removal_model():
    """Load ComfyUI's BiRefNet model once and reuse it."""
    with _BG_REMOVAL_LOCK:
        model = _BG_REMOVAL_MODELS.get("model")
        if model is not None:
            return model
        try:
            from comfy.bg_removal_model import load as load_background_removal
        except ImportError as exc:
            raise _BackgroundRemovalUnavailable(str(exc)) from exc
        try:
            files = list(folder_paths.get_filename_list("background_removal"))
        except Exception:  # noqa: BLE001 - older ComfyUI has no such folder
            files = []
        name = (
            _BG_REMOVAL_MODEL_NAME
            if _BG_REMOVAL_MODEL_NAME in files
            else (files[0] if files else "")
        )
        path = folder_paths.get_full_path("background_removal", name) if name else None
        if not path:
            raise _BackgroundRemovalUnavailable("no background removal model")
        model = load_background_removal(path)
        if model is None:
            raise _BackgroundRemovalUnavailable("invalid background removal model")
        _BG_REMOVAL_MODELS["model"] = model
        return model


def _bg_removal_inference_size(height, width):
    """Pick the square size the mask is decoded at.

    BiRefNet always works on a square canvas (1024 for the released checkpoint) and its
    decoder activations grow with the square of that size: feeding 1024² costs several
    gigabytes of VRAM even for a small photo. Using the picture's short side (a multiple
    of 32, never above 1024) keeps the peak proportional to the image instead.
    """
    side = int(min(height, width) // 32) * 32
    return max(
        _BG_REMOVAL_MIN_INFERENCE, min(_BG_REMOVAL_INFERENCE_SIZE, side)
    )


def _remove_background_blocking(raw, megapixels=0.0):
    from PIL import Image
    import torch

    image = Image.open(io.BytesIO(raw))
    if image.mode in ("RGBA", "LA", "P"):
        image = image.convert("RGBA")
        flat = Image.new("RGB", image.size, (255, 255, 255))
        flat.paste(image, mask=image.getchannel("A"))
        image = flat
    else:
        image = image.convert("RGB")
    # A smaller picture means a much smaller VRAM peak: the mask is decoded at the
    # input resolution, so the megapixel budget asked for by the panel is honoured here.
    if megapixels and megapixels > 0:
        budget = megapixels * 1_000_000
        area = max(1, image.width * image.height)
        if area > budget:
            scale = math.sqrt(budget / area)
            image = image.resize(
                (
                    max(1, round(image.width * scale)),
                    max(1, round(image.height * scale)),
                ),
                Image.LANCZOS,
            )
    if max(image.size) > _BG_REMOVAL_MAX_SIDE:
        image.thumbnail((_BG_REMOVAL_MAX_SIDE, _BG_REMOVAL_MAX_SIDE), Image.LANCZOS)

    pixels = np.asarray(image, dtype=np.float32) / 255.0
    model = _load_bg_removal_model()
    # RemoveBackground returns a foreground mask (1 = sujet), so it is the alpha
    # channel itself: the workflow's InvertMask is cancelled by JoinImageWithAlpha.
    # inference_mode avoids keeping the decoder activations for a backward pass that
    # never happens, and the reduced square size keeps the VRAM peak down.
    with torch.inference_mode():
        mask = model.encode_image(
            torch.from_numpy(pixels)[None, ...],
            image_size=_bg_removal_inference_size(*pixels.shape[:2]),
        )
        alpha = mask[0].detach().float().clamp(0.0, 1.0).cpu().numpy()

    # llama.cpp decodes pictures to RGB and drops the alpha channel: composite the cut-out on
    # white, otherwise the transparent area still stores the original colours and the model
    # reads the original background. The alpha channel is kept as well.
    rgb = pixels * alpha[..., None] + (1.0 - alpha[..., None])

    buffer = io.BytesIO()
    rgba = (np.dstack((rgb, alpha)) * 255.0 + 0.5).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def _cancel_bg_unload():
    global _BG_REMOVAL_TIMER
    timer = _BG_REMOVAL_TIMER
    _BG_REMOVAL_TIMER = None
    if timer is not None:
        timer.cancel()


def _idle_bg_unload():
    global _BG_REMOVAL_TIMER
    _BG_REMOVAL_TIMER = None
    _unload_bg_removal_model()
    log.info("[Tchat Comfy] modèle BiRefNet déchargé après inactivité")


def _schedule_bg_unload():
    """Unload BiRefNet after a short idle time instead of after every picture."""
    global _BG_REMOVAL_TIMER
    _cancel_bg_unload()
    timer = threading.Timer(_BG_REMOVAL_IDLE_SECONDS, _idle_bg_unload)
    timer.daemon = True
    _BG_REMOVAL_TIMER = timer
    timer.start()


def _unload_bg_removal_model():
    """Drop the BiRefNet instance right after one picture was cut out, freeing its VRAM."""
    with _BG_REMOVAL_LOCK:
        model = _BG_REMOVAL_MODELS.pop("model", None)
    if model is None:
        return
    patcher = getattr(model, "patcher", None)
    try:
        import comfy.model_management as mm
    except Exception:  # noqa: BLE001 - outside ComfyUI
        return
    try:
        keep = [loaded for loaded in mm.current_loaded_models if loaded.model is not patcher]
        mm.free_memory(1e30, mm.get_torch_device(), keep)
    except Exception:  # noqa: BLE001 - fall back to a plain CPU offload
        try:
            patcher.model.to(patcher.offload_device)
        except Exception:  # noqa: BLE001
            pass
    try:
        mm.soft_empty_cache()
    except Exception:  # noqa: BLE001
        pass


@routes.post("/tchat_comfy/remove_background")
async def tchat_comfy_remove_background(request):
    payload = await request.json()
    log.info("[Tchat Comfy] détourage demandé")
    config = load_config()
    encoded = str(payload.get("data") or "")
    try:
        raw = base64.b64decode(encoded.split(",", 1)[-1], validate=False)
    except ValueError:
        return web.json_response({"error": _ui_text("image_invalid", config)}, status=400)
    if not raw:
        return web.json_response({"error": _ui_text("image_empty", config)}, status=400)
    if len(raw) > _MAX_IMAGE_BYTES:
        return web.json_response({"error": _ui_text("image_too_large", config)}, status=413)

    try:
        megapixels = float(payload.get("megapixels") or 0)
    except (TypeError, ValueError):
        megapixels = 0.0
    megapixels = max(0.0, min(8.0, megapixels))

    loop = asyncio.get_running_loop()
    _cancel_bg_unload()
    try:
        data = await loop.run_in_executor(
            None, _remove_background_blocking, raw, megapixels
        )
    except _BackgroundRemovalUnavailable as exc:
        log.warning("[Tchat Comfy] détourage indisponible : %s", exc)
        return web.json_response(
            {"error": _ui_text("remove_bg_unavailable", config)}, status=501
        )
    except Exception as exc:  # noqa: BLE001 - model errors must reach the panel
        log.warning("[Tchat Comfy] détourage impossible : %s", exc, exc_info=True)
        return web.json_response(
            {"error": _ui_text("remove_bg_failed", config, error=str(exc))}, status=500
        )
    _schedule_bg_unload()
    log.info("[Tchat Comfy] fond détaché")
    return web.json_response({"image": "data:image/png;base64," + data})
