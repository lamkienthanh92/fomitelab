// Run with: npm test.  Exits with a non-zero code if any check fails.
const fs = require('fs'), path = require('path');
const S = require('../src/stats.js'); globalThis.FS = S; const L = require('../src/lvm.js'); globalThis.LVM = L; const E = require('../src/exhibits.js');
let failed = 0; const ok = (name, cond, detail = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? '  ' + detail : '')); if (!cond) failed++; };
// 1. Published association table (Le et al., 2026): risk difference, Newcombe limits, Fisher p
for (const [f, , x1, n1, , x2, n2, rd, lo, hi, p] of E.VLU) { const nc = S.newcombe(x1, n1, x2, n2), fp = S.fisher(x1, n1 - x1, x2, n2 - x2);
  ok('published row: ' + f, Math.abs(nc.rd * 100 - rd) < 0.06 && Math.abs(nc.lo * 100 - lo) < 0.06 && Math.abs(nc.hi * 100 - hi) < 0.06 && Math.abs(fp - p) < 0.0015); }
// 2. Wilson intervals published for four proportions (percent, one decimal)
for (const [x, n, a, b] of [[96, 98, 92.9, 99.4], [80, 98, 72.8, 88.1], [44, 98, 35.4, 54.8], [64, 98, 55.5, 74.0]]) { const w = S.wilson(x, n).map(v => v * 100); ok(`Wilson ${x}/${n}`, Math.abs(w[0] - a) < 0.06 && Math.abs(w[1] - b) < 0.06, w.map(v => v.toFixed(1)).join(' to ')); }
// 3. Fisher exact test against SciPy on 300 random 2x2 tables
const fish = JSON.parse(fs.readFileSync(path.join(__dirname, 'fisher_ref.json'))); let mf = 0; for (const [a, b, c, d, p] of fish) mf = Math.max(mf, Math.abs(S.fisher(a, b, c, d) - p)); ok('Fisher vs SciPy (300 tables)', mf < 1e-9, 'max abs diff ' + mf.toExponential(2));
// 4. Welch and Mann-Whitney against SciPy on 60 random data sets; the count-based Mann-Whitney equals the rank-based one
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'ref_tests.json'))); let mw = 0, mm = 0;
for (const t of ref) { mw = Math.max(mw, Math.abs(L.welch(Float64Array.from(t.a), Float64Array.from(t.b)) - t.welch)); mm = Math.max(mm, Math.abs(L.mwu(t.a, t.b) - t.mwu)); }
ok('Welch vs SciPy (60 data sets)', mw < 1e-6, mw.toExponential(2)); ok('Mann-Whitney vs SciPy (60 data sets)', mm < 1e-6, mm.toExponential(2));
{ const r = S.rng(5); let md = 0; for (let t = 0; t < 300; t++) { const K = 3 + Math.floor(r() * 5), a = [], b = [], ca = new Array(K).fill(0), cb = new Array(K).fill(0), na = 3 + Math.floor(r() * 60), nb = 3 + Math.floor(r() * 60);
    for (let i = 0; i < na; i++) { const k = Math.floor(r() * r() * K); a.push(k); ca[k]++; } for (let i = 0; i < nb; i++) { const k = Math.floor(r() * K); b.push(k); cb[k]++; } md = Math.max(md, Math.abs(L.mwu(b, a) - L.mwuCounts(cb, ca))); }
  ok('Mann-Whitney from category counts = from ranks (300 data sets)', md < 1e-12, md.toExponential(2)); }
// 5. Calibration, conversions and precision at the example (independent Python values in analysis/results)
const { mu, sigma } = L.calibrate2(2 / 98, 80 / 98, 0, L.T_TOP);
ok('calibrated mean 4.43 and SD 2.17', Math.abs(mu - 4.4305) < 1e-3 && Math.abs(sigma - 2.1661) < 1e-3, `mu ${mu.toFixed(4)}, sigma ${sigma.toFixed(4)}`);
ok('Cliff 0.141 → 0.520 SD with ties, 0.251 without', Math.abs(L.cliffToShift(0.141, mu, sigma, L.CUTS4) - 0.5199) < 1e-3 && Math.abs(L.cliffToShiftNoTies(0.141) - 0.2512) < 1e-3);
ok('expected Cliff inverts the conversion', Math.abs(L.expectedCliff(mu, sigma, L.CUTS4, L.cliffToShift(0.15, mu, sigma, L.CUTS4)) - 0.15) < 1e-9);
const pr = JSON.parse(fs.readFileSync(path.join(__dirname, '../analysis/results/exposure_precision.json')));
for (const [k, cuts] of [['four', L.CUTS4], ['seven', L.union(L.CUTS4, L.EXTRA)], ['uncensored', null]]) { const p = L.precision(mu, sigma, cuts, 98);
  ok('precision vs Python: ' + k, Math.abs(p.seMu - pr[k].se_mu) < 1e-9 && Math.abs(p.seSigma - pr[k].se_sigma) < 1e-9 && Math.abs(p.seP95 - pr[k].se_p95) < 1e-9 && Math.abs(p.seAM - pr[k].se_log10_am) < 1e-9, `SE(mu) ${p.seMu.toFixed(3)}`); }
{ const cuts = L.CUTS4, exp = L.probs(4.0, 1.5, cuts).map(v => v * 100000), f = L.fitCategories(exp, cuts); ok('ML fit recovers mean and SD from expected counts', Math.abs(f.mu - 4) < 1e-4 && Math.abs(f.sigma - 1.5) < 1e-4 && f.chi2 < 1e-6, `${f.mu.toFixed(4)}, ${f.sigma.toFixed(4)}`); }
ok('chi-square survival function', Math.abs(L.gammaQ(0.5, 3.841459 / 2) - 0.05) < 1e-6 && Math.abs(L.gammaQ(2, 9.487729 / 2) - 0.05) < 1e-6);
{ const ca = [2, 6, 3, 23], cb = [0, 5, 2, 57], c = S.cliffCounts(ca, cb), A = [], B = []; ca.forEach((v, k) => { for (let i = 0; i < v; i++) A.push(k); }); cb.forEach((v, k) => { for (let i = 0; i < v; i++) B.push(k); });
  let s = 0; for (const b of B) for (const a of A) s += Math.sign(b - a); ok("Cliff's delta from counts = pairwise definition", Math.abs(c.d - s / (A.length * B.length)) < 1e-12 && c.lo < c.d && c.d < c.hi, c.d.toFixed(4)); }
