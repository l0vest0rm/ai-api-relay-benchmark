#!/usr/bin/env bash
# Zero-dependency local API relay sanity & Prompt Caching verification script.
# Your API key stays strictly in your local shell environment and is sent ONLY
# to the RELAY_BASE_URL you specify.
#
# Reference: https://ping4u.cc/article/error-claude-code-relay-403-client-not-allowed

set -euo pipefail

RELAY_BASE_URL="${RELAY_BASE_URL:-}"
RELAY_API_KEY="${RELAY_API_KEY:-}"
RELAY_PROTOCOL="${RELAY_PROTOCOL:-anthropic}" # anthropic | openai
RELAY_MODEL="${RELAY_MODEL:-claude-sonnet-4-5}"

if [[ -z "$RELAY_BASE_URL" || -z "$RELAY_API_KEY" ]]; then
  cat <<'EOF'
Usage:
  RELAY_BASE_URL="https://your-relay.example.com" \
  RELAY_API_KEY="sk-your-key" \
  RELAY_PROTOCOL="anthropic" \
  RELAY_MODEL="claude-sonnet-4-5" \
  ./scripts/check-relay.sh

Notes:
  - RELAY_PROTOCOL supports "anthropic" (Messages + Prompt Caching check) or "openai" (Chat Completions).
  - For Anthropic relays, pass the base origin without trailing /v1 (the script appends /v1/messages).
  - For OpenAI relays, pass the base URL with or without /v1 (the script normalizes to /v1/chat/completions).
EOF
  exit 1
fi

BASE="${RELAY_BASE_URL%/}"
MASKED_KEY="${RELAY_API_KEY:0:6}***${RELAY_API_KEY: -4}"
echo "== Ping4U Local Relay Check =="
echo "Endpoint : $BASE"
echo "Protocol : $RELAY_PROTOCOL"
echo "Model    : $RELAY_MODEL"
echo "API Key  : $MASKED_KEY (masked)"
echo

inspect_http_error() {
  local code="$1"
  local body="$2"
  if echo "$body" | grep -qi "<html\|cloudflare\|just a moment"; then
    echo "[WARN] Response looks like an HTML / Cloudflare WAF block instead of JSON."
    echo "       Troubleshooting: https://ping4u.cc/errors?q=cloudflare+403"
    return
  fi
  case "$code" in
    401) echo "[HINT] 401 Auth failure -> https://ping4u.cc/article/error-relay-401-invalid-api-key-conflict" ;;
    402) echo "[HINT] 402 Token/Balance quota -> https://ping4u.cc/article/error-relay-402-insufficient-balance-token-quota" ;;
    403) echo "[HINT] 403 Gateway/Client block -> https://ping4u.cc/article/error-claude-code-relay-403-client-not-allowed" ;;
    429) echo "[HINT] 429 Rate/Concurrency limit -> https://ping4u.cc/article/error-429-rate-limit-concurrency-exceeded" ;;
    529) echo "[HINT] 529 Anthropic Overloaded -> https://ping4u.cc/article/error-claude-529-overloaded" ;;
  esac
}

