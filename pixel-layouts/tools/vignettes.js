/* node tools/vignettes.js [layout ...]: thumbs/<layout>.png, each layout's home (or the screen after « : », as in village:menu) on Pixel's screen. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), root = path.join(__dirname, '..');
const http = require('http'), MIME = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(root, q.url.split(/[?#]/)[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(q.url.split(/[?#]/)[0])] || 'application/octet-stream' }); r.end(b); })).listen(0);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(root + '/layouts').map(f => f.replace('.html', '')), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 800, height: 480 }, deviceScaleFactor: .45 });
  for (const x of ids) { const [id, e = 'accueil'] = x.split(':'); await p.goto('about:blank'); await p.goto(`http://127.0.0.1:${srv.address().port}/layouts/${id}.html#${e}`); await p.waitForTimeout(2200); await p.screenshot({ path: `${root}/thumbs/${id}.png` }); }
  await b.close(); srv.close();
})();