// 6. Simulated power: uncensored outcome against exact noncentral-t power (0.6880, df 96); the five outcomes against the archived values
const pw = L.power({ mu, sigma, n1: 49, n2: 49, delta: 0.5, reps: 20000, seed: 99 }), se = Math.sqrt(0.688 * 0.312 / 20000);
ok('uncensored power vs exact Welch/t power', Math.abs(pw.continuous - 0.6880) < 3.5 * se, (pw.continuous * 100).toFixed(1) + '%');
const ex = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/exhibits.json')));
for (const k of L.OUTCOMES) { const a = pw[k], b = ex.now[k], s2 = Math.sqrt(a * (1 - a) / 20000 + b * (1 - b) / 40000) + 1e-9; ok(`power ${k} vs data/exhibits.json`, Math.abs(a - b) < 4 * s2, `${(a * 100).toFixed(1)}% vs ${(b * 100).toFixed(1)}%`); }

// 7. v0.6: joint (Dirichlet) calibration, fit to all four categories, margin-based reading, unequal groups
const cr = JSON.parse(fs.readFileSync(path.join(__dirname, '../analysis/results/calibration_r1.json')));
{ const c = L.calibrate(2, 80, 98, 0, L.T_TOP, { draws: 20000, seed: 5 });
  ok('Dirichlet calibration: 95% interval of SD vs Python (1.42–3.68)', Math.abs(c.sigma[0] - cr.dirichlet.sigma[0]) < 0.04 && Math.abs(c.sigma[2] - cr.dirichlet.sigma[2]) < 0.12, c.sigma.map(v => v.toFixed(2)).join(' / ')); }
{ const f = L.fitCategories([2, 11, 5, 80], L.CUTS4);
  ok('ML fit to the four observed categories vs Python (4.44, 2.18)', Math.abs(f.mu - cr.muML) < 1e-4 && Math.abs(f.sigma - cr.sML) < 1e-4 && Math.abs(f.chi2 - cr.gof.ML.chi2) < 1e-5, `${f.mu.toFixed(4)}, ${f.sigma.toFixed(4)}, chi2 ${f.chi2.toFixed(4)}`); }
{ const r10 = E.analyseRow({ factor: 'brush', ga: 'No', xa: 47, na: 48, gb: 'Yes', xb: 49, nb: 50 }, 300, 0.10), r8 = E.analyseRow({ factor: 'brush', ga: 'No', xa: 47, na: 48, gb: 'Yes', xb: 49, nb: 50 }, 300, 0.08);
  ok('margin reading: dedicated brush within ±10 pp, inconclusive at ±8 pp', r10.label === 'Within margin' && r8.label === 'Inconclusive'); }
{ const cfg = { mu, sigma, cutsOrd: L.CUTS4 }, a = L.power({ ...cfg, n1: 64, n2: 34, delta: 0.5, reps: 4000, seed: 9 }), b = L.power({ ...cfg, n1: 49, n2: 49, delta: 0.5, reps: 4000, seed: 9 });
  ok('unbalanced groups (64 vs 34) have less power than balanced ones (49 vs 49)', a.ordinal < b.ordinal + 0.01, `${(a.ordinal * 100).toFixed(1)}% vs ${(b.ordinal * 100).toFixed(1)}%`); }

// 8. v0.6: model-based shift from both groups' categories vs independent Python (analysis/results/group_fit.json)
const gf = JSON.parse(fs.readFileSync(path.join(__dirname, '../analysis/results/group_fit.json')));
for (const gr of E.GROUPS) { const f = L.fitShift(gr.ca, gr.cb, L.CUTS4), py = gf[gr.name];
  ok(`ML shift, ${gr.name}, vs Python`, Math.abs(f.shift - py.shift_log10) < 1e-3 && Math.abs(f.lo - py.shift_ci_log10[0]) < 5e-3 && Math.abs(f.hi - py.shift_ci_log10[1]) < 5e-3 && Math.abs(f.p - py.lrt_p) < 1e-3, `${f.shift.toFixed(3)} (${f.lo.toFixed(2)} to ${f.hi.toFixed(2)}), p ${f.p.toFixed(3)}`);
  ok(`category counts reproduce the published Cliff's delta and p, ${gr.name}`, Math.abs(S.cliffCounts(gr.cb, gr.ca).d - py.published.cliff) < 0.0006 && Math.abs(L.mwuCounts(gr.ca, gr.cb) - py.published.p) < 0.0006); }
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed'); process.exit(failed ? 1 : 0);
