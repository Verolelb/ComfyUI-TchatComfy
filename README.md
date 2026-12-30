# ComfyUI-TchatComfy

[![☕ Buy me a Ko-fi](https://img.shields.io/badge/Buy%20me%20a%20Ko--fi-72a4f2?logo=kofi&logoColor=white)](https://ko-fi.com/Y1S32DARR7)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

[Français](README.fr.md) · **English**

A chat panel right inside ComfyUI: it talks to any local OpenAI-compatible server (LM Studio, Ollama, llama.cpp), accepts text, voice, images and documents, counts the tokens of the whole conversation, and pushes the prompt into a node that runs the workflow.

## Screenshots

Chat panel open on ComfyUI with the Music profile: the **Duration (s)** field sits next to the style, and the answer goes into the workflow.

![Tchat Comfy panel over ComfyUI with the Music profile](docs/screenshots/panel-chat.png)

The ACE Music example workflow: **Tchat Comfy Music Prompt** sends the caption, the lyrics and the duration to the ACE nodes.

![ACE Music example workflow](docs/screenshots/workflow-music.png)

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [First start](#first-start)
- [Quick start](#quick-start)
- [Model server](#model-server)
- [Context and memory](#context-and-memory)
- [The panel](#the-panel)
- [Answer profiles](#answer-profiles)
- [Fantastic Loader](#fantastic-loader)
- [Tchat Comfy Input node](#tchat-comfy-input-node)
- [Example workflows](#example-workflows)
- [Images: background and size](#images-background-and-size)
- [Audio and silence detection](#audio-and-silence-detection)
- [Token counter](#token-counter)
- [Unloading the model](#unloading-the-model)
- [Settings](#settings)
- [Node and workflow](#node-and-workflow)
- [Internet access](#internet-access)
- [How it works](#how-it-works)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)

## Features

- Floating chat panel connected to any local OpenAI-compatible server: LM Studio, Ollama, llama.cpp or a custom address.
- French or English interface, switchable in ⚙ (panel and node).
- Streaming answers, collapsible reasoning, model picker in the panel. The status line above the input shows the step: **Loading the model…**, **Reading the request…**, **The model is thinking…** or **The model is writing the answer…**.
- Vision input: 🖼 button, `Ctrl+V` paste or drag and drop, up to 12 images per message, resized to 1280 px on the long side.
- **No BG** and **Shrink**, under the input: cut-out of added images with ComfyUI's BiRefNet before sending, and resizing to a megapixel budget (0.5 / 0.8 / 1…) to lighten the upload and the VRAM peak. The **Scope** picker chooses the images concerned: added or reference pictures, frames extracted from the video, or both.
- Documents: ＋ button to attach **PDF**, **DOCX** or text files (TXT, MD, CSV, JSON…), sent to the model as context.
- **Use Fantastic: yes / no**, in ⚙: a checkbox that adds to the message the media of the graph's **Fantastic H3 Media Loader** or **Fantastic H3 Prompt Builder**. A **GitHub** button opens a popup with the Fantastic repository link. See [Fantastic Loader](#fantastic-loader).
- **Use the Tchat Comfy input node: yes / no**, just below: a checkbox that adds to the message the media wired into the graph's **Tchat Comfy Input** node (reference pictures, videos, video sounds and reference sounds). With the **H3 reference video** profile only, the **Send the video frames: yes / no** checkbox next to it picks whether the still frames of the node's videos are sent. See [Tchat Comfy Input node](#tchat-comfy-input-node).
- **Transcribe the sound: yes / no** and **Use Gemma 4 to hear the sound: yes / no**, at the top of the chat, on the same line, shown only with the **H3 reference video** profile: two checkboxes saved in `config.json` (`transcribe_audio` and `omni_audio`, both off by default) that pick who reads the sound of messages. On **Transcribe the sound: yes** (and Gemma 4 off), the transcription model set in ⚙ (Parakeet by default, or Whisper) turns the attached sound into text and the main model answers. On **Transcribe the sound: no**, the sound is not sent. On **Use Gemma 4 to hear the sound: yes**, the audio/video model set in ⚙ (Gemma 4) receives the attached sound itself (WAV, as `input_audio`), with the video frames, instead of transcription: audio from the Fantastic Loader, from the Tchat Comfy Input node, or, when that node brings no media, from the MiniMax H3 Reference to Video node with Use Fantastic off; when no audio/video model is set in ⚙, the sound goes through the transcription model when Transcribe the sound is on. Text, image and silent video messages always stay on the main model.
- Audio input: 🎙 button, microphone recording and local transcription (Parakeet by default, Whisper or Parakeet in ⚙), with automatic sending of the transcription.
- Automatic stop of the recording after 2 seconds of silence, with a **microphone level meter** and an **adjustable silence threshold**.
- `⧉ Copy`, `✎ Edit`, `↻ Resend` and `🔁 Repeat run` buttons under every message: `Copy` puts the whole request (text, images and attached documents) on the clipboard so it can be pasted back unchanged, `Edit` puts the request (text, images, documents) back into the input and drops the following exchanges so you can fix it, `Resend` replays the request exactly, and `Repeat run` sends it back into the chat after every finished ComfyUI run and runs the new answer, until you click `⏹ Stop`.
- Token counter **cumulative over the whole conversation**, with the prompt / answer breakdown on hover.
- ⏹ button to stop the running answer or the workflow it started.
- ⏏ button to **unload the model** from memory, whatever the server, with an option to unload it automatically after every answer.
- **Tchat Comfy Prompt** node: receives the chat prompt and outputs it as a `STRING`. Its `duration` (`INT`) output gives the **H3 video duration** option to the graph. Its `seed` (`INT`) output gives the seed option (fixed or random).
- **Tchat Comfy Music Prompt** node: receives the song caption, the lyrics and the duration from the chat (Music profile) and outputs them as `caption` (`STRING`), `lyrics` (`STRING`) and `duration` (`FLOAT`).
- `⚡ Run` button: writes the prompt into the node, then runs the workflow, exactly like ComfyUI's Run button.
- `Start Server` button at the top of the panel: starts the model server's `.bat` set in ⚙, then reloads the model list. When the server answers, the button turns green and shows **Server running**. If you send a message while the server is not started, an alert tells you to click it.
- **First steps** screen to install llama.cpp PrismML, pick and download a model (Bonsai, Gemma 4 or a Hugging Face repository), with a green progress bar, a download queue and one subfolder per model.
- Automatic workflow run as soon as the model finishes answering (on by default, can be turned off).
- Internet access: the model can search the web and open pages to answer (off by default).

## Requirements

- ComfyUI (tested with versions 0.45 and 0.50).
- This project's llama.cpp router (started by `Start Server`), or any local OpenAI-compatible server with at least one chat model:

| Server | Default address | How to start it |
|---|---|---|
| LM Studio | `http://127.0.0.1:1234/v1` | Developer tab → *Start server* |
| Ollama | `http://127.0.0.1:11434/v1` | `ollama serve` |
| llama.cpp | `http://127.0.0.1:9931/v1` | `llama-server -m model.gguf` (port 8080 on older builds, `--port` to change it) |

These three addresses are offered as presets in ⚙, and the field stays free-form: any server exposing `/chat/completions` works.

## Installation

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/Verolelb/ComfyUI-TchatComfy.git
```

Install the transcription dependency into the Python used by ComfyUI:

```bash
# Windows portable install
../../../python_embeded/python.exe -m pip install -r ComfyUI-TchatComfy/requirements.txt

# standard install
pip install -r ComfyUI-TchatComfy/requirements.txt
```

Restart ComfyUI: the `💬 Tchat Comfy` button appears in the bottom right corner of the interface.

The default model is **NVIDIA Parakeet TDT 0.6B v3** (~670 MB, sherpa-onnx int8 build, 25 languages), downloaded automatically the first time you use the microphone or a sound from the node; it needs the `sherpa-onnx` package. Model and language are set in ⚙. The list also offers Whisper `tiny`, `base`, `small` (~480 MB), `medium`, `large-v3` and `large-v3-turbo` (~1.6 GB, fast).

PDF and DOCX support is optional and needs `pypdf` (or `PyPDF2`) and `python-docx`:

```bash
../../../python_embeded/python.exe -m pip install pypdf python-docx
```

## First start

While the models folder holds no `.gguf` file, the panel opens the **First steps** screen:

- the interface language, **English** by default: click **Français** to switch, the choice is saved straight away;
- **llama.cpp**, the model server: Tchat Comfy installs on its own the runtime each model needs. The PrismML fork (`launcher/llama-prism`) for Bonsai `PQ2_0`, `PTQ1_0` and the MTP draft head (official llama.cpp runs `Q2_0` only); official llama.cpp (`launcher/llama-mainline`) for the other models, including new architectures and new vision projectors such as Muse Glimmer 1.5 (`muse-glimmer-1.5`, which the PrismML fork refuses). The panel reads the GGUF header of the model and its `mmproj`, downloads the missing runtime from the latest GitHub release (`PrismML-Eng/llama.cpp` or `ggml-org/llama.cpp`), in the build you pick: **CUDA 12.4 (NVIDIA)**, **Vulkan (AMD, Intel, other)** or **CPU**, then starts the server with that runtime. This section also installs it by hand; without a runtime `Start Server` cannot start;
- detected graphics card and VRAM, to recommend the right weight;
- **Bonsai 27B** (image analysis), **Normal** or **Heretic**, with its Q8_0 `mmproj`, in the weight you choose: `PTQ1_0` (lightest, ~6.9 GB with the projector), `PQ2_0` (~8.1 GB) or `Q2_0` (~8.5 GB); the weight advised for the card carries a star;
- optionally **Gemma 4 E4B** (video and audio analysis), **Normal** or **Heretic**, with its BF16 `mmproj` (~6.0 or ~6.3 GB); it is then set as the audio/video model;
- or any **Hugging Face** repository: paste an `owner/repo` address or a `https://huggingface.co/...` link, list its `.gguf` files and pick the ones to download. A token field is there for protected repositories.

The download writes the files into a subfolder of the models folder named after the repository (for example `ComfyUI/models/TchatComfy/Ternary-Bonsai-2.5-27B-Uncensored-Heretic-GGUF`), so each model keeps its own `mmproj` file, rewrites `tchat_comfy.ini` and starts the server. `↻` also reads the existing `.gguf` files placed directly in the models folder or in its subfolders. A green progress bar shows the percent and the size done, for the models and for llama.cpp, and stays at the top of the screen while you scroll. A click on download while another download runs puts the files in a queue: they start when the current one ends. After **List the files** on a Hugging Face repository, a hint points at the file that fits the detected card. The screen opens again at any time from ⚙ (**⬇ Download a model…**).

## Quick start

1. Open the panel with `💬 Tchat Comfy`, click `Start Server`: the model server starts (`launcher/Start_TchatComfy.bat`), then the model list fills itself. The button turns green **Server running** once the server answers.
2. Choose a model in the panel's dropdown and an answer profile.
3. Add the **Tchat Comfy Prompt** node (right click → Add Node → Tchat Comfy) and connect its `prompt` output to the `text` input of a CLIP Text Encode.
4. Type your prompt, optionally attach images, documents or dictate it, then send: when streaming ends the prompt is written into the node and the workflow is started.

If no **Tchat Comfy Prompt** node exists in the graph, it is created automatically on the first Run.

## Model server

The `Start Server` button starts `launcher/Start_TchatComfy.bat`, which runs `llama-server` in router mode on `http://127.0.0.1:9931/v1`:

- the models come from `launcher/tchat_comfy.ini`: each section becomes one name in the panel's list, loaded on demand; speculative decoding is set per section (`spec-type = draft-mtp` for the `-mtp` files, `spec-type = none` for the others, such as Gemma 4);
- the `.gguf` files are read from `ComfyUI/models/TchatComfy` and its subfolders, and the `mmproj` line adds vision and audio;
- `--models-max 1` keeps a single model in memory, and ⏏ unloads it because the server is in router mode;
- for another models folder or another llama.cpp build, change `BIN_DIR` in the `.bat`, the `.ini`, or the `.bat` path in ⚙ (default: `launcher/Start_TchatComfy.bat`);
- the Gemma 4 preset (`gemma-4-E4B-it-ultra-uncensored-heretic-Q4_K_M`, from Hugging Face `llmfan46/...`) comes with its `mmproj` BF16 for vision and audio; load it with Q4_K_M (5.3 GB) and its 1 GB projector;
- the `…-PTQ1_0.gguf` file (without the MTP head) is not in the presets, because the launcher turns speculative decoding on: drop the `--spec-*` options to use it.

The `↻` button reads the **whole** folder: every `.gguf` becomes one section of the `.ini` (short name, shared prefix removed, `-mtp` shown as `(MTP)`), the `mmproj` file becomes the model's `mmproj` line, the previous `.ini` is kept as `.bak`, then the server started by `Start Server` is stopped and started again so that the new list shows up in the panel.

### Context and memory

`llama-server` fixes its context when it starts: the ⚙ **Server context** setting (64k / 32k / 16k) is stored in `tchat_comfy/config.json`, handed to the `.bat` through the `TCHAT_COMFY_CTX` environment variable, and applied the next time the server starts (`Start Server`, or ⏏ then Start Server when it is already running). Started by hand, the `.bat` uses `65536` and keeps the vision projector in system RAM (`TCHAT_COMFY_MMPROJ_OFFLOAD=1`).

Measured on a 16 GB RTX 5060 Ti, `q8_0` KV cache, with the 27B Ternary-Bonsai (MTP) models:

| Context | KV cache | PTQ1_0 (5.3 GiB of weights) | PQ2_0 (6.4 GiB) |
|---|---|---|---|
| 16,384 (16k) | 693 MiB | ~6.6 GiB | ~7.7 GiB |
| 32,768 (32k) | 1237 MiB | ~7.2 GiB | ~8.3 GiB |
| 65,536 (64k) | 2325 MiB | ~8.2 GiB | ~9.3 GiB |

The launcher is tuned to share the card with ComfyUI: `-ctk/-ctv q8_0` halves the KV cache (that is what makes 64k affordable) and `-ngl 99` keeps the whole model on the GPU. The vision projector (0.6 GiB) is set in ⚙, **Keep the vision projector in system RAM**: checked, `--no-mmproj-offload` leaves it in system RAM and every image is analysed by the CPU — slower when you send one — but the 0.6 GiB goes to the context; unchecked, it goes back on the GPU and images are fast again, best kept for 32k or less. On a smaller card, pick 16k or 32k in ⚙. For a model bigger than these, drop `-ngl 99` and add `-fit on --fit-target 1664`: llama.cpp then chooses the number of GPU layers itself while keeping the margin free.

## The panel

| Control | Purpose |
|---|---|
| `💬 Tchat Comfy` | opens or closes the panel |
| `Start Server` | starts the model server's `.bat` (path set in ⚙); when the server answers the button turns green and shows **Server running**; an alert reminds you to use it if you send a message while the server is down |
| `⚙` | settings (server, system prompt, options, transcription) |
| `＋` | new conversation: clears the history and resets the token counter |
| `🖼` | attaches one or more images |
| `＋` in the toolbar | attaches a document (PDF, DOCX, text) |
| `🎙` | starts or stops the microphone recording |
| `🌐` | enables or disables the model's Internet access |
| `↻` | reads the models folder again and rewrites `launcher/tchat_comfy.ini` |
| `⏏` | unloads the model loaded on the server |
| `⏹` | stops the running answer, or the workflow that is running |
| `⚡ Run` | sends the text into the node and runs the workflow |
| `Choose your profile` + list + style field | picks the answer profile (custom, text, image, music, H3 video, H3 reference video) and applies a manual style |
| `Use Fantastic: yes / no` + `GitHub` button (in ⚙) | adds the Fantastic media to the message; the button opens a popup with the repository link |
| `Use the Tchat Comfy input node: yes / no` | adds the media wired into the graph's **Tchat Comfy Input** node |
| `Send the video frames: yes / no` | sends or skips the still frames of the **Tchat Comfy Input** node's videos |
| `Send` | sends the message to the model |

Any reasoning appears in a collapsible block above the answer, and every answer has a `Copy` button. Under each of your own messages, `✎ Edit` loads the request back into the input — the message and everything after it are removed, so you can fix it and send again — and `↻ Resend` replays the request exactly, images and documents included. The `⧉ Copy` button next to `✎ Edit` copies the entire request — text, images and documents — so pasting it back with `Ctrl+V` restores it unchanged, and pasting it into another app gives you the text plus the document contents. The `🔁 Repeat run` button turns the request into a loop: every time a ComfyUI run finishes, the request goes back into the chat as if you had just typed it, the model's answer is sent to the workflow straight away, and so on; `⏹ Stop`, a failed run, an interrupted run or an empty answer end the repetition.

## Answer profiles

A second row at the top of the panel, under the **Choose your profile** label, picks what the model must produce, and the style field next to it applies a manual style (for example `candid`):

| Profile | What the model produces |
|---|---|
| Custom (system prompt) | the system prompt set in ⚙, as before |
| Text | only the requested text (story, caption, description, e-mail…), in the user's language, with no image or video prompt format |
| Image | one ready-to-use image prompt in English (subject, scene, framing, light, style); attached images serve as visual reference |
| H3 video (auto) | one MiniMax H3 video prompt in the T2VA / I2VA / FL2VA / L2VA format, built with `guides/VIDEO_PROMPT_WRITING_GUIDE_base_en.md`; the mode is picked from the attached pictures; a video sent as frames and sound is the video to describe. Does not cover the reference mode: to reuse pictures, a video or an audio as references, pick **H3 reference video** |
| H3 video · T2VA | same, guide reduced to the T2VA mode only: text to video, no alignment line |
| H3 video · I2VA | same, guide reduced to the I2VA mode only: first frame supplied |
| H3 video · FL2VA | same, guide reduced to the FL2VA mode only: first and last frames supplied |
| H3 video · L2VA | same, guide reduced to the L2VA mode only: last frame supplied |
| H3 reference video | one MiniMax H3 full-reference rewrite with its six sections, built with both guides in `guides/`; reference pictures and frames extracted from a video stay clearly separate |
| Music | one caption in English (genre, vocal, BPM, key, instruments, mood) and the lyrics for ACE Music V1 Flash (alone or with YuE2), in the `Caption:` then `Lyrics:` format; lyrics stay in the language of the request, with section tags and arrangement notes (`[Verse 1 - ...]`, `[Chorus - ...]`), the chorus written again each time, and tags only for an instrumental song |

Each profile keeps its own style text in `config.json` (`profile_styles`). With the text, image, music or H3 video profiles, the named system prompts at the top of the panel do not apply.

For the two H3 video profiles, a hidden note is added to the message: it lists, in order, which attachments are reference pictures, which images were extracted from a video, and which audio is the soundtrack of which video. The H3 reference profile relies on this note never to treat a video frame as a reference picture.

The guides are plain Markdown files in `guides/`: replace them to follow a newer MiniMax format. They are long (about 4,500 tokens for H3 video, 10,500 for H3 reference video) and count in the server context. `guides/SKILL.md` is the "h3-prompt-writing" method sheet: it is sent with every H3 video profile. The T2VA, I2VA, FL2VA and L2VA profiles send only the part of the guide for the chosen mode, which keeps the system prompt smaller.

After each answer of an H3 video profile, the server checks the prompt: required fields and their order, the alignment line of the mode, `<Picture N>`, `<Subject N>`, `<Video N>` and `<Audio N>` labels defined in `subject_definitions`, the summary task type, and the shot times against the duration. Points to review appear under the answer.

With the Music profile, the server checks that the `Caption:` and `Lyrics:` blocks are present, the caption is not empty, caption + lyrics stay under 4,096 characters, section tags are present and the chorus is written again each time it returns; points to review appear under the answer. The song duration is sent to the model to size the lyrics. At run time, the panel writes the caption, lyrics and duration into the graph's **Tchat Comfy Music Prompt** node (`caption`, `lyrics`, `duration`). If the answer has no `Caption:` block, the workflow is not launched and a message says so.

When a Music or H3 profile is selected, a **Duration (s)** field appears in the chat next to the style. It is linked to the ⚙ option. For Music, it is also linked to the duration field of the **Tchat Comfy Music Prompt** node: changing one updates the others, and if a link is wired into that field, the source value is read and sent back to the chat after the run. For H3, the **Tchat Comfy Prompt** node gives the duration to the graph through its `duration` output.

## Fantastic Loader

The option is called **Use Fantastic** in ⚙. It is saved in `config.json` (`h3_input`), off by default.

When it is checked, at send time the panel reads the media loaded in the graph's **Fantastic H3 Media Loader** node (pictures, videos, audio, with their trim and enabled state), so the message already carries them without running the workflow first. Pictures are sent as images, videos as up to 3 still frames each, and audio is transcribed to text with the chosen transcription model (Parakeet by default). If no media loader is visible in the graph, the media of the last run of the **Fantastic H3 Prompt Builder** is used instead. Nothing to copy-paste.

The **GitHub** button next to the checkbox opens a popup: it presents Fantastic H3 Prompt Builder and gives the link to its repository, [Adudeguyman/ComfyUI-Fantastic-MiniMaxH3-PromptBuilder](https://github.com/Adudeguyman/ComfyUI-Fantastic-MiniMaxH3-PromptBuilder). The **Open on GitHub** button opens the page in a new tab; **Close** or a click beside the card closes the popup.

## Tchat Comfy Input node

The **Tchat Comfy Input** node (category **Tchat Comfy**) replaces Fantastic to send the workflow media to the chat:

| Input | What the node sends |
|---|---|
| `images` | reference pictures, up to 9 |
| `videos` | videos (`VIDEO` output) or frames of a video (`IMAGE` output), up to 3; 3 still frames are sent per video, 1024 px on the long side maximum |
| `video_audios` | sound of the video with the same number, up to 3 |
| `audios` | standalone reference sounds, up to 3 |

Inputs are added with the `+` button of each group, like on MiniMax H3 Reference to Video. When the node runs, it keeps the media (12 images maximum per message); the next message sends them to the model. As long as the graph has not changed since the start of the last run (nodes, links and settings upstream of the node), the panel sends these media from the last run: this is what the node really received, subgraphs and processing nodes included (for example a picture whose background a subgraph removed). As soon as the graph changes, even during a run, the panel reads the graph files at send time: if the inputs come from a **Load Image**, **Load Video** or **Load Audio** node, even through intermediate nodes (resize, `Video Trim`, `Get Video Components`…), it reads those files without waiting for a run, and changing the video in **Load Video** is enough for the next message to carry the new video and its sound. If the path goes through a processing node (subgraph, background removal, compositing…), the panel first runs those nodes, upstream of **Tchat Comfy Input** only, without starting the H3 generation: the message carries the processed result (for example the picture on a white background). If a run is already in progress or if that run fails, the panel sends the raw files. With the audio/video model (Gemma 4), sounds go as WAV with the video frames; without it, sounds go through transcription (Parakeet by default). The **Use the Tchat Comfy input node** checkbox, below the Fantastic one, turns the sending on (`tchat_input` in `config.json`, off by default). With the **H3 reference video** profile only, the **Send the video frames** checkbox (`tchat_input_frames`, on by default) next to it sends or skips the still frames of the node's videos: when off, reference pictures and sound still go, and the reference model in the graph works the video. With the other profiles, the checkbox is hidden and the still frames are sent as before. Both checkboxes can stay on together. A loader node (Load Image, Load Video, Load Audio) or the Tchat Comfy Input node in bypass (purple) or mute gives no media: its files are not sent. A bypassed intermediate node (resize, trim…) still passes the media through, as in ComfyUI. The node has no duration field or output: the H3 duration comes from the **Tchat Comfy Prompt** node (`duration`).

## Example workflows

The `examples/` folder holds six ready-to-use workflows. They use only ComfyUI nodes plus the **Tchat Comfy Prompt**, **Tchat Comfy Music Prompt** and **Tchat Comfy Input** nodes. Open the JSON file in ComfyUI (Workflow menu, or drag it onto the page): the view opens fitted to the whole graph.

| File | Chat profile | What it does |
|---|---|---|
| `image_moss_image.json` | Image | MOSS-Image picture: the chat writes the prompt. A reference picture can be sent to the chat. |
| `audio_ace_music_flash_yue2.json` | Music | ACE Music V1 Flash + YuE2 song: the chat writes the caption and the lyrics. |
| `audio_ace_music_flash.json` | Music | ACE Music V1 Flash alone (no YuE2) song: the chat writes the caption and the lyrics. |
| `video_minimax_h3_t2va.json` | Video T2VA | MiniMax H3 text to video, with sound. |
| `video_minimax_h3_i2va.json` | Video I2VA | MiniMax H3 image to video: the picture is the first frame. |
| `video_minimax_h3_ref2va.json` | Video Ref | MiniMax H3 with a reference picture (`<Picture 1>`). |

Each workflow has a **Mode d'emploi** note in the graph (in French): steps, models and settings. Common points:

- Model names are the official ones. Pick your own in the loader nodes if needed.
- For a reference picture or a first frame, tick **Use the Tchat Comfy input node** in the panel: the picture from the **Load Image** node goes with your message.
- For H3, set the duration (4 to 15 s) in the **Duration (s)** field of the chat (or the **H3 video duration** option of ⚙): the `duration` output of the **Tchat Comfy Prompt** node drives the video length. The prompt and the video length then match.
- For the seed: connect the `seed` output of the **Tchat Comfy Prompt** node to the `noise_seed` input of the **RandomNoise** node. Set the **Seed of Tchat Comfy Prompt** option of ⚙ to **Fixed** (same seed at each run) or **Randomize** (new seed at each run, written into the **Seed value** option).
- The examples have no LoRA: they work with the base model. Add a turbo LoRA and lower the steps to go faster (see the graph note).

## Images: background and size

Two checkboxes, under the input bar, apply to added images (🖼 button, `Ctrl+V` or drag and drop):

| Checkbox | Effect |
|---|---|
| **No BG** | removes the background as soon as an image is added, with ComfyUI's BiRefNet model. The subject is cut out, then composited on white, because llama.cpp reads pictures as RGB and drops the alpha channel: without that, the transparent area would still carry the original background colours. |
| **Shrink** | brings every image down to the budget given in megapixels (0.1 to 4, `0.8` by default). Changing the value shrinks the images already attached right away, and the reduction happens before the cut-out and before sending either way. |
| **Scope** | picks the images concerned by both checkboxes: **Pictures** (pictures added by hand and reference pictures from the Fantastic Loader), **Video frames** (still frames extracted from the video), or **Both**. Default: **Pictures**. Fantastic Loader media are processed at send time, so the cut-out adds a delay. |

The cut-out runs locally, on the GPU, in the node's own server (`POST /tchat_comfy/remove_background`):

- it needs `birefnet.safetensors` in `ComfyUI/models/background_removal/` (downloadable from ComfyUI, ~444 MB); without that file the checkbox does nothing and the panel says so;
- the model is loaded for the first cut-out and **unloaded right after**, so its VRAM is not held while the chat works: count about 15 s per image, model loading included;
- the inference resolution follows the picture (short side, a multiple of 32, between 256 and 1024 px) instead of the model's fixed 1024², so a small image costs much less VRAM.

This is the only moment the node touches ComfyUI's GPU. With a chat model already on the card (64k of context, say), `0.5 MP` in **Shrink** keeps a comfortable margin: plenty for a vision model to describe the picture.

## Audio and silence detection

The 🎙 button records the microphone, then the server transcribes the audio locally with **NVIDIA Parakeet TDT 0.6B v3** (`sherpa-onnx`, int8 build, CPU; it detects the language by itself and ignores the language setting) by default, or, if you pick it in ⚙, with Whisper (faster-whisper, CPU, `int8`). The text is added to the input field; if **Automatic sending of the transcription** is on, the message is sent right away, and the workflow follows when automatic run is on. In ⚙, under the model picker, one line shows whether faster-whisper and sherpa-onnx are installed, their versions, the chosen model, whether it is on disk and its size, with the folder path; the **📂 Open the model folder** button opens it. While the transcription works in the chat, the status shows **Transcribing the sound…**.

Changing the transcription model in ⚙ unloads the old loaded model (route `/tchat_comfy/transcribe_unload`). The **Unload the audio transcription model automatically after each transcription** checkbox (off by default, `transcribe_auto_unload` in `config.json`, also in the chat bar as « Auto 🎙 ») frees the transcription model after each transcription; otherwise it stays in memory until ComfyUI restarts.

In ⚙, the **Audio input (microphone)** list picks the Windows audio input used by the 🎙 button: *Automatic (Windows default)* by default, or an entry of the list (microphone, line in, USB interface, virtual cable). The choice is saved in `config.json` (`audio_input`). The **↻ Read the audio inputs again** button reads the list again, which also follows plugged or removed devices. The browser shows the input names only after the first microphone permission: before that, the list shows “Microphone 1, Microphone 2…”. If the chosen input disappears, the panel goes back to the default microphone and says so. This choice does not apply to the browser speech recognition, which always uses the Windows default microphone.

The **Microphone: browser speech recognition** checkbox (off by default, `mic_browser` in `config.json`) only changes the 🎙 button: when ticked, it uses the browser speech recognition (Web Speech API) instead of sending a WAV to Whisper or Parakeet. Sounds from videos and graph media stay on Whisper or Parakeet. The microphone level and the silence stop do not apply in this mode. The **Limits and hints** button opens a pop-up, in the interface language, that explains the differences between Edge, Chrome, Firefox, Brave and Safari, the language used and the 127.0.0.1 or localhost requirement (HTTPS elsewhere). If the browser does not offer speech recognition, the panel keeps the normal recording.

**Stop on silence** (off by default): with the option checked, recording stops after **2 seconds of silence**, then transcription, sending and the workflow follow without touching the keyboard.

**Open the microphone automatically when the workflow ends** (⚙, off by default, `auto_mic_after_run` in `config.json`): when a workflow finishes, the 🎙 recording starts on its own, if no recording or answer is already running. It only happens for a run started from a voice transcription: a message typed by hand leaves the mic off. Combined with the silence stop and automatic sending, the turns chain without a click. The browser speech recognition option applies here too.

While recording, a **level meter** appears next to the timer:

- the bar follows the measured level and turns **green** while you speak;
- a **red marker** shows the silence threshold;
- the timer shows the countdown, for example `● 00:03 · silence 1.2/2 s`;
- hovering the meter gives the current level in dB.

The **silence threshold** is set in ⚙ (slider from **-70 dB to -15 dB**, **-45 dB** by default):

- silence is never detected, or the countdown never starts: **lower** the threshold;
- it cuts while you are speaking, or background noise restarts the countdown: **raise** it.

Detection needs at least 0.5 s of speech before it arms, and a short noise (breath, keyboard) no longer resets the countdown: it only slows it down.

When the audio/video model refuses the sound, the panel shows a clear message instead of the raw server error: it says to pick Gemma 4 as the **Audio/video model** in ⚙, click `↻` then restart the server, or untick **Use Fantastic** so the audio goes through transcription as text.

## Token counter

- The displayed number is the **conversation total**: every prompt sent plus every answer generated, across all requests. It does not restart for each message.
- While generating it grows as an estimate (`≈ 837 tok`), then settles on the exact total once the server reports its `usage`.
- The tooltip gives the breakdown: "Conversation total — prompt: 645 · answers: 192 · 3 request(s)". It adds "estimate" when the server reported no `usage`.
- The ＋ button (new conversation) resets it.

## Unloading the model

The ⏏ button queries the configured server and picks the right method per backend:

| Server | Method used |
|---|---|
| LM Studio 0.4+ | `GET /api/v1/models` to find loaded instances, then `POST /api/v1/models/unload` |
| llama.cpp (router mode only) | `POST /models/unload` |
| Ollama | `POST /api/generate` with `keep_alive: 0` |

The panel shows the backend and the unloaded model, then refreshes the model list. A server exposing none of these routes gets an explicit message (LM Studio 0.4+, Ollama, or llama.cpp in router mode are required).

The button unloads **every loaded model** on the server, not only the one in the list: the audio/video model (Gemma 4) goes too. On a llama.cpp router, the server reads `GET /models`, takes each model in state `loaded` and calls `/models/unload` for each. Under LM Studio, every loaded instance is unloaded.

A `llama-server` started with a model via `-m` has **no** unload route: the model is the process itself. Tchat Comfy detects that case (`GET /props` then answers with `model_path`) and says so instead of the generic message. To get the ⏏ button back, restart it in router mode (no `-m`, with `--models-dir <folder>` or `--models-preset <file.ini>`); the model id then becomes its file name, to be picked once again in the panel. Failing that, `--sleep-idle-seconds 600` frees the model after idling, in both modes.

The **Unload the model automatically after each answer** option does the same without a click, after every answer and after every `⚡ Run`: the GPU goes back to ComfyUI immediately, at the cost of reloading the model on the next message.

Changing the model in the chat list also unloads the loaded models, even when the Auto option is off: the new model starts without the old one in memory. The unload is skipped when a reply is in progress or the server does not answer.

## Settings

The ⚙ button in the panel lets you change:

| Setting | Default | Purpose |
|---|---|---|
| Interface language | English | panel and node messages; English or French |
| Preset address | — | LM Studio / Ollama / llama.cpp / custom |
| Server (OpenAI compatible) | `http://127.0.0.1:1234/v1` | free-form, `/chat/completions` appended when missing |
| Models folder | `ComfyUI/models/TchatComfy` | folder read by `↻` to rewrite the `.ini`; the **📂 Open folder** button opens it in Explorer. An older `ComfyUI/models/Bonsai` folder is used until you rename it |
| Audio/video model (Gemma 4) | none | model used automatically for messages with audio (Fantastic Loader, or MiniMax H3 Reference to Video node audio when Fantastic is off); the bundled preset is `gemma-4-E4B-it-ultra-uncensored-heretic-Q4_K_M` |
| Server start (.bat) | `launcher/Start_TchatComfy.bat` | path of the `.bat` launched by `Start Server`; a relative path starts from the ComfyUI folder |
| System prompt | Tchat Comfy prompt | up to **128,000 characters** |
| Temperature | `0.8` | model creativity |
| Maximum tokens per answer | `8192` | longest answer allowed, from 256 to 32768 |
| H3 video duration | `6` | from 4 to 15 s; sent to the H3 video profiles and checked on the answer; linked to the **Duration (s)** field of the chat (H3 profiles) and to the `duration` output of the Tchat Comfy Prompt node |
| Song duration | `60` | from 10 to 600 s; sent to the Music profile and linked to the **Duration (s)** field of the chat (Music profile) and to the **Maximum duration (seconds)** field of the Tchat Comfy Music Prompt node |
| Seed of Tchat Comfy Prompt | `Randomize` | **Fixed** (same seed at each run) or **Randomize** (new seed at each run); `seed` output of the Tchat Comfy Prompt node, to connect to the graph seed |
| Seed value | `0` | from 0 to 4,294,967,295; in Randomize mode, it takes the value of the last drawn seed |
| Maximum images per message | `12` | from 1 to 64 |
| Maximum documents per message | `3` | from 1 to 30; each document stays limited to 20 MB and 60,000 characters |
| Server context | `65536` (64k) | 64k / 32k / 16k; applied the next time the server starts |
| Keep the vision projector in system RAM | on | `--no-mmproj-offload`: frees 0.6 GiB of VRAM, but images run on the CPU; applied the next time the server starts |
| Run the workflow automatically after the answer | on | queues the Run after streaming |
| Automatic sending of the audio transcription after the microphone | on | sends the dictated text without a click |
| Stop recording after 2 s of silence | off | stops the microphone on its own |
| Open the microphone automatically when the workflow ends | off | opens the microphone as soon as the workflow finishes (combine with the silence stop and auto send to chain turns) |
| Silence threshold | `-45 dB` | from `-70 dB` to `-15 dB` |
| Unload the model automatically after each answer | on | frees GPU memory |
| Internet access (web search + URL opening) | off | server-side web tools |
| Use Fantastic (images, videos, audio from the workflow) | off | takes the media of a Fantastic H3 Prompt Builder / Media Loader after a run, for the next message |
| Audio transcription model | `parakeet` | NVIDIA Parakeet TDT 0.6B v3 (`parakeet`); Whisper `tiny`, `base`, `small`, `medium`, `large-v3`, `large-v3-turbo` |
| Microphone: browser speech recognition | off | the 🎙 button uses the browser speech recognition instead of Whisper or Parakeet (microphone only) |
| Audio input (microphone) | Automatic (Windows default) | Windows audio input used by the 🎙 button, picked from the browser input list (`audio_input`) |
| Unload the audio transcription model automatically after each transcription | off | frees Whisper or Parakeet after each transcription (« Auto 🎙 » checkbox in the chat) |
| Transcription language | Auto-detect | French, English, auto-detect, Spanish, German, Italian |

Settings are saved in `tchat_comfy/config.json` inside ComfyUI's user directory (an older `tchat_bonsai` folder is copied there once at startup). The chosen model is stored there too, but it is picked from the panel's list: it is the one really sent to the server, and a saved model that left the server is replaced by the first available one, that choice being saved as well.

The `Start Server` button starts the `.bat` set in ⚙: the server checks that the file exists (and, for the bundled `.bat`, that `launcher/llama-prism/llama-server.exe` is installed), starts it without a terminal window (its output goes to `ComfyUI/user/tchat_comfy/server_log.txt`), then the panel reloads the model list. The small `>_` icon in the chat header opens the **server terminal**: a window in the panel that shows the server log live, with its state (running / stopped). When the server answers, the button turns green and shows **Server running**; if it stops answering, it goes back to `Start Server`. When the server does not answer after a few seconds, the panel says so and points at the server terminal (the `>_` icon), where the error is written. A `.bat` already started by that button is not started twice. When the selected model needs the other llama.cpp runtime, the server restarts on its own with that runtime.

A system prompt can be kept under a name: type the name next to the field, click 💾, then pick it in the list just below to load it (`Load`) or delete it (🗑). Those named prompts live in `tchat_comfy/prompts.json`.

That choice is also available at the top of the panel: the list under the profile row reloads a named prompt in one click and saves it straight away, without opening ⚙. It shows “Custom prompt” when the current prompt does not come from a saved name. It is greyed out and locked while a profile other than Custom is selected.

A value that is already saved is never overwritten: coming from an earlier version, the token field may still show `4096`, and raising it is up to you. A value above the model's context window makes the server return an error.

**After updating the repository, restart ComfyUI**: the Python server has to reload `tchat_comfy_server.py` to accept the new settings. Refreshing the page only reloads the interface.

## Node and workflow

- The **Tchat Comfy Prompt** node (category `Tchat Comfy`) exposes a multiline `prompt` input and three outputs: `prompt` (`STRING`), `duration` (`INT`, the **H3 video duration** set in the panel, 4 to 15 s) and `seed` (`INT`, the **Seed of Tchat Comfy Prompt** option: fixed value, or a new draw at each run in Randomize mode).
- The **Tchat Comfy Music Prompt** node (category `Tchat Comfy`) exposes two multiline inputs `caption` and `lyrics`, a `duration` input (10 to 600 s), and three outputs: `caption` (`STRING`), `lyrics` (`STRING`) and `duration` (`FLOAT`), for the ACE Music V1 Flash workflows (alone or with YuE2).
- The **Tchat Comfy Input** node (category `Tchat Comfy`) carries the graph media to the chat: `images`, `videos`, `video_audios` and `audios` inputs, added with the `+` button of each group; no output.
- `⚡ Run` writes the prompt into the node (or the caption and lyrics into the Music node with the Music profile), then queues the workflow like ComfyUI's Run button.
- With automatic run on, the same happens at the end of streaming, without a click.
- `⏹` stops the current generation; used while nothing is generating, it interrupts the running workflow.

## Internet access

When 🌐 is on (panel button or ⚙ setting), the server gives the model two tools:

- `web_search`: Bing search without an API key, with a DuckDuckGo fallback;
- `open_url`: reads the text of a page, to go beyond a snippet.

The server runs the tool-calling loop (3 rounds maximum, then a forced text answer) and sums the tokens of every round. Local and private addresses are rejected, so a model cannot reach the internal network.

## How it works

- `nodes.py`: the `TchatComfyPrompt` node (`prompt` and `duration` outputs), the `TchatComfyMusicPrompt` node (`caption`, `lyrics` and `duration` outputs) and the `TchatComfyInput` node.
- `tchat_comfy_server.py`: routes `/tchat_comfy/config`, `/tchat_comfy/update_check` (update check on GitHub), `/tchat_comfy/prompts` (named system prompts), `/tchat_comfy/chat_history` (last conversation saved on disk), `/tchat_comfy/chat` (streaming proxy to the configured server), `/tchat_comfy/transcribe` (local transcription, Parakeet or Whisper), `/tchat_comfy/transcribe_unload` (frees the transcription models), `/tchat_comfy/whisper_info` (faster-whisper and sherpa-onnx install and cached models status), `/tchat_comfy/document` (PDF / DOCX / text extraction), `/tchat_comfy/h3_media` (media from the Fantastic H3 nodes), `/tchat_comfy/launch` (starting the configured `.bat`), `/tchat_comfy/server_log` (server log for the chat terminal), `/tchat_comfy/models/scan` (folder rescan and `.ini` rewrite), `/tchat_comfy/remove_background` (BiRefNet cut-out of added images), `/tchat_comfy/unload` (model freeing), `/tchat_comfy/open_folder` (opens the models folder), `/tchat_comfy/setup`, `/tchat_comfy/llama/install` (one llama.cpp runtime install: PrismML fork or official), `/tchat_comfy/hf/list` (Hugging Face file list) and `/tchat_comfy/models/download` (model download and progress).
- `web/tchat_comfy.js` and `web/tchat_comfy.css`: chat panel, audio recording, level meter and silence detection, attachments, cumulative counter and workflow triggering.
- `launcher/Start_TchatComfy.bat`, `launcher/tchat_comfy.ini`, `launcher/llama-prism/` and `launcher/llama-mainline/`: llama.cpp router launcher and both runtime installs (PrismML fork and official llama.cpp).
- The microphone is sent as 16 kHz mono WAV; the server converts the audio back to that format before transcribing.
- The counter reads the server's `usage` field (`stream_options: {include_usage: true}`); without `usage`, an estimate is used.

## Limitations

- Transcription starts after recording stops: no real-time word-by-word transcription.
- Transcription runs on the CPU in `int8`; `small` stays fast, `medium` and `large-v3` are much slower. `large-v3-turbo` is nearly as accurate as `large-v3` but much faster. Parakeet runs on the CPU with sherpa-onnx (int8 build, ~670 MB), handles 25 languages (including French) and needs the `sherpa-onnx` package (installed from `requirements.txt`).
- PDFs require `pypdf` or `PyPDF2`, DOCX requires `python-docx`: without them those formats are refused (text files always work).
- Documents are limited to 3 per message, 20 MB and 60,000 characters each; audio is limited to 30 MB per recording.
- The last conversation is saved in `tchat_comfy/last_chat.json` inside ComfyUI's user directory and loaded again when the panel opens, even after a ComfyUI restart; the ＋ button clears it. If the attached images make the save request too heavy, the conversation is saved without them (text and documents are kept).
- The token counter depends on the `usage` reported by the server; otherwise it is an estimate (~3.8 characters per token).
- Unloading only works when the server exposes it: a `llama-server` started with a single model (`-m`, no router mode) has no `/models/unload`; the panel reports it and says how to restart it.
- Web search goes through Bing (DuckDuckGo fallback) without an API key: results vary with the availability of those engines.
- Fantastic Loader input: the media comes from the Fantastic H3 Media Loader read in the graph at send time (cropping, mirroring, rotation and resizing done in the loader are not applied to the chat copy; trim and enabled yes). Runs of the builder that happen before the panel loaded its config are not captured. Without an audio/video model, the model gets up to 3 still frames per video and the transcription of the audio (Parakeet by default). With Gemma 4 set, it gets the frames plus the raw WAV audio.
- Audio/video routing: Gemma 4 E4B is a small 4B model; use it to describe or transcribe the media, and keep the 27B Ternary-Bonsai for writing long prompts. Audio is capped at 120 s per item.
- Silence detection depends on the microphone and the room noise: tune it with the threshold.
- The cut-out reloads BiRefNet for every image (~15 s per image): that is the price for not holding its VRAM between two pictures.

## Troubleshooting

| Symptom | What to check |
|---|---|
| No model in the list | click `Start Server` to start the server, or check the address and port (9931 by default) |
| "Server unreachable" | check the port in ⚙: the llama.cpp router listens on 9931 |
| The button stays on `Start Server` | the server does not answer yet: wait a few seconds, or open the `Serveur LLM` window to read the error |
| A new checkbox does not stay checked | restart ComfyUI: the server has not reloaded the new settings yet |
| "The audio/video model refused the sound" | pick Gemma 4 as the **Audio/video model** in ⚙, click `↻`, then restart the server; or untick **Use Fantastic** so the audio goes through transcription as text |
| Silence is never detected | lower the threshold, and check that the meter bar rises when you speak |
| Recording cuts in the middle of a sentence | raise the silence threshold |
| The first recording is slow | the Parakeet model (~670 MB) is downloading and loading on first use |
| PDF or DOCX refused | install `pypdf` and `python-docx` |
| **No BG** does nothing | check that `ComfyUI/models/background_removal/birefnet.safetensors` exists: without it the checkbox has no effect |
| VRAM peak during the cut-out | lower **Shrink** (0.5 MP): the inference resolution follows the picture |
| Unloading fails (llama.cpp) | the server runs a single model: restart it without `-m`, with `--models-dir` or `--models-preset` |
| The answer is cut off mid-sentence | raise **Maximum tokens per answer** in ⚙ |
| Web search returns nothing | try again later: the queried engines are public and keyless |
| `Start Server` starts nothing | set the `.bat` path in ⚙: it must end with `.bat`, `.cmd` or `.exe` |
| The "Choose your profile" label or the green button does not show | reload the page with `Ctrl+F5`; after a repository update, also restart ComfyUI |

## License

This project is released under the GNU General Public License v3.0 (see `LICENSE`).
Third-party tools and models keep their own licenses: see `THIRD-PARTY-NOTICES.md`, including the CC-BY-4.0 attribution for NVIDIA Parakeet TDT 0.6B v3.
