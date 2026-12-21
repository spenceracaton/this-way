import { chromium, webkit, devices } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const base = new URL(process.argv[2] || 'http://127.0.0.1:5174/');
const screenshots = process.argv[3];
if (screenshots) await mkdir(screenshots, { recursive:true });
const cases = [
  ['desktop', chromium, { viewport:{ width:1280, height:900 } }],
  ['phone', webkit, devices['iPhone 13']],
  ['narrow', chromium, { viewport:{ width:320, height:568 }, isMobile:true, hasTouch:true }]
];
for (const [name, nominalEngine, options] of cases) {
  const engine = process.env.TREE_CHROMIUM_PATH ? chromium : nominalEngine;
  const browser = await engine.launch(process.env.TREE_CHROMIUM_PATH ? {executablePath:process.env.TREE_CHROMIUM_PATH} : {});
  try {
    const page = await browser.newPage(options);
    const errors = [], unexpected = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('request', req => {
      const url = new URL(req.url());
      if (url.origin !== base.origin || url.pathname.startsWith('/api/')) unexpected.push(url.href);
    });
    page.on('response', res => {
      if (res.status() >= 400) errors.push(res.status() + ' ' + res.url());
    });
    await page.goto(base.href);
    await page.locator('#map[aria-busy=false]').waitFor({timeout:5000});
    await page.getByRole('button', {name:'Reset map'}).waitFor({timeout:5000});
    assert.equal(await page.locator('.map-pin').count(), 5);
    assert.equal(await page.locator('#tree-list').count(), 0);
    const viewport = page.viewportSize();
    const map = await page.locator('#map').boundingBox();
    assert.ok(map.height > viewport.height * .8 && map.width >= viewport.width - 2);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), true);
    await page.locator('[data-pin=sample-oak]').click();
    assert.equal(await page.locator('#selected-name').textContent(), 'The shade tree');
    assert.equal(await page.locator('#description').isVisible(), true);
    assert.equal(await page.locator('#tree-photo').isVisible(), true);
    await page.locator('#photo-image').evaluate(img=>img.decode());
    if (screenshots) await page.screenshot({path:join(screenshots, name + '.png'), fullPage:true});
    await page.getByRole('button', {name:'Close tree details'}).click();
    await page.locator('[data-pin=sample-pin]').click();
    assert.equal(await page.locator('#selected-name').textContent(), 'Tree 2');
    assert.equal(await page.locator('#tree-photo').isVisible(), true);
    await page.locator('#photo-image').evaluate(img=>img.decode());
    for (const id of ['#species','#description']) assert.equal(await page.locator(id).isVisible(), false);
    await page.getByRole('button', {name:'Close tree details'}).click();
    const palm = page.locator('[data-pin=sample-palm]');
    await palm.focus();
    await page.keyboard.press('Enter');
    await page.locator('#details').waitFor();
    const overlay = await page.locator('#details').boundingBox();
    assert.ok(overlay.y >= map.y && overlay.x >= map.x && overlay.y + overlay.height <= map.y + map.height + 1);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#details').isVisible(), false);
    assert.equal(await palm.evaluate(el=>el===document.activeElement), true);
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpected, []);
    console.log(name + ' (' + engine.name() + '): pin clicks, complete/empty details, close/focus, no API or overflow');
  } finally { await browser.close(); }
}
