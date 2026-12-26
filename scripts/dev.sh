#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
PG_CONTAINER="twiggy-postgres"
WORKSPACE_LABEL="Twiggy Dev"

require_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Error: '$1' is required but not installed or not in PATH." >&2
    exit 1
  fi
}

port_in_use() {
  local port="$1"
  if command -v ss >/dev/null 2>&1; then
    ss -ltn "sport = :$port" 2>/dev/null | grep -q ":$port"
  elif command -v lsof >/dev/null 2>&1; then
    lsof -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1
  else
    return 1
  fi
}

require_cmd docker
require_cmd herdr
require_cmd jq

if ! docker info >/dev/null 2>&1; then
  echo "Error: Docker daemon is not running. Start Docker and try again." >&2
  exit 1
fi

# 1. Start Postgres container if not already running/healthy
if docker inspect -f '{{.State.Running}}' "$PG_CONTAINER" 2>/dev/null | grep -q '^true$'; then
  echo "Postgres ($PG_CONTAINER) is already running."
else
  echo "Starting Postgres ($PG_CONTAINER)..."
  docker compose -f "$ROOT_DIR/docker-compose.yml" up -d --wait postgres
fi

# 2. Check Herdr connectivity (works via HERDR_ENV=1 or any reachable Herdr server)
if [[ "${HERDR_ENV:-}" != "1" ]] && ! herdr workspace list >/dev/null 2>&1; then
  echo "Postgres is up, but Herdr is not reachable (HERDR_ENV=${HERDR_ENV:-unset})." >&2
  echo "Start Herdr ('herdr') and re-run: ./scripts/dev.sh" >&2
  exit 1
fi

# 3. Create a dedicated workspace with 3 panes: backend | frontend / postgres
ws_json="$(herdr workspace create --cwd "$ROOT_DIR" --label "$WORKSPACE_LABEL" --focus)"
backend_pane="$(jq -r '.result.root_pane.pane_id' <<<"$ws_json")"

if [[ -z "$backend_pane" || "$backend_pane" == "null" ]]; then
  echo "Error: Could not parse root pane ID from Herdr response:" >&2
  echo "$ws_json" >&2
  exit 1
fi

frontend_json="$(herdr pane split --pane "$backend_pane" --direction right --cwd "$FRONTEND_DIR" --no-focus)"
frontend_pane="$(jq -r '.result.pane.pane_id' <<<"$frontend_json")"

postgres_json="$(herdr pane split --pane "$frontend_pane" --direction down --cwd "$ROOT_DIR" --no-focus)"
postgres_pane="$(jq -r '.result.pane.pane_id' <<<"$postgres_json")"

herdr pane rename "$backend_pane" "backend" >/dev/null
herdr pane rename "$frontend_pane" "frontend" >/dev/null
herdr pane rename "$postgres_pane" "postgres" >/dev/null

# 4. Launch services (or tail logs if already listening)
if port_in_use 8000; then
  herdr pane run "$backend_pane" "echo 'Backend already listening on :8000 — tailing logs/twiggy.log'; tail -f '$BACKEND_DIR/logs/twiggy.log'"
else
  herdr pane run "$backend_pane" "cd '$BACKEND_DIR' && uv run uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
fi

if port_in_use 5173; then
  herdr pane run "$frontend_pane" "echo 'Frontend already listening on :5173'"
else
  herdr pane run "$frontend_pane" "cd '$FRONTEND_DIR' && npm run dev"
fi

herdr pane run "$postgres_pane" "docker logs -f --tail 50 '$PG_CONTAINER'"

echo "Launched '$WORKSPACE_LABEL' in Herdr:"
echo "  backend  ($backend_pane)  -> http://localhost:8000"
echo "  frontend ($frontend_pane) -> http://localhost:5173"
echo "  postgres ($postgres_pane) -> docker logs -f $PG_CONTAINER"
