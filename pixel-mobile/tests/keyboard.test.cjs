// Exercise Android keyboard updates without installing a particular IME.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

test('landscape IME limits height once, tracks resize, clears on hide and unsubscribes', () => {
  const events = new Map();
  const addListener = (name, fn) => {
    events.set(name, fn);
    return { remove() { events.delete(name); } };
  };
  let limit, cleanup, metrics;
  const react = {
    useState(initial) { limit = initial(); return [limit, n => { limit = n; }]; },
    useEffect(effect) { cleanup = effect(); },
  };
  const native = {
    AppState: { addEventListener: addListener },
    Keyboard: { addListener, metrics: () => metrics },
  };
  const { outputText } = ts.transpileModule(fs.readFileSync(require.resolve('../src/keyboard.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {};
  vm.compileFunction(outputText, ['exports', 'require'])(result, id => id === 'react' ? react : native);
  assert.equal(result.useKeyboardLimit(), undefined);
  const show = screenY => events.get('keyboardDidShow')({ endCoordinates: { screenY, height: 224 } });
  show(162);
  assert.equal(limit, 162);
  show(148);
  assert.equal(limit, 148);
  events.get('keyboardDidHide')();
  assert.equal(limit, undefined);
  for (const invalid of [-1, 0, NaN, Infinity]) {
    show(invalid);
    assert.equal(limit, undefined);
  }
  metrics = { screenY: 155 };
  events.get('change')('active');
  assert.equal(limit, 155);
  cleanup();
  assert.equal(events.size, 0);
});
