// Computes every tool-generated number of the paper and writes data/exhibits.json (same code and seeds as the #exhibits page).
// Usage: node tools/exhibits.js   (EXHIBITS_OUT=path writes elsewhere)
const fs = require('fs'), path = require('path');
const S = require('../src/stats.js'); globalThis.FS = S; const L = require('../src/lvm.js'); globalThis.LVM = L;
const E = require('../src/exhibits.js');
(async () => {
  const t = Date.now();
  const out = await E.computeExhibits(undefined, m => process.stderr.write(m + '\n'));
  out.seconds = (Date.now() - t) / 1000;
  const dest = process.env.EXHIBITS_OUT || path.join(__dirname, '../data/exhibits.json');
  fs.writeFileSync(dest, JSON.stringify(out, null, 1));
  console.log('wrote', dest, 'in', out.seconds, 's');
})();
