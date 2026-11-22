#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
RUNTIME_DIR="$ROOT_DIR/.run"

command -v node >/dev/null || { echo "Node.js is required; run sudo ./install.sh first." >&2; exit 1; }
[[ -f "$BACKEND_DIR/.env" ]] || { echo "Missing backend/.env; run sudo ./install.sh first." >&2; exit 1; }
[[ -f "$BACKEND_DIR/dist/index.js" && -f "$FRONTEND_DIR/.next/BUILD_ID" ]] || {
  echo "Build output missing; run sudo ./install.sh first." >&2
  exit 1
}
mkdir -p "$RUNTIME_DIR"

start_service() {
  local name="$1" dir="$2" pidfile="$RUNTIME_DIR/$name.pid" port
  [[ "$name" == backend ]] && port=32781 || port=32780
  if [[ -f "$pidfile" ]] && kill -0 "$(<"$pidfile")" 2>/dev/null; then
    echo "$name already running (PID $(<"$pidfile"))."
    return
  fi
  if curl -fsS --max-time 2 "http://127.0.0.1:$port" >/dev/null 2>&1 || { [[ "$name" == backend ]] && curl -fsS --max-time 2 "http://127.0.0.1:$port/api/health" >/dev/null 2>&1; }; then
    echo "$name already responding on port $port; leaving the existing process untouched."
    return
  fi
  if [[ "$name" == backend ]]; then
    nohup bash -c 'cd "$1" && set -a && . ./.env && set +a && exec node dist/index.js' _ "$dir" \
      > "$RUNTIME_DIR/$name.log" 2>&1 &
  else
    nohup bash -c 'cd "$1" && export PORT=32780 && exec node node_modules/next/dist/bin/next start -p 32780' _ "$dir" \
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
  local name="$1" pidfile="$RUNTIME_DIR/$name.pid"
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

case "${1:-start}" in
  start)
    start_service backend "$BACKEND_DIR"
    start_service frontend "$FRONTEND_DIR"
    echo "Backend:  http://127.0.0.1:32781/api/health"
    echo "Frontend: http://localhost:32780"
    ;;
  stop)
    stop_service frontend
    stop_service backend
    ;;
  restart)
    "$0" stop
    "$0" start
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
  *) echo "Usage: $0 [start|stop|restart|status]" >&2; exit 2 ;;
esac
