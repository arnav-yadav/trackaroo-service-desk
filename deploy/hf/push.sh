#!/bin/sh
# Assemble the Space bundle from the repo and push it to the Hugging Face Space's git remote.
#   deploy/hf/push.sh <space-git-url>   e.g. https://huggingface.co/spaces/<user>/<space>
# Git asks for credentials (an HF write token as the password); none are stored by this script.
set -eu
url=${1:?usage: deploy/hf/push.sh <space-git-url>}
root=$(cd "$(dirname "$0")/../.." && pwd)
out=$(mktemp -d)
git clone --depth 1 "$url" "$out/space"
cd "$out/space"
git rm -rq --ignore-unmatch . >/dev/null
mkdir -p agent mock-tools
cp -R "$root/schema" .
cp "$root/agent/requirements.txt" agent/
cp -R "$root/agent/app" "$root/agent/web" agent/
mkdir -p agent/data && cp "$root/agent/data/seed.jsonl" agent/data/ 2>/dev/null || touch agent/data/.gitkeep
cp "$root/mock-tools/app.py" "$root/mock-tools/requirements.txt" mock-tools/
cp -R "$root/mock-tools/data" mock-tools/
cp "$root/deploy/hf/Dockerfile" "$root/deploy/hf/start.sh" "$root/deploy/hf/README.md" "$root/results.json" .
find . -name __pycache__ -prune -exec rm -rf {} + ; find . -name .taste-skill -prune -exec rm -rf {} +
find . -name '*.db' -delete
git add -A
git commit -qm "Deploy $(git -C "$root" rev-parse --short HEAD)"
git push
echo "pushed $(git -C "$root" rev-parse --short HEAD) to $url"
