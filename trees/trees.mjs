import { createMap } from './map-view.mjs';

const $ = (id) => document.getElementById(id);
let map;
let lastTrigger;
const sheetLayout = matchMedia('(max-width: 720px), (max-height: 540px)');

function showText(id, value) {
  const el = $(id);
  el.textContent = value || '';
  el.hidden = !value;
}

function showTree(tree) {
  const panel = $('details');
  panel.hidden = !tree;
  const img = $('photo-image');
  if (!tree) {
    img.removeAttribute('src');
    return;
  }
  lastTrigger = $('map').querySelector('[data-pin="' + CSS.escape(tree.id) + '"]');
  showText('selected-label', `Tree ${tree.label} · sample`);
  showText('selected-name', tree.name);
  showText('species', tree.species);
  showText('description', tree.description);
  img.src = tree.photo;
  img.alt = tree.photoAlt;
  showText('photo-credit', tree.photoCredit);
  panel.scrollTop = 0;
  $('selected-name').focus({ preventScroll:true });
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
  const artwork = new Image();
  artwork.alt = 'Illustrated street map of Old Northeast';
  artwork.src = new URL(area.rasterArtwork, new URL('./', location.href)).href;
  await artwork.decode();
  map = createMap({
    leaflet: window.L, element: $('map'), area, pins, artwork, onSelect: showTree,
    openingCamera: (width, height) => {
      const {left,right,top,bottom} = area.overviewBounds || area.bounds;
      const mapWidth = right-left, mapHeight = bottom-top;
      const scale = Math.min(Math.max(width / mapWidth, height / mapHeight), height / (mapHeight * .62));
      return {x:(left+right)/2, y:(top+bottom)/2, zoom:Math.log2(scale)};
    },
    selectionInsets: () => {
      const card = $('details');
      if (card.hidden) return null;
      return sheetLayout.matches
        ? {left:34,top:48,right:52,bottom:card.offsetHeight + 48}
        : {left:36,top:48,right:card.offsetWidth + 50,bottom:35};
    },
    preferNearestPin: true
  });
  $('map-status').hidden = true;
  $('reset').hidden = false;
}

function closeTree(restoreFocus) {
  if ($('details').hidden) return;
  map?.select(null);
  if (restoreFocus && lastTrigger?.isConnected) lastTrigger.focus({preventScroll:true});
}

$('close').addEventListener('click', () => closeTree(true));
$('reset').addEventListener('click', () => map?.reset());
$('photo-image').addEventListener('load', () => map?.revealSelection());
$('details').addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeTree(true);
});
start().catch(() => {
  $('map-status').textContent = 'Tree map unavailable. Try reloading the page.';
}).finally(() => $('map').setAttribute('aria-busy', 'false'));
