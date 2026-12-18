#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
RUNTIME_DIR="$ROOT_DIR/.run"

usage() {
  echo "Usage: $0 <start|stop|restart|status> [frontend_port] [backend_port]" >&2
  echo "  Port defaults: frontend=3000, backend=5000" >&2
  exit 2
}

[[ $# -lt 1 || $# -gt 3 ]] && usage

COMMAND="$1"
FRONTEND_PORT="${2:-3000}"
BACKEND_PORT="${3:-5000}"

for port in "$FRONTEND_PORT" "$BACKEND_PORT"; do
  [[ "$port" =~ ^[0-9]{1,5}$ ]] && ((10#$port >= 1 && 10#$port <= 65535)) || {
    echo "Invalid port: $port" >&2
    usage
  }
done
FRONTEND_PORT=$((10#$FRONTEND_PORT))
BACKEND_PORT=$((10#$BACKEND_PORT))
[[ "$FRONTEND_PORT" != "$BACKEND_PORT" ]] || { echo "Frontend and backend ports must differ." >&2; exit 2; }

command -v node >/dev/null || { echo "Node.js is required; run sudo ./install.sh first." >&2; exit 1; }
[[ -f "$BACKEND_DIR/.env" ]] || { echo "Missing backend/.env; run sudo ./install.sh first." >&2; exit 1; }
[[ -f "$BACKEND_DIR/dist/index.js" && -f "$FRONTEND_DIR/.next/BUILD_ID" ]] || {
  echo "Build output missing; run sudo ./install.sh first." >&2
  exit 1
}
mkdir -p "$RUNTIME_DIR"

start_service() {
  local name="$1" dir="$2" port pidfile
  pidfile="$RUNTIME_DIR/$name.pid"
  [[ "$name" == backend ]] && port="$BACKEND_PORT" || port="$FRONTEND_PORT"
  if [[ -f "$pidfile" ]] && kill -0 "$(<"$pidfile")" 2>/dev/null; then
    echo "$name already running (PID $(<"$pidfile"))."
    return
  fi
  if curl -fsS --max-time 2 "http://127.0.0.1:$port" >/dev/null 2>&1 || { [[ "$name" == backend ]] && curl -fsS --max-time 2 "http://127.0.0.1:$port/api/health" >/dev/null 2>&1; }; then
    echo "$name already responding on port $port; leaving the existing process untouched."
    return
  fi
  if [[ "$name" == backend ]]; then
    nohup bash -c 'cd "$1" && set -a && . ./.env && set +a && export PORT="$2" && exec node dist/index.js' _ "$dir" "$BACKEND_PORT" \
      > "$RUNTIME_DIR/$name.log" 2>&1 &
  else
    # Next bakes the /api rewrite destination into the build; repoint it to the runtime backend port.
    for f in "$FRONTEND_DIR/.next/routes-manifest.json" "$FRONTEND_DIR/.next/required-server-files.json" "$FRONTEND_DIR/.next/required-server-files.js" "$FRONTEND_DIR/.next/dev/routes-manifest.json"; do
      [[ -f "$f" ]] && sed -i -E "s#127\.0\.0\.1:[0-9]+#127.0.0.1:$BACKEND_PORT#g" "$f"
    done
    nohup bash -c 'cd "$1" && export PORT="$2" && exec node node_modules/next/dist/bin/next start -p "$2"' _ "$dir" "$FRONTEND_PORT" \
      > "$RUNTIME_DIR/$name.log" 2>&1 &
  fi
  echo $! > "$pidfile"
  sleep 1
  if kill -0 "$(<"$pidfile")" 2>/dev/null; then
    echo "$name started (PID $(<"$pidfile")). Log: $RUNTIME_DIR/$name.log"
  else
    echo "Failed to start $name; see $RUNTIME_DIR/$name.log" >&2
    return 1
  fi
}

stop_service() {
  local name="$1" pidfile
  pidfile="$RUNTIME_DIR/$name.pid"
  if [[ ! -f "$pidfile" ]]; then
    echo "$name is not running."
    return
  fi
  local pid
  pid="$(<"$pidfile")"
  if kill -0 "$pid" 2>/dev/null; then
    kill "$pid"
    for _ in {1..20}; do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.25
    done
    kill -0 "$pid" 2>/dev/null && kill -KILL "$pid" || true
  fi
  rm -f "$pidfile"
  echo "$name stopped."
}

case "$COMMAND" in
  start)
    start_service backend "$BACKEND_DIR"
    start_service frontend "$FRONTEND_DIR"
    echo "Backend:  http://127.0.0.1:$BACKEND_PORT/api/health"
    echo "Frontend: http://localhost:$FRONTEND_PORT"
    ;;
  stop)
    stop_service frontend
    stop_service backend
    ;;
  restart)
    "$0" stop "$FRONTEND_PORT" "$BACKEND_PORT"
    "$0" start "$FRONTEND_PORT" "$BACKEND_PORT"
    ;;
  status)
    for name in backend frontend; do
      pidfile="$RUNTIME_DIR/$name.pid"
      if [[ -f "$pidfile" ]] && kill -0 "$(<"$pidfile")" 2>/dev/null; then
        echo "$name running (PID $(<"$pidfile"))"
      else
        echo "$name stopped"
      fi
    done
    ;;
  *) usage ;;
esac
