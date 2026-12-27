// Makes the site/ folder: plain files that any web host can serve over https.
// Only what a player needs goes in. Usage: node make-website.mjs
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportReadme } from './make-readme.mjs';
import { headersFile, protectPage } from './security.mjs';
import { listGames, shelfPage } from './shelf.mjs';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const SITE = join(ROOT, 'site');
const PRIVATE = ['docs', 'tests', 'game.json', 'start.command', 'screenshot.jpg'];

const copy = (from) =>
  cp(join(ROOT, from), join(SITE, from), {
    recursive: true,
    filter: (path) => {
      const name = basename(path);
      if (name.startsWith('.')) return false;
      const inside = relative(join(ROOT, from), path).split(sep)[0];
      return !PRIVATE.includes(inside);
    },
  });

const games = await listGames(ROOT);
await rm(SITE, { recursive: true, force: true });
await mkdir(SITE, { recursive: true });
await copy('shared');
for (const g of games) {
  await copy(join('games', g.slug));
  const page = join(SITE, 'games', g.slug, 'index.html');
  await writeFile(page, protectPage(await readFile(page, 'utf8')));
}
await writeFile(join(SITE, 'index.html'), protectPage(shelfPage(games)));
await writeFile(join(SITE, '_headers'), headersFile());
await writeFile(join(SITE, '.nojekyll'), ''); // tells GitHub Pages to serve the files as they are
console.log(`site/ is ready with: ${games.map((g) => g.title ?? g.slug).join(', ')}`);
await reportReadme(ROOT);
