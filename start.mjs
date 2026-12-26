// Serves this folder to your own browser. The camera only works on a real address, not on a
// double-clicked HTML file. Open pages refresh themselves when a file changes.
// Usage: node start.mjs [game-folder-name] [--no-open] [--background] [--stop]
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, readdir, stat } from 'node:fs/promises';
import { execFile, spawn } from 'node:child_process';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT ?? 8321);
const PUBLIC = ['games', 'shared']; // nothing else in this folder is served
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
};
const args = process.argv.slice(2);
const game = args.find((a) => !a.startsWith('--'));
const url = `http://localhost:${PORT}/${game ? `games/${encodeURIComponent(game)}/` : ''}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Loads a file of ours again whenever it has changed. */
async function fresh(file) {
  const at = new URL(file, import.meta.url);
  return import(`${at}?${(await stat(at)).mtimeMs}`);
}

// ---------- Refreshing open pages. Only here, never on the published site ----------
const LIVE = `// Reloads this page when a game file has changed, but never in the middle of a game.
const BUSY = ['countdown', 'ready', 'playing', 'paused', 'over', 'setup'];
let first = null;
let due = false;
new EventSource('/changes').onmessage = (e) => { first ??= e.data; due = e.data !== first; };
setInterval(() => {
  if (due && !BUSY.includes(document.body.dataset.scene) && !document.querySelector('button:disabled')) location.reload();
}, 500);
`;
const withLive = (html) => html.replace(/<\/body>/i, '<script type="module" src="/live.js"></script>\n</body>');
const pages = new Set();

/** One text that is different whenever any file a page can use is different. */
async function filesNow() {
  const seen = [];
  const look = async (dir) => {
    for (const d of await readdir(dir, { withFileTypes: true })) {
      if (d.name.startsWith('.') || ['docs', 'tests', 'vendor'].includes(d.name)) continue;
      const path = join(dir, d.name);
      if (d.isDirectory()) await look(path);
      else seen.push(`${path} ${(await stat(path)).mtimeMs}`);
    }
  };
  for (const dir of PUBLIC) await look(join(ROOT, dir));
  for (const file of ['shelf.mjs', 'security.mjs']) seen.push((await stat(join(ROOT, file))).mtimeMs);
  return seen.sort().join('\n');
}
const short = (text) => {
  let n = 0;
  for (const c of text) n = (Math.imul(n, 31) + c.charCodeAt(0)) | 0;
  return String(n);
};

async function watch() {
  const own = new URL(import.meta.url);
  const started = (await stat(own)).mtimeMs;
  let told = await filesNow();
  let before = told;
  let ownBefore = started;
  for (;;) {
    await wait(1000);
    try {
      // Wait until nothing has changed for a moment, so a half-saved set of files is never shown.
      const now = pages.size ? await filesNow() : told;
      if (now !== told && now === before) {
        told = now;
        for (const page of pages) page.write(`data: ${short(now)}\n\n`);
      }
      before = now;
      const ownNow = (await stat(own)).mtimeMs;
      // This file itself is new: start the new version, which takes over from this one.
      if (ownNow !== started && ownNow === ownBefore) return background();
      ownBefore = ownNow;
    } catch {} // a file was being replaced just then
  }
}

// ---------- The server ----------
const server = createServer(async (req, res) => {
  const send = (code, body, type = 'text/plain') => res.writeHead(code, { 'content-type': type }).end(body);
  try {
    const { HEADERS } = await fresh('./security.mjs');
    for (const [name, value] of Object.entries(HEADERS)) res.setHeader(name, value);
    // Only this computer's own address, so no website can point its own name at this server.
    if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host ?? '')) return send(403, 'Forbidden');
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/') {
      const { listGames, shelfPage } = await fresh('./shelf.mjs');
      res.setHeader('cache-control', 'no-cache');
      return send(200, withLive(shelfPage(await listGames(ROOT))), TYPES['.html']);
    }
    if (path === '/whoami') return send(200, 'game-studio ' + ROOT);
    if (path === '/live.js') return send(200, LIVE, TYPES['.js']);
    if (path === '/changes') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      res.write(`retry: 1000\ndata: ${short(await filesNow())}\n\n`);
      pages.add(res);
      return res.on('close', () => pages.delete(res));
    }
    const file = normalize(join(ROOT, path));
    const parts = file.slice(ROOT.length).split(sep);
    if (!file.startsWith(ROOT) || !PUBLIC.includes(parts[0]) || parts.some((p) => p.startsWith('.'))) return send(404, 'Not found');
    let target = file;
    let info = await stat(target);
    if (info.isDirectory()) {
      if (!path.endsWith('/')) return res.writeHead(302, { location: path + '/' }).end();
      target = join(target, 'index.html');
      info = await stat(target);
    }
    res.setHeader('cache-control', target.includes(`${sep}vendor${sep}`) ? 'max-age=86400' : 'no-cache');
    if (extname(target) === '.html') return send(200, withLive(await readFile(target, 'utf8')), TYPES['.html']);
    res.writeHead(200, { 'content-type': TYPES[extname(target)] ?? 'application/octet-stream', 'content-length': info.size });
    if (req.method === 'HEAD') return res.end();
    createReadStream(target).on('error', () => res.destroy()).pipe(res);
  } catch (e) {
    if (res.headersSent) return res.destroy();
    send(e.code === 'ENOENT' ? 404 : 500, e.code === 'ENOENT' ? 'Not found' : 'Error');
  }
});

// ---------- Starting and stopping ----------
function open() {
  if (args.includes('--no-open')) return;
  const [cmd, ...rest] = { darwin: ['open'], win32: ['cmd', '/c', 'start', ''] }[process.platform] ?? ['xdg-open'];
  spawn(cmd, [...rest, url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

/** 'ours' when these games are already being served, 'other' for another program, '' when the port is free. */
async function whoIsThere() {
  try {
    const answer = await fetch(`http://localhost:${PORT}/whoami`, { signal: AbortSignal.timeout(2000) });
    return (await answer.text()) === 'game-studio ' + ROOT ? 'ours' : 'other';
  } catch (e) {
    return e.cause?.code === 'ECONNREFUSED' || e.cause?.errors?.every((x) => x.code === 'ECONNREFUSED') ? '' : 'other';
  }
}

