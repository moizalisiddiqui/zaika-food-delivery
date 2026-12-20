#!/bin/bash
# Zaika demo launcher for macOS and Linux. Needs Node.js 20+ (https://nodejs.org).
cd "$(dirname "$0")/server" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 20 or newer is required. Install it from https://nodejs.org and run this again."
  read -r -p "Press Enter to close" _; exit 1
fi
export PORT="${PORT:-8080}"
echo
echo " Starting Zaika... keep this window open during the demo."
echo " The very first start downloads the database engine and can take a few minutes."
echo
( sleep 10; (open "http://localhost:$PORT" || xdg-open "http://localhost:$PORT") >/dev/null 2>&1 ) &
node src/server.js
read -r -p "The server stopped. Press Enter to close" _
