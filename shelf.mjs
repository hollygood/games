// The page that lists every game. Used by start.mjs on this computer and by make-website.mjs.
// All links are relative, so the page works at any web address, including a sub-folder.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Every folder in games/ that has a game.json, in shelf order. */
export async function listGames(root) {
  const found = [];
  for (const d of await readdir(join(root, 'games'), { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    let text;
    try {
      text = await readFile(join(root, 'games', d.name, 'game.json'), 'utf8');
    } catch {
      continue; // Not ready to play yet.
    }
    try {
      found.push({ ...JSON.parse(text), slug: d.name });
    } catch (e) {
      console.error(`games/${d.name}/game.json has a mistake, so the game is left out: ${e.message}`);
    }
  }
  return found.sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.slug.localeCompare(b.slug));
}

export function shelfPage(games) {
  const cards = games.map(
    (g) => `<li><a href="games/${encodeURIComponent(g.slug)}/" style="--c:${/^#[0-9a-f]{6}$/i.test(g.color) ? g.color : '#ff9416'}"><h2>${esc(g.title ?? g.slug)}</h2><p>${esc(g.tagline ?? '')}</p><small>${esc((g.controls ?? []).join(', '))}</small></a></li>`,
  );
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Games</title>
<style>@font-face{font-family:L;src:url(shared/fonts/lilita-one.woff2)}@font-face{font-family:F;src:url(shared/fonts/figtree-600.woff2)}
body{margin:0;padding:8vh 6vw;background:#0b2530;color:#fff6da;font:600 18px/1.5 F,system-ui}h1,h2{font-family:L;font-weight:400;line-height:1.1;margin:0}h1{font-size:52px;margin-bottom:32px}h2{font-size:36px}
ul{list-style:none;padding:0;margin:0;display:grid;gap:20px;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))}a{display:block;height:100%;box-sizing:border-box;padding:28px;border-radius:18px;background:var(--c);color:#1d1005;text-decoration:none}a:hover,a:focus-visible{outline:4px solid #fff6da}a p{margin:10px 0 18px}
#coach{font:400 min(5vh,6vw)/1.2 L;color:#ffd83d;min-height:1.2em;margin:-12px 0 24px}#top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;margin-bottom:32px}#top h1{margin:0}#hands[hidden],#camera{display:none}
#hands{display:flex;align-items:center;gap:14px;font:inherit;font-size:20px;color:#fff6da;background:#1d4353;border:0;border-radius:18px;padding:12px 18px;cursor:pointer}#hands:focus-visible{outline:4px solid #fff6da}#hands:disabled{opacity:.6}
#hands i{width:58px;height:32px;border-radius:16px;background:#0b2530;box-shadow:inset 0 0 0 3px #8fb0b4;position:relative}#hands i::after{content:"";position:absolute;left:6px;top:6px;width:20px;height:20px;border-radius:50%;background:#8fb0b4;transition:transform .15s}#hands[aria-checked=true] i{background:#ffd83d;box-shadow:none}#hands[aria-checked=true] i::after{transform:translateX(26px);background:#1d1005}#hands b{min-width:1.9em;text-align:left}#hint{font-size:16px;color:#d5e6da;margin:28px 0 0}
.camera-on #camera{display:block;position:fixed;right:18px;bottom:18px;width:clamp(120px,15vw,220px);border-radius:14px;outline:4px solid #ff8a7a;transform:scaleX(-1);pointer-events:none}#camera.seen{outline-color:#a8f5dc!important}</style></head>
<body><div id="top"><h1>Games</h1><button id="hands" role="switch" aria-checked="false" aria-label="Hand control" data-no-hand hidden>Hand control<i></i><b>Off</b></button></div><p id="coach" role="status"></p><ul>${cards.join('') || '<li>No games yet.</li>'}</ul>
<p id="hint">Hand control uses the camera, so you can choose by holding up a hand. The picture stays on this device.</p>
<div id="camera"><video id="video" muted playsinline style="display:block;width:100%;border-radius:14px"></video></div>
<script type="module" src="shared/shelf/shelf.js"></script></body></html>
`;
}
