// The optional notification controls must never hide Pixel's pairing or sharing API.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(require.resolve('../modules/pixel-native/index.ts'), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const load = vm.compileFunction(outputText, ['exports', 'require']);
function bind(native) {
  const exposed = {};
  load(exposed, name => {
    assert.equal(name, 'expo');
    return { requireOptionalNativeModule(id) { assert.equal(id, 'PixelNative'); return native; } };
  });
  return exposed;
}

test('standard app keeps the Pi address bridge without notification settings', () => {
  const native = { version: '1.3.1', setPixel() {} };
  const exposed = bind(native);
  assert.equal(exposed.default, native);
  assert.equal(exposed.notifications, null);
});

test('notification settings only exist when the native relay is compiled in', () => {
  const native = { getNotif() {} };
  assert.equal(bind(native).notifications, native);
  assert.equal(bind(null).notifications, null);
});
