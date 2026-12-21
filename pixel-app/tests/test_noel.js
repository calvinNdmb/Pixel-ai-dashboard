// node tests/test_noel.js — exercise the actual self-contained phone bundle, with no server or network.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { chromium } = require('playwright');

async function test() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-noel-')), file = path.join(tmp, 'pixel.html');
  let browser;
  try {
    execFileSync('python3', [path.resolve(__dirname, '../tools/build_app_bundle.py'), file]);
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Paris' });
    const errors = [], url = 'http://localhost/pixel.html';
    page.on('pageerror', err => errors.push(err.message));
    await page.route('**/*', route => route.request().url() === url ? route.fulfill({ path: file }) : route.abort());
    const saved = {
      look: { nuit: true, yeux: 'lunettes', accessoires: { tete: 'couronne' }, porte: { tete: 'bonnet-nuit', cou: 'pyjama' } },
      boutique: { pieces: 75, possede: ['monocle'], dernier: { quoi: 'achat', objet: 'monocle' } },
    };
    await page.addInitScript(saved => {
      window.messages = [];
      window.ReactNativeWebView = { postMessage: m => messages.push(JSON.parse(m)) };
      window.PIXEL_LOCAL_STATE = { seed: { view: { theme: 'retro' }, kept_at: Date.now() - 60000, ...saved } };
    }, saved);
    const date = when => page.clock.setFixedTime(new Date(when + '+01:00'));
    await date('2026-11-30T09:10:00');
    await page.goto(url);
    await page.waitForFunction(() => window.PixelLocal && messages.some(m => m.panels));
    const legacy = await page.evaluate(() => {
      const old = id => /^(?:boutique|look)(?:[.-]|$)/.test(id);
      const H = PixelHub;
      H.dispatch('lab.nourrir', { ventre: 20 });
      H.dispatch('nourrir.donner', { plat: H.S.nourrir.gouts.prefere });
      PixelLocal.save();
      const { look, boutique } = messages.filter(m => m.local_save).at(-1).local_save.extra;
      return {
        saved: { look, boutique }, ate: H.S.nourrir.ventre > 20,
        modules: !!(window.PixelLook || window.PixelBoutique || window.PixelWardrobe),
        controls: messages.find(m => m.panels).panels.filter(old),
        actions: Object.keys(H.local.A).filter(old), scenes: Screens.persona.scenes.filter(s => old(s.id)),
        wear: Screens.persona.state.wear, hat: Screens.persona.state.hat,
      };
    });
    assert.deepEqual(legacy, { saved, ate: true, modules: false, controls: [], actions: [], scenes: [], wear: [], hat: false });
    console.log('OK   old Pi outfits and purchases retained, no shop controls or meal coins');
    await date('2026-12-01T09:10:00');
    assert.equal(await page.evaluate(() => Screens.persona.state.hat), true);
    await date('2026-12-25T09:10:00');
    await page.reload();
    await page.waitForFunction(() => Screens.persona.state.cur === 'joyeux-noel');
    assert.equal(await page.evaluate(() => Screens.persona.state.hat), true);
    await page.reload();
    await page.waitForFunction(() => window.PixelLocal && performance.now() > 2000);
    assert.notEqual(await page.evaluate(() => Screens.persona.state.cur), 'joyeux-noel');
    await date('2026-12-26T09:10:00');
    assert.equal(await page.evaluate(() => Screens.persona.state.hat), false);
    assert.deepEqual(errors, []);
    console.log('OK   the Christmas hat expires on December 26 and the greeting survives a reload without a replay');
  } finally {
    if (browser) await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
test().catch(error => { console.error(error); process.exitCode = 1; });
