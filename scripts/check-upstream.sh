#!/usr/bin/env bash
set -euo pipefail

# This workspace is not a Git checkout. Keep upstream inspection separate.
checkout="${CREATORINBOX_UPSTREAM_DIR:-/tmp/creatorinbox-upstream-check}"
remote="https://github.com/moisesvinicius0101/creatorinbox-ai.git"

if [ -d "$checkout/.git" ]; then
  actual_remote="$(git -C "$checkout" remote get-url origin)"
  if [ "$actual_remote" != "$remote" ]; then
    echo "Unexpected upstream remote; refusing to pull." >&2
    exit 1
  fi
  before="$(git -C "$checkout" rev-parse HEAD)"
  git -C "$checkout" pull --ff-only origin main
  after="$(git -C "$checkout" rev-parse HEAD)"
  if [ "$before" != "$after" ]; then
    git -C "$checkout" log --oneline "$before..$after"
    git -C "$checkout" diff --stat "$before" "$after"
  fi
else
  git clone --depth 1 "$remote" "$checkout"
fi
git -C "$checkout" log -1 --format='%H %s'
