// Run with Playwright available: node tests/landscape.web.cjs [URL of a test Pi].
// Exercise the same scripts react-native-webview runs on load, including the late-injection path.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { chromium } = require('playwright');
const ts = require('typescript');
const { execFileSync } = require('node:child_process');
const modules = {};
for (const name of ['exerciseStyles', 'companionStyles', 'timerStyles', 'landscape']) {
  const src = fs.readFileSync(require.resolve('../src/' + name + '.ts'), 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  });
  vm.compileFunction(outputText, ['exports', 'require'])(modules['./' + name] = {}, id => modules[id]);
}
const bridge = modules['./landscape'];
const offline = 'http://localhost/pixel-local.html';
const html = execFileSync('python3', ['-c', 'from tools.build_app_bundle import build; print(build()[0])'], {
  cwd: path.join(__dirname, '../../pixel-app'), maxBuffer: 8e6
});

// The decor uses the full viewport. Equal distances on screen must map to
// equal distances in the two axes of the original 800 x 480 touch surface.
async function assertFullWidth(page) {
  await page.waitForFunction(() => {
    const canvas = document.getElementById('crt');
    const r = canvas.getBoundingClientRect();
    return PixelPoche.on && r.x === 0 && r.y === 0 && Math.abs(r.width - innerWidth) < 1 &&
      Math.abs(r.height - innerHeight) < 1 && (!Screens.edgeToEdge ||
      Math.abs(canvas.width / canvas.height - r.width / r.height) < .005);
  }, null, {timeout: 6000});
  const result = await page.evaluate(() => {
    const point = (x, y) => Screens.toCanvas({clientX: innerWidth / 2 + x, clientY: innerHeight / 2 + y});
    const center = point(0, 0), right = point(60, 0), down = point(0, 60);
    return { center, dx: right.x - center.x, dy: down.y - center.y, top: point(0, -innerHeight / 2).y };
  });
  assert(Math.abs(result.center.x - 400) < 1.1 && Math.abs(result.center.y - 240) < 1.1);
  assert(Math.abs(result.dx - result.dy) < .4, 'face aspect ratio and touch geometry');
  assert(result.top < 1, 'the whole clock fits on the screen');
}

