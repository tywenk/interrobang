#!/usr/bin/env bash
# Conductor run script — starts the dev server when the Run button is clicked.
# Conductor assigns each workspace a 10-port range: $CONDUCTOR_PORT .. $CONDUCTOR_PORT+9.
set -euo pipefail

PORT="${CONDUCTOR_PORT:-5173}"

# `exec` so Vite becomes the script's process and receives Conductor's SIGHUP
# directly for a clean stop. `--strictPort` fails loudly instead of drifting to
# another port if the assigned one is busy.
exec bun --filter '@interrobang/web' dev --port "$PORT" --strictPort
