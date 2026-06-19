#!/usr/bin/env bash
# Conductor archive (teardown) script — runs before a workspace is archived.
# Runs from the workspace directory. Reclaims disk from this worktree's
# per-workspace, gitignored artifacts. Nothing here touches shared/remote state.
set -euo pipefail

# Installed dependencies (root + every workspace package).
rm -rf node_modules apps/*/node_modules packages/*/node_modules

# Build output emitted by tsup/vite.
rm -rf apps/*/dist packages/*/dist

# Vite/test caches.
rm -rf node_modules/.vite .cache
