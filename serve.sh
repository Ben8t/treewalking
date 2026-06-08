#!/usr/bin/env bash
cd "$(dirname "$0")"
PORT="${1:-8777}"
echo "Treewalking MVP → http://localhost:$PORT"
exec python3 -m http.server "$PORT"
