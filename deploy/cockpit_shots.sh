#!/bin/sh
# Screenshot the real cockpit for the landing page, so the landing never shows a mock that
# drifts from the product. Needs the agent running with the seeded store (the 40 dev threads).
#   deploy/cockpit_shots.sh [agent-url] [thread-id]
set -eu
url=${1:-http://localhost:8000}
thread=${2:-D021}
root=$(cd "$(dirname "$0")/.." && pwd)
out="$root/agent/web/assets/shots"
chrome=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}
trace=$(curl -fsS "$url/api/queue?limit=500" | python3 -c "import json,sys; print(next(r['trace_id'] for r in json.load(sys.stdin) if r['thread_id']=='$thread'))")
profile=$(mktemp -d)
mkdir -p "$out"
for grade in dark light; do
  "$chrome" --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$profile" \
    --force-device-scale-factor=2 --window-size=1440,900 --virtual-time-budget=6000 \
    --screenshot="$out/cockpit-$grade.png" "$url/app/?tour=0&grade=$grade#/t/$trace" >/dev/null 2>&1
  cwebp -quiet -q 82 "$out/cockpit-$grade.png" -o "$out/cockpit-$grade.webp" && rm "$out/cockpit-$grade.png"
done
rm -rf "$profile"
ls -la "$out"
