#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="$HOME/.local/node/bin:$PATH"

echo "Starting BOSCH x Condense EV Battery & Charging Intelligence Stack..."

# 1. Start FastAPI Backend on port 8000
cd "$ROOT_DIR/backend"
"$ROOT_DIR/.venv/bin/uvicorn" main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# 2. Start EV Telemetry Simulator (1.5s interval)
cd "$ROOT_DIR/simulator"
"$ROOT_DIR/.venv/bin/python" simulate_ev.py --route nandi_hills --interval 1.5 &
SIM_PID=$!

# 3. Start Vite React Frontend on port 5173
cd "$ROOT_DIR/frontend"
npm run dev -- --host 0.0.0.0 --port 5173 &
FRONTEND_PID=$!

trap "kill $BACKEND_PID $SIM_PID $FRONTEND_PID 2>/dev/null || true" EXIT
wait
