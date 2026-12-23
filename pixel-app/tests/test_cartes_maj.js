// Les mises à jour, pour de vrai : un faux GitHub (un dépôt dans un dossier), son clone, le vrai serveur qui y tourne, et sa page.
//   node tests/test_cartes_maj.js        (depuis pixel-app ; PYTHON=… pour un autre Python)
// - Réglages, « Mises à jour » : ouvrir la page cherche ; à jour, puis une nouveauté, le point sur la carte à la roue, « Installer » ;
// - le serveur redémarre tout seul, et les pages ouvertes (le Pi, un téléphone) se rechargent avec les nouveaux fichiers ;
// - une version qui plante au démarrage : celle d'avant revient toute seule, et Pixel le dit.
const { chromium } = require('playwright'), { spawn, execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const RACINE = path.join(__dirname, '..'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-maj-')), GITHUB = T + '/github', PI = T + '/pi'; let rate = 0;
const dit = (nom, ok, plus = '') => { console.log(`${ok ? 'ok  ' : 'RATÉ'} ${nom}${ok ? '' : ' : ' + (typeof plus === 'string' ? plus : JSON.stringify(plus))}`); if (!ok) rate++; }, dodo = ms => new Promise(r => setTimeout(r, ms));
const libre = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
const git = (ou, ...a) => execFileSync('git', a, { cwd: ou, env }).toString().trim();
const pousse = (titre, f, fn) => { const p = path.join(GITHUB, 'pixel-app', f); fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); git(GITHUB, 'commit', '-qam', titre); return git(GITHUB, 'rev-parse', 'HEAD').slice(0, 12); };

(async () => {
  for (const f of git(RACINE, 'ls-files', '-co', '--exclude-standard', '.').split('\n')) if (!/^(tests|docs)\/|\.png$/.test(f.replace(/^web\/.*/, 'web')) && fs.existsSync(path.join(RACINE, f))) { const a = path.join(GITHUB, 'pixel-app', f); fs.mkdirSync(path.dirname(a), { recursive: true }); fs.copyFileSync(path.join(RACINE, f), a); }
  fs.writeFileSync(GITHUB + '/.gitignore', '__pycache__/\n*.pyc\nconfig.toml\n'); git(GITHUB, 'init', '-q', '-b', 'main'); git(GITHUB, 'add', '-A'); git(GITHUB, 'commit', '-qm', 'Le début'); git(T, 'clone', '-q', GITHUB, PI);
  const port = await libre(), config = T + '/config.toml'; fs.writeFileSync(config, `data_dir = "${T}/data"\n[security]\ntoken = "essai"\n`); fs.mkdirSync(T + '/data');
  /* comme systemd : il s'arrête sur une erreur, on le relance */
  let serveur, fini = false, morts = 0; const journal = fs.openSync(T + '/journal', 'a');
  const lance = () => { serveur = spawn(process.env.PYTHON || 'python3', ['server.py', '--host', '127.0.0.1', '--port', String(port)], { cwd: PI + '/pixel-app', env: { ...env, PIXEL_CONFIG: config }, stdio: ['ignore', journal, journal] }); serveur.on('exit', c => { if (fini) return; morts++; if (c && morts < 12) setTimeout(lance, 300); }); }; lance();
  const b = await chromium.launch(), erreurs = [];
  try {
    for (let i = 0; i < 80; i++) { if (await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok, () => false)) break; await dodo(250); }
    const page = async (width, height, q) => { const p = await (await b.newContext({ viewport: { width, height }, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => erreurs.push(e.message)); await p.goto(`http://127.0.0.1:${port}/?${q}&t=essai`); await pret(p); return p; };
    const pret = p => p.waitForFunction(() => document.documentElement.classList.contains('pret') && Pont.S.server_now && window.Kit?.aller, null, { timeout: 30000 });
    const pi = await page(800, 480, 'kiosk=1'), tel = await page(411, 891, 'appli=2');
    const titre = (p, re, ms = 15000) => p.waitForFunction(s => new RegExp(s).test(document.querySelector('#reglages .mises .grand')?.textContent || ''), re, { timeout: ms }).then(() => true, () => false), lit = p => p.evaluate(() => document.querySelector('#reglages .mises')?.innerText);
    const version = p => p.evaluate(() => document.documentElement.dataset.essai || '1').catch(() => ''), neuve = (p, v) => p.waitForFunction(v => document.documentElement.dataset.essai === v && document.documentElement.classList.contains('pret') && window.Pont?.enLigne, v, { timeout: 40000 }).then(() => true, () => false);
    const ouvre = async p => { await p.evaluate(() => Kit.aller('reglages')); await p.waitForTimeout(700); await p.click('#reglages [data-ouvre=maj]'); };

    await ouvre(pi); dit('ouvrir la page cherche : il est à jour', await titre(pi, '^Je suis à jour$'), await lit(pi)); dit('avec la date de sa version', /Version du \d/.test(await lit(pi)), await lit(pi));
    const v2 = pousse('Un tour de magie', 'web/cartes/index.html', t => t.replace(/<html /, '<html data-essai="2" '));
    await pi.click('#reglages .mises button'); dit('« Chercher » trouve la nouveauté, et dit laquelle', await titre(pi, '^Une nouveauté$') && /Un tour de magie/.test(await lit(pi)), await lit(pi));
    await pi.evaluate(() => Kit.aller('menu')); await pi.waitForTimeout(500); dit('un point sur la carte à la roue', await pi.evaluate(() => document.querySelector('.roue').classList.contains('neuf')));
    await tel.evaluate(() => Kit.aller('reglages')); dit('le téléphone le sait aussi', await tel.waitForFunction(() => document.querySelector('#reglages .ligne')?.textContent.trim() === 'Une nouveauté', null, { timeout: 5000 }).then(() => true, () => false)); dit('rien n’est installé sans qu’on le demande', await version(pi) === '1' && !fs.readFileSync(PI + '/pixel-app/web/cartes/index.html', 'utf8').includes('data-essai'));
    await ouvre(pi); await pi.click('#reglages .mises button:has-text("Installer")'); dit('« Installer » : il le dit, puis redémarre', await titre(pi, 'installe') && await titre(pi, 'redémarre', 60000), await lit(pi));
    const [a, c] = await Promise.all([neuve(pi, '2'), neuve(tel, '2')]); dit('la page du Pi se recharge avec la nouvelle version', a); dit('celle du téléphone aussi', c); dit('le serveur est bien le nouveau', await pi.evaluate(() => Pont.S.maj.version) === v2);
    dit('après vingt secondes sans souci, il la garde et le dit', await pi.waitForFunction(() => /à jour/.test(Pont.S.toast?.msg || ''), null, { timeout: 40000 }).then(() => true, () => false) && !JSON.parse(fs.readFileSync(T + '/data/maj.json', 'utf8')).etat);

    pousse('Une version qui plante', 'pixel/state.py', t => t.replace('self.cfg, self.demo = cfg, demo', 'raise RuntimeError("boum")')); morts = 0;
    await ouvre(pi); dit('la suivante est trouvée', await titre(pi, '^Une nouveauté$'), await lit(pi)); await pi.click('#reglages .mises button:has-text("Installer")'); await titre(pi, 'redémarre', 60000);
    dit('elle plante au démarrage : celle d’avant revient toute seule', await pi.waitForFunction(() => Pont.enLigne && Pont.S.maj.etat === 'erreur', null, { timeout: 60000 }).then(() => true, () => false) && morts >= 3, { morts }); dit('c’est bien celle d’avant', await pi.evaluate(() => Pont.S.maj.version) === v2 && git(PI, 'status', '--porcelain') === '');
    dit('et Pixel le dit, sur son accueil', await pi.waitForFunction(() => /celle d'avant/.test(document.querySelector('#annonce, .annonce')?.textContent || Pont.S.toast?.msg || ''), null, { timeout: 20000 }).then(() => true, () => false));
    await ouvre(pi); dit('comme dans les Réglages', await titre(pi, 'Pas réussi') && /celle d'avant/.test(await lit(pi)), await lit(pi)); await pi.click('#reglages .mises button'); dit('elle n’est plus proposée', await titre(pi, '^Je suis à jour$') && /suivante/.test(await lit(pi)), await lit(pi));
    dit('aucune erreur de page', !erreurs.length, [...new Set(erreurs)].slice(0, 5));
  } finally { fini = true; await b.close(); serveur.kill(); if (rate) console.log(fs.readFileSync(T + '/journal', 'utf8').slice(-3000)); fs.rmSync(T, { recursive: true, force: true }); }
  console.log(rate ? `${rate} raté(s)` : 'tout va bien'); process.exitCode = rate ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
