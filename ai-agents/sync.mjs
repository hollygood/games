// Copies the role files into .claude/agents, where Claude Code looks for them.
// ai-agents/roles is the only place to edit. Run: node ai-agents/sync.mjs [--check]
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const here = fileURLToPath(new URL('.', import.meta.url));
const from = join(here, 'roles');
const to = join(here, '..', '.claude', 'agents');
const check = process.argv.includes('--check');
const MARK = '<!-- Copied from ai-agents/roles by sync.mjs. Edit it there. -->';

const problems = [];
const roles = [];
for (const file of (await readdir(from)).filter((f) => f.endsWith('.md')).sort()) {
  const text = await readFile(join(from, file), 'utf8');
  const head = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  const get = (key) => head.match(new RegExp(`^${key}: *(.+)$`, 'm'))?.[1];
  const name = file.slice(0, -3);
  if (get('name') !== name) problems.push(`${file}: "name" must be ${name}`);
  if (!get('description')) problems.push(`${file}: "description" is missing`);
  roles.push({ name, file, text, tools: get('tools') ?? '' });
}
const boss = roles.find((r) => r.name === 'boss');
if (!boss) problems.push('boss.md is missing');
const listed = (boss?.tools.match(/Agent\(([^)]*)\)/)?.[1] ?? '').split(',').map((s) => s.trim());
for (const r of roles) if (r !== boss && !listed.includes(r.name)) problems.push(`The Boss cannot reach ${r.name}: add it to Agent(...) in boss.md`);
for (const n of listed) if (n && !roles.some((r) => r.name === n)) problems.push(`The Boss lists ${n}, but roles/${n}.md does not exist`);

if (problems.length) {
  console.error('Fix the team first:\n- ' + problems.join('\n- '));
  process.exit(1);
}
if (check) {
  console.log(`${roles.length} roles are fine.`);
} else {
  await mkdir(to, { recursive: true });
  const old = (await readdir(to)).filter((f) => f.endsWith('.md'));
  for (const r of roles) await writeFile(join(to, r.file), `${r.text.trimEnd()}\n\n${MARK}\n`);
  // Remove copies of roles that were retired, and nothing that was put there by hand.
  for (const f of old) {
    if (roles.some((r) => r.file === f)) continue;
    if ((await readFile(join(to, f), 'utf8')).includes(MARK)) await rm(join(to, f));
  }
  console.log(`Team ready: ${roles.map((r) => r.name).join(', ')}`);
}
