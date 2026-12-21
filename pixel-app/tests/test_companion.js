// Run with node tests/test_companion.js and Playwright's Chromium.
// The page is the exact offline build. Intercept its origin to work on hosts that disable file://.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');

async function test(browser, file, width, early) {
  const page = await browser.newPage({ viewport: { width, height: width === 320 ? 568 : 844 }, isMobile: true, hasTouch: true });
  const errors = [], network = [];
  page.on('pageerror', e => errors.push(e.message));
  const home = 'http://localhost/pixel-local.html';
  await page.route('**/*', route => {
    if (route.request().url() === home) return route.fulfill({ path: file, contentType: 'text/html; charset=utf-8' });
    network.push(route.request().url());
    return route.abort();
  });
  await page.addInitScript(flag => {
    window.rn = [];
    window.ReactNativeWebView = { postMessage: value => window.rn.push(JSON.parse(value)) };
    window.PIXEL_COMPANION = flag;
    localStorage.setItem('pixel_mode', 'clavier');
    localStorage.setItem('pixel.exos.open', '1');
  }, early);
  await page.goto(home);
  await page.evaluate(() => PixelCompanion.start());
  await page.waitForFunction(() => rn.some(m => m.panels?.includes('minuteur')) && document.querySelector('.hab-sheet'));
  assert.equal(await page.locator('.comp-head').count(), 1);
  assert.match(await page.locator('.comp-head time').innerText(), /^\d{2}:\d{2}$/);
  assert.equal(await page.locator('.comp-alarm').isVisible(), false);
  await page.evaluate(() => { window.PixelNextAlarm = '07:15'; PixelCompanion.refresh(); });
  assert.equal(await page.locator('.comp-alarm').innerText(), '07:15');
  assert.equal(await page.evaluate(() => window.PixelPortraitClock), true);
  assert.equal(await page.locator('#crt').isVisible(), true);
  assert.equal(await page.locator('.modes:visible,.kb:visible,.cmd:visible,.cast:visible,#exos:visible').count(), 0);
  assert.deepEqual(await page.evaluate(() => ['boutique', 'look', 'reveil', 'amis'].map(PixelPanel)), [false, false, false, false]);
  await page.tap('.comp-head');
  assert.equal(await page.evaluate(() => rn.filter(m => m.menu).length), 1);
  for (const [id, selector] of [['jeux', '.hab-jeux'], ['habitudes', '.hab-sched'], ['minuteur', '#compTimer'], ['photo', '#exos']]) {
    assert(await page.evaluate(id => PixelPanel(id), id));
    await page.locator(selector).waitFor({ state: 'visible' });
    if (id === 'jeux') assert.equal(await page.locator('.hab-sched').isVisible(), false);
    if (id === 'habitudes') assert.equal(await page.locator('.hab-jeux').isVisible(), false);
    if (id === 'minuteur') {
      await page.tap('#compTimer .toggle');
      await page.waitForFunction(() => PixelHub.S.timer.running && document.querySelector('#compTimer .toggle').textContent === 'Pause');
      await page.tap('#compTimer .toggle');
      await page.waitForFunction(() => !PixelHub.S.timer.running);
    }
    if (id === 'photo') assert.match(await page.locator('#exos').innerText(), /Prendre en photo/i);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert(await page.evaluate(() => PixelSheet.close()));
    assert.equal(await page.locator(selector).isVisible(), false);
  }
  if (early) {
    // Change physical orientation too, as resizing a keyboard alone must never trigger pocket mode.
    const device = await page.context().newCDPSession(page);
    async function turn(sideways) {
      await device.send('Emulation.setDeviceMetricsOverride', {
        width: sideways ? 844 : 390, height: sideways ? 390 : 844, mobile: true, deviceScaleFactor: 1,
        screenOrientation: sideways ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 },
      });
      await page.waitForFunction(side => PixelPoche.on === side && PixelPortraitClock !== side, sideways);
      assert.equal(await page.locator('.comp-head').isVisible(), !sideways);
    }
    await turn(true);
    await turn(false);
    await turn(true);
    if (!await page.locator('.poche-x').isVisible()) await page.tap('#crt');
    await page.tap('.poche-x');
    await page.waitForFunction(() => !PixelPoche.on && PixelPortraitClock);
    assert(await page.locator('.comp-head').isVisible());
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(network, []);
  await page.close();
  console.log('OK', width, 'px', early ? 'initial flag' : 'late injection');
}
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-home-')), file = path.join(tmp, 'pixel-local.html');
  let browser;
  try {
    execFileSync('python3', [path.resolve(__dirname, '../tools/build_app_bundle.py'), file]);
    browser = await chromium.launch();
    await test(browser, file, 390, true);
    await test(browser, file, 320, false);
  } finally { if (browser) await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(err => { console.error(err); process.exitCode = 1; });
