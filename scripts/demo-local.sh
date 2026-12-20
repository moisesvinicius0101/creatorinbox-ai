#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
backend_port="${BACKEND_PORT:-8765}"
frontend_port="${FRONTEND_PORT:-5173}"
python="$root/backend/.venv/bin/python"
if [[ ! -x "$python" || ! -x "$root/frontend/node_modules/.bin/vite" ]]; then
  echo "Install dependencies first. See docs/LOCAL_DEMO.md." >&2
  exit 1
fi
backend_pid=""
frontend_pid=""
cleanup() {
  [[ -z "$frontend_pid" ]] || kill "$frontend_pid" 2>/dev/null || true
  [[ -z "$backend_pid" ]] || kill "$backend_pid" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
(cd "$root/backend"; exec env AI_MODE=demo "$python" -m uvicorn app.main:app --host 127.0.0.1 --port "$backend_port") &
backend_pid=$!
(cd "$root/frontend"; exec env API_PROXY_TARGET="http://127.0.0.1:$backend_port" ./node_modules/.bin/vite --host 127.0.0.1 --port "$frontend_port" --strictPort) &
frontend_pid=$!
echo "Local demo: http://127.0.0.1:$frontend_port"
echo "Local rules only. No Adaption requests are made. Press Ctrl+C to stop."
while kill -0 "$backend_pid" 2>/dev/null && kill -0 "$frontend_pid" 2>/dev/null; do
  sleep 1
done
echo "A demo service stopped. Check the terminal output and port availability." >&2
exit 1
