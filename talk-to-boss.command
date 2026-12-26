#!/bin/zsh
# Double-click to talk to the Boss.
cd "${0:A:h}" || exit 1
source ./ai-agents/find-tools.sh
use_node 14.14.0
need claude "Claude Code is missing. Install it from https://code.claude.com and try again."
node ai-agents/sync.mjs || exit 1
exec claude --agent boss "$@"
