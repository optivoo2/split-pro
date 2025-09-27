#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." &> /dev/null && pwd)
ENV_FILE="${ROOT_DIR}/docker/evolution/.env"
COMPOSE_FILE="${ROOT_DIR}/docker/evolution/prod.compose.yml"

if [[ ! -f "$COMPOSE_FILE" ]]; then
  echo "Compose file not found: $COMPOSE_FILE" >&2
  exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Env file not found: $ENV_FILE" >&2
  echo "Copy docker/evolution/.env.example to docker/evolution/.env and fill values." >&2
  exit 1
fi

# shellcheck disable=SC1090
source "$ENV_FILE"

if [[ -z "${EVOLUTION_AUTH_KEY:-}" || -z "${EVOLUTION_PUBLIC_URL:-}" ]]; then
  echo "EVOLUTION_AUTH_KEY and EVOLUTION_PUBLIC_URL are required in $ENV_FILE" >&2
  exit 1
fi

if [[ -z "${APP_URL:-}" ]]; then
  echo "APP_URL is required in $ENV_FILE (your Next.js base URL)" >&2
  exit 1
fi

INSTANCE_NAME="${INSTANCE_NAME:-pixme}"

if ! command -v docker &>/dev/null; then
  echo "Docker is required" >&2
  exit 1
fi

echo "==> Bringing up Evolution API stack"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d

echo "==> Waiting for Evolution API to be ready at ${EVOLUTION_PUBLIC_URL}"
for i in {1..60}; do
  code=$(curl -s -o /dev/null -w "%{http_code}" -H "apikey: ${EVOLUTION_AUTH_KEY}" "${EVOLUTION_PUBLIC_URL}instance/fetchInstances" || true)
  if [[ "$code" == "200" ]]; then
    echo "Evolution API is up."
    break
  fi
  sleep 2
  if [[ "$i" -eq 60 ]]; then
    echo "Timeout waiting for Evolution API" >&2
    exit 1
  fi
done

WEBHOOK_URL="${APP_URL%/}/api/webhooks/evolution"
EVENTS='["messages.upsert","messages.update","connection.update","qrcode.updated"]'

echo "==> Creating instance '${INSTANCE_NAME}' (idempotent)"
curl -sS -H "apikey: ${EVOLUTION_AUTH_KEY}" -H "Content-Type: application/json" \
  -d "{\"instanceName\":\"${INSTANCE_NAME}\",\"qrcode\":true,\"integration\":\"WHATSAPP-BAILEYS\",\"webhook\":{\"url\":\"${WEBHOOK_URL}\",\"byEvents\":true,\"base64\":false,\"events\":${EVENTS}}}" \
  "${EVOLUTION_PUBLIC_URL}instance/create" >/dev/null || true

echo "==> Setting webhook (v2)"
curl -sS -H "apikey: ${EVOLUTION_AUTH_KEY}" -H "Content-Type: application/json" \
  -d "{\"url\":\"${WEBHOOK_URL}\",\"events\":${EVENTS}}" \
  "${EVOLUTION_PUBLIC_URL}v2/api/webhook/set" >/dev/null || true

echo "==> Connection state"
curl -sS -H "apikey: ${EVOLUTION_AUTH_KEY}" "${EVOLUTION_PUBLIC_URL}instance/connectionState/${INSTANCE_NAME}" || true
echo

echo "==> Manager: ${EVOLUTION_PUBLIC_URL}manager/"
echo "==> QR Code: ${EVOLUTION_PUBLIC_URL}instance/qrcode/${INSTANCE_NAME}"
echo "==> Done. Scan QR in Manager if not connected yet."