async function run(browser, url, width, height, late) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const errors = [], external = [];
  page.on('pageerror', e => errors.push(e.message));
  const shot = async name => {
    if (process.env.PIXEL_SHOTS) await page.screenshot({path: path.join(process.env.PIXEL_SHOTS, name + '-' + width + '.png')});
  };
  if (url === offline) await page.route('**/*', route => {
    if (route.request().url() === offline) return route.fulfill({ body: html, contentType: 'text/html;charset=utf-8' });
    external.push(route.request().url());
    return route.abort();
  });
  await page.addInitScript({ content: `
    window.received = [];
    window.ReactNativeWebView = {postMessage: s => received.push(JSON.parse(s))};
    window.PixelApp = { senses:true };
    ${late ? '' : bridge.landscapeBoot}
  `});
  await page.goto(url);
  if (late) await page.waitForFunction(() => window.PixelPoche?.on);
  await page.evaluate(bridge.landscapeReady);
  await page.evaluate(bridge.landscapeReady);
  await page.waitForFunction(() => PixelPoche.on && received.some(m => m.panels?.includes('exos')));
  if (url === offline) await page.evaluate(() => { window.PixelNextAlarm = '07:25'; });
  const menu = page.locator('#pxPhoneMenu');
  await menu.waitFor();
  const bounds = await menu.boundingBox();
  assert(bounds.height >= 48 && bounds.y <= 20 && bounds.x + bounds.width >= width - 20);
  assert.equal(await menu.count(), 1);
  const checkFace = async () => {
    await menu.waitFor();
    assert.equal(await page.locator('.poche-x:visible,.poche-voyage:visible,.nour-go:visible,#nour:visible,.kb:visible,.comp-head:visible').count(), 0);
    assert(await page.evaluate(() => PixelPoche.on && !window.PixelPortraitClock && !window.PixelNourrir?.trayOpen));
  };
  await checkFace();
  await assertFullWidth(page);
  await page.tap('#crt');
  const box = await page.locator('#crt').boundingBox();
  await page.touchscreen.tap(box.x + box.width * .96, box.y + box.height * .80);
  await checkFace();
  await shot('face');
  await menu.tap();
  assert.equal(await page.evaluate(() => received.filter(m => m.menu).length), 1);
  const open = async id => page.evaluate(id => PixelLandscape.open(id), id);
  await open('nourrir');
  await checkFace();
  await open('photo');
  await page.getByRole('button', { name: 'Prendre en photo', exact: true }).waitFor();
  assert.equal(await menu.isVisible(), false);
  assert(await page.evaluate(() => received.filter(m => 'sheet' in m).at(-1).sheet));
  assert(await page.evaluate(() => document.getElementById('exos').scrollWidth <= innerWidth));
  await shot('photo');
  if (url === offline) {
    // The IME can cover more than half of the Android screen in landscape.
    const input = page.locator('#exExpression');
    const plus = page.getByRole('button', { name: 'Plus', exact: true });
    const good = page.locator('#exStartSeries');
    assert.match(await input.evaluate(el => getComputedStyle(el).fontFamily), /VT323/);
    await input.tap();
    await page.setViewportSize({ width, height: 150 });
    await page.keyboard.type('38');
    await plus.tap();
    assert(await input.evaluate(el => el === document.activeElement));
    await page.keyboard.type('27');
    assert.equal(await input.inputValue(), '38+27');
    await page.waitForFunction(() => !document.getElementById('exStartSeries').disabled);
    await shot('formula');
    for (const target of [input, plus, good]) {
      const r = await target.boundingBox();
      assert(r.y >= 0 && r.y + r.height <= 150 && r.height >= 48, JSON.stringify(r));
    }
    await page.getByRole('button', { name: 'Moins', exact: true }).tap();
    assert.equal(await input.inputValue(), '38−27');
    await input.fill('');
    await input.blur();
    await page.setViewportSize({ width, height });
    await page.locator('#exos').evaluate(el => el.scrollTo(0, 0));
  }
  await page.evaluate(() => { window.PixelPhotoPermission = true; window.PixelCameraGranted = false; });
  await page.getByRole('button', {name:'Prendre en photo',exact:true}).tap();
  assert(await page.evaluate(() => received.some(m => m.photo_permission)));
  await page.evaluate(() => { window.PixelCameraGranted = true; PixelCours.cameraReady(true); });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button',{name:'Prendre en photo',exact:true}).tap()]);
  assert.equal(await chooser.element().getAttribute('capture'), 'environment');
  await chooser.setFiles([]);
  await page.locator('#exos .ex-x').tap();
  await checkFace();
  for (const [id, selector] of [['exos', '#exos'], ['caractere', '.car-sheet'], ['habitudes', '.hab-sheet'], ['jeux', '.hab-sheet'], ['souvenirs', '#souv'], ['album', '#souv'], ['minuteur', '#compTimer'], ['reveil', '#reveil']]) {
    if (!(await page.evaluate(id => received.filter(m => m.panels).at(-1).panels.includes(id), id))) continue;
    await open(id);
    await page.locator(selector).waitFor();
    assert.equal(await menu.isVisible(), false);
    await shot(id);
    assert(await page.evaluate(() => PixelSheet.close()));
    await checkFace();
  }
  await assertFullWidth(page);
  if (!late) {
    // A cutout on the right protects only Menu, and must not shrink the canvas.
    await page.evaluate(() => document.documentElement.style.setProperty('--px-safe-right', '42px'));
    const safe = await menu.boundingBox();
    assert(safe.x + safe.width <= width - 42);
    await assertFullWidth(page);
    await page.evaluate(() => document.documentElement.style.setProperty('--px-safe-right', '0px'));
    await page.setViewportSize({ width: 900, height: 390 });
    await assertFullWidth(page);
    if (url === offline) {
      const ws = await page.evaluateHandle(() => PixelLocal.socket());
      for (const theme of ['neon', 'croquis', 'manga', 'lcd', 'moderne', 'retro']) {
        await ws.evaluate((s, name) => s.send(JSON.stringify({action: 'theme.set', args: { name }})), theme);
        await page.waitForFunction(t => Screens.local.theme === t, theme, {timeout: 5000});
        await assertFullWidth(page);
        await shot('wide-' + theme);
      }
      await ws.dispose();
      await page.setViewportSize({ width: 800, height: 480 });
      await assertFullWidth(page);
      await page.setViewportSize({ width: 1024, height: 768 });
      await assertFullWidth(page);
    }
  }
  if (url === offline) {
    await page.setViewportSize({ width, height });
    await open('photo');
    const field = page.locator('#exExpression');
    await field.tap();
    await page.setViewportSize({ width, height: 150 });
    await field.fill('12');
    await page.getByRole('button', { name: 'Fois', exact: true }).tap();
    await page.keyboard.type('3');
    await page.locator('#exStartSeries').tap({ timeout: 12000 });
    await page.setViewportSize({ width, height });
    await page.locator('#exBody .ex-question').waitFor({ timeout: 8000 });
    await shot('series');
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log('OK', url === offline ? 'offline' : 'linked', width, height, late ? 'late' : 'early');
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    await run(browser, process.argv[2] || offline, 844, 390, false);
    await run(browser, process.argv[2] || offline, 568, 300, true);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
