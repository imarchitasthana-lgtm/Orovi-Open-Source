#!/usr/bin/env bash
# One-time download of the local SD-Turbo image model stack.
#
# SD-Turbo is the "runs on a user's device" model: ~2.7 GB total, CPU-only,
# ~4 GB RAM while generating — the same kind of local model a customer runs.
#
#   bash scripts/fetch_sd_models.sh
#
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/models/sd"
mkdir -p "$DIR"
cd "$DIR"

dl() { # dl <url> <outfile>
  echo "==> $2"
  if [[ -s "$2" ]]; then
    echo "    already present ($(du -h "$2" | cut -f1)) — resuming with -C -"
  fi
  curl -fL -C - --speed-limit 1024 --speed-time 60 -o "$2" "$1"
  echo "    done ($(du -h "$2" | cut -f1))"
}

# SD-Turbo UNet (GGUF q8) — from Green-Sky's sd.cpp conversion.
dl "https://huggingface.co/Green-Sky/SD-Turbo-GGUF/resolve/main/sd_turbo-f16-q8_0.gguf" \
  "sd_turbo-f16-q8_0.gguf"
# CLIP-L text encoder (fp16) and VAE (fp16) from the official SD-Turbo repo.
dl "https://huggingface.co/stabilityai/sd-turbo/resolve/main/text_encoder/model.fp16.safetensors" \
  "clip_l_fp16.safetensors"
dl "https://huggingface.co/stabilityai/sd-turbo/resolve/main/vae/diffusion_pytorch_model.fp16.safetensors" \
  "vae_fp16.safetensors"

echo
echo "All three model files are in $DIR"
du -sh "$DIR"
