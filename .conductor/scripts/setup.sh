#!/usr/bin/env bash
# Conductor setup script — runs once when a workspace (git worktree) is created.
# Runs from the workspace directory under a non-interactive zsh-launched shell.
set -euo pipefail

# Keep the repository root checkout current so future workspaces branch from the
# latest remote commit. Best-effort: never fail setup if it can't fast-forward.
# Local-only (CONDUCTOR_IS_LOCAL=0 in cloud workspaces).
if [ "${CONDUCTOR_IS_LOCAL:-1}" = "1" ] && [ -n "${CONDUCTOR_ROOT_PATH:-}" ]; then
  git -C "$CONDUCTOR_ROOT_PATH" fetch --prune origin \
    && git -C "$CONDUCTOR_ROOT_PATH" pull --ff-only || true
fi

# Install dependencies for this worktree. Bun is pinned via .bun-version.
bun install
