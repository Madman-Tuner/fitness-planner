#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

BRANCH="${1:-main}"

if ! command -v git >/dev/null 2>&1; then
  echo "Error: git is not installed."
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker is not installed."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Error: docker compose plugin is required."
  exit 1
fi

if [[ ! -d .git ]]; then
  echo "Error: $ROOT_DIR is not a git repository."
  exit 1
fi

if [[ ! -f .env ]]; then
  echo "Error: .env not found in $ROOT_DIR."
  echo "Create it from .env.example before running this script."
  exit 1
fi

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Error: local changes detected on Pi. Commit/stash/discard them first."
  exit 1
fi

echo "[1/4] Fetching origin/$BRANCH ..."
git fetch origin "$BRANCH"

echo "[2/4] Switching to branch $BRANCH ..."
git checkout "$BRANCH"

echo "[3/4] Pulling latest commits (fast-forward only) ..."
git pull --ff-only origin "$BRANCH"

echo "[4/4] Rebuilding and restarting containers ..."
docker compose up -d --build

echo

echo "Deployment finished. Running containers:"
docker compose ps
