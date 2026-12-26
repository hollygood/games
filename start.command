#!/bin/zsh
# Double-click to play. The games then run in the background, so this window can be closed.
cd "${0:A:h}" || exit 1
source ./ai-agents/find-tools.sh
use_node 18.0.0
exec node start.mjs --background "$@"
