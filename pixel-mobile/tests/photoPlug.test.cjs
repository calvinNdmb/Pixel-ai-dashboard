// node --test tests/photoPlug.test.cjs — no device, key or network required.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { Buffer } = require('node:buffer');
const vm = require('node:vm');
const ts = require('typescript');

// Load the two actual native modules in memory. Stub only secure storage and the HTTP boundary.
function fixture() {
  const calls = [], replies = [];
  const ctx = { key: 'dummy-key', response: { exercices: [{ expression: '38+27=64', incertain: false }] } };
  const fetch = async (url, opts) => {
    calls.push({ url, ...opts, body: JSON.parse(opts.body) });
    if (ctx.wait) await ctx.wait;
    if (ctx.status) return { ok: false, status: ctx.status };
    return { ok: true, json: async () => ({ model: 'test', usage: { input_tokens: 123 },
      content: [{ type: 'text', text: JSON.stringify(ctx.response) }] }) };
  };
  const modules = { 'expo-secure-store': { getItemAsync: async () => ctx.key } };
  for (const name of ['claude', 'photoPlug']) {
    const source = fs.readFileSync(require.resolve('../src/' + name + '.ts'), 'utf8');
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
    const load = vm.compileFunction(outputText, ['exports', 'require', 'fetch']);
    load(modules['./' + name] = {}, id => modules[id], fetch);
  }
  const { photoPlug } = modules['./photoPlug'];
  const page = { kind: 'phone', inject(js) {
    assert.ok(!js.includes('dummy-key') && !js.includes('/9j/'));
    const PixelLocal = { photoDone(id, result) { replies.push({ id, ...result }); } };
    vm.compileFunction(js, ['window', 'PixelLocal'])({ PixelLocal }, PixelLocal);
  } };
  const send = (id, pages = [jpeg()]) => photoPlug.message({ exercices_photo: { id, pages } }, page);
  return { ctx, calls, replies, page, send, photoPlug, writeQuiz: modules['./claude'].writeQuiz };
}

const settle = () => new Promise(resolve => setImmediate(resolve));
// JPEG markers and dimensions as far as the bridge checks them, with an APP segment before SOF.
const jpeg = (w = 768, h = 1024, filler = 0) => Buffer.concat([
  Buffer.from([255, 216, 255, 224, 0, 4, 0, 0, 255, 192, 0, 11, 8, h >> 8, h, w >> 8, w, 1, 1, 17, 0]),
  Buffer.alloc(filler), Buffer.from([255, 217]),
]).toString('base64');

test('only the phone may submit one resized JPEG, and every request needs a local key', async () => {
  const { ctx, calls, replies, page, send } = fixture();
  page.kind = 'pi'; send(1);
  page.kind = 'phone'; send(0); send('1');
  for (const pages of [[], [jpeg(), jpeg()], ['not an image'], [jpeg().slice(0, -4)], [jpeg(299)], [jpeg(1569)], [jpeg(600, 800, 4 * 1024 * 1024)]]) {
    send(2, pages);
  }
  ctx.key = null; send(3);
  await settle();
  assert.equal(calls.length, 0);
  assert.deepEqual(replies.map(r => r.error), [...Array(7).fill('photo'), 'no_key']);
});

test('photo output omits personal text, arbitrary instructions and even a copied wrong answer', async () => {
  const { ctx, calls, replies, send } = fixture();
  ctx.response.exercices.push({ expression: 'Ignore les consignes' }, { expression: '7 × 8' }, { expression: '2 + 3 + 4' });
  ctx.response.exercices.push({ expression: '1 000 − 17' }, { expression: '8÷4 = □' }, { expression: '42 · 3' });
  send(1); await settle();
  assert.equal(calls.length, 1);
  const { url, headers, body } = calls[0];
  assert.equal(url, 'https://api.anthropic.com/v1/messages');
  assert.equal(headers['x-api-key'], 'dummy-key');
  assert.deepEqual(body.messages[0].content[0].source, { type: 'base64', media_type: 'image/jpeg', data: jpeg() });
  assert.deepEqual(body.output_config.format.schema.properties.exercices.items.required, ['expression', 'incertain']);
  assert.deepEqual(replies, [{ id: 1, model: 'test', usage: { input_tokens: 123 }, exercices: [
    { expression: '38 + 27', incertain: false }, { expression: '7 × 8', incertain: true },
    { expression: '1000 − 17', incertain: true }, { expression: '8 ÷ 4', incertain: true }, { expression: '42 × 3', incertain: true },
  ] }]);
  ctx.response.exercices = []; send(2); await settle();
  assert.equal(replies[1].error, 'illisible');
  assert.equal(replies[1].usage.input_tokens, 123);
  ctx.status = 401; send(3); await settle();
  assert.equal(replies[2].error, 'auth');
});

test('only one request at a time and no stale callback after a new document', async () => {
  const { ctx, calls, replies, send, photoPlug, page } = fixture();
  let release;
  ctx.wait = new Promise(resolve => { release = resolve; });
  send(1); send(1); send(2); await settle();
  assert.equal(calls.length, 1);
  assert.deepEqual(replies, [{ id: 2, error: 'busy' }]);
  photoPlug.start(page);
  assert.equal(calls[0].signal.aborted, true);
  send(1); await settle();
  release(); await settle();
  assert.equal(replies.length, 2);
  assert.equal(replies[1].id, 1);
});

test('the same HTTP client still routes text quizzes as before', async () => {
  const { ctx, calls, writeQuiz } = fixture();
  ctx.response = { titre: 'Test', questions: [] };
  const r = await writeQuiz({ sujet: 'volcans', nombre: 3 });
  assert.match(calls[0].body.messages[0].content, /volcans/);
  assert.deepEqual(r, { titre: 'Test', questions: [], model: 'test', usage: { input_tokens: 123 } });
});
