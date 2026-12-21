import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildTrees } from '../trees/build.mjs';

test('Trees is an isolated static build with required photos and optional descriptions', async () => {
  const root = await mkdtemp(join(tmpdir(), 'trees-preview-'));
  const out = join(root, 'site');
  try {
    await buildTrees(out);
    const names = (await readdir(out)).sort();
    assert.deepEqual(names, ['LICENSE.md', 'assets', 'coordinates.mjs', 'data', 'index.html', 'map-view.mjs', 'sample-magnolia.svg', 'sample-oak.svg', 'sample-palm.svg', 'sample-pine.svg', 'sample-royal.svg', 'trees.css', 'trees.json', 'trees.mjs', 'vendor']);
    const parse = async (file) => JSON.parse(await readFile(join(out, file), 'utf8'));
    const rows = await parse('trees.json');
    assert.equal(rows.length, 5);
    assert.equal(rows[0].photo, 'sample-oak.svg');
    assert.equal(rows[1].photo, 'sample-magnolia.svg');
    assert.ok(rows.every(row => row.photo && row.photoAlt));
    assert.equal(rows[1].description, undefined);
    assert.equal((await parse('data/neighborhood.json')).id, 'old-northeast');
    const html = await readFile(join(out, 'index.html'), 'utf8');
    assert.match(html, /Sample pins · tap a tree/);
    assert.doesNotMatch(html, /tree-list|directory/);
    assert.doesNotMatch(html, /halloween|submission|service-client/);
    await assert.rejects(buildTrees(out), { code: 'EEXIST' });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
