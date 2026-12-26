#!/bin/zsh
# Double-click to put the games online with Cloudflare, or to update them there.
# The first time, your browser opens so you can sign in to Cloudflare.
cd "${0:A:h}" || exit 1
source ./ai-agents/find-tools.sh
use_node 22.19.0
need npx "npx is missing. Reinstall Node.js from https://nodejs.org and try again."
echo "Using Node.js $(node --version)."
echo "This puts your games on the public internet. Anyone with the link can play."
# --yes is for Claude, and only after the owner has said yes to this publish.
if [[ $1 != --yes ]]; then
  read -q "?Publish now? (y/n) " || { echo; exit 0; }
fi
echo
# Its own download folder, so a half-finished download from an older Node.js is never reused.
export npm_config_cache="$HOME/Library/Caches/games-publish"
exec npx --yes wrangler@4 deploy
