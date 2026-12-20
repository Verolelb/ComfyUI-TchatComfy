class TchatComfyPrompt:
    """Receives the prompt written by the Tchat Comfy chat panel."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "prompt": ("STRING", {"multiline": True, "default": ""}),
            }
        }

    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("prompt",)
    FUNCTION = "emit"
    CATEGORY = "Tchat Comfy"
    DESCRIPTION = "Prompt sent from the Tchat Comfy chat panel. The chat's RUN button fills this widget and queues the workflow."

    def emit(self, prompt):
        return (prompt,)


NODE_CLASS_MAPPINGS = {
    "TchatComfyPrompt": TchatComfyPrompt,
    # Old node type kept so workflows saved with the previous name still load.
    "TchatBonsaiPrompt": TchatComfyPrompt,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "TchatComfyPrompt": "Tchat Comfy Prompt",
    "TchatBonsaiPrompt": "Tchat Comfy Prompt (old workflows)",
}
