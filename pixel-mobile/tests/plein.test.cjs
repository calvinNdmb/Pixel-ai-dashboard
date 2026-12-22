// A Pi's page that draws up to the edges of the screen says it; the app forgets it with the page. No device required.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load() {
  const { outputText } = ts.transpileModule(fs.readFileSync(require.resolve('../src/plein.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {};
  vm.compileFunction(outputText, ['exports', 'require'])(result, () => ({ useSyncExternalStore: (_, read) => read() }));
  return result;
}

test('only the Pi\'s page that said it goes up to the edges, until it goes away', () => {
  const { pleinPlug: plug, usePiPlein } = load(), pi = { kind: 'pi' }, other = { kind: 'pi' }, phone = { kind: 'phone' };
  assert.equal(usePiPlein(), false);
  plug.message({ plein: true }, phone);            // the phone's own page is known without it
  assert.equal(usePiPlein(), false);
  plug.message({ plein: 'oui' }, pi);
  assert.equal(usePiPlein(), false);
  plug.message({ plein: true }, pi);
  assert.equal(usePiPlein(), true);
  plug.gone(other);                                // another page goes away
  assert.equal(usePiPlein(), true);
  plug.start(pi);                                  // a new document: it may be an older page
  assert.equal(usePiPlein(), false);
  plug.message({ plein: true }, pi);
  plug.gone(pi);
  assert.equal(usePiPlein(), false);
});
