#!/bin/zsh
# Double-click to play this game. Works in any folder inside games/, with no changes.
here="${0:A:h}"
cd "$here/../.." || exit 1
source ./ai-agents/find-tools.sh
use_node 18.0.0
exec node start.mjs "${here:t}" --background "$@"
