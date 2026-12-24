from comfy_api.latest import ComfyExtension, io


class TchatComfyPrompt(io.ComfyNode):
    """Receives the prompt written by the Tchat Comfy chat panel."""

    @classmethod
    def define_schema(cls):
        return io.Schema(
            node_id="TchatComfyPrompt",
            display_name="Tchat Comfy Prompt",
            category="Tchat Comfy",
            description=(
                "Prompt sent from the Tchat Comfy chat panel. "
                "The chat's RUN button fills this widget and queues the workflow."
            ),
            inputs=[io.String.Input("prompt", multiline=True, default="")],
            outputs=[io.String.Output(display_name="prompt")],
        )

    @classmethod
    def execute(cls, prompt) -> io.NodeOutput:
        return io.NodeOutput(prompt)


def _sorted_group(group):
    """Values of an Autogrow input, in slot order (image_0, image_1...)."""
    if not isinstance(group, dict):
        return []

    def slot(item):
        name = str(item[0])
        tail = name.rsplit("_", 1)[-1]
        return (0, int(tail)) if tail.isdigit() else (1, name)

    return [value for _, value in sorted(group.items(), key=slot) if value is not None]


def _as_array(value):
    import numpy as np

    if hasattr(value, "detach"):
        value = value.detach().float().cpu().numpy()
    return np.asarray(value)


class TchatComfyInput(io.ComfyNode):
    """Sends the workflow's reference media to the Tchat Comfy chat panel.

    The media is kept when the workflow runs, then the next message of the
    chat carries it: reference pictures, still frames of the videos and the
    sounds, so the LLM can analyse them.
    """

    @classmethod
    def define_schema(cls):
        return io.Schema(
            node_id="TchatComfyInput",
            display_name="Tchat Comfy Input",
            category="Tchat Comfy",
            description=(
                "Reference pictures, videos, video sound and reference sounds for Tchat Comfy. "
                "When this node runs, the media is sent to the chat so the LLM can analyse it."
            ),
            is_output_node=True,
            inputs=[
                io.Int.Input(
                    "h3_duration",
                    default=6,
                    min=4,
                    max=15,
                    display_name="Video duration (s)",
                    tooltip=(
                        "Target duration of the H3 video, from 4 to 15 s. "
                        "Linked to the H3 video duration option of the Tchat Comfy panel."
                    ),
                ),
                io.Autogrow.Input(
                    "images",
                    optional=True,
                    tooltip="Reference pictures",
                    template=io.Autogrow.TemplatePrefix(
                        input=io.Image.Input("image"),
                        prefix="image_",
                        min=0,
                        max=9,
                    ),
                ),
                io.Autogrow.Input(
                    "videos",
                    optional=True,
                    tooltip="Videos (VIDEO) or video frames (IMAGE); 3 still frames each are sent",
                    template=io.Autogrow.TemplatePrefix(
                        input=io.MultiType.Input("video", types=[io.Video, io.Image]),
                        prefix="video_",
                        min=0,
                        max=3,
                    ),
                ),
                io.Autogrow.Input(
                    "video_audios",
                    optional=True,
                    tooltip="Sound of the video with the same number",
                    template=io.Autogrow.TemplatePrefix(
                        input=io.Audio.Input("video_audio"),
                        prefix="video_audio_",
                        min=0,
                        max=3,
                    ),
                ),
                io.Autogrow.Input(
                    "audios",
                    optional=True,
                    tooltip="Standalone reference sounds",
                    template=io.Autogrow.TemplatePrefix(
                        input=io.Audio.Input("audio"),
                        prefix="audio_",
                        min=0,
                        max=3,
                    ),
                ),
            ],
            outputs=[
                io.Int.Output(display_name="h3_duration"),
            ],
        )

    @classmethod
    def fingerprint_inputs(cls, **kwargs):
        # Always run so the chat panel gets the current media.
        return float("nan")

    @classmethod
    def execute(
        cls, h3_duration=None, images=None, videos=None, video_audios=None, audios=None
    ) -> io.NodeOutput:
        pictures = []
        for value in _sorted_group(images):
            try:
                arr = _as_array(value)
                if arr.ndim == 4:
                    pictures.extend(arr[index] for index in range(arr.shape[0]))
                elif arr.ndim == 3:
                    pictures.append(arr)
            except Exception:  # noqa: BLE001 - one bad picture must not break the run
                continue
        video_frames = []
        for value in _sorted_group(videos):
            try:
                if hasattr(value, "get_components"):
                    value = value.get_components().images
                arr = _as_array(value)
                if arr.ndim == 3:
                    arr = arr[None, ...]
                if arr.ndim == 4 and arr.shape[0] > 0:
                    video_frames.append(arr)
            except Exception:  # noqa: BLE001
                continue

        def audio_group(group):
            result = []
            for value in _sorted_group(group):
                if isinstance(value, (list, tuple)):
                    result.extend(item for item in value if isinstance(item, dict))
                elif isinstance(value, dict):
                    result.append(value)
            return result

        bundle = {
            "pictures": pictures,
            "videos": video_frames,
            "video_audios": audio_group(video_audios),
            "audios": audio_group(audios),
        }
        try:
            from .tchat_comfy_server import capture_tchat_input_bundle

            bundle["h3_duration"] = h3_duration
            capture_tchat_input_bundle(bundle)
        except Exception:  # noqa: BLE001 - never break the workflow run
            pass
        return io.NodeOutput(int(h3_duration) if h3_duration is not None else 6)


class TchatComfyMusicPrompt(io.ComfyNode):
    """Receives the song caption and lyrics written by the Tchat Comfy chat panel."""

    @classmethod
    def define_schema(cls):
        return io.Schema(
            node_id="TchatComfyMusicPrompt",
            display_name="Tchat Comfy Music Prompt",
            category="Tchat Comfy",
            description=(
                "Song caption and lyrics sent from the Tchat Comfy chat panel (Music profile). "
                "Connect caption, lyrics and duration to the ACE Music V1 Flash + YuE2 workflow."
            ),
            inputs=[
                io.String.Input("caption", multiline=True, default=""),
                io.String.Input("lyrics", multiline=True, default=""),
                io.Float.Input(
                    "duration",
                    default=60,
                    min=10,
                    max=600,
                    step=1,
                    display_name="Maximum duration (seconds)",
                    tooltip=(
                        "Song length in seconds, from 10 to 600. "
                        "Linked to the song duration option of the Tchat Comfy panel."
                    ),
                ),
            ],
            outputs=[
                io.String.Output(display_name="caption"),
                io.String.Output(display_name="lyrics"),
                io.Float.Output(display_name="duration"),
            ],
        )

    @classmethod
    def execute(cls, caption, lyrics, duration=60) -> io.NodeOutput:
        try:
            from .tchat_comfy_server import capture_music_duration

            capture_music_duration(duration)
        except Exception:  # noqa: BLE001 - never break the workflow run
            pass
        return io.NodeOutput(caption, lyrics, duration)


class TchatComfyExtension(ComfyExtension):
    async def get_node_list(self):
        return [TchatComfyPrompt, TchatComfyMusicPrompt, TchatComfyInput]
