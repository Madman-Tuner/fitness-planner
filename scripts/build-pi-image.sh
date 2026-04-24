#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

IMAGE="${1:-${APP_IMAGE:-}}"
PLATFORM="${PLATFORM:-linux/arm64}"
BUILDER="${BUILDER:-fitness-pi-builder}"

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  cat <<'USAGE'
Usage: scripts/build-pi-image.sh <registry/image:tag>

Builds a Linux ARM64 image for Raspberry Pi on the local machine and pushes it
to the registry so the Pi can deploy without local build.

Optional env vars:
  PLATFORM=linux/arm64
  BUILDER=fitness-pi-builder

Example:
  scripts/build-pi-image.sh ghcr.io/<user>/fitness-planner:latest
USAGE
  exit 0
fi

if [[ -z "$IMAGE" ]]; then
  echo "Error: missing image tag."
  echo "Example: scripts/build-pi-image.sh ghcr.io/<user>/fitness-planner:latest"
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: docker is not installed."
  exit 1
fi

if ! docker buildx version >/dev/null 2>&1; then
  echo "Error: docker buildx is required."
  exit 1
fi

if ! docker buildx inspect "$BUILDER" >/dev/null 2>&1; then
  echo "Creating buildx builder '$BUILDER' ..."
  docker buildx create --name "$BUILDER" --driver docker-container --use >/dev/null
else
  docker buildx use "$BUILDER" >/dev/null
fi

INSPECT_OUTPUT="$(docker buildx inspect "$BUILDER" --bootstrap)"
if ! grep -q "${PLATFORM}" <<<"$INSPECT_OUTPUT"; then
  echo "Error: builder '$BUILDER' does not support ${PLATFORM}."
  echo
  echo "Install binfmt/qemu support once, then retry:"
  echo "  docker run --privileged --rm tonistiigi/binfmt --install arm64"
  echo "  docker buildx inspect --bootstrap"
  exit 1
fi

echo "Building and pushing ${IMAGE} for ${PLATFORM} with builder ${BUILDER} ..."
docker buildx build \
  --builder "${BUILDER}" \
  --platform "${PLATFORM}" \
  --tag "${IMAGE}" \
  --push \
  .

echo "Done."
