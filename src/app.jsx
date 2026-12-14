const { useState, useMemo, useEffect } = React;
const S = window.FS, L = window.LVM, E = window.EXH;
const VERSION = 'v0.6';
const pc = v => (v * 100).toFixed(0) + '%';
const pc1 = v => (v * 100).toFixed(1) + '%';
const pp = (v, d = 1) => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(d);
const sg = (v, d = 2) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
const fp = p => p < 0.001 ? '< 0.001' : p.toFixed(3);
const tick = () => new Promise(r => setTimeout(r, 0));
const parseNums = s => String(s).split(/[,\s;]+/).filter(x => x !== '').map(Number).filter(v => Number.isFinite(v));
const fold = v => v >= 1e4 ? '10^' + Math.log10(v).toFixed(1) : v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1);
const OUT = [['binary', 'Yes/no: any growth'], ['binaryTop', 'Yes/no: top category'], ['ordinal', 'Ordinal: your categories'], ['extended', 'Ordinal: extended categories'], ['continuous', 'Uncensored log count']];
const OUT_PAPER = ['Binary: any growth vs none', 'Binary: above 300 colonies vs not', 'Ordinal: study categories (4 levels)', 'Ordinal: extended categories (7 levels)', 'Uncensored log count'];
const TEST = { binary: 'Fisher’s exact test on any growth versus none', binaryTop: 'Fisher’s exact test on the top category versus the rest', ordinal: 'the Mann–Whitney U test on the {k} ordered categories', extended: 'the Mann–Whitney U test on the {k} extended ordered categories', continuous: 'Welch’s t test on log10 counts' };
const NAME = { binary: 'a yes/no outcome (any growth)', binaryTop: 'a yes/no outcome (top category versus the rest)', ordinal: 'an ordinal outcome with the original categories', extended: 'an ordinal outcome with extended categories', continuous: 'an uncensored log count' };
const EFFECTS = [['sd:0.2', 'Small: 0.2 SD'], ['sd:0.5', 'Medium: 0.5 SD'], ['sd:0.8', 'Large: 0.8 SD'], ['log:0.5', '0.5 log10 (about 3-fold)'], ['log:1', '1 log10 (10-fold)'], ['log:2', '2 log10 (100-fold)'], ['custom', 'Custom…']];
const cnt = t => { const c = Math.pow(10, t), f = c - Math.floor(c); return Math.abs(f - 0.5) < 0.05 ? Math.floor(c) : Math.round(c); };
const nice = c => { if (c < 1000) return Math.round(c - ((c % 1) > 0.45 && (c % 1) < 0.55 ? 0.5 : 0)); const e = Math.pow(10, Math.floor(Math.log10(c))); return Math.round(c / e) * e; };
const fmtC = v => v >= 1000 ? (v / 1000) + 'k' : String(v);
function catNames(cuts) { const b = cuts.map(t => nice(Math.pow(10, t))); const out = [cuts[0] <= 0 ? 'No growth' : '< ' + fmtC(b[0])];
  for (let i = 0; i < cuts.length; i++) { const lo = b[i] < 1 ? '≥' + Math.pow(10, cuts[i]).toPrecision(1) : (i === 0 ? 1 : (b[i] < 1000 ? b[i] + 1 : b[i])), hi = i + 1 < cuts.length ? b[i + 1] : null;
    out.push(hi === null ? '> ' + fmtC(b[i]) : (typeof lo === 'string' ? lo : fmtC(lo)) + '–' + fmtC(hi)); }
  return out; }
function readCuts(custom, cuts, extra) { const c1 = custom ? Array.from(new Set(parseNums(cuts))).sort((a, b) => a - b) : L.CUTS4.slice(), ex = custom ? parseNums(extra) : L.EXTRA.slice();
  return { c1, cExt: L.union(c1, ex) }; }

/* ---------- interface artwork: decorative only, hidden by ?noart (the paper's screenshots are exported that way) ---------- */
const ART = window.ART || {};
if (/[?&]noart\b/.test(location.search)) document.documentElement.classList.add('noart');
function Ico({ n, s = 28, c = '' }) { return ART[n] ? <img className={'ico' + (c ? ' ' + c : '')} src={ART[n]} width={s} height={s} alt="" aria-hidden="true" decoding="async" draggable="false" /> : null; }
function Ill({ n, w = 240, c = '' }) { return ART[n] ? <img className={'ill' + (c ? ' ' + c : '')} src={ART[n]} width={w} alt="" aria-hidden="true" decoding="async" draggable="false" /> : null; }
const Sum = ({ i, children }) => <summary><Ico n={i} s={26} c="sum-ico" />{children}</summary>;
const StepH = ({ i, k, children }) => <h2><span className="sn-wrap"><Ico n={i} s={40} />{k ? <span className="sn">{k}</span> : null}</span>{children}</h2>;
const H3 = ({ i, children }) => <h3 className="h-ico"><Ico n={i} s={30} />{children}</h3>;
const OUT_ICO = { binary: 'outcome-binary', binaryTop: 'outcome-top', ordinal: 'outcome-ordinal', extended: 'outcome-extended', continuous: 'outcome-continuous' };
const READ_ICO = { 'Difference detected': 'reading-detected', 'Within margin': 'reading-within', 'Inconclusive': 'reading-inconclusive' };
function ErrNote({ children }) { return <div className="err-row"><Ill n="ill-error" w={96} c="err-ill" /><p className="err">{children}</p></div>; }
function Intro() {
  const [show, setShow] = useState(() => { try { return localStorage.getItem('fomitelab-intro') !== 'hidden'; } catch (e) { return true; } });
  if (!show || !ART['ill-start']) return null;
  const hide = () => { setShow(false); try { localStorage.setItem('fomitelab-intro', 'hidden'); } catch (e) { /* storage unavailable */ } };
  return (<div className="intro" role="note"><Ill n="ill-start" w={132} />
    <div><p className="intro-h">Nearly every swab positive? Then a yes/no comparison has little power.</p>
      <p>FomiteLab works out how many samples you need when you analyse the colony-count categories you already record, and reads your comparisons against a difference that matters. The example below uses the 98 water bottles of Le et al. (2026).</p></div>
    <button className="x" onClick={hide} aria-label="Hide this introduction">×</button></div>);
}

