# Third-party notices

ComfyUI-TchatComfy is released under the GNU General Public License v3.0 (see `LICENSE`).
It runs inside ComfyUI (GPL-3.0) and uses the tools and models listed below.

ComfyUI-TchatComfy does not include model weight files. The models are downloaded
from their publishers when you use them, and each one stays under its own license.

## Models

### NVIDIA Parakeet TDT 0.6B v3 (default speech transcription)

- Model: `nvidia/parakeet-tdt-0.6b-v3`
- Author: NVIDIA Corporation
- Source: https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3
- License: Creative Commons Attribution 4.0 International (CC-BY-4.0)
  https://creativecommons.org/licenses/by/4.0/
- Changes: the model is downloaded as an ONNX int8 conversion made by the
  sherpa-onnx project (`csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8`).
- NVIDIA does not endorse this project.

### Whisper (optional speech transcription)

- Model: OpenAI Whisper (`tiny`, `base`, `small`, `medium`, `large-v3`, `large-v3-turbo`)
- Author: OpenAI
- Source: https://github.com/openai/whisper
- License: MIT

### BiRefNet (image background removal)

- Model: BiRefNet
- Author: ZhengPeng7
- Source: https://github.com/ZhengPeng7/BiRefNet
- License: MIT

## Software

- ComfyUI: https://github.com/Comfy-Org/ComfyUI - GPL-3.0
- sherpa-onnx: https://github.com/k2-fsa/sherpa-onnx - Apache-2.0
- faster-whisper: https://github.com/SYSTRAN/faster-whisper - MIT
- llama.cpp: https://github.com/ggml-org/llama.cpp - MIT (PrismML fork: https://github.com/PrismML-Eng/llama.cpp)
- pypdf: https://github.com/py-pdf/pypdf - BSD-3-Clause (optional)
- python-docx: https://github.com/python-openxml/python-docx - MIT (optional)
