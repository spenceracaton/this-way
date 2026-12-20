import { createMap } from './map-view.mjs';

const $ = (id) => document.getElementById(id);
let map;
let lastTrigger;
let dataReady = false;

function showText(id, value) {
  const el = $(id);
  el.textContent = value || '';
  el.hidden = !value;
}

function showTree(tree) {
  const panel = $('details');
  panel.hidden = !tree;
  for (const button of $('tree-list').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(tree?.id === button.dataset.tree));
  }
  if (!tree) return;
  lastTrigger = document.activeElement.closest?.('[data-tree], [data-pin]') ?? lastTrigger;
  showText('selected-label', `Tree ${tree.label}`);
  showText('selected-name', tree.name);
  showText('species', tree.species);
  showText('description', tree.description);
  const img = $('photo-image');
  $('tree-photo').hidden = !tree.photo;
  if (tree.photo) {
    img.src = tree.photo;
    img.alt = tree.photoAlt || tree.name;
    showText('photo-credit', tree.photoCredit);
  } else {
    img.removeAttribute('src');
    img.alt = '';
  }
}

async function getJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Data unavailable');
  return response.json();
}

async function start() {
  const [area, rows] = await Promise.all([
    getJson('./data/neighborhood.json'), getJson('./trees.json')
  ]);
  const pins = rows.map((row, index) => ({
    ...row, label: String(index + 1), name: row.name?.trim() || `Tree ${index + 1}`
  }));
  for (const tree of pins) {
    const item = document.createElement('li');
    const button = document.createElement('button');
    const number = document.createElement('span');
    number.textContent = tree.label;
    number.className = 'number';
    number.setAttribute('aria-hidden', 'true');
    button.type = 'button';
    button.dataset.tree = tree.id;
    button.setAttribute('aria-pressed', 'false');
    button.append(number, document.createTextNode(tree.name));
    button.addEventListener('click', () => {
      lastTrigger = button;
      if (map) map.select(tree.id); else showTree(tree);
      $('selected-name').focus({ preventScroll:true });
    });
    item.append(button);
    $('tree-list').append(item);
  }
  dataReady = true;
  const artwork = new Image();
  artwork.alt = 'Illustrated street map of Old Northeast';
  artwork.src = new URL(area.rasterArtwork, new URL('./', location.href)).href;
  await artwork.decode();
  map = createMap({
    leaflet: window.L, element: $('map'), area, pins, artwork, onSelect: showTree,
    preferNearestPin: true
  });
  $('map-status').hidden = true;
  $('reset').hidden = false;
}

function closeTree(restoreFocus) {
  if ($('details').hidden) return;
  if (map) map.select(null); else showTree(null);
  if (restoreFocus && lastTrigger?.isConnected) lastTrigger.focus({preventScroll:true});
}

$('close').addEventListener('click', () => closeTree(true));
$('reset').addEventListener('click', () => map?.reset());
$('details').addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeTree(true);
});
start().catch(() => {
  $('map-status').textContent = dataReady
    ? 'Map unavailable. You can still use the tree list.'
    : 'Tree map unavailable. Try reloading the page.';
}).finally(() => $('map').setAttribute('aria-busy', 'false'));
