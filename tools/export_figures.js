// Exports the paper's Figures 1-3 (SVG and PDF) from the #exhibits page and the Figure 4 screenshots (PNG) of the two workflows.
// Requires Playwright with Chromium (npm i -D playwright; npx playwright install chromium) and a page that loads React offline:
//   npm run build:offline && node tools/export_figures.js            (uses dist/index.offline.html)
//   PAGE=/path/to/page.html CHROME=/path/to/chrome node tools/export_figures.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const PAGE = process.env.PAGE || path.join(__dirname, '../dist/index.offline.html'), OUT = process.env.OUT || path.join(__dirname, '../figures');
const VARS = { '--bg': '#ffffff', '--ink': '#130A0B', '--ink-soft': '#444444', '--rule': '#cfcfcf', '--c1': '#130A0B', '--c2': '#125069', '--c3': '#9E7A38', '--c4': '#3A93AF' };

function serialize(VARS) { // runs in the page: inline CSS variables and classes so the SVG stands alone
  const fix = v => v.replace(/var\((--[a-z0-9-]+)\)/g, (_, k) => VARS[k] || '#000');
  return Array.from(arguments[1]).map(svg => {
    const c = svg.cloneNode(true);
    c.querySelectorAll('*').forEach(el => {
      for (const a of Array.from(el.attributes)) if (a.value.includes('var(')) el.setAttribute(a.name, fix(a.value));
      const cls = el.getAttribute('class') || '';
      if (/\btick\b/.test(cls)) { el.setAttribute('font-size', '12'); if (!el.getAttribute('fill')) el.setAttribute('fill', VARS['--ink']); }
      if (/\blbl\b/.test(cls)) { el.setAttribute('font-size', el.style.fontSize ? parseFloat(el.style.fontSize) : '13'); if (!el.getAttribute('fill')) el.setAttribute('fill', VARS['--ink']); }
      if (el.style && el.style.fontWeight) el.setAttribute('font-weight', el.style.fontWeight);
      el.removeAttribute('style'); el.removeAttribute('class');
    });
    c.removeAttribute('class'); c.removeAttribute('style');
    const vb = c.getAttribute('viewBox').split(/\s+/).map(Number);
    return { w: vb[2], h: vb[3], xml: new XMLSerializer().serializeToString(c) };
  });
}
function wrap(parts, gap = 18) {
  const W = Math.max(...parts.map(p => p.w)); let y = 0, inner = '';
  for (const p of parts) { inner += p.xml.replace('<svg ', `<svg x="0" y="${y}" width="${p.w}" height="${p.h}" font-family="Arial, Helvetica, sans-serif" `); y += p.h + gap; }
  const H = y - gap;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#ffffff"/>${inner}</svg>`;
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage({ viewport: { width: 960, height: 1300 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => console.error('page error:', e.message));
  // Figures 1-3 from the exhibits page
  await page.goto('file://' + PAGE + '?noart#exhibits'); await page.reload();
  await page.waitForFunction(() => window.__DONE__ === true, null, { timeout: 300000 });
  for (const [id, name] of [['fig1', 'Figure_1'], ['fig2', 'Figure_2'], ['fig3', 'Figure_3']]) {
    const svgParts = await page.$$eval(`#${id} svg.chart`, (svgs, args) => (new Function('return ' + args.fn)())(args.VARS, svgs), { VARS, fn: serialize.toString() });
    const svg = wrap(svgParts); fs.writeFileSync(path.join(OUT, name + '.svg'), svg);
    const p2 = await browser.newPage(); const W = svgParts[0].w, H = svgParts.reduce((s, p) => s + p.h, 0) + 18 * (svgParts.length - 1);
    await p2.setContent(`<html><head><style>@page{margin:0;size:${W}px ${H}px}html,body{margin:0;padding:0}</style></head><body>${svg}</body></html>`);
    await p2.pdf({ path: path.join(OUT, name + '.pdf'), width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' }); await p2.close();
    console.log('wrote', name);
  }
  // Figure 4: screenshots of the two workflows with the example data (light theme, 3x pixel density). ?noart hides the
  // decorative interface artwork, which was made with a generative image tool and is not part of the paper's figures.
  const p4 = await browser.newPage({ viewport: { width: 1280, height: 1600 }, deviceScaleFactor: 3, colorScheme: 'light' });
  const expand = () => p4.evaluate(() => { document.querySelectorAll('textarea[readonly]').forEach(t => { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 4) + 'px'; t.style.resize = 'none'; }); });
  const shot = async (sel, file) => { await (await p4.$(sel)).screenshot({ path: path.join(OUT, file) }); console.log('wrote', file); };
  await p4.goto('file://' + PAGE + '?noart#plan'); await p4.reload(); await p4.waitForSelector('#plan-summary', { timeout: 120000 }); await expand();
  await p4.evaluate(() => { const a = document.querySelector('#plan-inputs'); a.style.position = 'static'; });
  await shot('#plan-inputs', 'Figure_4A.png'); await shot('#plan-summary', 'Figure_4B.png');
  await p4.setViewportSize({ width: 860, height: 1600 });
  await p4.goto('file://' + PAGE + '?noart#results'); await p4.reload(); await p4.waitForSelector('#int-table', { timeout: 120000 }); await expand();
  await shot('#int-table', 'Figure_4C.png'); await shot('#int-forest', 'Figure_4D.png');
  await browser.close();
})();
