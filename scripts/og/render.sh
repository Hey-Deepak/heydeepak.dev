#!/usr/bin/env bash
# Regenerates the share pictures of the home page and the terminal, and apple-touch-icon.png, with the installed Chrome.
set -euo pipefail
cd "$(dirname "$0")/../.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="$PWD/site/src/jsMain/resources/public"
PORT=8102

# The home page's picture imports the film's modules, which Chrome only loads over http.
python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER=$!
trap 'kill "$SERVER"' EXIT
sleep 1

shoot() { # template size output
  "$CHROME" --headless=new --hide-scrollbars --force-device-scale-factor=1 --virtual-time-budget=6000 \
    --window-size="$2" --screenshot="$OUT/$3" "http://127.0.0.1:$PORT/scripts/og/$1" >/dev/null 2>&1
}

shoot home.html 1200,630 og.png
shoot terminal.html 1200,630 og-terminal.png
shoot icon.html 180,180 apple-touch-icon.png
