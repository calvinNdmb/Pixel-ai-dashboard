// node tests/test_clockface.js — 800×480 canvas, deterministic morning and mock Pi state.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 800, height: 480 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setContent('<canvas id="crt" width="800" height="480"></canvas>');
  await page.clock.setFixedTime(new Date(2026, 4, 12, 6, 5));
  for (const file of ['pack52/pixel52.js', 'pack52/pixel52-themes.js', 'themes.js', 'screens.js', 'dock.js', 'reveil.js'])
    await page.addScriptTag({ path: path.join(__dirname, '..', 'web', file) });
  await page.evaluate(() => {
    const s = Screens, L = s.local;
    L.kiosk = true; L.direct = true;
    const state = {
      screen: 'visage', server_now: Date.now(), view: { theme: 'retro' }, settings: {}, chat: { phase: 'idle' },
      lights: { rooms: [{name: 'Cuisine', on: true, bri: 80}] }, weather: { now: { t: 17 } },
      agenda: { events: [{ title: 'Dentiste', day: 0, start: 8 }] },
      reveil: { days: [], times: ['07:00', '09:00'], next: '', version: 1 }
    };
    s.setState(state); PixelReveil.app({ send() {} }); PixelReveil.state(state);
    window.actions = []; s.setSend(action => actions.push(action));
    const ctx = document.getElementById('crt').getContext('2d'), fill = ctx.fillText;
    let labels = [], time = 0;
    ctx.fillText = function (text, ...args) { labels.push(text); fill.call(this, text, ...args); };
    // Advance a single frame on demand to check text and touch regions together.
    window.PixelClock = { real: () => time };
    let frame;
    window.requestAnimationFrame = fn => { frame = fn; };
    s.start();
    window.renderClock = (alarm, portrait = false, advance = 100) => {
      window.PixelNextAlarm = alarm; window.PixelPortraitClock = portrait;
      labels = []; L.dirty = true; time += advance; frame(time);
      return labels;
    };
  });
  const render = (alarm, portrait, advance) => page.evaluate(args => renderClock(...args), [alarm, portrait, advance]);
  for (const alarm of ['', '7:10', '24:00', '11:60', '00:00 ', 715, null])
    assert.deepEqual(await render(alarm), ['06:05']);
  for (const alarm of ['00:00', '07:15', '23:59'])
    assert.deepEqual(await render(alarm), ['06:05', alarm]);
  assert.deepEqual(await render('07:15', true), []);   // Android portrait draws its own clock
  await render('07:15');
  await page.evaluate(() => Screens.hit(400, 425));
  assert.equal(await page.evaluate(() => document.getElementById('reveil').open), true);
  await page.evaluate(() => {
    PixelReveil.panel(false);
    Screens.hit(768, 165);   // no hidden Agenda button before a tap
  });
  assert.deepEqual(await page.evaluate(() => actions), []);
  await render('');
  assert.equal(await page.evaluate(() => Screens.local.showShortcuts), true);
  await page.evaluate(() => Screens.hit(768, 165));
  assert.deepEqual(await page.evaluate(() => actions), ['screen.show']);
  await render('', false, 4100);
  assert.equal(await page.evaluate(() => Screens.local.showShortcuts), false);
  await page.evaluate(() => Screens.hit(768, 165));
  assert.deepEqual(await page.evaluate(() => actions), ['screen.show']);
  await page.evaluate(() => {
    window.PIXEL_COMPANION = true;
    window.PixelCompanion = { menu() { actions.push('menu'); } };
  });
  await render('07:15');
  await page.evaluate(() => Screens.hit(400, 425));
  assert.deepEqual(await page.evaluate(() => actions), ['screen.show', 'menu']);
  assert.deepEqual(errors, []);
  console.log('OK   24-hour clock, optional alarm, portrait, tap targets and timeout');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
