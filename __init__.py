from . import tchat_comfy_server  # noqa: F401  registers the /tchat_comfy routes
from .nodes import TchatComfyExtension

WEB_DIRECTORY = "./web"


async def comfy_entrypoint() -> TchatComfyExtension:
    return TchatComfyExtension()


__all__ = ["comfy_entrypoint", "WEB_DIRECTORY"]
