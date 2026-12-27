// Fills the picture list in README.md from the game folders, so it always matches the games.
// A game is listed when its folder has a game.json and a screenshot.jpg.
// make-website.mjs runs this too, so every publish brings the list up to date. Usage: node make-readme.mjs
import { readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listGames } from './shelf.mjs';

const WEBSITE = 'https://games.health-checker.workers.dev/';
const PICTURE = 'screenshot.jpg';
const START = '<!-- games: made by make-readme.mjs, do not edit by hand -->';
const END = '<!-- /games -->';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function gallery(games) {
  const cells = games.map(({ slug, title = slug, tagline = '' }) => {
    const folder = `games/${encodeURIComponent(slug)}/`;
    const link = `<a href="${WEBSITE}${folder}">`;
    return `    <td width="50%" valign="top">${link}<img src="${folder}${PICTURE}" alt="${esc(title)} being played" width="400"></a><br><b>${link}${esc(title)}</a></b><br>${esc(tagline)}</td>\n`;
  });
  let rows = '';
  for (let i = 0; i < cells.length; i += 2) rows += `  <tr>\n${cells.slice(i, i + 2).join('')}  </tr>\n`;
  return `<table>\n${rows}</table>`;
}

/** Returns the names of the games that are listed, and of those left out because they have no picture yet. */
export async function updateReadme(root) {
  const [listed, missing] = [[], []];
  for (const g of await listGames(root)) {
    const found = await stat(join(root, 'games', g.slug, PICTURE)).catch(() => null);
    (found ? listed : missing).push(g);
  }
  const file = join(root, 'README.md');
  const before = await readFile(file, 'utf8');
  const [from, to] = [before.indexOf(START), before.indexOf(END)];
  if (from < 0 || to < from) throw new Error(`README.md needs the lines "${START}" and "${END}" around the list of games.`);
  const after = `${before.slice(0, from)}${START}\n${gallery(listed)}\n${before.slice(to)}`;
  if (after !== before) await writeFile(file, after);
  return { listed: listed.map((g) => g.slug), missing: missing.map((g) => g.slug) };
}

/** Does the same and says what happened. A problem here never stops a publish. */
export async function reportReadme(root) {
  try {
    const { listed, missing } = await updateReadme(root);
    console.log(`README.md shows: ${listed.join(', ')}`);
    for (const slug of missing) console.warn(`Not in README.md: ${slug}. Save a picture of it being played as games/${slug}/${PICTURE}.`);
  } catch (e) {
    console.warn(`README.md was not updated: ${e.message}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await reportReadme(fileURLToPath(new URL('.', import.meta.url)));
