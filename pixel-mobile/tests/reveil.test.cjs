// node --test tests/reveil.test.cjs — exercise the native boundary without creating an actual alarm.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(require.resolve('../src/Reveil.tsx'), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
});
const load = vm.compileFunction(outputText, ['exports', 'require']);

function bind(native) {
  const exposed = {};
  const modules = {
    '../modules/pixel-native': { __esModule: true, default: native },
    './theme': { C: {} },
    'react-native': { StyleSheet: { create: styles => styles } },
  };
  load(exposed, id => modules[id]);
  return exposed.getNextAlarm;
}

test('face clock reads the current system alarm on every call, formatted as a local time', async () => {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  date.setHours(7, 5, 0, 0);
  let at = date.getTime();
  const next = bind({ nextAlarmAt: async () => at });
  assert.equal(await next(), '07:05');
  at = 0;
  assert.equal(await next(), '');
});

test('no alarm badge on stale, unavailable or invalid data', async () => {
  for (const ms of [0, Date.now() - 60000, NaN, Infinity]) {
    assert.equal(await bind({ nextAlarmAt: async () => ms })(), '');
  }
  assert.equal(await bind(null)(), '');
  assert.equal(await bind({ nextAlarmAt: async () => { throw new Error('Unavailable'); } })(), '');
});

test('prebuild requests only the Clock handoff, NFC and Pixel’s own Wi-Fi, once', async () => {
  const plugin = require('../modules/pixel-native/app.plugin.js');
  const { mods } = plugin({ name: 'Pixel', slug: 'pixel' });
  const named = name => ({ $: { 'android:name': name } });
  const activity = {
    ...named('.MainActivity'),
    'intent-filter': [{ action: [named('android.intent.action.MAIN')], category: [named('android.intent.category.LAUNCHER')] }],
  };
  const manifest = { application: [{ ...named('.MainApplication'), activity: [activity] }] };
  const modRequest = { projectRoot: process.cwd(), platformProjectRoot: process.cwd() + '/android', platform: 'android', modName: 'manifest' };
  let config = { modRequest, modResults: { manifest } };
  for (let pass = 0; pass < 2; pass++) config = await mods.android.manifest(config);
  assert.deepEqual(config.modResults.manifest['uses-permission'], ['com.android.alarm.permission.SET_ALARM', 'android.permission.NFC', 'android.permission.CHANGE_NETWORK_STATE'].map(named));
  assert.deepEqual(config.modResults.manifest['uses-feature'], [{ $: { 'android:name': 'android.hardware.nfc', 'android:required': 'false' } }]);   // a phone without NFC installs it too
});