/** Ends an earlier start of these same games, which may still be running an old version. */
async function stopEarlier() {
  if ((await whoIsThere()) !== 'ours') return false;
  const pids = await new Promise((done) =>
    execFile('lsof', ['-t', `-iTCP:${PORT}`, '-sTCP:LISTEN'], { env: { ...process.env, PATH: `${process.env.PATH}:/usr/sbin` } }, (_, out) => done((out ?? '').split('\n').filter(Boolean).map(Number))),
  );
  for (const pid of pids) if (pid !== process.pid) process.kill(pid);
  for (let i = 0; i < 20 && (await whoIsThere()); i++) await wait(100);
  return pids.length > 0;
}

/** Starts the server on its own, so no window has to stay open. It takes over from this one. */
function background() {
  const rest = args.filter((a) => a !== '--background' && a !== '--no-open');
  spawn(process.execPath, [fileURLToPath(import.meta.url), ...rest, '--no-open'], { cwd: ROOT, stdio: 'ignore', detached: true }).unref();
}

const inTheWay = () => {
  console.error(`Port ${PORT} is used by another program. Try: PORT=8322 node start.mjs`);
  process.exitCode = 1;
};

if (args.includes('--stop')) {
  console.log((await stopEarlier()) ? 'The games have stopped.' : 'The games were not running.');
} else if (args.includes('--background')) {
  await stopEarlier();
  if (await whoIsThere()) inTheWay();
  else {
    background();
    let up = '';
    for (let i = 0; i < 50 && !up; i++) {
      await wait(100);
      up = await whoIsThere();
    }
    if (up === 'ours') {
      console.log(`Your games are at ${url}\nThey keep running until this computer restarts. You can close this window.`);
      open();
    } else {
      console.error('The games did not start. Run this to see why: node start.mjs');
      process.exitCode = 1;
    }
  }
} else {
  let tries = 0;
  server.on('error', async (e) => {
    if (e.code !== 'EADDRINUSE') throw e;
    if (tries++ < 3 && (await stopEarlier())) return server.listen(PORT, 'localhost');
    inTheWay();
  });
  server.on('listening', () => {
    console.log(`Your games are at ${url}\nKeep this window open while you play. Press Control-C to stop.`);
    open();
    watch();
  });
  server.listen(PORT, 'localhost');
}