if [[ "$RELAY_PROTOCOL" == "openai" ]]; then
  if [[ "$BASE" != */v1 ]]; then
    URL="${BASE}/v1/chat/completions"
  else
    URL="${BASE}/chat/completions"
  fi
  PAYLOAD=$(printf '{"model":"%s","max_tokens":16,"messages":[{"role":"user","content":"Reply with OK only."}]}' "$RELAY_MODEL")
  TMP_BODY="$(mktemp)"
  trap 'rm -f "$TMP_BODY"' EXIT
  META=$(curl -sS --max-time 30 -o "$TMP_BODY" -w "%{http_code} %{time_starttransfer}" \
    -X POST "$URL" \
    -H "Authorization: Bearer ${RELAY_API_KEY}" \
    -H "Content-Type: application/json" \
    -d "$PAYLOAD")
  HTTP_CODE="${META%% *}"
  TTFB="${META##* }"
  BODY="$(cat "$TMP_BODY")"
  echo "HTTP Status : $HTTP_CODE (TTFB: ${TTFB}s)"
  if [[ "$HTTP_CODE" != "200" ]]; then
    echo "Body preview: ${BODY:0:400}"
    inspect_http_error "$HTTP_CODE" "$BODY"
    exit 2
  fi
  ECHO_MODEL=$(echo "$BODY" | sed -n 's/.*"model"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n 1)
  echo "Echoed model: ${ECHO_MODEL:-<missing>}"
  echo "[OK] OpenAI-compatible completion succeeded."
  exit 0
fi

if [[ "$RELAY_PROTOCOL" == "anthropic" ]]; then
  if [[ "$BASE" == */v1 ]]; then
    URL="${BASE}/messages"
  else
    URL="${BASE}/v1/messages"
  fi
  # Build a >1024-token deterministic cacheable prefix so Anthropic Prompt Caching activates
  PAD=""
  for _ in $(seq 1 90); do
    PAD="${PAD}Ping4U cache probe sentence for verifying Anthropic prompt caching passthrough integrity. "
  done
  PAYLOAD=$(printf '{"model":"%s","max_tokens":16,"system":[{"type":"text","text":"%s","cache_control":{"type":"ephemeral"}}],"messages":[{"role":"user","content":"Reply OK"}]}' "$RELAY_MODEL" "$PAD")

  TMP1="$(mktemp)"
  TMP2="$(mktemp)"
  trap 'rm -f "$TMP1" "$TMP2"' EXIT

  echo "[1/2] Warm-up request (creating ephemeral cache)..."
  META1=$(curl -sS --max-time 30 -o "$TMP1" -w "%{http_code} %{time_starttransfer}" \
    -X POST "$URL" \
    -H "x-api-key: ${RELAY_API_KEY}" \
    -H "anthropic-version: 2023-06-01" \
    -H "Content-Type: application/json" \
    -d "$PAYLOAD")
  CODE1="${META1%% *}"
  TTFB1="${META1##* }"
  BODY1="$(cat "$TMP1")"
  echo "      HTTP $CODE1 (TTFB: ${TTFB1}s)"
  if [[ "$CODE1" != "200" ]]; then
    echo "Body preview: ${BODY1:0:400}"
    inspect_http_error "$CODE1" "$BODY1"
    exit 2
  fi
  MODEL1=$(echo "$BODY1" | sed -n 's/.*"model"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n 1)
  CACHE_CREATE=$(echo "$BODY1" | sed -n 's/.*"cache_creation_input_tokens"[[:space:]]*:[[:space:]]*\([0-9]*\).*/\1/p' | head -n 1)
  echo "      Echoed model: ${MODEL1:-<missing>} | cache_creation_input_tokens: ${CACHE_CREATE:-0}"

  sleep 1
  echo "[2/2] Follow-up request (checking cache_read_input_tokens)..."
  META2=$(curl -sS --max-time 30 -o "$TMP2" -w "%{http_code} %{time_starttransfer}" \
    -X POST "$URL" \
    -H "x-api-key: ${RELAY_API_KEY}" \
    -H "anthropic-version: 2023-06-01" \
    -H "Content-Type: application/json" \
    -d "$PAYLOAD")
  CODE2="${META2%% *}"
  TTFB2="${META2##* }"
  BODY2="$(cat "$TMP2")"
  echo "      HTTP $CODE2 (TTFB: ${TTFB2}s)"
  if [[ "$CODE2" != "200" ]]; then
    echo "Body preview: ${BODY2:0:400}"
    inspect_http_error "$CODE2" "$BODY2"
    exit 2
  fi
  CACHE_READ=$(echo "$BODY2" | sed -n 's/.*"cache_read_input_tokens"[[:space:]]*:[[:space:]]*\([0-9]*\).*/\1/p' | head -n 1)
  echo "      cache_read_input_tokens: ${CACHE_READ:-0}"
  if [[ "${CACHE_READ:-0}" -gt 0 ]]; then
    echo "[PASS] Prompt Caching passthrough verified (cache_read_input_tokens=${CACHE_READ})."
  else
    echo "[WARN] cache_read_input_tokens is 0! This relay group may not pass through Prompt Caching or rotated upstream pools."
    echo "       Compare high-cache relays: https://ping4u.cc/api-transit/claude-code"
  fi
  exit 0
fi

echo "Unsupported RELAY_PROTOCOL: $RELAY_PROTOCOL (use 'anthropic' or 'openai')"
exit 1
