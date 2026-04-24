#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PI_HOST="${PI_HOST:-pi@pihole}"
PI_PATH="${PI_PATH:-~/fitness-planner}"
DO_SEED="${DO_SEED:-0}"
DEPLOY_MODE="${DEPLOY_MODE:-pull}"
PI_DOCKER_BUILDKIT="${PI_DOCKER_BUILDKIT:-0}"
PI_COMPOSE_DOCKER_CLI_BUILD="${PI_COMPOSE_DOCKER_CLI_BUILD:-0}"

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  cat <<'USAGE'
Usage: scripts/deploy-pi.sh [user@host] [target-path]

Defaults:
  user@host   from PI_HOST (default: pi@pihole)
  target-path from PI_PATH (default: ~/fitness-planner)

Optional env vars:
  DO_SEED=1   run "npm run db:seed" after deployment
  DEPLOY_MODE=pull|build (default: pull)
  PI_DOCKER_BUILDKIT=0
  PI_COMPOSE_DOCKER_CLI_BUILD=0

Examples:
  scripts/deploy-pi.sh
  scripts/deploy-pi.sh pi@192.168.178.50 /home/pi/fitness-planner
  DO_SEED=1 scripts/deploy-pi.sh
  DEPLOY_MODE=build scripts/deploy-pi.sh
USAGE
  exit 0
fi

if [[ -n "${1:-}" ]]; then
  PI_HOST="$1"
fi

if [[ -n "${2:-}" ]]; then
  PI_PATH="$2"
fi

echo "[1/3] Sync project to ${PI_HOST}:${PI_PATH} ..."
rsync -avz --delete \
  --exclude node_modules \
  --exclude .next \
  --exclude .git \
  --exclude .env \
  --exclude backups \
  ./ "${PI_HOST}:${PI_PATH}/"

echo "[2/3] Ensure .env exists on Pi ..."
ssh "$PI_HOST" "cd ${PI_PATH} && cp -n .env.example .env"

if [[ "$DEPLOY_MODE" == "pull" ]]; then
  APP_IMAGE_ON_PI="$(ssh "$PI_HOST" "cd ${PI_PATH} && awk -F= '/^APP_IMAGE=/{print \$2}' .env | tail -n 1")"
  APP_IMAGE_ON_PI="${APP_IMAGE_ON_PI//$'\r'/}"

  if [[ -z "$APP_IMAGE_ON_PI" ]]; then
    echo "Error: DEPLOY_MODE=pull requires APP_IMAGE in ${PI_PATH}/.env on Pi."
    echo "Example: APP_IMAGE=ghcr.io/<user>/fitness-planner:latest"
    exit 1
  fi

  echo "[3/3] Pull app image and restart containers (no build on Pi) ..."
  ssh "$PI_HOST" "cd ${PI_PATH} && docker compose pull app && docker compose up -d"
elif [[ "$DEPLOY_MODE" == "build" ]]; then
  echo "[3/3] Rebuild and restart containers on Pi ..."
  ssh "$PI_HOST" "cd ${PI_PATH} && DOCKER_BUILDKIT=${PI_DOCKER_BUILDKIT} COMPOSE_DOCKER_CLI_BUILD=${PI_COMPOSE_DOCKER_CLI_BUILD} docker compose up -d --build"
else
  echo "Error: unknown DEPLOY_MODE '$DEPLOY_MODE' (allowed: pull, build)"
  exit 1
fi

if [[ "$DO_SEED" == "1" ]]; then
  echo "[extra] Run seed ..."
  ssh "$PI_HOST" "cd ${PI_PATH} && docker compose exec app npm run db:seed"
fi

echo
echo "Deploy finished."
echo "Open on Pi:"
echo "  docker compose ps"
