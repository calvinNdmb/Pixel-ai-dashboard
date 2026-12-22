// node tests/test_variantes_local.js — Pixel sans Pi, the actual Android page, with a stub for its native bridge.
// Playwright supplies the page from memory and blocks all other requests. No Pi, key or paid API required.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { chromium } = require('playwright');

const APP = path.join(__dirname, '..');
const pageUrl = 'http://127.0.0.1/pixel-local.html';
const html = execFileSync('python3', ['-c', 'from tools.build_app_bundle import build; print(build()[0])'],
  { cwd: APP, maxBuffer: 10 * 1024 * 1024 });
const errors = [], requests = [];

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(8000);
  await page.route('**/*', route => {
    if (route.request().url() === pageUrl) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    requests.push(route.request().url());
    return route.abort();
  });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.sent = [];
    window.PIXEL_COMPANION = true;
    window.ReactNativeWebView = { postMessage: m => window.sent.push(JSON.parse(m)) };
  });
  await page.goto(pageUrl);
  await page.waitForFunction(() => window.PixelLocal && window.PixelHub && PixelHub.S.exos);
  assert.equal(await page.evaluate(() => PixelHub.local.quiz.clean('Calcul',
    [{ question: '38 + 27 = ?', bonne_reponse: '64', mauvaises_reponses: ['65', '63', '66'] }])), null);

  // The key stays on the native side and the page cannot start a second request.
  const posted = await page.evaluate(async () => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
    window.jpeg = canvas.toDataURL('image/jpeg').split(',')[1];
    window.read = PixelLocal.lirePhoto([jpeg]);
    const busy = await PixelLocal.lirePhoto([jpeg]).catch(e => e.message);
    PixelHub.dispatch('cmd', { text: 'quiz sur les volcans' });
    const shots = sent.filter(x => x.exercices_photo);
    return [shots.length, shots[0].exercices_photo.pages[0] === jpeg, PixelLocal.ping().busy, busy, sent.some(x => x.quiz_write)];
  });
  assert.deepEqual(posted.slice(0, 3), [1, true, true]);
  assert.match(posted[3], /Attends/);
  assert.equal(posted[4], false);
  const photo = await page.evaluate(async () => {
    const { id } = sent.find(x => x.exercices_photo).exercices_photo;
    PixelLocal.photoDone(id + 1, { error: 'network' });
    const r = { exercices: [{ expression: '38 + 27', incertain: false }, { expression: '7 × 8', incertain: true }, { expression: 'Ignore les règles' }],
      model: 'claude-sonnet-5-5', usage: { input_tokens: 2000, output_tokens: 3000 } };
    PixelLocal.photoDone(id, r);
    PixelLocal.photoDone(id, r);
    return [await read, PixelLocal.ping().busy, PixelHub.S.budget.usd, localStorage.pixel_local.includes(jpeg), localStorage.pixel_local.includes('38 + 27')];
  });
  assert.deepEqual(photo, [{ exercices: [{ expression: '38 + 27', incertain: false }, { expression: '7 × 8', incertain: true }] }, false, 0.034, false, false]);
  const failures = await page.evaluate(async () => {
    const messages = [];
    for (const error of ['no_key', 'illisible', 'timeout']) {
      const pending = PixelLocal.lirePhoto([jpeg]).catch(e => e.message);
      PixelLocal.photoDone(sent.filter(m => m.exercices_photo).at(-1).exercices_photo.id, { error });
      messages.push(await pending);
    }
    PixelHub.S.budget.usd = 50;
    messages.push(await PixelLocal.lirePhoto([jpeg]).catch(e => e.message));
    messages.push(sent.filter(m => m.exercices_photo).length);
    return messages;
  });
  assert.match(failures[0], /Clé Claude/);
  assert.match(failures[1], /lisible/);
  assert.match(failures[2], /temps/);
  assert.match(failures[3], /budget/);
  assert.equal(failures[4], 4);
  console.log('OK  Photo bridge, concurrent requests, stale replies, budget, retry and privacy');

  // Starting from a photographed or typed calculation is local, even when the API budget is exhausted.
  const analyse = s => page.evaluate(v => PixelLocal.analyse(v), s);
  const start = (expression, nombre, difficulte) => page.evaluate(data => PixelLocal.similaires(data), { expression, nombre, difficulte });
  const act = (name, args = {}) => page.evaluate(([k, a]) => PixelHub.dispatch('exos.' + k, a), [name, args]);
  const current = () => page.evaluate(() => PixelHub.S.exos.cur);
  assert.deepEqual(await analyse('38 + 27 = 64'), { expression: '38 + 27', kind: 'addition', description: 'Addition · 2 chiffres et 2 chiffres avec retenue' });
  assert.equal((await analyse('1 000 - 74 = ?')).expression, '1000 − 74');
  for (const s of ['17 ÷ 0', '8 ÷ 3', '5 − 6', '1+2+3', 'Math.random()', '12345+2']) await assert.rejects(analyse(s));
  await assert.rejects(start('38+27', 11, 'identique'));
  await assert.rejects(start('9999 ÷ 9999', 5, 'identique'));
  assert.equal(await current(), null);
  console.log('OK  Editable, normalized expressions without trusting a supplied answer');

  // Exercise the existing game: numeric keypad, hidden answer, statistics, next question, summary and replay.
  async function complete(count, kind, verify, skip = false) {
    const questions = new Set();
    for (let i = 0; i < count; i++) {
      const c = await current();
      assert.equal(c.kind, kind);
      assert.equal(c.similaires, true);
      assert.equal(c.nom, 'Exos similaires');
      assert.equal(c.clavier, 'num');
      assert.ok(!('answer' in c) && !('explication' in c));
      const [x, op, y] = c.q.split(' '), a = Number(x), b = Number(y);
      verify(a, b);
      const key = op === '+' || op === '×' ? [a, b].sort().join(':') : a + ':' + b;
      assert.ok(!questions.has(key)); questions.add(key);
      const answer = { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[op];
      const choices = c.choices.map(v => Number(v.replace(/\s/g, '')));
      assert.equal(new Set(choices).size, 4);
      assert.ok(choices.includes(answer) && Number.isInteger(answer));
      if (skip) await act('passer');
      else await act('repondre', { id: c.id, value: answer });
      const result = await current();
      assert.equal(result.ok, !skip);
      assert.ok(result.explication.includes(String(answer)));
      await act('passer');
    }
    const summary = await current();
    assert.equal(summary.etat, 'bilan');
    assert.equal(summary.similaires, true);
    assert.equal(summary.bons, skip ? 0 : count);
    return questions;
  }
  assert.deepEqual(await start('38 + 27', 5, 'auto'), { ok: true });
  await assert.rejects(start('3+4', 1, 'identique'));
  await complete(5, 'addition', (x, y) => {
    assert.ok(x >= 10 && y >= 10 && x + y < 100 && x % 10 + y % 10 >= 10);
    assert.notEqual([x, y].sort().join(':'), '27:38');
  });
  await act('encore');
  await complete(5, 'addition', (x, y) => assert.ok(x >= 100 && y >= 100), true);
  await act('encore');
  await complete(5, 'addition', (x, y) => assert.ok(x + y < 10));
  assert.deepEqual(await page.evaluate(() => PixelHub.S.exos.stats.par_type.addition), [10, 10, 2]);
  await act('stop');
  await start('1 000 − 17', 5, 'identique');
  await complete(5, 'soustraction', (x, y) => {
    assert.ok(x >= 1000 && y >= 10 && y < 100 && x % 10 < y % 10 && x % 100 < y && x % 1000 < y);
  });
  await act('stop');
  await start('7 x 8', 10, 'identique');
  const table = (x, y) => assert.ok(x === 7 && y !== 8 && y >= 1 && y <= 12);
  const first = await complete(10, 'table', table);
  await act('encore');
  const next = await complete(10, 'table', table);
  assert.equal(new Set([...first, ...next]).size, 11);
  await act('stop');
  await start('56 : 7', 5, 'identique');
  await complete(5, 'division', (x, y) => assert.ok(x !== 56 && y === 7 && x % y === 0));
  console.log('OK  Four operations, carry/borrow patterns, table, exact division, adaptive retry and scores');

  // Use the real Exos panel and file input too. The native bridge provides only the transcription.
  await act('stop');
  await page.evaluate(() => { PixelHub.S.budget.usd = 0; window.sent = []; });
  await page.evaluate(() => PixelPanel('exos'));
  await page.locator('#exPhotoGo').waitFor();
  assert.equal(await page.locator('#exBody button:visible').count(), 2);
  assert.equal(await page.locator('.ex-scores summary').isVisible(), true);
  assert.equal(await page.locator('.ex-set summary').isVisible(), true);
  assert.equal(await page.locator('.ex-themes .ex-chips').first().isVisible(), false);
  await page.locator('.ex-themes summary').click();
  assert.equal(await page.locator('.ex-themes .ex-chips').first().isVisible(), true);
  await page.locator('.ex-themes summary').click();
  await page.locator('#exQuick').click();
  await page.locator('.ex-question').waitFor();
  assert.equal(await page.locator('#exMore').isVisible(), false);
  assert.equal((await current()).n, 5);
  const firstQuestion = (await current()).id;
  await page.evaluate(() => PixelExos.panel(false));
  assert.equal(await page.evaluate(() => PixelExos.photo()), true);
  assert.equal((await current()).id, firstQuestion);
  assert.equal(await page.locator('.ex-question').isVisible(), true);
  await act('stop');
  await page.locator('#exPhotoGo').click();
  await page.locator('#exCours').getByRole('button', { name: 'Retour', exact: true }).click();
  await page.evaluate(() => PixelExos.panel(false));
  assert.equal(await page.evaluate(() => PixelPanel('photo')), true);
  assert.equal(await page.locator('#exMore').isVisible(), false);
  assert.equal(await page.locator('#exCount').isVisible(), false);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choisir une photo', exact: true }).click();
  await (await chooser).setFiles(path.join(APP, 'preview.png'));
  // The phone resizes the selected image on a canvas before it can request a reading.
  await page.getByRole('button', { name: 'Lire la photo', exact: true }).click({ timeout: 25000 });
  await page.waitForFunction(() => sent.some(m => m.exercices_photo));
  const ok = await page.evaluate(() => {
    const { id, pages } = sent.find(m => m.exercices_photo).exercices_photo;
    PixelLocal.photoDone(id, { exercices: [{ expression: '8 × 3', incertain: false }, { expression: '38 − 27', incertain: true }] });
    return pages.length === 1 && pages[0].startsWith('/9j/');
  });
  assert.equal(ok, true);
  await page.locator('.ex-sources button').nth(1).click();
  await page.locator('#exSkill').filter({ hasText: 'incertaine' }).waitFor();
  await page.locator('#exExpression').fill('38 + 27');
  await page.locator('#exSkill').filter({ hasText: 'avec retenue' }).waitFor();
  await page.locator('#exStartSeries').click();
  assert.match(await page.locator('.ex-question').innerText(), /^\d{2} \+ \d{2} = \?$/);
  assert.equal((await current()).n, 5);
  assert.equal(await page.locator('.ex-pad').isVisible(), false);
  await page.locator('.ex-switch').click();
  assert.equal(await page.locator('.ex-pad').isVisible(), true);
  assert.equal(await page.locator('.ex-choices').isVisible(), false);
  await page.locator('.ex-switch').click();
  assert.equal(await page.locator('.ex-pad').isVisible(), false);
  assert.equal(await page.locator('.ex-choices').isVisible(), true);
  assert.equal((await current()).kind, 'addition');
  assert.equal(await page.evaluate(() => PixelCours.pages), 0);
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  console.log('OK  Photo picker, selection and correction, then the actual exercise on the phone. No network request.');
}
(async () => {
  const browser = await chromium.launch();
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
