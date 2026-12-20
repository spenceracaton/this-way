import { copyFile, mkdir, readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const appFiles = ['index.html', 'trees.css', 'trees.mjs', 'trees.json', 'sample-oak.svg'];
const sharedFiles = [
  'map-view.mjs', 'coordinates.mjs', 'data/neighborhood.json', 'data/provenance.json',
  'assets/old-northeast.webp', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css',
  'vendor/leaflet/LICENSE'
];

export async function buildTrees(output) {
  if (!output) throw new Error('Pass a new directory for the static preview.');
  const target = resolve(output);
  await mkdir(target);
  const copy = async (source, name) => {
    const destination = resolve(target, name);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(resolve(repo, source), destination);
  };
  for (const file of appFiles) await copy('trees/' + file, file);
  for (const file of sharedFiles) await copy('public/' + file, file);
  await copy('LICENSE.md', 'LICENSE.md');
  const rows = JSON.parse(await readFile(resolve(target, 'trees.json'), 'utf8'));
  const area = JSON.parse(await readFile(resolve(target, 'data/neighborhood.json'), 'utf8'));
  const { project } = await import('../public/coordinates.mjs');
  const ids = new Set();
  for (const row of rows) {
    if (typeof row.id !== 'string' || !row.id || ids.has(row.id)) throw new Error('Missing or duplicate tree ID');
    ids.add(row.id);
    const { x, y } = project(row, area.projection);
    const { left, top, right, bottom } = area.bounds;
    if (x < left || x > right || y < top || y > bottom) throw new Error('Tree pin outside the map: ' + row.id);
    if (row.photo && (!/^[\w-]+\.(?:svg|webp|jpeg|jpg|png)$/.test(row.photo)
        || !(await stat(resolve(target, row.photo))).isFile())) throw new Error('Missing or invalid local photo: ' + row.id);
  }
  return target;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(await buildTrees(process.argv[2]));
}
