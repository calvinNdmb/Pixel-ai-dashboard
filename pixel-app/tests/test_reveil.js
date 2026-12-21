// node tests/test_reveil.js — use simulated server messages, never a real Pi or speaker.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const web = name => path.join(__dirname, '..', 'web', name);

async function fits(page, id) {
  const box = await page.locator(id).evaluate(el => ({
    open: el.open, overflow: el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight
  }));
  assert.deepEqual(box, {open: true, overflow: false}, id);
}

async function test(browser, width, height, offline = false) {
  const page = await browser.newPage({viewport: {width, height}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setContent('<!doctype html><body><dialog id="pixelNight"></dialog></body>');
  await page.addStyleTag({path: web('style.css')});
  await page.addScriptTag({path: web('reveil.js')});
  await page.evaluate(local => {
    window.PIXEL_LOCAL = local;
    window.sent = [];
    PixelReveil.app({send: (name, args) => sent.push({name, args})});
    PixelReveil.state({});
    window.initial = PixelReveil.available();
    window.cfg = {times:['07:00', '09:00'], days:[], version:0, next:'', ring:0, audio:'ready'};
    window.sync = changes => PixelReveil.state({reveil: Object.assign(cfg, changes)});
    sync({});
    PixelReveil.panel(true);
  }, offline);
  assert.equal(await page.evaluate(() => initial), false);
  assert.equal(await page.evaluate(() => PixelReveil.available()), !offline);
  if (offline) {
    assert.equal(await page.locator('#reveil,#pixelRing').count(), 0);
    assert.equal(await page.evaluate(() => 'PixelNextAlarm' in window), false);
    await page.close();
    return;
  }
  await fits(page, '#reveil');
  await page.click('#pxAlarmTest');
  assert.equal(await page.evaluate(() => sent.pop().name), 'reveil.test');
  await page.click('[data-day="0"]');
  await page.click('[data-day="6"]');
  await page.locator('#reveil select').nth(1).selectOption('22');
  await page.locator('#reveil select').nth(2).selectOption('10');
  await page.evaluate(() => sync({}));                         // live updates keep unsaved edits
  await page.click('#pxAlarmSave');
  const args = {days:[0, 6], times:['07:22', '10:00'], version:0};
  assert.deepEqual(await page.evaluate(() => sent.pop()), {name:'reveil.set', args});
  assert.equal(await page.isDisabled('#pxAlarmSave'), true);
  await page.evaluate(args => sync({...args, version:1, next:'07:22', day:'lun.'}), args);
  assert.equal(await page.isDisabled('#pxAlarmSave'), false);
  assert.equal(await page.evaluate(() => PixelNextAlarm), '07:22');
  await page.click('#pxAlarmClose');
  await page.evaluate(() => {
    document.getElementById('pixelNight').showModal();
    sync({ring:100, clock:'07:22'});
  });
  assert.equal(await page.isVisible('#pixelNight'), false);
  await page.keyboard.press('Escape');
  await fits(page, '#pixelRing');
  assert.equal(await page.textContent('#pixelRingTime'), '07:22');
  await page.click('#pxSnooze');
  assert.deepEqual(await page.evaluate(() => sent.pop()), {name:'reveil.snooze', args:{ring:100}});
  assert.equal(await page.isVisible('#pixelRing'), true);      // only a server response silences it
  await page.evaluate(() => sync({ring:0, snooze:400, next:'07:27'}));
  assert.equal(await page.isVisible('#pixelRing'), false);
  assert.equal(await page.evaluate(() => PixelNextAlarm), '07:27');
  await page.evaluate(() => {
    PixelReveil.panel(true);
    sync({ring:400, snooze:0, clock:'07:27'});
  });
  assert.equal(await page.isVisible('#reveil'), false);
  await page.click('#pxStop');
  assert.deepEqual(await page.evaluate(() => sent.pop()), {name:'reveil.stop', args:{ring:400}});
  await page.evaluate(() => PixelReveil.state({}));
  assert.equal(await page.isVisible('#pixelRing'), false);
  assert.equal(await page.evaluate(() => PixelReveil.available()), false);
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({args:['--no-sandbox']});
  try {
    await test(browser, 800, 480);
    await test(browser, 390, 844);
    await test(browser, 320, 640);
    await test(browser, 390, 844, true);
    console.log('Réveil Pi OK · 800×480, 390×844, 320×640, sans Pi');
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
