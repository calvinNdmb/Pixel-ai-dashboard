// Android menu and WebView handoff. No device, permissions or camera required.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(name, deps) {
  const { outputText } = ts.transpileModule(fs.readFileSync(require.resolve('../src/' + name), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX }
  });
  const result = {};
  vm.compileFunction(outputText, ['exports', 'require'])(result, id => deps[id] ?? {});
  return result;
}

function fixture() {
  const calls = [];
  const page = { kind: 'pi', inject(code) { vm.compileFunction(code, ['window'])({
    PixelLandscape: { open(id) { calls.push(id); } },
    PixelSheet: { close() { calls.push('close'); } },
  }); } };
  let onBack, section = 'home', firstHook;
  const react = { useSyncExternalStore: (_, read) => read(), useEffect() {}, useState(initial) {
    if (!firstHook) return [initial, () => {}];
    firstHook = false;
    return [section, next => { section = next; }];
  } };
  const ui = { useWindowDimensions: () => ({width:844,height:390,fontScale:1}), StyleSheet: { create: s => s }, Platform: { OS: 'test' } };
  const node = (type, props) => ({ type, ...props });
  const deps = { react, 'react-native': ui, 'react/jsx-runtime': { jsx: node, jsxs: node },
    './back': { LAYER: { menu: 1 }, useBack(level, fn) { onBack = fn; } }, './theme': load('theme.ts', {}),
    './landscape': load('landscape.ts', Object.fromEntries(['exerciseStyles', 'companionStyles', 'timerStyles']
      .map(name => ['./' + name, load(name + '.ts', {})]))) };
  const { PLUGS, usePanels, openPanel, closeSheet } = load('plugs.ts', deps);
  const { PixelMenu } = load('PixelMenu.tsx', deps);
  const message = m => PLUGS.forEach(p => p?.message?.(m, page));
  const actions = [];
  function buttonFor(label) {
    firstHook = true;
    const menu = PixelMenu({ where: 'pi', panels: usePanels(), onPanel: openPanel, onClose() { actions.push('close'); },
      onAgenda() { actions.push('agenda'); }, onBus() { actions.push('bus'); }, onHomework() { actions.push('homework'); }, onAlarm() { actions.push('alarm'); } });
    const children = x => Array.isArray(x) ? x.flatMap(children) : typeof x === 'object' && x ? [x, ...children(x.children)] : [];
    return children(menu).find(n => n.onPress && children(n).some(t => t.children === label));
  }
  function tap(label) {
    const button = buttonFor(label);
    assert(button, 'visible button for ' + label);
    button.onPress();
  }
  return { page, calls, actions, message, usePanels, closeSheet, tap, buttonFor, back: () => onBack(),
    tapPhoto: () => tap('Photographier un exercice') };
}

test('landscape remains requested from Android startup', () => {
  assert.equal(require('../app.json').expo.orientation, 'landscape');
});

test('photo opens from the home menu in pocket mode, Android back closes the sheet', () => {
  const { page, calls, message, usePanels, closeSheet, tapPhoto } = fixture();
  message({ poche: true });
  message({ panels: ['photo','exos','nourrir','jeux'] });
  assert.deepEqual(usePanels(), ['exos','photo','jeux']);
  tapPhoto();
  message({ sheet: true });
  assert(closeSheet(page));
  assert.equal(closeSheet(page), false);
  assert.deepEqual(calls, ['photo','close']);
});

test('older Pi advertises its photo capability separately, with no food shortcut', () => {
  const { calls, message, usePanels, tapPhoto } = fixture();
  message({ panels: ['nourrir','exos','boutique','look'] });
  assert.deepEqual(usePanels(), ['exos']);
  message({ legacyPhoto: true });
  assert.deepEqual(usePanels(), ['exos','photo']);
  tapPhoto();
  assert.deepEqual(calls, ['photo']);
});

test('home reaches each activity directly, back closes the menu and the agenda works on older Pis', () => {
  const { calls, actions, message, tap, buttonFor, back } = fixture();
  message({ panels: ['photo','exos','jeux','habitudes','nourrir'] });
  assert(!buttonFor('Quitter l’appli'));
  tap('Mes devoirs');
  tap('Mes jeux');
  assert.deepEqual(calls, ['jeux']);
  tap('Ma journée');
  assert(!buttonFor('Réveil du Pi'));
  assert(buttonFor('Réveil du téléphone'));
  assert(!buttonFor('Ses habitudes'));
  tap('Mon agenda');
  tap('Mon bus');
  assert.deepEqual(actions, ['close','homework','close','close','agenda','close','bus']);
  back();
  assert(buttonFor('Ma journée'));
  tap('Mon Pixel');
  assert(buttonFor('Ses habitudes'));
  back();
  assert(buttonFor('Fermer'));
  back();
  assert.equal(actions.at(-1), 'close');
  assert.equal(actions.length, 8);
});
