#!/usr/bin/env bash
# Voice -> ARKit blendshape CSV with NVIDIA's hosted Audio2Face-3D (no local GPU).
# Usage: NVIDIA_API_KEY=nvapi-... run_a2f.sh <voice audio> [claire|mark|james] [out_dir]
# Needs: git, ffmpeg, Python 3.10-3.12 (the client pins numpy 1.26).
set -euo pipefail
in=${1:?audio file}; model=${2:-mark}; out=${3:-a2f_out}
: "${NVIDIA_API_KEY:?set NVIDIA_API_KEY (free key from build.nvidia.com/nvidia/audio2face-3d)}"
case $model in
  mark)   fid=8efc55f5-6f00-424e-afe9-26212cd2c630 ;;
  claire) fid=0961a6da-fb9e-4f2e-8491-247e5fd7bf8d ;;
  james)  fid=9327c39f-a361-4e02-bd72-e11b4c9b7b5e ;;
  *) echo "model must be claire, mark or james" >&2; exit 1 ;;
esac
home=${A2F_HOME:-$HOME/.cache/a2f-samples}
py=${PYTHON:-python3}
if [ ! -d "$home/repo" ]; then
  git clone --depth 1 https://github.com/NVIDIA/Audio2Face-3D-Samples.git "$home/repo"
fi
cli="$home/repo/scripts/audio2face_3d_api_client"
if [ ! -x "$home/venv/bin/python" ]; then
  "$py" -m venv "$home/venv"
  "$home/venv/bin/pip" install -q -r "$cli/requirements" "$home/repo/proto/sample_wheel/"nvidia_ace-*.whl
fi
mkdir -p "$out"; out=$(cd "$out" && pwd)
# The service wants 16-bit PCM mono WAV.
ffmpeg -loglevel error -y -i "$in" -ac 1 -ar 16000 -c:a pcm_s16le "$out/voice16k.wav"
cfg="$cli/config/config_$model.yml"
( cd "$out" && "$home/venv/bin/python" "$cli/nim_a2f_3d_client.py" voice16k.wav "$cfg" \
    --apikey "$NVIDIA_API_KEY" --function-id "$fid" )
run=$(ls -td "$out"/2*/ | head -1)
echo "{\"ok\": true, \"model\": \"$model\", \"csv\": \"${run}animation_frames.csv\", \"audio\": \"${run}out.wav\"}"
