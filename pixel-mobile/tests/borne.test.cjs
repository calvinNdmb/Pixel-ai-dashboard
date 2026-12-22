// node --test tests/borne.test.cjs — Pixel's own Wi-Fi: his QR code, his NFC tag, and what he is asked. No device required.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function load(name, globals = {}) {
  const { outputText } = ts.transpileModule(fs.readFileSync(require.resolve('../src/' + name + '.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {}, names = Object.keys(globals);
  vm.compileFunction(outputText, ['exports', ...names])(result, ...names.map(n => globals[n]));
  return result;
}
const answer = (status, body) => ({ ok: status < 400, status, text: async () => body, json: async () => JSON.parse(body) });
const HIS = fs.readFileSync(path.join(__dirname, '../../pixel-app/pixel/borne.py'), 'utf8');
const fill = f => f.replace('{self.ssid}', 'Pixel-7K2M').replace('{self.cle}', 'abcd2345ef').replace('{self.port}', '8080');

test('the QR code he draws is read, and no other', () => {
  const { lireQr } = load('borne'), drawn = fill(/qr\(f"(WIFI:[^"]+)"\)/.exec(HIS)[1]);
  assert.deepEqual({ ...lireQr(drawn) }, { ssid: 'Pixel-7K2M', key: 'abcd2345ef' });
  for (const other of ['WIFI:T:WPA;S:Livebox-1234;P:abcd2345ef;;', 'WIFI:T:WPA;S:Pixel-7K2M;P:court;;', 'WIFI:T:nopass;S:Pixel-7K2M;;',
    'http://pixel.local:8080/?t=abc', drawn + 'H:true;', 'https://exemple.fr/' + drawn, '']) assert.equal(lireQr(other), null, other);
});

test('the tag he describes is read: his address at home, and his own Wi-Fi', () => {
  const { lireTag, chezLui } = load('borne'), written = fill(/return f"(http:[^"]+\/nfc\?w=[^"]+)"/.exec(HIS)[1]);
  assert.deepEqual({ ...lireTag(written) }, { base: 'http://pixel.local:8080', ssid: 'Pixel-7K2M', key: 'abcd2345ef' });
  for (const other of ['http://pixel.local:8080/nfc', 'http://pixel.local:8080/nfc?t=abc', 'http://pixel.local:8080/nfc?w=Voisin&p=abcd2345ef',
    'http://a/b/nfc?w=Pixel-7K2M&p=abcd2345ef', 'pixel://nfc?w=Pixel-7K2M&p=abcd2345ef']) assert.equal(lireTag(other), null, other);
  assert.equal(chezLui(), `http://${/ADRESSE = "([\d.]+)"/.exec(HIS)[1]}:8080/nfc`);
  assert.equal(chezLui('http://192.0.2.20:9000'), 'http://10.42.0.1:9000/nfc');
  assert.equal(chezLui('http://pixel.local'), 'http://10.42.0.1/nfc');
});

test('a linked Pi gives its address and its code', () => {
  const { piDe } = load('borne');
  assert.deepEqual({ ...piDe('http://pixel.local:8080/?t=abc-1') }, { base: 'http://pixel.local:8080', token: 'abc-1' });
  for (const other of [null, undefined, '', 'http://pixel.local:8080/', 'http://pixel.local:8080/nfc?t=abc']) assert.equal(piDe(other), null);
});

test('at home: only his own page counts, not a box that answers for him', async () => {
  let reply; const { estLa } = load('borne', { fetch: async () => { if (!reply) throw new Error('hors ligne'); return reply; } });
  reply = answer(200, '<script>window.PIXEL_NFC = {};</script>'); assert.equal(await estLa('http://pixel.local:8080'), true);
  reply = answer(200, '<title>Portail</title>'); assert.equal(await estLa('http://pixel.local:8080'), false);
  reply = answer(404, 'PIXEL_NFC'); assert.equal(await estLa('http://pixel.local:8080'), false);
  reply = null; assert.equal(await estLa('http://pixel.local:8080'), false);
});

test('what to write on his tag: asked with the code in a header, never in the address', async () => {
  let reply; const asked = [], pi = { base: 'http://pixel.local:8080', token: 'secret' };
  const { tagDuPi } = load('borne', { fetch: async (url, o) => { asked.push([url, o.headers]); if (!reply) throw new Error('hors ligne'); return reply; } });
  const url = 'http://pixel.local:8080/nfc?w=Pixel-7K2M&p=abcd2345ef';
  reply = answer(200, JSON.stringify({ ok: true, url })); assert.equal(await tagDuPi(pi), url);
  assert.equal(asked[0][0], 'http://pixel.local:8080/api/nfc/tag'); assert.equal(asked[0][1]['X-Pixel-Token'], 'secret');
  reply = answer(404, 'Not Found'); assert.equal(await tagDuPi(pi), 'vieux');
  reply = answer(200, '{"ok":true}'); assert.equal(await tagDuPi(pi), 'vieux');
  reply = answer(200, '<html>'); assert.equal(await tagDuPi(pi), 'vieux');
  reply = null; assert.equal(await tagDuPi(pi), null);
});

test('the camera question is not the user leaving', async () => {
  const { askingCamera, isAsking } = load('asking'); let yes;
  const asked = askingCamera(() => new Promise(r => { yes = r; })); assert.equal(isAsking(), true);
  yes('oui'); assert.equal(await asked, 'oui'); assert.equal(isAsking(), false);
  await assert.rejects(askingCamera(async () => { throw new Error('non'); })); assert.equal(isAsking(), false);
});
