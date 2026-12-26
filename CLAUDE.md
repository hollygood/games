# Game studio

This folder holds small browser games and the AI team that makes them.

- `ai-agents/TEAM.md`: roles, handovers, folder layout and the rules every game follows. Read it first.
- Edit roles in `ai-agents/roles/`, then run `node ai-agents/sync.mjs`. `.claude/agents/` holds copies.
- `node start.mjs [slug] [--no-open]` serves the games on http://localhost:8321.
- `npm test` runs every test. Node 20 or newer, no packages to install.
