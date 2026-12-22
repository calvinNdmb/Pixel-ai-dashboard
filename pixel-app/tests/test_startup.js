// node tests/test_startup.js — the real Pi page, in demo mode with no real backlight.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { chromium } = require('playwright');
const app = path.join(__dirname, '..');
const port = process.env.PIXEL_TEST_PORT || '8682', base = 'http://127.0.0.1:' + port;
const direct = '/ancien?kiosk=1&startup=direct';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-startup-'));
const cfg = path.join(dir, 'config.toml');
fs.writeFileSync(cfg, 'data_dir = ' + JSON.stringify(dir));

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 800, height: 480 }, hasTouch: true });
  const messages = [], errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('websocket', ws => ws.on('framesent', f => messages.push(JSON.parse(f.payload).action)));
  page.setDefaultTimeout(7500);
  let release;
  const paused = new Promise(resolve => { release = resolve; });
  await page.route('**/app/app.js', async route => { await paused; await route.continue(); }, { times: 1 });
  await page.goto(base + direct, { waitUntil: 'commit' });
  await page.waitForSelector('html.pixel-opening body', { state: 'attached' });
  assert.equal(await page.locator('body').isVisible(), false);
  assert.equal(await page.locator('html').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(0, 0, 0)');
  assert(!messages.includes('kiosk.ready'));
  release();
  await page.waitForSelector('html:not(.pixel-opening) body');
  await page.waitForFunction(() => Screens.local.pack?.id === 'reveil');
  assert.equal(await page.evaluate(() => Screens.local.boot), -1);
  console.log('OK   black before loading, then the wake-up animation without the BIOS');

  const night = page.locator('#pixelNight');
  async function blackout() {
    await page.mouse.move(380, 30);
    await page.mouse.down();
    await page.mouse.move(380, 195, { steps: 6 });
    await page.mouse.up();
    await page.waitForFunction(() => Screens.menuOpen);
    await page.waitForTimeout(360);
    await page.touchscreen.tap(400, 48);
    await night.waitFor({ state: 'visible' });
    assert.deepEqual(await night.boundingBox(), { x: 0, y: 0, width: 800, height: 480 });
    assert.equal(await night.evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(0, 0, 0)');
  }
  await blackout();
  await page.touchscreen.tap(600, 310);
  await page.waitForFunction(() => !Screens.local.covered);
  assert.equal(await page.evaluate(() => Screens.menuOpen), false);
  await blackout();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => !Screens.local.covered);
  assert.equal(await page.evaluate(() => Screens.local.scr), 'visage');
  assert.equal(messages.filter(m => m === 'kiosk.ready').length, 1);
  assert(!messages.includes('sys.power') && !messages.includes('screen.show'));
  console.log('OK   touch and keyboard wake the display, no shutdown or navigation');

  await page.evaluate(() => {
    const ws = new WebSocket('ws://' + location.host + '/ws');
    ws.onopen = () => { ws.send(JSON.stringify({ action: 'sys.boot' })); ws.close(); };
  });
  await page.waitForFunction(() => Screens.local.boot >= 0);
  await page.goto(base + '/ancien?kiosk=1');
  await page.waitForFunction(() => Screens.local.boot >= 0);
  await page.goto(base + '/ancien?startup=direct');
  await page.waitForFunction(() => window.PixelExos?.state);
  assert.equal(await night.count(), 0);
  assert.equal(messages.filter(m => m === 'kiosk.ready').length, 1);
  assert.deepEqual(errors, []);
  console.log('OK   manual diagnostic, classic kiosk and phone remain available');
}

(async () => {
  let server, browser;
  try {
    if (await fetch(base).catch(() => null)) throw new Error('Choisis un autre PIXEL_TEST_PORT.');
    server = spawn('python3', ['server.py', '--demo', '--host', '127.0.0.1', '--port', port, '--config', cfg],
      { cwd: app, stdio: 'ignore' });
    for (let i = 0; i < 80 && !await fetch(base).catch(() => null); i++) await delay(100);
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    await check(browser);
  } finally {
    if (browser) await browser.close();
    if (server) server.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