/* ---------- figures (colours plus marker, dash and hatch redundancy) ---------- */
function LatentPanel({ mu, sigma, cuts, y0, h, X, xmin, xmax, letter, pats, obs }) {
  const names = catNames(cuts), edges = [xmin, ...cuts, xmax];
  const f = x => Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)), base = y0 + h, Y = v => base - v * h;
  const regions = names.map((nm, i) => { const a = Math.max(edges[i], xmin), b = Math.min(edges[i + 1], xmax); let d = `M${X(a)} ${base}`; for (let x = a; x <= b + 1e-9; x += 0.05) d += `L${X(Math.min(x, b))} ${Y(f(Math.min(x, b)))}`; d += `L${X(b)} ${base}Z`;
    const lo = i === 0 ? -Infinity : cuts[i - 1], hi = i < cuts.length ? cuts[i] : Infinity, share = (hi === Infinity ? 1 : L.cdf((hi - mu) / sigma)) - (lo === -Infinity ? 0 : L.cdf((lo - mu) / sigma));
    return { d, nm, share, mid: (X(a) + X(b)) / 2, w: X(b) - X(a), i }; });
  return (
    <g>
      {regions.map(r => <path key={r.i} d={r.d} fill={`url(#${pats[r.i % pats.length]})`} stroke="var(--ink)" strokeWidth="1" />)}
      {cuts.map((c, i) => <line key={i} x1={X(c)} x2={X(c)} y1={y0 - 4} y2={base} stroke="var(--ink)" strokeDasharray="3 3" strokeWidth="0.8" />)}
      {regions.map(r => { const off = obs ? (r.w < 60 ? 44 : 0) : (r.w < 60 ? (r.i % 2) * 26 : 0); const x = Math.max(Math.min(r.mid, X(xmax) - 28), X(xmin) + 28);
        const fit = r.share < 0.0005 ? '< 0.1%' : (r.share * 100).toFixed(1) + '%', o = obs ? obs[r.i] : null, dy = o === null || o === undefined ? 0 : 14;
        return (<g key={'t' + r.i}><text x={x} y={y0 - 26 - dy - off} textAnchor="middle" className="tick">{r.nm}</text><text x={x} y={y0 - 12 - dy - off} textAnchor="middle" className="tick" style={{ fontWeight: 700 }}>{o === null || o === undefined ? fit : 'fit ' + fit}</text>
          {dy ? <text x={x} y={y0 - 12 - off} textAnchor="middle" className="tick">obs. {(o * 100).toFixed(1)}%</text> : null}</g>); })}
      <text x={X(xmin) - 4} y={y0 - 28} className="lbl" style={{ fontWeight: 700, fontSize: 15 }}>{letter}</text>
    </g>
  );
}
function PatDefs() {
  const P = (id, body) => <pattern key={id} id={id} width="6" height="6" patternUnits="userSpaceOnUse">{body}</pattern>;
  return (<defs>
    <pattern id="pw" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="var(--bg)" /></pattern>
    {P('pd', <circle cx="3" cy="3" r="1.6" fill="var(--c2)" />)}
    {P('ph', <line x1="0" y1="3" x2="6" y2="3" stroke="var(--c3)" strokeWidth="2" />)}
    <pattern id="pf" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--c1)" strokeWidth="1.6" /></pattern>
    <pattern id="pt" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--c2)" strokeWidth="2.1" /></pattern>
    <pattern id="pb" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--c2)" strokeWidth="1.9" /></pattern>
    <pattern id="px" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0L6 6M6 0L0 6" stroke="var(--c3)" strokeWidth="1.6" /></pattern>
    <pattern id="ps" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="3" stroke="var(--c4)" strokeWidth="2.3" /></pattern>
  </defs>);
}
function LatentFigure({ mu, sigma, cuts, cutsExt, mark, obs }) {
  const W = 720, L0 = 34, R = 20, xmin = Math.min(-3, Math.floor(cuts[0] - 1)), xmax = Math.max(cutsExt[cutsExt.length - 1] + 1, Math.ceil(mu + 3 * sigma)), X = v => L0 + (v - xmin) / (xmax - xmin) * (W - L0 - R);
  const h = 92, pA = obs ? 128 : 70, pB = pA + h + 92, H = pB + h + 50, ticks = []; for (let t = Math.ceil(xmin / 2) * 2; t <= xmax; t += 2) ticks.push(t);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Underlying contamination load and how counting categories slice it">
      <PatDefs />
      <LatentPanel mu={mu} sigma={sigma} cuts={cuts} y0={pA} h={h} X={X} xmin={xmin} xmax={xmax} letter="A" pats={['pw', 'pd', 'ph', 'pf']} obs={obs} />
      <LatentPanel mu={mu} sigma={sigma} cuts={cutsExt} y0={pB} h={h} X={X} xmin={xmin} xmax={xmax} letter="B" pats={['pw', 'pd', 'ph', 'pf', 'pb', 'px', 'ps']} />
      {mark !== undefined && <g><line x1={X(mark)} x2={X(mark)} y1={pB + 8} y2={pB + h} stroke="var(--ink)" strokeDasharray="1 3" strokeWidth="1.6" /><text x={X(mark) + 5} y={pB + h - 6} className="tick">10⁷ colonies</text></g>}
      <line x1={X(xmin)} x2={X(xmax)} y1={pB + h} y2={pB + h} stroke="var(--ink)" />
      {ticks.map(t => (<g key={t}><line x1={X(t)} x2={X(t)} y1={pB + h} y2={pB + h + 5} stroke="var(--ink)" /><text x={X(t)} y={pB + h + 19} textAnchor="middle" className="tick">{t}</text></g>))}
      <line x1={X(xmin)} x2={X(xmax)} y1={pA + h} y2={pA + h} stroke="var(--ink)" />
      <text x={(X(xmin) + X(xmax)) / 2} y={H - 8} textAnchor="middle" className="tick">Underlying log10 colony count per sample (latent load)</text>
    </svg>
  );
}
const DASH = ['', '7 4', '2 3', '10 3 2 3', '4 2'];
const COL = ['var(--c1)', 'var(--c3)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
const MK = [0, 4, 1, 2, 3];
function Marker({ k, x, y }) {
  const m = MK[k % 5], c = COL[k % 5];
  if (m === 0) return <circle cx={x} cy={y} r="3.6" fill={c} />;
  if (m === 1) return <rect x={x - 3.4} y={y - 3.4} width="6.8" height="6.8" fill="var(--bg)" stroke={c} strokeWidth="1.7" />;
  if (m === 2) return <path d={`M${x} ${y - 4.4}L${x + 4.4} ${y + 3.4}L${x - 4.4} ${y + 3.4}Z`} fill="var(--bg)" stroke={c} strokeWidth="1.7" />;
  if (m === 3) return <path d={`M${x} ${y - 4.6}L${x + 4.6} ${y}L${x} ${y + 4.6}L${x - 4.6} ${y}Z`} fill="var(--bg)" stroke={c} strokeWidth="1.7" />;
  return <path d={`M${x} ${y + 4.4}L${x + 4.4} ${y - 3.4}L${x - 4.4} ${y - 3.4}Z`} fill={c} stroke={c} strokeWidth="1.2" />;
}
function LinePlot({ series, xs, xLabel, yLabel, refY, vline, logX, vlabel = 'your n' }) {
  const W = 720, rows = Math.ceil(series.length / 2), H = 290 + rows * 18, L0 = 52, R = 16, T = 12, B = 50 + rows * 18;
  const xv = logX ? Math.log : (v => v), x0 = xv(xs[0]), x1 = xv(xs[xs.length - 1]);
  const X = v => L0 + (xv(v) - x0) / (x1 - x0) * (W - L0 - R), Y = v => T + (1 - v / 100) * (H - T - B);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={yLabel + ' by ' + xLabel}>
      {[0, 20, 40, 60, 80, 100].map(t => (<g key={t}><line x1={L0} x2={W - R} y1={Y(t)} y2={Y(t)} stroke="var(--rule)" /><text x={L0 - 8} y={Y(t) + 4} textAnchor="end" className="tick">{t}</text></g>))}
      {xs.map((v, i) => (<g key={i}><line x1={X(v)} x2={X(v)} y1={H - B} y2={H - B + 5} stroke="var(--ink)" /><text x={X(v)} y={H - B + 18} textAnchor="middle" className="tick">{v}</text></g>))}
      <line x1={L0} x2={W - R} y1={H - B} y2={H - B} stroke="var(--ink)" /><line x1={L0} x2={L0} y1={T} y2={H - B} stroke="var(--ink)" />
      {refY !== undefined && <line x1={L0} x2={W - R} y1={Y(refY)} y2={Y(refY)} stroke="var(--ink)" strokeDasharray="1 4" strokeWidth="1.4" />}
      {vline !== undefined && <g><line x1={X(vline)} x2={X(vline)} y1={T} y2={H - B} stroke="var(--ink)" strokeDasharray="5 4" strokeWidth="1" /><text x={X(vline) + 4} y={T + 11} className="tick">{vlabel}</text></g>}
      {series.map((s, k) => (<g key={k}><path d={s.pts.map((p, i) => (i ? 'L' : 'M') + X(p.x) + ' ' + Y(p.y)).join(' ')} fill="none" stroke={COL[k % 5]} strokeWidth="2" strokeDasharray={DASH[k % 5]} />{s.pts.map((p, i) => <Marker key={i} k={k} x={X(p.x)} y={Y(p.y)} />)}</g>))}
      <text x={(L0 + W - R) / 2} y={H - B + 38} textAnchor="middle" className="tick">{xLabel}</text>
      <text transform={`translate(13,${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" className="tick">{yLabel}</text>
      {series.map((s, k) => (<g key={k} transform={`translate(${L0 + 8 + (k % 2) * 330},${H - 10 - (rows - 1 - Math.floor(k / 2)) * 18})`} className="tick"><line x1="0" x2="28" y1="-4" y2="-4" stroke={COL[k % 5]} strokeWidth="2" strokeDasharray={DASH[k % 5]} /><Marker k={k} x={14} y={-4} /><text x="34" y="0">{s.name}</text></g>))}
    </svg>
  );
}
function Forest({ rows, letter }) {
  const W = 720, left = 170, right = 24, rowH = 30, top = 10, H = top + rows.length * rowH + 66;
  const all = rows.flatMap(r => [r.nc.lo, r.nc.hi, r.down == null ? 0 : -r.down, r.up == null ? 0 : r.up]); let mn = Math.floor(Math.min(...all, -0.05) * 10) * 10, mx = Math.ceil(Math.max(...all, 0.05) * 10) * 10;
  mn = Math.max(-100, mn); mx = Math.min(100, mx); const x = v => left + (v * 100 - mn) / (mx - mn) * (W - left - right), ticks = [];
  const step = (mx - mn) > 80 ? 20 : 10; for (let t = Math.ceil(mn / step) * step; t <= mx; t += step) ticks.push(t);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Risk differences with 95% confidence intervals">
      {letter && <text x="4" y="14" className="lbl" style={{ fontWeight: 700, fontSize: 15 }}>{letter}</text>}
      <line x1={x(0)} x2={x(0)} y1={top} y2={top + rows.length * rowH} stroke="var(--ink)" strokeDasharray="4 3" />
      {rows.map((r, i) => { const y = top + i * rowH + rowH / 2; return (<g key={i}>
        <text x={left - 10} y={y + 4} textAnchor="end" className="lbl">{r.factor.length > 24 ? r.factor.slice(0, 23) + '…' : r.factor}</text>
        <line x1={x(r.nc.lo)} x2={x(r.nc.hi)} y1={y} y2={y} stroke="var(--c2)" strokeWidth="1.9" /><line x1={x(r.nc.lo)} x2={x(r.nc.lo)} y1={y - 4} y2={y + 4} stroke="var(--c2)" strokeWidth="1.9" /><line x1={x(r.nc.hi)} x2={x(r.nc.hi)} y1={y - 4} y2={y + 4} stroke="var(--c2)" strokeWidth="1.9" />
        <rect x={x(r.nc.rd) - 3.5} y={y - 3.5} width="7" height="7" fill="var(--c1)" />
        {r.down != null && <path d={`M${x(-r.down)} ${y - 6}L${x(-r.down) + 5} ${y}L${x(-r.down)} ${y + 6}L${x(-r.down) - 5} ${y}Z`} fill="var(--bg)" stroke="var(--c3)" strokeWidth="1.9" />}
        {r.up != null && <path d={`M${x(r.up)} ${y - 6}L${x(r.up) + 5} ${y}L${x(r.up)} ${y + 6}L${x(r.up) - 5} ${y}Z`} fill="var(--bg)" stroke="var(--c3)" strokeWidth="1.9" />}</g>); })}
      <line x1={left} x2={W - right} y1={top + rows.length * rowH + 4} y2={top + rows.length * rowH + 4} stroke="var(--ink)" />
      {ticks.map(t => (<g key={t}><line x1={x(t / 100)} x2={x(t / 100)} y1={top + rows.length * rowH + 4} y2={top + rows.length * rowH + 9} stroke="var(--ink)" /><text x={x(t / 100)} y={top + rows.length * rowH + 22} textAnchor="middle" className="tick">{t}</text></g>))}
      <text x={(left + W - right) / 2} y={H - 22} textAnchor="middle" className="tick">Risk difference (percentage points)</text>
      <g transform={`translate(${left},${H - 6})`} className="tick"><line x1="0" x2="22" y1="-3" y2="-3" stroke="var(--c2)" strokeWidth="1.9" /><rect x="8" y="-6.5" width="6" height="6" fill="var(--c1)" /><text x="28" y="0">estimate with 95% CI</text>
        <path d="M200 -3L205 -9L210 -3L205 3Z" fill="var(--bg)" stroke="var(--c3)" strokeWidth="1.9" /><text x="218" y="0">smallest difference detectable with 80% power</text></g>
    </svg>
  );
}
function OosChart({ rows, letter }) {
  const W = 720, L0 = 190, R = 24, T = 14, rowH = 40, H = T + rows.length * rowH + 70, X = v => L0 + (v - 70) / 32 * (W - L0 - R), yb = T + rows.length * rowH + 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Observed versus predicted number of bottles with any growth">
      <PatDefs /><text x="4" y="14" className="lbl" style={{ fontWeight: 700, fontSize: 15 }}>{letter}</text>
      {rows.map((r, i) => { const y = T + i * rowH + rowH / 2, a = r.lo / r.n * 100, m = r.md / r.n * 100, b = r.hi / r.n * 100, o = r.xo / r.n * 100; return (<g key={i}>
        <text x={L0 - 10} y={y + 4} textAnchor="end" className="lbl">{r.nm}</text>
        <rect x={X(a)} y={y - 9} width={Math.max(2, X(b) - X(a))} height="18" fill="url(#pt)" stroke="var(--c2)" strokeWidth="1" />
        <line x1={X(m)} x2={X(m)} y1={y - 13} y2={y + 13} stroke="var(--c1)" strokeWidth="2.4" />
        <path d={`M${X(o)} ${y - 7}L${X(o) + 7} ${y}L${X(o)} ${y + 7}L${X(o) - 7} ${y}Z`} fill="var(--bg)" stroke="var(--c3)" strokeWidth="2.2" /></g>); })}
      <line x1={L0} x2={W - R} y1={yb} y2={yb} stroke="var(--ink)" />
      {[70, 80, 90, 100].map(t => (<g key={t}><line x1={X(t)} x2={X(t)} y1={yb} y2={yb + 5} stroke="var(--ink)" /><text x={X(t)} y={yb + 19} textAnchor="middle" className="tick">{t}</text></g>))}
      <text x={(L0 + W - R) / 2} y={yb + 38} textAnchor="middle" className="tick">Bottles with any growth (%)</text>
      <g transform={`translate(${L0 - 20},${H - 6})`} className="tick"><rect x="0" y="-9" width="22" height="9" fill="url(#pt)" stroke="var(--c2)" /><text x="28" y="0">95% predictive interval</text><line x1="190" x2="190" y1="-11" y2="1" stroke="var(--c1)" strokeWidth="2.4" /><text x="198" y="0">median</text><path d="M268 -4L274 -10L280 -4L274 2Z" fill="var(--bg)" stroke="var(--c3)" strokeWidth="1.8" /><text x="288" y="0">observed</text></g>
    </svg>
  );
}

/* ---------- calibration shared by the planning cards ---------- */
function useCalibration({ mode, pNone, pTop, countsTxt, custom, cuts, extra }) {
  return useMemo(() => {
    const { c1, cExt } = readCuts(custom, cuts, extra);
    if (c1.length < 2) return { err: 'Enter at least two category bounds.' };
    if (mode === 'counts') { const k = parseNums(countsTxt).map(Math.round);
      if (k.length !== c1.length + 1) return { err: `Enter ${c1.length + 1} counts, one per category (lowest first).` };
      if (k.some(v => v < 0) || k.reduce((a, b) => a + b, 0) < 10) return { err: 'Counts must be non-negative and add up to at least 10.' };
      const fit = L.fitCategories(k, c1); return { mu: fit.mu, sigma: fit.sigma, c1, cExt, fit, counts: k, pNone: k[0] / fit.N, pTop: k[k.length - 1] / fit.N }; }
    if (!(pNone >= 0 && pTop > 0 && pNone + pTop < 100)) return { err: 'The share with no growth plus the share in the top category must be below 100%.' };
    const m = L.calibrate2(Math.max(pNone, 0.05) / 100, pTop / 100, c1[0], c1[c1.length - 1]);
    if (!(m.sigma > 0)) return { err: 'These two percentages cannot be fitted with these category bounds.' };
    return { mu: m.mu, sigma: m.sigma, c1, cExt, pNone: pNone / 100, pTop: pTop / 100 };
  }, [mode, pNone, pTop, countsTxt, custom, cuts, extra]);
}
// plausible calibrations from the joint posterior: Dirichlet(0.5, ...) on the category counts (all categories when they were
// entered; otherwise no growth, the intermediate categories combined and the top category, for a pilot of N samples)
function calDraws(cal, N, K = 60, seed = 77) {
  const d = cal.fit ? L.calibrateCounts(cal.counts, cal.c1, { draws: K, seed })
    : L.calibrate(cal.pNone * N, cal.pTop * N, N, cal.c1[0], cal.c1[cal.c1.length - 1], { draws: K, seed });
  const out = []; for (let i = 0; i < d.sigDraws.length; i++) if (d.sigDraws[i] > 0 && Number.isFinite(d.muDraws[i])) out.push({ mu: d.muDraws[i], sigma: d.sigDraws[i] });
  return out;
}
function LatentPreview({ cal }) {
  if (!cal || cal.err) return null;
  return (<div className="latent-preview"><p className="hint">Top: your categories. Bottom: the same load with the extended categories. When most samples sit in the top category, it cannot tell high from very high.</p><LatentFigure mu={cal.mu} sigma={cal.sigma} cuts={cal.c1} cutsExt={cal.cExt} /></div>);
}
function FitReport({ cal }) {
  if (!cal || !cal.fit) return null; const f = cal.fit;
  return (<p className="hint"><strong>Maximum-likelihood fit:</strong> mean {f.mu.toFixed(2)}, SD {f.sigma.toFixed(2)} log10. {f.df > 0 ? <>Goodness of fit: Pearson χ² = {f.chi2.toFixed(2)}, df = {f.df}, p = {fp(f.p)}{f.minExpected < 5 ? ' (some expected counts are below 5, so treat the p value as rough)' : ''}. A small p value means a normal latent load does not describe your counts well.</> : 'With three categories the fit is exact and cannot be tested.'}</p>);
}
function CliffConverter({ cal, onUse }) {
  const [d, setD] = useState('0.141'), [lo, setLo] = useState('-0.037'), [hi, setHi] = useState('0.319');
  if (!cal || cal.err) return null;
  const v = parseNums([d, lo, hi].join(' ')), ok = v.length === 3 || v.length === 1;
  const conv = x => L.cliffToShift(x, cal.mu, cal.sigma, cal.c1), show = s => !Number.isFinite(s) ? (s > 0 ? 'beyond the range' : 'below the range') : sg(s);
  const tie = ok ? v.map(conv) : null, naive = ok ? v.map(L.cliffToShiftNoTies) : null;
  return (<details className="card"><Sum i="delta-to-shift">Convert a published Cliff’s delta into a shift</Sum>
    <p className="hint">Cliff’s delta computed on a few ordered categories is diluted by ties. The conversion below accounts for the ties implied by your calibration and categories; the usual formula √2·Φ⁻¹((d + 1)/2) does not.</p>
    <div className="fields"><label>Cliff’s delta<input type="text" value={d} onChange={e => setD(e.target.value)} /></label><label><span>Lower 95% limit <span className="opt">(optional)</span></span><input type="text" value={lo} onChange={e => setLo(e.target.value)} /></label><label><span>Upper 95% limit <span className="opt">(optional)</span></span><input type="text" value={hi} onChange={e => setHi(e.target.value)} /></label></div>
    {tie && <><p>Shift in the latent load: <strong>{show(tie[0])} SD</strong>{Number.isFinite(tie[0]) ? <> = {sg(tie[0] * cal.sigma)} log10</> : null}{tie.length === 3 ? <> (95% CI {show(tie[1])} to {show(tie[2])} SD)</> : null}. Ignoring ties gives {sg(naive[0])} SD{naive.length === 3 ? <> ({sg(naive[1])} to {sg(naive[2])})</> : null}.</p>
      {Number.isFinite(tie[0]) && tie[0] > 0 && <button onClick={() => onUse(tie[0])}>Plan for a shift of {tie[0].toFixed(2)} SD</button>}</>}
  </details>);
}
function PrecisionCard({ cal, N }) {
  if (!cal || cal.err) return null;
  const rows = [['Your categories', L.precision(cal.mu, cal.sigma, cal.c1, N)], ['Extended categories', L.precision(cal.mu, cal.sigma, cal.cExt, N)], ['Uncensored log count', L.precision(cal.mu, cal.sigma, null, N)]];
  return (<details className="fold"><Sum i="exposure">What the counting scheme means for an exposure assessment ({N} samples)</Sum>
    <p className="hint">Large-sample precision of the density input under the latent model. The arithmetic mean, 10^(mean + ln10·SD²/2), drives risk at low doses and depends on the unobserved upper tail; under this calibration it is 10^{L.log10ArithMean(cal.mu, cal.sigma).toFixed(1)} colonies per sample, so check that this is plausible for your sampling method.</p>
    <div className="scroll"><table><thead><tr><th>Counting scheme</th><th>95% fold range of the geometric mean</th><th>SE of the SD (log10)</th><th>SE of the 95th percentile (log10)</th><th>SE of log10 arithmetic mean</th></tr></thead>
      <tbody>{rows.map(([nm, p]) => <tr key={nm}><td><strong>{nm}</strong></td><td className="num">{fold(p.foldGM)}</td><td className="num">{p.seSigma.toFixed(2)}</td><td className="num">{p.seP95.toFixed(2)}</td><td className="num">{p.seAM.toFixed(2)}</td></tr>)}</tbody></table></div>
  </details>);
}

/* ---------- brand mark and the power bars ---------- */
function Logo() {
  const dots = [[15, 15, 2.6, 'c3'], [27.5, 13.5, 1.8, 'c2'], [30, 24.5, 3.2, 'c3'], [19, 28, 2.3, 'c2'], [24, 20, 1.4, 'c4'], [13.5, 23, 1.6, 'c4'], [26.5, 31, 1.9, 'c3'], [20.5, 14.5, 1.2, 'c2']];
  return (<svg width="46" height="46" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="none" stroke="var(--accent)" strokeWidth="2.2" /><circle cx="22" cy="22" r="16.2" fill="var(--surface)" stroke="var(--rule-strong)" strokeWidth="1" />
    {dots.map(([x, y, r, c], i) => <circle key={i} cx={x} cy={y} r={r} fill={`var(--${c})`} />)}</svg>);
}
const BAR = { binary: 'var(--c1)', binaryTop: 'var(--c4)', ordinal: 'var(--c2)', extended: 'var(--c3)', continuous: 'var(--c4)' };
const SUB = { binary: 'Fisher’s exact test', binaryTop: 'Top category vs the rest; Fisher’s exact test', ordinal: 'Mann–Whitney test on the categories you record', extended: 'Mann–Whitney test; needs tenfold dilutions', continuous: 'Welch’s t test; needs full counts' };
function PowerBars({ out }) {
  const T = out.target;
  return (<div>
    <div className="bars" role="table" aria-label="Power and required sample size by outcome">
      <div className="bars-head" role="row"><span role="columnheader">Outcome</span><span role="columnheader">Power at {out.ratio === 1 ? out.n + ' per group' : out.n + ' and ' + out.nB}</span><span role="columnheader" className="r">{out.ratio === 1 ? 'Per group' : 'Group A'} for {T}%</span></div>
      {OUT.map(([k, nm]) => { const v = out.now[k]; return (
        <div className="bar-row" role="row" key={k}>
          <div className="bar-name" role="cell"><Ico n={OUT_ICO[k]} s={36} c="out-ico" /><div><strong>{nm}</strong><span>{SUB[k]}</span></div></div>
          <div className="bar-cell" role="cell"><div className="track">
            <div className={'fill' + (k === 'continuous' ? ' hatch' : '')} style={{ width: Math.min(100, v * 100) + '%', background: BAR[k] }} />
            {out.range && <div className="whisker" style={{ left: out.range.lo[k] * 100 + '%', width: Math.max(0.4, (out.range.hi[k] - out.range.lo[k]) * 100) + '%' }} />}
            <div className="target" style={{ left: T + '%' }} /></div><span className="pv">{pc(v)}</span></div>
          <div className="bar-n" role="cell">{out.need[k] === null ? '> 800' : out.need[k]}</div>
        </div>); })}
    </div>
    <div className="legend"><span><i className="lt" />target power ({T}%)</span>{out.range && <span><i className="lw" />range over plausible calibrations</span>}</div>
  </div>);
}

/* ---------- Plan a study ---------- */
function Plan() {
  const [mode, setMode] = useState('two'), [pNone, setPNone] = useState(2), [pTop, setPTop] = useState(81.6), [pilot, setPilot] = useState('98'), [countsTxt, setCountsTxt] = useState('');
  const [custom, setCustom] = useState(false), [cuts, setCuts] = useState('0, 2, 2.4778'), [extra, setExtra] = useState('3.4772, 4.4771, 5.4771');
  const [n, setN] = useState(49), [n2t, setN2t] = useState(''), [eff, setEff] = useState('sd:0.5'), [effC, setEffC] = useState(0.4), [effU, setEffU] = useState('sd'), [target, setTarget] = useState(80), [pick, setPick] = useState('extended');
  const [out, setOut] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const cal = useCalibration({ mode, pNone, pTop, countsTxt, custom, cuts, extra });
  const effect = () => { if (eff === 'custom') return { unit: effU, v: effC }; const [u, v] = eff.split(':'); return { unit: u, v: Number(v) }; };
  const run = async () => {
    setErr(''); if (cal.err) { setErr(cal.err); return; }
    const ef = effect(); if (!(ef.v > 0 && n >= 5 && target >= 50 && target <= 99)) { setErr('Check n (≥ 5), the difference to detect (> 0) and target power (50–99%).'); return; }
    setBusy(true); await tick();
    const nB = Number(n2t) >= 2 ? Math.round(Number(n2t)) : n, ratio = nB / n;
    const { mu, sigma, c1, cExt } = cal, delta = ef.unit === 'sd' ? ef.v : ef.v / sigma, cfg = { mu, sigma, cutsOrd: c1, cutsExt: cExt }, T = target / 100;
    const now = L.power({ ...cfg, n1: n, n2: nB, delta, reps: 4000, seed: 11 }); await tick();
    const N0 = Number(pilot) > 9 ? Number(pilot) : 0; let range = null;
    if (cal.fit || N0) { const draws = calDraws(cal, N0 || 98), P = { binary: [], binaryTop: [], ordinal: [], extended: [], continuous: [] }; let win = 0;
      for (let i = 0; i < draws.length; i++) { const dl = ef.unit === 'sd' ? ef.v : ef.v / draws[i].sigma, p = L.power({ ...cfg, mu: draws[i].mu, sigma: draws[i].sigma, n1: n, n2: nB, delta: dl, reps: 400, seed: 60 + i });
        for (const [k] of OUT) P[k].push(p[k]); if (p.extended > p.ordinal) win++; if (i % 10 === 9) await tick(); }
      range = { lo: {}, hi: {}, win, K: draws.length }; for (const [k] of OUT) { range.lo[k] = L.pct(P[k], 0.025); range.hi[k] = L.pct(P[k], 0.975); } }
    await tick(); const rq = L.requiredN(cfg, delta, T, { reps: 800, bisectReps: 800, ratio }); await tick();
    const qg = [0.3, 0.5, 0.8, 0.9, 0.95, 0.98], ceil = {}; for (const [k] of OUT) ceil[k] = [];
    for (const q of qg) { const p = L.power({ ...cfg, mu: c1[0] + sigma * L.inv(q), n1: n, n2: nB, delta, reps: 500, seed: 31 }); for (const [k] of OUT) ceil[k].push({ x: q * 100, y: p[k] * 100 }); await tick(); }
    setOut({ now, range, pw: rq.grid, need: rq.need, ceil, qg, mu, sigma, tTop: c1[c1.length - 1], n, nB, ratio, delta, log10: delta * sigma, target, pNone: cal.pNone, pTop: cal.pTop, fit: !!cal.fit, nbins: [c1.length + 1, cExt.length + 1] });
    setBusy(false);
  };
  useEffect(() => { run(); }, []);
  const para = useMemo(() => {
    if (!out) return '';
    const k = pick, nk = out.need[k], tt = TEST[k].replace('{k}', k === 'extended' ? out.nbins[1] : out.nbins[0]);
    const others = OUT.filter(([q]) => q !== k).map(([q]) => `${NAME[q]} (${out.need[q] === null ? 'more than 800' : 'about ' + out.need[q]})`).join('; ');
    const calib = out.fit ? `fitted by maximum likelihood to pilot counts in every category` : `calibrated to an expected ${(out.pNone * 100).toFixed(1)}% of samples with no growth and ${(out.pTop * 100).toFixed(1)}% above ${cnt(out.tTop).toLocaleString('en-US')} colonies`;
    return `Sample size was estimated by Monte Carlo simulation under a latent-variable measurement model in which each sample’s log10 colony load is normally distributed (mean ${out.mu.toFixed(2)}, SD ${out.sigma.toFixed(2)}) and is observed through the counting categories used; the model was ${calib}. To detect a difference of ${out.log10.toFixed(2)} log10 (${out.delta.toFixed(2)} SD of the latent load) between two groups with ${out.target}% power at a two-sided α of 0.05 using ${tt}, ${nk === null ? 'more than 800' : 'about ' + nk} samples ${out.ratio === 1 ? 'per group are required' : 'in group A are required, with group B in the ratio ' + out.ratio.toFixed(2) + ' to 1'}${nk === null ? '' : ' (' + (nk + Math.round(nk * out.ratio)) + ' in total)'}. For comparison, the corresponding per-group requirements are: ${others}. These figures assume a normal latent load and independent samples; clustering of samples would increase them. Calculations used FomiteLab ${VERSION}.`;
  }, [out, pick]);
  const verdict = useMemo(() => {
    if (!out) return null; const T = out.target / 100, v = out.now, grp = out.ratio === 1 ? `${out.n} per group` : `${out.n} and ${out.nB} samples`;
    if (v.ordinal >= T) return { ok: true, head: `Adequate: ${grp} should detect this difference with ${pc(v.ordinal)} power if your categories are compared as ordered categories.`, body: v.binary < T ? `Do not reduce them to yes/no: power would be ${pc(v.binary)} for any growth and ${pc(v.binaryTop)} for the top category.` : 'Your current counting scheme is enough at this sample size.' };
    if (Math.max(v.extended, v.continuous) >= T) return { ok: false, head: `Not adequate with your current categories at ${grp} (power ${pc(v.ordinal)} as ordered categories, ${pc(v.binary)} as yes/no).`, body: `Power reaches ${pc(v.extended)} if you add the extended categories (dilution counts) and ${pc(v.continuous)} for an uncensored count.` };
    const nd = k => out.need[k] === null ? 'more than 800' : 'about ' + out.need[k];
    return { ok: false, head: `Not adequate at ${grp} (power ${pc(v.ordinal)} with your categories as ordered categories, ${pc(v.extended)} with extended categories).`, body: out.need.extended === null && out.need.ordinal === null ? 'No practical outcome reaches the target below 800 per group; consider a larger difference to detect.' : `For ${out.target}% power you would need ${nd('ordinal')} per group with your categories, or ${nd('extended')} with the extended categories (${nd('continuous')} for an uncensored count; ${nd('binary')} for a yes/no outcome).` };
  }, [out]);
  const useShift = s => { setEff('custom'); setEffU('sd'); setEffC(Number(s.toFixed(2))); };
  return (<>
    <Intro />
    <div className="bench">
      <aside className="inputs" id="plan-inputs" aria-label="Study inputs">
        <section className="step" id="plan-step1">
          <StepH i="counts-look" k="1">What will your counts look like?</StepH>
          <div className="seg2" role="radiogroup" aria-label="Calibration"><button className={mode === 'two' ? 'on' : ''} onClick={() => setMode('two')}>Two percentages</button><button className={mode === 'counts' ? 'on' : ''} onClick={() => setMode('counts')}>Counts per category</button></div>
          {mode === 'two' ? (<><div className="fields">
              <label>% with no growth<input type="number" min="0" max="99" step="0.5" value={pNone} onChange={e => setPNone(Number(e.target.value))} /></label>
              <label>% in the top category<input type="number" min="1" max="99" step="0.5" value={pTop} onChange={e => setPTop(Number(e.target.value))} /></label>
              <label><span>Pilot size <span className="opt">(optional)</span></span><input type="number" min="10" value={pilot} onChange={e => setPilot(e.target.value)} placeholder="e.g. 98" /></label>
            </div>
            <p className="hint">From a pilot, a published study or your best guess. Prefilled with Le et al. (2026): 2.0% no growth, 81.6% above 300 colonies, 98 bottles.</p></>) : (<>
            <div className="fields"><label>Samples in each category, lowest first<input type="text" value={countsTxt} onChange={e => setCountsTxt(e.target.value)} placeholder="e.g. 2, 11, 5, 80" /></label></div>
            <FitReport cal={cal} /></>)}
          <details className="card"><Sum i="category-bounds">Category bounds</Sum>
            <Ill n="ill-dilution" w={210} c="card-ill" />
            <p className="hint">Standard: no growth, 1–100, 101–300, &gt; 300 colonies. Extended: adds &gt; 3,000, &gt; 30,000 and &gt; 300,000 (tenfold dilutions).</p>
            <label className="inl"><input type="checkbox" checked={custom} onChange={e => setCustom(e.target.checked)} /> Use different bounds</label>
            {custom && (<><div className="fields"><label>Lower bounds, log10 colonies<input type="text" value={cuts} onChange={e => setCuts(e.target.value)} /></label><label>Extra bounds (above or below)<input type="text" value={extra} onChange={e => setExtra(e.target.value)} /></label></div>
              <p className="hint">Bounds are log10 of the lowest count in each category: 0 means 1 colony, 2.4778 means 301. Extra bounds below the lowest one model a lower detection limit (−1 for a tenfold larger sample).</p></>)}
          </details>
        </section>
        <section className="step" id="plan-step2">
          <StepH i="difference-matters" k="2">What difference matters?</StepH>
          <div className="fields">
            <label>{n2t ? 'Samples in group A' : 'Samples per group'}<input type="number" min="5" value={n} onChange={e => setN(Number(e.target.value) || 5)} /></label>
            <label><span>Group B, if different <span className="opt">(optional)</span></span><input type="number" min="2" value={n2t} placeholder="same as A" onChange={e => setN2t(e.target.value)} /></label>
            <label>Target power (%)<input type="number" min="50" max="99" value={target} onChange={e => setTarget(Number(e.target.value))} /></label>
          </div>
          <div className="fields">
            <label>Difference to detect<select value={eff} onChange={e => setEff(e.target.value)}>{EFFECTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
            {eff === 'custom' && <label>Size<span className="pair"><input type="number" min="0.05" max="5" step="0.05" value={effC} onChange={e => setEffC(Number(e.target.value))} /><select value={effU} onChange={e => setEffU(e.target.value)}><option value="sd">SD</option><option value="log">log10</option></select></span></label>}
          </div>
          {!cal.err && (() => { const ef = effect(), l10 = ef.unit === 'sd' ? ef.v * cal.sigma : ef.v, f = Math.pow(10, l10);
            return <p className="hint">A shift in the underlying log10 load. With this calibration 1 SD = {cal.sigma.toFixed(2)} log10, so the chosen difference is <strong>{l10.toFixed(2)} log10</strong>, a {f < 100 ? f.toFixed(1) : Math.round(f)}-fold difference ({(ef.unit === 'sd' ? ef.v : ef.v / cal.sigma).toFixed(2)} SD).</p>; })()}
          <CliffConverter cal={cal} onUse={useShift} />
        </section>
        <button className="primary wide" onClick={run} disabled={busy}>{busy ? 'Calculating…' : 'Calculate'}</button>
        {err && <ErrNote>{err}</ErrNote>}
      </aside>
      <section className={'results' + (busy ? ' busy' : '')} id="plan-result" aria-live="polite">
        {!out ? <p className="empty">Calculating the example…</p> : (<>
          <div id="plan-summary">
            <div className={'verdict ' + (verdict.ok ? 'ok' : 'no')}><Ico n={verdict.ok ? 'checks-passed' : 'warning'} s={44} c="v-ico" /><div><div className="vh">{verdict.head}</div><div className="vb">{verdict.body}</div></div></div>
            <PowerBars out={out} />
            {out.range && <p className="hint">Ranges: middle 95% over {out.range.K} plausible calibrations {out.fit ? '(parametric bootstrap of the category fit)' : `given a pilot of ${pilot}`}. The extended categories beat your categories in {out.range.win} of {out.range.K}. They are wide because the calibration pins down the SD only loosely.</p>}
            <H3 i="write-protocol">Copy into your protocol</H3>
            <label className="inl">Outcome to describe <select value={pick} onChange={e => setPick(e.target.value)}>{OUT.map(([k, nm]) => <option key={k} value={k}>{nm}</option>)}</select></label>
            <div className="copy"><textarea readOnly rows={9} value={para} onFocus={e => e.target.select()} aria-label="Sample size paragraph" /></div>
          </div>
          <H3 i="power-curve">Power by sample size</H3>
          <LinePlot series={OUT.map(([k, nm]) => ({ name: nm, pts: L.GRID.map(g => ({ x: g, y: out.pw[g][k] * 100 })) }))} xs={[10, 20, 40, 80, 150, 300, 800]} logX xLabel="Samples per group (log scale)" yLabel="Power (%)" refY={out.target} vline={out.n} />
          <details className="fold"><Sum i="latent-load">How your counting scheme slices the underlying load</Sum><LatentPreview cal={cal} /></details>
          <details className="fold"><Sum i="ceiling">Why a yes/no outcome fails when nearly everything is contaminated</Sum>
            <div className="explain"><Ill n="ill-saturation" w={220} c="explain-ill" /><p className="hint">When almost every sample grows something, a yes/no outcome puts nearly all samples in the same box, however contaminated they are. Ordered categories and counts still tell a heavily contaminated sample from a lightly contaminated one.</p></div>
            <LinePlot series={OUT.map(([k, nm]) => ({ name: nm, pts: out.ceil[k] }))} xs={out.qg.map(q => q * 100)} xLabel="Baseline % of samples with any growth" yLabel="Power (%)" />
            <p className="hint">Same difference and sample size, changing only how contaminated the baseline is (SD fixed at {out.sigma.toFixed(2)} log10). As the baseline approaches 100%, a yes/no outcome loses almost all its information; ordered categories and counts keep most of it.</p></details>
          <PrecisionCard cal={cal} N={2 * out.n} />
        </>)}
      </section>
    </div>
  </>);
}

/* ---------- Interpret results ---------- */
const EXAMPLE = 'factor,group_A,contaminated_A,n_A,group_B,contaminated_B,n_B\n' + E.VLU.map(r => [r[0], r[1], r[2], r[3], r[4], r[5], r[6]].join(',')).join('\n');
function parseRows(txt) {
  const rows = [], errs = [];
  txt.split(/\r?\n/).forEach((ln, i) => { if (!ln.trim()) return; const c = ln.split(/[,\t;]/).map(s => s.trim());
    if (c.length < 7) { errs.push(`Line ${i + 1}: 7 columns needed.`); return; } const v = [c[2], c[3], c[5], c[6]].map(Number);
    if (v.some(x => !Number.isInteger(x))) { if (i > 0) errs.push(`Line ${i + 1}: counts must be whole numbers.`); return; }
    const [xa, na, xb, nb] = v; if (na <= 0 || nb <= 0 || xa < 0 || xb < 0 || xa > na || xb > nb) { errs.push(`Line ${i + 1}: need 0 ≤ events ≤ n.`); return; }
    rows.push({ factor: c[0], ga: c[1], xa, na, gb: c[4], xb, nb }); });
  return { rows, errs };
}
function OrdinalCompare() {
  const [ga, setGa] = useState('Group A'), [gb, setGb] = useState('Group B'), [ca, setCa] = useState(''), [cb, setCb] = useState(''), [bounds, setBounds] = useState('0, 2, 2.4778');
  const res = useMemo(() => {
    const c1 = Array.from(new Set(parseNums(bounds))).sort((a, b) => a - b), A = parseNums(ca).map(Math.round), B = parseNums(cb).map(Math.round);
    if (!A.length && !B.length) return null;
    if (c1.length < 2) return { err: 'Enter at least two category bounds.' };
    if (A.length !== c1.length + 1 || B.length !== c1.length + 1) return { err: `Enter ${c1.length + 1} counts for each group, lowest category first.` };
    if (A.some(v => v < 0) || B.some(v => v < 0) || A.reduce((s, x) => s + x, 0) < 2 || B.reduce((s, x) => s + x, 0) < 2) return { err: 'Counts must be non-negative, with at least two samples per group.' };
    const cl = S.cliffCounts(A, B), p = L.mwuCounts(A, B), fit = L.fitCategories(A.map((v, i) => v + B[i]), c1);
    const sh = [cl.d, cl.lo, cl.hi].map(d => L.cliffToShift(d, fit.mu, fit.sigma, c1)), ml = L.fitShift(B, A, c1);
    return { c1, A, B, cl, p, fit, sh, ml };
  }, [ca, cb, bounds]);
  const show = s => !Number.isFinite(s) ? (s > 0 ? '> 12' : '< −12') : sg(s);
  const text = res && !res.err ? `Contamination categories were compared between ${gb} and ${ga} as ordered categories (Mann–Whitney U test, p = ${fp(res.p)}). Cliff’s delta was ${sg(res.cl.d)} (95% CI ${sg(res.cl.lo)} to ${sg(res.cl.hi)}; positive values mean higher categories in ${gb}). Under a latent-variable model fitted to the pooled categories (mean ${res.fit.mu.toFixed(2)}, SD ${res.fit.sigma.toFixed(2)} log10), this corresponds to a shift of ${show(res.sh[0])} SD (${Number.isFinite(res.sh[0]) ? sg(res.sh[0] * res.fit.sigma) : '—'} log10; 95% CI ${show(res.sh[1])} to ${show(res.sh[2])} SD) in the underlying load. Fitted directly to both groups’ categories (ordered-probit model with a common SD, maximum likelihood), the shift of ${gb} over ${ga} was ${sg(res.ml.shift)} log10 (95% profile-likelihood CI ${Number.isFinite(res.ml.lo) ? sg(res.ml.lo) : 'unbounded'} to ${Number.isFinite(res.ml.hi) ? sg(res.ml.hi) : 'unbounded'}), or ${sg(res.ml.shiftSD)} SD; likelihood-ratio p = ${fp(res.ml.p)}. Calculations used FomiteLab ${VERSION}.` : '';
  return (<div className="panel ordinal" id="ordinal-card"><StepH i="ordered-compare">Compare two groups on ordered categories</StepH>
    <p className="hint">If you recorded count categories, compare them as ordered categories rather than as contaminated versus not. Enter the number of samples in each category, lowest first.</p>
    <div className="fields"><label>Name of group A<input type="text" value={ga} onChange={e => setGa(e.target.value)} /></label><label>Counts, group A<input type="text" value={ca} onChange={e => setCa(e.target.value)} placeholder="e.g. 2, 6, 3, 23" /></label>
      <label>Name of group B<input type="text" value={gb} onChange={e => setGb(e.target.value)} /></label><label>Counts, group B<input type="text" value={cb} onChange={e => setCb(e.target.value)} placeholder="e.g. 0, 5, 2, 57" /></label>
      <label>Category lower bounds, log10<input type="text" value={bounds} onChange={e => setBounds(e.target.value)} /></label></div>
    {res && res.err && <ErrNote>{res.err}</ErrNote>}
    {res && !res.err && <><p>Cliff’s delta <strong>{sg(res.cl.d)}</strong> (95% CI {sg(res.cl.lo)} to {sg(res.cl.hi)}), Mann–Whitney p = {fp(res.p)}; latent shift {show(res.sh[0])} SD = {Number.isFinite(res.sh[0]) ? sg(res.sh[0] * res.fit.sigma) : '—'} log10. Model fit to both groups: {sg(res.ml.shift)} log10 ({Number.isFinite(res.ml.lo) ? sg(res.ml.lo) : '−∞'} to {Number.isFinite(res.ml.hi) ? sg(res.ml.hi) : '∞'}), likelihood-ratio p = {fp(res.ml.p)}.</p>
      <textarea readOnly rows={6} value={text} onFocus={e => e.target.select()} aria-label="Ordinal comparison text" /></>}
  </div>);
}
function Interpret() {
  const [txt, setTxt] = useState(EXAMPLE), [res, setRes] = useState([]), [busy, setBusy] = useState(false), [marginPP, setMarginPP] = useState(10);
  const parsed = useMemo(() => parseRows(txt), [txt]);
  const run = async () => { setBusy(true); await tick(); const m = Math.min(50, Math.max(0.5, Number(marginPP) || 10)) / 100, out = []; for (const r of parsed.rows) { out.push(E.analyseRow(r, 1000, m)); await tick(); } setRes(out); setBusy(false); };
  const mText = res.length ? (res[0].margin * 100).toFixed(res[0].margin * 100 % 1 ? 1 : 0) : String(marginPP);
  const shown = r => r.label === 'Within margin' ? `No difference beyond ±${mText} pp` : r.label;
  useEffect(() => { run(); }, []);
  const det = r => (r.down === null ? '↓ not detectable' : '↓ ≥ ' + (r.down * 100).toFixed(0) + ' pp') + ' · ' + (r.up === null ? '↑ not detectable' : '↑ ≥ ' + (r.up * 100).toFixed(0) + ' pp');
  const detText = r => { const d = r.down === null ? null : (r.down * 100).toFixed(0), u = r.up === null ? null : (r.up * 100).toFixed(0);
    if (d && u) return `only a contamination rate in group A lower than group B by at least ${d} points, or higher by at least ${u} points`;
    if (d) return `only a contamination rate in group A lower than group B by at least ${d} points (a higher rate could not be detected)`;
    if (u) return `only a contamination rate in group A higher than group B by at least ${u} points (a lower rate could not be detected)`;
    return 'no difference of any size'; };
  const anyCeil = res.some(r => r.nearCeiling);
  const text = useMemo(() => {
    if (!res.length) return ''; const inc = res.filter(r => r.label === 'Inconclusive').length, sig = res.filter(r => r.p < 0.05).length, win = res.filter(r => r.label === 'Within margin').length;
    const head = `Differences were judged against a margin of practical importance of ±${mText} percentage points. Of ${res.length} comparisons, ${sig} showed a significant difference (Fisher’s exact test, two-sided p < 0.05); in ${win} the 95% confidence interval for the risk difference lay entirely within the margin, so that differences larger than ${mText} points were excluded; and ${inc} were inconclusive, because the interval included differences larger than the margin. A non-significant result that is inconclusive should not be read as evidence of no association. The smallest differences that each comparison could detect are properties of the design, given the group sizes and the reference group’s observed contamination rate.`;
    const ceil = anyCeil ? ' Where both groups were more than 95% contaminated, the interval and the test are conservative, and a yes/no outcome carries little information; comparisons of count categories, if recorded, are more informative.' : '';
    const lines = res.filter(r => r.p >= 0.05).map(r => `${r.factor} (${r.ga} vs ${r.gb}): risk difference ${pp(r.nc.rd)} percentage points (95% CI ${pp(r.nc.lo)} to ${pp(r.nc.hi)}; p = ${fp(r.p)}); ${r.label === 'Within margin' ? 'differences larger than ' + mText + ' points are excluded' : 'inconclusive at a margin of ±' + mText + ' points'}. With ${r.na} and ${r.nb} samples and a reference rate of ${(100 * r.xb / r.nb).toFixed(1)}%, the design could detect, with 80% power, ${detText(r)}.`);
    return head + ceil + '\n\n' + lines.join('\n');
  }, [res]);
  const nS = res.filter(r => r.p < 0.05).length, nI = res.filter(r => r.label === 'Inconclusive').length, nW = res.filter(r => r.label === 'Within margin').length;
  const summary = res.length ? `${nS === 0 ? 'None' : nS} of the ${res.length} comparisons ${nS === 1 ? 'was' : 'were'} significant. At a margin of ±${mText} pp, ${nW} ${nW === 1 ? 'excludes' : 'exclude'} a larger difference and ${nI} ${nI === 1 ? 'is' : 'are'} inconclusive.` : '';
  return (
    <div>
      <div className="panel with-ill" id="int-step1"><div>
        <StepH i="paste-counts" k="1">Paste your comparison counts</StepH>
        <p className="hint">One line per factor: contaminated samples and total samples in each of two groups, group B being the reference. Commas, tabs or semicolons all work.</p>
        <textarea value={txt} onChange={e => setTxt(e.target.value)} rows={11} spellCheck="false" aria-label="Counts" />
        <div className="fields" style={{ maxWidth: 520 }}><label><span>Margin of practical importance (percentage points)</span><input type="number" min="0.5" max="50" step="0.5" value={marginPP} onChange={e => setMarginPP(e.target.value)} /></label></div>
        <p className="hint">The largest difference in contamination rate that would not matter for your question; justify it from the purpose of the study. A comparison whose 95% interval lies entirely within ±margin excludes larger differences.</p>
        <div className="row"><button className="primary" onClick={run} disabled={busy || !parsed.rows.length}>{busy ? 'Calculating…' : 'Interpret'}</button><button onClick={() => setTxt(EXAMPLE)}>Reload the example (Le et al., 2026)</button></div>
        {parsed.errs.length > 0 && <ErrNote>{parsed.errs.slice(0, 3).join(' ')}</ErrNote>}
      </div><Ill n="ill-paste" w={210} c="side-ill" /></div>
      {res.length > 0 && (<div className="result">
        <p className="summary-line">{summary}</p>
        <div id="int-table">
          {anyCeil && <p className="note"><Ico n="near-ceiling" s={30} c="note-ico" />† Both groups above 95% contaminated. Near this ceiling the Newcombe interval covered a zero difference up to 100% of the time and Fisher’s test rejected a true null in under 2% of simulated runs, so these intervals are wider and the tests weaker than nominal.</p>}
          <div className="scroll"><table>
            <thead><tr><th>Factor</th><th>A: contaminated</th><th>B: contaminated</th><th>Risk difference, pp<br /><span className="sm">(95% CI, Newcombe)</span></th><th>Fisher p</th><th>Detectable at 80% power<br /><span className="sm">(design, given B’s rate)</span></th><th>Reading at ±{mText} pp</th></tr></thead>
            <tbody>{res.map((r, i) => (<tr key={i}><td><strong>{r.factor}</strong>{r.nearCeiling ? ' †' : ''}<br /><span className="sm">{r.ga} vs {r.gb}</span></td>
              <td className="num">{r.xa}/{r.na}<br /><span className="sm">{(100 * r.xa / r.na).toFixed(1)}%</span></td><td className="num">{r.xb}/{r.nb}<br /><span className="sm">{(100 * r.xb / r.nb).toFixed(1)}%</span></td>
              <td className="num">{pp(r.nc.rd)}<br /><span className="sm">{pp(r.nc.lo)} to {pp(r.nc.hi)}</span></td><td className="num">{fp(r.p)}</td><td className="sm">{det(r)}</td>
              <td><span className={'tag ' + (r.label === 'Inconclusive' ? 'inc' : '')}>{shown(r)}</span></td></tr>))}</tbody></table></div>
        </div>
        {ART['reading-detected'] && <div className="read-key" aria-hidden="true">
          {[['Difference detected', 'Fisher’s test significant (p < 0.05)'], ['Within margin', 'not significant; the 95% interval lies entirely inside ±' + mText + ' pp'], ['Inconclusive', 'not significant; the interval reaches beyond the margin']].map(([k, t]) =>
            <div key={k}><Ico n={READ_ICO[k]} s={40} /><span><strong>{k === 'Within margin' ? 'No difference beyond ±' + mText + ' pp' : k}</strong>{t}</span></div>)}</div>}
        <div id="int-forest">
          <Forest rows={res} />
          <H3 i="write-protocol">Copy into your results or discussion</H3>
          <div className="copy"><textarea readOnly rows={12} value={text} onFocus={e => e.target.select()} aria-label="Interpretation text" /></div>
        </div>
        <p className="hint">“Detectable” is the smallest risk difference the design could detect with 80% power, given its group sizes and assuming the reference group’s observed contamination rate (Fisher’s exact test, simulation); it describes the design, not the result, and does not use the observed difference. When most samples are contaminated, only large decreases can be detected and increases may be impossible to detect. To plan a better outcome, use “Plan a study”.</p>
      </div>)}
      <OrdinalCompare />
    </div>
  );
}

/* ---------- Exhibits: every tool-generated number and figure of the paper ---------- */
function Exhibits() {
  const [msg, setMsg] = useState('Starting…'), [D, setD] = useState(null);
  useEffect(() => { (async () => {
    const d = await E.computeExhibits(tick, setMsg); setD(d);
    window.__EXHIBITS__ = JSON.parse(JSON.stringify(d)); window.__DONE__ = true; })(); }, []);
  const n = v => v === null ? '> 800' : v;
  return (
    <div>
      <div className="exh-head"><Ill n="ill-paper" w={170} c="exh-ill" /><div><h2 className="exh-title">Reproduce the paper</h2>
      <p className="hint"><a href="#plan">← Back to the tool</a>. This page recomputes, with the tool’s own code and fixed seeds, every number and figure of the accompanying paper that comes from the tool (about 30 seconds). The offline analyses (calibration sensitivity, alternative latent distributions, coverage) are in the analysis folder of the repository. {msg !== 'Done' && <strong>{msg}</strong>}</p></div></div>
      {D && (<div className="exh">
        <section id="tab1"><h4>Table 1. Power and required sample size by outcome</h4><div className="scroll"><table className="t"><thead><tr><th>Outcome</th><th>Power at {D.EX.n} per group, {D.EX.d0} SD (95% CI)</th>{D.EX.sdShifts.map(d => <th key={d}>n for 80%, {d} SD</th>)}{D.EX.logShifts.map(d => <th key={d}>n for 80%, {d} log10</th>)}<th>Power at {D.EX.n}, 1 log10</th></tr></thead>
          <tbody>{L.OUTCOMES.map((k, i) => (<tr key={k}><td>{OUT_PAPER[i]}</td><td>{pc1(D.now[k])} ({pc1(D.nowCI[k][0])}–{pc1(D.nowCI[k][1])})</td>{D.EX.sdShifts.map(d => <td key={d}>{n(D.need[d][k])}</td>)}{D.EX.logShifts.map(d => <td key={d}>{n(D.needLog[d][k])}</td>)}<td>{pc1(D.nowLog[1][k])}</td></tr>))}</tbody></table></div>
          <p className="hint">Calibration: mean {D.model.mu.toFixed(2)}, SD {D.model.sigma.toFixed(2)} log10 (posterior median SD {D.model.calSigma[1].toFixed(2)}, 95% interval {D.model.calSigma[0].toFixed(2)}–{D.model.calSigma[2].toFixed(2)}); 1 SD = {D.model.sigma.toFixed(2)} log10.</p></section>
        <section id="tab2"><h4>Table 3. Precision of the density input, 98 samples</h4><div className="scroll"><table className="t"><thead><tr><th>Scheme</th><th>SE mean</th><th>95% fold range of geometric mean</th><th>SE SD</th><th>SE 95th percentile</th><th>SE log10 arithmetic mean</th></tr></thead>
          <tbody>{[['Four categories', 'four'], ['Seven categories', 'seven'], ['Uncensored', 'uncensored']].map(([nm, k]) => { const p = D.precision[k]; return <tr key={k}><td>{nm}</td><td>{p.seMu.toFixed(2)}</td><td>{fold(p.foldGM)}</td><td>{p.seSigma.toFixed(2)}</td><td>{p.seP95.toFixed(2)}</td><td>{p.seAM.toFixed(2)}</td></tr>; })}</tbody></table></div>
          <p className="hint">Implied log10 arithmetic mean {D.model.log10AM.toFixed(2)}; share above 10⁷ colonies {pc1(D.model.above7)}.</p></section>
        <section id="tab3"><h4>Comparisons of the example survey (reading at ±{(D.EX.margin * 100).toFixed(0)} pp)</h4><div className="scroll"><table className="t"><thead><tr><th>Factor (A vs B)</th><th>Contaminated A</th><th>Contaminated B</th><th>RD published (95% CI), pp</th><th>RD tool (95% CI), pp</th><th>p published</th><th>p tool</th><th>Detectable, lower / higher, pp</th><th>Reading</th></tr></thead>
          <tbody>{D.rows.map((r, i) => (<tr key={i}><td>{r.factor}{r.nearCeiling ? ' †' : ''}<br /><span className="sm">{r.ga} vs {r.gb}</span></td><td>{r.xa}/{r.na}</td><td>{r.xb}/{r.nb}</td><td>{pp(r.pub.rd / 100)} ({pp(r.pub.lo / 100)} to {pp(r.pub.hi / 100)})</td><td>{pp(r.nc.rd)} ({pp(r.nc.lo)} to {pp(r.nc.hi)})</td><td>{r.pub.p.toFixed(3)}</td><td>{r.p.toFixed(3)}</td><td>{r.down === null ? 'n.d.' : (r.down * 100).toFixed(0)} / {r.up === null ? 'n.d.' : (r.up * 100).toFixed(0)}</td><td>{r.label === 'Within margin' ? 'No difference beyond ±' + (D.EX.margin * 100).toFixed(0) + ' pp' : r.label}</td></tr>))}</tbody></table></div></section>
        <section id="tab4"><h4>Published ordinal trends as latent shifts</h4><div className="scroll"><table className="t"><thead><tr><th>Comparison</th><th>Cliff’s delta (95% CI)</th><th>Shift, ties accounted for (SD)</th><th>Shift, ties ignored (SD)</th><th>Shift from shares above 300 (SD)</th></tr></thead>
          <tbody>{D.cliff.map(c => <tr key={c.name}><td>{c.name}</td><td>{c.d[0].toFixed(3)} ({c.d[1].toFixed(3)} to {c.d[2].toFixed(3)})</td><td>{sg(c.shiftTies[0])} ({sg(c.shiftTies[1])} to {sg(c.shiftTies[2])})</td><td>{sg(c.shiftNoTies[0])} ({sg(c.shiftNoTies[1])} to {sg(c.shiftNoTies[2])})</td><td>{sg(c.shiftFromTop)}</td></tr>)}</tbody></table></div>
          <p className="hint">Internal consistency check: all four observed counts inside the 95% predictive intervals: {D.oos.rows.every(r => r.ok) ? 'yes' : 'no'}; log-score difference against a constant model {(D.oos.lsL - D.oos.lsN).toFixed(2)} (descriptive, exploratory).</p></section>
        <section id="fit4"><h4>Observed and fitted category frequencies (98 bottles)</h4><div className="scroll"><table className="t"><thead><tr><th>Category</th><th>Observed</th><th>Two-proportion fit</th><th>Maximum-likelihood fit</th></tr></thead>
          <tbody>{['No growth', '1–100', '101–300', '> 300'].map((c, i) => <tr key={c}><td>{c}</td><td>{D.model.fit4.observed[i]}</td><td>{D.model.fit4.expectedTwo[i].toFixed(2)}</td><td>{D.model.fit4.expected[i].toFixed(2)}</td></tr>)}</tbody></table></div>
          <p className="hint">ML fit: mean {D.model.fit4.mu.toFixed(2)}, SD {D.model.fit4.sigma.toFixed(2)}; Pearson χ² = {D.model.fit4.chi2.toFixed(3)}, df = {D.model.fit4.df}, p = {D.model.fit4.p.toFixed(2)}. Joint posterior of the SD, two proportions: {D.model.calSigma.map(v => v.toFixed(2)).join(' / ')} (2.5th / 50th / 97.5th percentile); four categories: {D.model.fit4.calSigma.map(v => v.toFixed(2)).join(' / ')}.</p></section>
        <section id="alloc"><h4>Power at the observed group sizes</h4><div className="scroll"><table className="t"><thead><tr><th>Comparison</th><th>Groups</th><th>Shift (SD)</th>{OUT_PAPER.map(o => <th key={o}>{o}</th>)}</tr></thead>
          <tbody>{D.alloc.flatMap(a => [['0.50', a.atHalf], [a.shift.toFixed(2) + ' (published delta)', a.atPublished]].map(([lab, p]) => <tr key={a.name + lab}><td>{a.name}</td><td>{a.n1} vs {a.n2}</td><td>{lab}</td>{L.OUTCOMES.map(k => <td key={k}>{pc1(p[k])}</td>)}</tr>))}</tbody></table></div></section>
        <section id="fig1" className="figbox"><LatentFigure mu={D.model.mu} sigma={D.model.sigma} cuts={D.model.cuts} cutsExt={D.model.cutsExt} mark={7} obs={D.model.fit4.observed.map(v => v / D.EX.N)} /></section>
        <section id="fig2" className="figbox"><LinePlot series={L.OUTCOMES.map((k, i) => ({ name: OUT_PAPER[i], pts: L.GRID.map(g => ({ x: g, y: D.grid[g][k] * 100 })) }))} xs={[10, 20, 40, 80, 150, 300, 800]} logX xLabel="Samples per group (log scale)" yLabel="Power (%)" refY={80} vline={D.EX.n} vlabel="study n" /></section>
        <section id="fig3" className="figbox"><div><Forest rows={D.rows} letter="A" /></div><div style={{ marginTop: 18 }}><OosChart rows={D.oos.rows} letter="B" /></div></section>
      </div>)}
    </div>
  );
}

/* ---------- Footer: how it works and how it was checked ---------- */
function Checks() {
  const t5 = useMemo(() => E.VLU.map(r => { const nc = S.newcombe(r[2], r[3], r[5], r[6]), pf = S.fisher(r[2], r[3] - r[2], r[5], r[6] - r[5]);
    return { f: r[0], nc, pf, rd: r[7], p: r[10], ok: Math.abs(nc.rd * 100 - r[7]) < 0.06 && Math.abs(nc.lo * 100 - r[8]) < 0.06 && Math.abs(nc.hi * 100 - r[9]) < 0.06 && Math.abs(pf - r[10]) < 0.0015 }; }), []);
  return (
    <details className="foot"><Sum i="method-checked">How it works and how it was checked</Sum>
      <h4>Model</h4>
      <p>Each sample’s true contamination load X (log10 colonies per sample) is assumed to be normally distributed. The counting scheme turns X into categories. Two percentages (no growth, top category) fix the mean and SD; counts in every category give a maximum-likelihood fit with a goodness-of-fit test. Groups differ by a shift in the mean. Power comes from simulating many studies and testing them with Fisher’s exact test (the two yes/no outcomes), the Mann–Whitney U test (ordered categories) or Welch’s t test (uncensored log count). Fixed random seeds make results reproducible.</p>
      <h4 className="h-ico"><Ico n="checks-passed" s={24} />Checks</h4>
      <p>Fisher’s exact test, the Mann–Whitney test and Welch’s test agree with SciPy; the latent-model conversions and precision formulas agree with an independent Python implementation; simulated power agrees with exact power for the uncensored outcome. From the published counts of the example study (Le et al., 2026), the tool reproduces {t5.filter(r => r.ok).length}/{t5.length} rows of its association table. Using only the share of samples above 300 colonies in each group, the model predicted the number with any growth within its 95% interval in all four groups checked, but this is an internal consistency check rather than an independent test, and a constant model predicts these near-100% proportions almost as well (exploratory log-score difference about 1.2). Newcombe intervals and Fisher’s test were conservative near 100% contamination.</p>
      <h4 className="h-ico"><Ico n="warning" s={24} />Limits</h4>
      <p>The tail beyond the top category is not observed. Under a normal load the example calibration implies implausibly high loads in some samples; in the accompanying analysis, truncated, skewed and zero-inflated alternatives changed absolute power, and seven categories always beat four (by more than under the normal model), but the uncensored count was not always the most powerful. The arithmetic-mean density depends on the unobserved tail shape even with extended counts. Two-group comparisons only; no clustering or covariate adjustment. A planning and reporting aid, not a risk-assessment model and not a substitute for statistical advice.</p>
      <p className="h-ico"><Ico n="reproduce-paper" s={24} /><a href="#exhibits">Reproduce the tool-generated numbers and figures of the accompanying paper</a></p>
      <details><summary>Show the reproduced table</summary><div className="scroll"><table><thead><tr><th>Factor</th><th>Published RD</th><th>Tool RD</th><th>Published p</th><th>Tool p</th><th></th></tr></thead>
        <tbody>{t5.map((r, i) => (<tr key={i}><td>{r.f}</td><td className="num">{pp(r.rd / 100)}</td><td className="num">{pp(r.nc.rd)}</td><td className="num">{r.p.toFixed(3)}</td><td className="num">{r.pf.toFixed(3)}</td><td>{r.ok ? '✓' : '✗'}</td></tr>))}</tbody></table></div></details>
    </details>
  );
}

/* ---------- App ---------- */
function App() {
  const read = () => { const h = (location.hash || '').replace('#', ''); return h === 'results' || h === 'exhibits' ? h : 'plan'; };
  const [mode, setMode] = useState(read());
  useEffect(() => { const f = () => setMode(read()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const go = m => { setMode(m); try { location.hash = m; } catch (e) { /* ignore */ } };
  return (
    <div className="app">
      <header className="top" id="app-header">
        <div className="brand"><Logo /><div><h1>FomiteLab<span className="ver">{VERSION}</span></h1>
          <p className="sub">Sample size and interpretation for contamination surveys in which almost every sample is positive.</p></div></div>
        <nav className="tabs" role="tablist" aria-label="What do you want to do?">
          <button role="tab" aria-selected={mode === 'plan'} className={mode === 'plan' ? 'on' : ''} onClick={() => go('plan')}><Ico n="plan-study" s={36} c="tab-ico" /><strong>Plan a study</strong><span>How many samples, which outcome</span></button>
          <button role="tab" aria-selected={mode === 'results'} className={mode === 'results' ? 'on' : ''} onClick={() => go('results')}><Ico n="interpret-results" s={36} c="tab-ico" /><strong>Interpret results</strong><span>What your comparisons can tell you</span></button>
        </nav>
      </header>
      <main>{mode === 'plan' ? <Plan /> : mode === 'results' ? <Interpret /> : <Exhibits />}</main>
      <Checks />
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
