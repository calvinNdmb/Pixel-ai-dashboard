/* At most two browsers with the 3D Pixel at a time on this computer. const rendre = await tour(); ... rendre(); */
const fs = require('fs'), path = require('path'), os = require('os');
exports.tour = async (places = 2) => {
  const dir = path.join(os.tmpdir(), 'pixel-layouts'); fs.mkdirSync(dir, { recursive: true });
  for (;;) {
    for (let i = 0; i < places; i++) {
      const f = path.join(dir, `tour-${i}`);
      try { if (Date.now() - fs.statSync(f).mtimeMs > 120000) fs.rmdirSync(f); } catch { /* free, or just taken */ }      // left by a run that was stopped
      try { fs.mkdirSync(f); const rendre = () => { try { fs.rmdirSync(f); } catch { /* already */ } }; process.once('exit', rendre); for (const s of ['SIGTERM', 'SIGINT']) process.once(s, () => process.exit(1)); return rendre; } catch { /* taken */ }
    }
    await new Promise(k => setTimeout(k, 400));
  }
};
