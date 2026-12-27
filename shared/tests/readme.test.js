import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { updateReadme } from '../../make-readme.mjs';

async function folder(t, readme) {
  const root = await mkdtemp(join(tmpdir(), 'readme-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, 'README.md'), readme);
  const add = async (slug, order, picture) => {
    await mkdir(join(root, 'games', slug), { recursive: true });
    await writeFile(join(root, 'games', slug, 'game.json'), JSON.stringify({ title: `The ${slug}`, tagline: 'Fun & quick', order }));
    if (picture) await writeFile(join(root, 'games', slug, 'screenshot.jpg'), '');
  };
  return { root, add, read: () => readFile(join(root, 'README.md'), 'utf8') };
}
const MARKED = 'Top\n<!-- games: made by make-readme.mjs, do not edit by hand -->\nold\n<!-- /games -->\nBottom\n';

test('lists games with a picture in shelf order, and a new one shows up next time', async (t) => {
  const { root, add, read } = await folder(t, MARKED);
  await add('second', 2, true);
  await add('unfinished', 3, false);
  assert.deepEqual(await updateReadme(root), { listed: ['second'], missing: ['unfinished'] });
  await add('first', 1, true);
  assert.deepEqual((await updateReadme(root)).listed, ['first', 'second']);
  const text = await read();
  assert.ok(text.startsWith('Top\n') && text.endsWith('\nBottom\n') && !text.includes('old'));
  assert.ok(text.indexOf('games/first/screenshot.jpg') < text.indexOf('games/second/screenshot.jpg'));
  assert.ok(text.includes('Fun &#38; quick') && !text.includes('unfinished'));
  await updateReadme(root);
  assert.equal(await read(), text);
});

test('leaves a README without the marks alone', async (t) => {
  const { root, read } = await folder(t, 'Mine\n');
  await mkdir(join(root, 'games'));
  await assert.rejects(updateReadme(root), /needs the lines/);
  assert.equal(await read(), 'Mine\n');
});
