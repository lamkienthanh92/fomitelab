// Example data, comparison analysis and the computation behind every tool-generated number of the paper.
// The same function runs in the browser (#exhibits page) and in Node (tools/exhibits.js); fixed seeds make the output identical.
(function (root) {
  const S = root.FS || require('./stats.js'); if (!root.FS) root.FS = S;
  const L = root.LVM || require('./lvm.js');
  // Published aggregate counts, Le et al. (2026): factor, group A, contaminated A, n A, group B (reference), contaminated B, n B,
  // published RD (pp), lower, upper, Fisher p
  const VLU = [
    ['Bottle material', 'Plastic', 14, 15, 'Stainless steel', 82, 83, -5.5, -28.6, 2.2, 0.284], ['Bottle condition', 'Scratched/worn', 64, 64, 'New', 32, 34, 5.9, -1.2, 19.1, 0.118],
    ['Bottle cap type', 'Sports', 21, 21, 'Simple', 75, 77, 2.6, -13.0, 9.0, 1.000], ['Washing frequency', 'Non-daily', 40, 40, 'Daily', 56, 58, 3.4, -5.7, 11.7, 0.512],
    ['Soap/detergent', 'No', 22, 22, 'Yes', 74, 76, 2.6, -12.4, 9.1, 1.000], ['Dedicated brush', 'No', 47, 48, 'Yes', 49, 50, -0.1, -9.1, 8.6, 1.000],
    ['Disassembly', 'No', 7, 7, 'Yes', 89, 91, 2.2, -33.3, 7.7, 1.000], ['Drying method', 'Other methods', 16, 16, 'Air dry', 80, 82, 2.4, -17.0, 8.5, 1.000],
    ['Primary beverage', 'Coffee/sugary', 18, 18, 'Water or tea', 78, 80, 2.5, -15.2, 8.7, 1.000], ['Water source', 'Tap water', 33, 34, 'RO/boiled/bottled', 38, 39, -0.4, -12.5, 10.5, 1.000]];
  // groups with the proportion above 300 colonies and the number with any growth: name, > 300, n, any growth
  const LG = [['Scratched/worn', 55, 64, 64], ['New', 25, 34, 32], ['Non-daily washing', 36, 40, 40], ['Daily washing', 44, 58, 56]];
  // published ordinal trends (Cliff's delta with 95% CI): A vs B, with the > 300 counts used for the model-based shift
  // category counts per group (no growth, 1-100, 101-300, > 300) from Figure 1B-C of Le et al. (2026); A = group of interest
  const GROUPS = [{ name: 'Bottle condition', a: 'Scratched/worn', b: 'New', ca: [0, 5, 4, 55], cb: [2, 6, 1, 25] }, { name: 'Washing frequency', a: 'Non-daily', b: 'Daily', ca: [0, 2, 2, 36], cb: [2, 9, 3, 44] }];
  const CLIFF = [{ name: 'Scratched/worn vs new', d: [0.141, -0.037, 0.319], top: [55, 64, 25, 34] }, { name: 'Non-daily vs daily washing', d: [0.150, 0.006, 0.294], top: [36, 40, 44, 58] }];
  const EX = { N: 98, none: 2, top: 80, counts4: [2, 11, 5, 80], n: 49, d0: 0.5, sdShifts: [0.3, 0.5, 0.8], logShifts: [0.5, 1.0], target: 0.8, margin: 0.10,
    alloc: [{ name: 'Bottle condition', n1: 64, n2: 34, cliff: 0 }, { name: 'Washing frequency', n1: 40, n2: 58, cliff: 1 }] };

  // one comparison of contaminated proportions: Newcombe RD, Fisher p, smallest detectable difference in each direction.
  // Reading (v0.6): significant at 0.05 -> 'Difference detected'; otherwise the 95% CI is compared with the margin of practical
  // importance (+/- margin): entirely inside -> 'Within margin'; otherwise 'Inconclusive'. The detectable differences are a
  // property of the design (group sizes, reference group's proportion) and do not enter the reading.
  function analyseRow(r, reps = 2000, margin = 0.10) {
    const nc = S.newcombe(r.xa, r.na, r.xb, r.nb), p = S.fisher(r.xa, r.na - r.xa, r.xb, r.nb - r.xb), pb = r.xb / r.nb;
    const up = S.mde(pb, r.na, r.nb, +1, 0.8, { reps, seed: 3 }), down = S.mde(pb, r.na, r.nb, -1, 0.8, { reps, seed: 3 });
    const width = nc.hi - nc.lo, mdeMin = Math.min(up === null ? 9 : up, down === null ? 9 : down);
    const withinMargin = nc.lo > -margin && nc.hi < margin;
    const label = p < 0.05 ? 'Difference detected' : withinMargin ? 'Within margin' : 'Inconclusive';
    const nearCeiling = r.xa / r.na > 0.95 && pb > 0.95;
    return { ...r, nc, p, up, down, label, withinMargin, margin, width, mdeMin, nearCeiling };
  }
  // internal consistency check (not an independent test): calibrate sigma from the overall margins and each group's mean from its share above 300 colonies,
  // then predict the number with any growth; descriptive log-score difference against a constant model (Beta(96.5, 2.5) for every group)
  function lvmCheck(D = 20000) {
    const r = S.rng(20261101), sig = new Float64Array(D), tt = L.T_TOP;
    for (let i = 0; i < D; i++) { const p = L.dirichlet([2.5, 16.5, 80.5], r); sig[i] = tt / (L.inv(1 - p[2]) - L.inv(p[0])); }
    const lbeta = (a, b) => L.lgamma(a) + L.lgamma(b) - L.lgamma(a + b), rows = []; let lsL = 0, lsN = 0;
    for (const [nm, xh, n, xo] of LG) { const pred = new Int32Array(D); let pm = 0;
      for (let i = 0; i < D; i++) { const ph = L.beta(xh + .5, n - xh + .5, r), mg = tt - sig[i] * L.inv(1 - ph), prev = L.cdf(mg / sig[i]); let c = 0; for (let j = 0; j < n; j++) if (r() < prev) c++; pred[i] = c;
        pm += Math.exp(L.lgamma(n + 1) - L.lgamma(xo + 1) - L.lgamma(n - xo + 1) + xo * Math.log(Math.max(prev, 1e-300)) + (n - xo) * Math.log(Math.max(1 - prev, 1e-300))); }
      const q = p => L.pct(pred, p), pl = pm / D, pn0 = Math.exp(L.lgamma(n + 1) - L.lgamma(xo + 1) - L.lgamma(n - xo + 1) + lbeta(xo + 96.5, n - xo + 2.5) - lbeta(96.5, 2.5));
      lsL += Math.log(pl); lsN += Math.log(pn0); rows.push({ nm, n, xo, lo: q(.025), md: q(.5), hi: q(.975), ok: q(.025) <= xo && xo <= q(.975) }); }
    return { rows, lsL, lsN, bf: Math.exp(lsL - lsN) };
  }
  async function computeExhibits(tick = () => Promise.resolve(), say = () => {}) {
    const cuts = L.CUTS4, cutsExt = L.union(cuts, L.EXTRA), tTop = L.T_TOP;
    const { mu, sigma } = L.calibrate2(EX.none / EX.N, EX.top / EX.N, 0, tTop), cfg = { mu, sigma, cutsOrd: cuts, cutsExt };
    const cal = L.calibrate(EX.none, EX.top, EX.N, 0, tTop, { draws: 20000, seed: 1 });
    const model = { mu, sigma, calMu: cal.mu, calSigma: cal.sigma, shares4: L.probs(mu, sigma, cuts), shares7: L.probs(mu, sigma, cutsExt),
      above7: 1 - L.cdf((7 - mu) / sigma), log10AM: L.log10ArithMean(mu, sigma), cuts, cutsExt };
    // all four categories of the survey (2, 11, 5, 80): maximum-likelihood fit, goodness of fit, joint posterior
    const f4 = L.fitCategories(EX.counts4, cuts), c4 = L.calibrateCounts(EX.counts4, cuts, { draws: 2000, seed: 2 });
    model.fit4 = { mu: f4.mu, sigma: f4.sigma, expected: f4.expected, chi2: f4.chi2, df: f4.df, p: f4.p, calMu: c4.mu, calSigma: c4.sigma,
      expectedTwo: L.probs(mu, sigma, cuts).map(v => v * EX.N), observed: EX.counts4 };
    say('Comparisons of the example survey…'); await tick();
    const rows = []; for (const r of VLU) { rows.push({ ...analyseRow({ factor: r[0], ga: r[1], xa: r[2], na: r[3], gb: r[4], xb: r[5], nb: r[6] }, 2000, EX.margin), pub: { rd: r[7], lo: r[8], hi: r[9], p: r[10] } }); await tick(); }
    say('Power at the design of the example survey…'); await tick();
    const R0 = 40000, now = L.power({ ...cfg, n1: EX.n, n2: EX.n, delta: EX.d0, reps: R0, seed: 11 }), nowCI = {};
    for (const k of L.OUTCOMES) nowCI[k] = S.wilson(Math.round(now[k] * R0), R0);
    const nowLog = {}; for (const d10 of EX.logShifts) { nowLog[d10] = L.power({ ...cfg, n1: EX.n, n2: EX.n, delta: d10 / sigma, reps: R0, seed: 12 }); await tick(); }
    const need = {}, needLog = {}; let grid = null;
    for (const d of EX.sdShifts) { say(`Sample sizes for a shift of ${d} SD…`); await tick(); const o = L.requiredN(cfg, d, EX.target, { reps: 3000, bisectReps: 3000 }); need[d] = o.need; if (d === EX.d0) grid = o.grid; }
    for (const d10 of EX.logShifts) { say(`Sample sizes for a shift of ${d10} log10…`); await tick(); needLog[d10] = L.requiredN(cfg, d10 / sigma, EX.target, { reps: 3000, bisectReps: 3000 }).need; }
    say('Published ordinal trends…'); await tick();
    const cliff = CLIFF.map(c => { const toTie = v => L.cliffToShift(v, mu, sigma, cuts), [xa, na, xb, nb] = c.top;
      const mA = tTop - sigma * L.inv(1 - xa / na), mB = tTop - sigma * L.inv(1 - xb / nb);
      return { name: c.name, d: c.d, shiftTies: c.d.map(toTie), shiftNoTies: c.d.map(L.cliffToShiftNoTies), shiftFromTop: (mA - mB) / sigma }; });
    const groups = GROUPS.map(gr => ({ ...gr, fit: L.fitShift(gr.ca, gr.cb, cuts), cliffCheck: S.cliffCounts(gr.cb, gr.ca).d, mwCheck: L.mwuCounts(gr.ca, gr.cb) }));
    say('Power at the observed group sizes…'); await tick();
    const alloc = EX.alloc.map((a, j) => ({ ...a, shift: cliff[a.cliff].shiftTies[0],
      atHalf: L.power({ ...cfg, n1: a.n1, n2: a.n2, delta: EX.d0, reps: R0, seed: 21 + j }),
      atPublished: L.power({ ...cfg, n1: a.n1, n2: a.n2, delta: cliff[a.cliff].shiftTies[0], reps: R0, seed: 31 + j }) }));
    say('Internal consistency check…'); await tick(); const oos = lvmCheck();
    const precision = { four: L.precision(mu, sigma, cuts, EX.N), seven: L.precision(mu, sigma, cutsExt, EX.N), uncensored: L.precision(mu, sigma, null, EX.N) };
    say('Done');
    return { version: '0.6.0', EX, model, rows, now, nowCI, nowLog, need, needLog, grid, cliff, groups, alloc, oos, precision };
  }
  const api = { VLU, LG, GROUPS, CLIFF, EX, analyseRow, lvmCheck, computeExhibits };
  if (typeof module !== 'undefined') module.exports = api; else root.EXH = api;
})(typeof window !== 'undefined' ? window : globalThis);
