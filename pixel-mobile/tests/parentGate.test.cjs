// Exercise the actual lock functions with a controllable clock and an in-memory secure store.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(require.resolve('../src/ParentGate.tsx'), 'utf8');
const { outputText } = ts.transpileModule(source + '\nexport { readLock, checkPin };', {
  fileName: 'ParentGate.tsx',
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
});
const load = vm.compileFunction(outputText, ['exports', 'require', 'Date']);
function fixture() {
  const data = new Map();
  const store = {
    async getItemAsync(key) { return data.get(key) ?? null; },
    async setItemAsync(key, value) { data.set(key, value); },
    async deleteItemAsync(key) { data.delete(key); },
  };
  const time = { now: () => 1000 };
  function open() {
    const gate = {};
    load(gate, name => ({
      'expo-secure-store': store, 'react-native': { StyleSheet: { create: s => s }, useWindowDimensions: () => ({ width: 844, height: 390 }) }, './theme': { C: {} },
    })[name] ?? {}, time);
    return gate;
  }
  return { open, store, time };
}

test('only two matching four-digit codes create a PIN, and setup cannot overwrite it', async () => {
  const { open } = fixture();
  const { checkPin, readLock, clearParentPin } = open();
  for (const [pin, first] of [['1234', null], ['1234', '0012'], ['000', '000'], ['ABCD', 'ABCD']]) {
    await assert.rejects(checkPin(pin, first));
  }
  assert.equal(await readLock(), null);
  assert.equal(await checkPin('0012', '0012'), null);
  await assert.rejects(open().checkPin('9876', '9876'));
  assert.equal(await open().checkPin('0012', null), null);
  await clearParentPin();
  assert.equal(await open().readLock(), null);
});

test('five misses enforce a 30-second delay even after reopening, then success resets the counter', async () => {
  const { open, time } = fixture();
  await open().checkPin('2008', '2008');
  for (let n = 0; n < 5; n++) assert.ok(await open().checkPin('9999', null));
  time.now = () => 30_999;
  assert.ok(await open().checkPin('2008', null));
  time.now = () => 31_000;
  assert.equal(await open().checkPin('2008', null), null);
  assert.equal((await open().checkPin('9999', null)).misses, 1);
});

test('storage errors and corrupted data never grant access or allow a reset', async () => {
  const { open, store } = fixture();
  store.setItemAsync = async () => { throw new Error('write failed'); };
  await assert.rejects(open().checkPin('1234', '1234'), /write failed/);
  store.getItemAsync = async () => { throw new Error('read failed'); };
  await assert.rejects(open().readLock(), /read failed/);
  store.getItemAsync = async () => '{}';
  await assert.rejects(open().readLock(), /Invalid parent lock/);
  store.deleteItemAsync = async () => { throw new Error('delete failed'); };
  await assert.rejects(open().clearParentPin(), /delete failed/);
});
