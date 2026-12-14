// Latent-variable measurement model: calibration, power simulation, conversion and precision (browser + Node)
(function (root) {
  const S = root.FS || require('./stats.js');
  const SQ2 = Math.SQRT2, SQPI = Math.sqrt(Math.PI), LN10 = Math.LN10;
  /* ---------- special functions ---------- */
  function erfcTail(ax) { let f = 0; for (let k = 60; k >= 1; k--) f = (k / 2) / (ax + f); return Math.exp(-ax * ax) / SQPI / (ax + f); }
  function erf(x) {
    const ax = Math.abs(x); if (ax > 6) return Math.sign(x);
    if (ax >= 3) return Math.sign(x) * (1 - erfcTail(ax));
    let term = ax, sum = ax; for (let n = 1; n < 200; n++) { term *= 2 * ax * ax / (2 * n + 1); sum += term; if (term < 1e-17 * sum) break; }
    return Math.sign(x) * 2 / SQPI * Math.exp(-ax * ax) * sum;
  }
  const erfc = x => (x >= 3 ? erfcTail(x) : 1 - erf(x));
  const cdf = z => (z === Infinity ? 1 : z === -Infinity ? 0 : z < -3 ? 0.5 * erfcTail(-z / SQ2) : 0.5 * (1 + erf(z / SQ2)));
  const pdf = z => (Number.isFinite(z) ? Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) : 0);
  function inv(p) { // Acklam + Halley refinement
    if (p <= 0) return -Infinity; if (p >= 1) return Infinity;
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00],
      b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01],
      c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00],
      d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    const pl = 0.02425; let x;
    if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else if (p <= 1 - pl) { const q = p - 0.5, r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    else { const q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    const e = cdf(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); return x - u / (1 + x * u / 2);
  }
  function lgamma(x) { const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x); x -= 1; let s = c[0]; const t = x + g + 0.5; for (let i = 1; i < g + 2; i++) s += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(s); }
  function betacf(x, a, b) { const MAXIT = 300, EPS = 3e-16, FP = 1e-300; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
    for (let m = 1; m <= MAXIT; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < EPS) break; } return h; }
  function betai(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(x, a, b) / a : 1 - bt * betacf(1 - x, b, a) / b; }
  // upper regularised incomplete gamma Q(a, x); chi-square survival function = gammaQ(df / 2, x / 2)
  function gammaQ(a, x) {
    if (x <= 0) return 1; const gl = lgamma(a);
    if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 500; n++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; } return 1 - sum * Math.exp(-x + a * Math.log(x) - gl); }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
    return Math.exp(-x + a * Math.log(x) - gl) * h;
  }
  /* ---------- tests ---------- */
  function welchStat(n1, m1, ss1, n2, m2, ss2) { const s1 = ss1 / (n1 - 1), s2 = ss2 / (n2 - 1), se2 = s1 / n1 + s2 / n2; if (!(se2 > 0)) return 1;
    const t = (m1 - m2) / Math.sqrt(se2), df = se2 * se2 / ((s1 / n1) ** 2 / (n1 - 1) + (s2 / n2) ** 2 / (n2 - 1)); return betai(df / (df + t * t), df / 2, 0.5); }
  // two-sided Welch t test from raw data
  function welch(a, b) { const n1 = a.length, n2 = b.length; let m1 = 0, m2 = 0; for (const v of a) m1 += v; for (const v of b) m2 += v; m1 /= n1; m2 /= n2;
    let s1 = 0, s2 = 0; for (const v of a) s1 += (v - m1) ** 2; for (const v of b) s2 += (v - m2) ** 2; return welchStat(n1, m1, s1, n2, m2, s2); }
  function mwuP(R1, na, nb, T) { const N = na + nb, U1 = R1 - na * (na + 1) / 2, U = Math.max(U1, na * nb - U1), m = na * nb / 2, sd = Math.sqrt(na * nb / 12 * ((N + 1) - T / (N * (N - 1))));
    if (!(sd > 0)) return 1; const z = (U - m - 0.5) / sd; return Math.min(1, erfc(z / SQ2)); }
  // Mann–Whitney U from raw data, asymptotic with tie and continuity correction (SciPy default)
  function mwu(a, b) { const na = a.length, nb = b.length, N = na + nb, v = new Float64Array(N), g = new Uint8Array(N);
    for (let i = 0; i < na; i++) { v[i] = a[i]; g[i] = 0; } for (let i = 0; i < nb; i++) { v[na + i] = b[i]; g[na + i] = 1; }
    const idx = Array.from({ length: N }, (_, i) => i).sort((x, y) => v[x] - v[y]); let R1 = 0, T = 0, i = 0;
    while (i < N) { let j = i; while (j + 1 < N && v[idx[j + 1]] === v[idx[i]]) j++; const r = (i + j) / 2 + 1, t = j - i + 1; T += t * t * t - t; for (let k = i; k <= j; k++) if (g[idx[k]] === 0) R1 += r; i = j + 1; }
    return mwuP(R1, na, nb, T); }
  // the same test from counts per ordered category (identical p value, O(K))
  function mwuCounts(ca, cb) { const K = ca.length; let na = 0, nb = 0; for (let k = 0; k < K; k++) { na += ca[k]; nb += cb[k]; }
    let below = 0, R1 = 0, T = 0; for (let k = 0; k < K; k++) { const t = ca[k] + cb[k]; if (t) { R1 += ca[k] * (below + (t + 1) / 2); T += t * t * t - t; below += t; } }
    return mwuP(R1, na, nb, T); }
  /* ---------- random numbers ---------- */
  function norm(r) { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
  function gam(a, r) { if (a < 1) return gam(a + 1, r) * Math.pow(r(), 1 / a); const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { x = norm(r); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r(); if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; } }
  const beta = (a, b, r) => { const x = gam(a, r), y = gam(b, r); return x / (x + y); };
  const pct = (arr, q) => { const s = Float64Array.from(arr).sort(); return s[Math.min(s.length - 1, Math.max(0, Math.floor(q * s.length)))]; };
  /* ---------- counting schemes ---------- */
  const T_TOP = Math.log10(300.5);
  const CUTS4 = [0, 2, T_TOP];                                                    // no growth | 1–100 | 101–300 | > 300 colonies
  const EXTRA = [Math.log10(3000.5), Math.log10(30000.5), Math.log10(300000.5)];  // adds > 3,000 | > 30,000 | > 300,000
  const union = (a, b) => Array.from(new Set([...a, ...b].map(v => +(+v).toFixed(9)))).sort((x, y) => x - y);
  const cat = (x, c) => { let k = 0; while (k < c.length && x >= c[k]) k++; return k; };
  function probs(mu, sigma, cuts) { const p = []; let prev = 0; for (const t of cuts) { const v = cdf((t - mu) / sigma); p.push(v - prev); prev = v; } p.push(1 - prev); return p; }
  /* ---------- calibration ---------- */
  // from two marginals: P(X < tLow) = pNone and P(X >= tTop) = pTop  (Eq. 1 of the paper)
  function calibrate2(pNone, pTop, tLow, tTop) { const zn = inv(pNone), zh = inv(1 - pTop), sigma = (tTop - tLow) / (zh - zn); return { mu: tLow - zn * sigma, sigma }; }
  const dirichlet = (alpha, r) => { const g = alpha.map(a => gam(a, r)), s = g.reduce((x, y) => x + y, 0); return g.map(v => v / s); };
  // joint posterior draws: Dirichlet(prior, prior, prior) on (no growth, intermediate categories combined, top category),
  // so that the two calibrating proportions share one denominator (v0.6; v0.5 drew them independently)
  function calibrate(xNone, xTop, N, tLow, tTop, { draws = 6000, seed = 1, prior = 0.5 } = {}) {
    const r = S.rng(seed), sig = new Float64Array(draws), mu = new Float64Array(draws), a = [xNone + prior, N - xNone - xTop + prior, xTop + prior];
    for (let i = 0; i < draws; i++) { const p = dirichlet(a, r), zn = inv(p[0]), zh = inv(1 - p[2]), s = (tTop - tLow) / (zh - zn); sig[i] = s; mu[i] = tLow - zn * s; }
    return { sigma: [pct(sig, .025), pct(sig, .5), pct(sig, .975)], mu: [pct(mu, .025), pct(mu, .5), pct(mu, .975)], sigDraws: sig, muDraws: mu };
  }
  // counts in every category: Dirichlet posterior of the category probabilities, each draw projected onto the normal model
  // by maximum likelihood (the normal distribution closest to that draw)
  function calibrateCounts(counts, cuts, { draws = 400, seed = 1, prior = 0.5 } = {}) {
    const r = S.rng(seed), N = counts.reduce((x, y) => x + y, 0), sig = [], mu = [];
    for (let i = 0; i < draws; i++) { const p = dirichlet(counts.map(c => c + prior), r), f = fitCategories(p.map(v => v * N), cuts);
      if (Number.isFinite(f.mu) && f.sigma > 0) { sig.push(f.sigma); mu.push(f.mu); } }
    return { sigma: [pct(sig, .025), pct(sig, .5), pct(sig, .975)], mu: [pct(mu, .025), pct(mu, .5), pct(mu, .975)], sigDraws: sig, muDraws: mu };
  }
  // maximum-likelihood fit of (mu, sigma) to the counts in every category, with a Pearson goodness-of-fit test (df = K - 3)
  function fitCategories(counts, cuts) {
    const K = counts.length; if (K !== cuts.length + 1) throw new Error('counts must have one more entry than the category bounds');
    const N = counts.reduce((s, x) => s + x, 0);
    const nll = (m, ls) => { const p = probs(m, Math.exp(ls), cuts); let s = 0; for (let k = 0; k < K; k++) if (counts[k]) s -= counts[k] * Math.log(Math.max(p[k], 1e-300)); return s; };
    const st = calibrate2(Math.max(counts[0], 0.5) / (N + 1), Math.max(counts[K - 1], 0.5) / (N + 1), cuts[0], cuts[cuts.length - 1]);
    const ls0 = Math.log(Math.max(st.sigma, 0.05));
    let sx = [[st.mu, ls0], [st.mu + 0.5, ls0], [st.mu, ls0 + 0.3]], f = sx.map(v => nll(v[0], v[1]));
    for (let it = 0; it < 4000; it++) { // Nelder–Mead on (mu, log sigma)
      const o = [0, 1, 2].sort((i, j) => f[i] - f[j]); sx = o.map(i => sx[i]); f = o.map(i => f[i]);
      if (Math.abs(f[2] - f[0]) < 1e-13 && Math.hypot(sx[2][0] - sx[0][0], sx[2][1] - sx[0][1]) < 1e-10) break;
      const cen = [(sx[0][0] + sx[1][0]) / 2, (sx[0][1] + sx[1][1]) / 2], at = a => [cen[0] + a * (sx[2][0] - cen[0]), cen[1] + a * (sx[2][1] - cen[1])];
      const xr = at(-1), fr = nll(...xr);
      if (fr < f[0]) { const xe = at(-2), fe = nll(...xe); if (fe < fr) { sx[2] = xe; f[2] = fe; } else { sx[2] = xr; f[2] = fr; } }
      else if (fr < f[1]) { sx[2] = xr; f[2] = fr; }
      else { const xc = at(fr < f[2] ? -0.5 : 0.5), fc = nll(...xc);
        if (fc < Math.min(fr, f[2])) { sx[2] = xc; f[2] = fc; } else for (let i = 1; i < 3; i++) { sx[i] = [(sx[i][0] + sx[0][0]) / 2, (sx[i][1] + sx[0][1]) / 2]; f[i] = nll(...sx[i]); } }
    }
    const mu = sx[0][0], sigma = Math.exp(sx[0][1]), expected = probs(mu, sigma, cuts).map(v => v * N), df = K - 3;
    let chi2 = 0; for (let k = 0; k < K; k++) if (expected[k] > 0) chi2 += (counts[k] - expected[k]) ** 2 / expected[k];
    return { mu, sigma, N, expected, chi2: df > 0 ? chi2 : null, df, p: df > 0 ? gammaQ(df / 2, chi2 / 2) : null, minExpected: Math.min(...expected) };
  }
  /* ---------- two groups on ordered categories: maximum-likelihood shift (ordered-probit model, common SD) ---------- */
  function nelderMead(f, x0, { step = 0.3, iters = 5000 } = {}) {
    const n = x0.length; let S = [x0.slice()]; for (let i = 0; i < n; i++) { const x = x0.slice(); x[i] += step; S.push(x); } let F = S.map(f);
    for (let it = 0; it < iters; it++) {
      const o = S.map((_, i) => i).sort((a, b) => F[a] - F[b]); S = o.map(i => S[i]); F = o.map(i => F[i]);
      let sz = 0; for (let i = 1; i <= n; i++) for (let j = 0; j < n; j++) sz = Math.max(sz, Math.abs(S[i][j] - S[0][j]));
      if (Math.abs(F[n] - F[0]) < 1e-12 && sz < 1e-9) break;
      const c = new Array(n).fill(0); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += S[i][j] / n;
      const at = a => c.map((v, j) => v + a * (S[n][j] - v)), xr = at(-1), fr = f(xr);
      if (fr < F[0]) { const xe = at(-2), fe = f(xe); if (fe < fr) { S[n] = xe; F[n] = fe; } else { S[n] = xr; F[n] = fr; } }
      else if (fr < F[n - 1]) { S[n] = xr; F[n] = fr; }
      else { const xc = at(fr < F[n] ? -0.5 : 0.5), fc = f(xc);
        if (fc < Math.min(fr, F[n])) { S[n] = xc; F[n] = fc; } else for (let i = 1; i <= n; i++) { S[i] = S[i].map((v, j) => (v + S[0][j]) / 2); F[i] = f(S[i]); } }
    }
    const o = S.map((_, i) => i).sort((a, b) => F[a] - F[b]); return { x: S[o[0]], f: F[o[0]] };
  }
  // shift of group A over group B (log10 and SD units) with a 95% profile-likelihood interval and the likelihood-ratio test of no shift
  function fitShift(ca, cb, cuts) {
    const ll = (m, s, c) => { const p = probs(m, s, cuts); let v = 0; for (let k = 0; k < c.length; k++) if (c[k]) v -= c[k] * Math.log(Math.max(p[k], 1e-300)); return v; };
    const pooled = fitCategories(ca.map((v, i) => v + cb[i]), cuts), f3 = v => ll(v[0], Math.exp(v[2]), ca) + ll(v[1], Math.exp(v[2]), cb);
    let best = nelderMead(f3, [pooled.mu, pooled.mu, Math.log(pooled.sigma)]); best = nelderMead(f3, best.x, { step: 0.05 });
    const nullF = nelderMead(v => f3([v[0], v[0], v[1]]), [pooled.mu, Math.log(pooled.sigma)]).f;
    const d0 = best.x[0] - best.x[1], crit = 3.841458820694124;
    const g = d => 2 * (nelderMead(v => f3([v[0] + d, v[0], v[1]]), [best.x[1], best.x[2]], { step: 0.1 }).f - best.f) - crit;
    const root = end => { if (g(end) < 0) return end < d0 ? -Infinity : Infinity; let a = d0, b = end; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (g(m) < 0) a = m; else b = m; } return (a + b) / 2; };
    const lo = root(d0 - 8), hi = root(d0 + 8), s = Math.exp(best.x[2]), lr = Math.max(0, 2 * (nullF - best.f));
    return { muA: best.x[0], muB: best.x[1], sigma: s, shift: d0, lo, hi, shiftSD: d0 / s, loSD: lo / s, hiSD: hi / s, lrt: lr, p: gammaQ(0.5, lr / 2) };
  }
  /* ---------- Cliff's delta on ordered categories ---------- */
  // expected Cliff's delta, P(B > A) - P(B < A), on the categories when B is shifted up by delta SD (means mu ± delta·sigma/2)
  function expectedCliff(mu, sigma, cuts, delta) { const pb = probs(mu + delta * sigma / 2, sigma, cuts), pa = probs(mu - delta * sigma / 2, sigma, cuts);
    let below = 0, d = 0; for (let k = 0; k < pb.length; k++) { const above = 1 - below - pa[k]; d += pb[k] * (below - above); below += pa[k]; } return d; }
  // latent shift (SD units) whose expected tied Cliff's delta equals d; ±Infinity if d is beyond what the categories can show
  function cliffToShift(d, mu, sigma, cuts) { const f = x => expectedCliff(mu, sigma, cuts, x) - d; let lo = -12, hi = 12;
    if (f(hi) < 0) return Infinity; if (f(lo) > 0) return -Infinity; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return (lo + hi) / 2; }
  // the conversion that ignores ties; correct only for continuous outcomes
  const cliffToShiftNoTies = d => SQ2 * inv((d + 1) / 2);
  /* ---------- simulated power ---------- */
  const OUTCOMES = ['binary', 'binaryTop', 'ordinal', 'extended', 'continuous'];
  // group A mean mu - delta·sigma/2, group B mean mu + delta·sigma/2; each simulated data set feeds all five tests
  function power({ mu, sigma, n1, n2, delta, cutsOrd = CUTS4, cutsExt, reps = 1000, seed = 1, alpha = 0.05 }) {
    cutsExt = cutsExt || union(cutsOrd, EXTRA);
    const r = S.rng(seed), h = { binary: 0, binaryTop: 0, ordinal: 0, extended: 0, continuous: 0 }, t0 = cutsOrd[0], tT = cutsOrd[cutsOrd.length - 1];
    const K4 = cutsOrd.length + 1, K7 = cutsExt.length + 1, cache = new Map();
    const fis = (xb, xa) => { const key = xb * 100003 + xa; let p = cache.get(key);
      if (p === undefined) { p = (xa === n1 && xb === n2) || (xa === 0 && xb === 0) ? 1 : S.fisher(xb, n2 - xb, xa, n1 - xa); cache.set(key, p); } return p; };
    const mA = mu - delta * sigma / 2, mB = mu + delta * sigma / 2;
    const a4 = new Int32Array(K4), b4 = new Int32Array(K4), a7 = new Int32Array(K7), b7 = new Int32Array(K7);
    for (let it = 0; it < reps; it++) {
      a4.fill(0); b4.fill(0); a7.fill(0); b7.fill(0);
      let sa = 0, qa = 0, sb = 0, qb = 0, ga = 0, gb = 0, ta = 0, tb = 0;
      for (let i = 0; i < n1; i++) { const x = mA + sigma * norm(r); sa += x; qa += x * x; if (x >= t0) ga++; if (x >= tT) ta++; a4[cat(x, cutsOrd)]++; a7[cat(x, cutsExt)]++; }
      for (let i = 0; i < n2; i++) { const x = mB + sigma * norm(r); sb += x; qb += x * x; if (x >= t0) gb++; if (x >= tT) tb++; b4[cat(x, cutsOrd)]++; b7[cat(x, cutsExt)]++; }
      if (fis(gb, ga) < alpha) h.binary++;
      if (fis(tb, ta) < alpha) h.binaryTop++;
      if (mwuCounts(b4, a4) < alpha) h.ordinal++;
      if (mwuCounts(b7, a7) < alpha) h.extended++;
      const ma = sa / n1, mb = sb / n2; if (welchStat(n2, mb, qb - n2 * mb * mb, n1, ma, qa - n1 * ma * ma) < alpha) h.continuous++;
    }
    for (const k in h) h[k] /= reps; return h;
  }
  // smallest per-group n reaching the target power for each outcome: grid search, then bisection with a common seed
  const GRID = [10, 15, 20, 30, 40, 60, 80, 100, 150, 200, 300, 500, 800];
  // ratio = size of group B / size of group A (1 = equal groups); n refers to group A
  function requiredN(cfg, delta, target, { grid = GRID, reps = 1000, bisectReps = 1000, seed = 41, steps = 7, gridPower = null, ratio = 1 } = {}) {
    const nb = g => Math.max(2, Math.round(g * ratio));
    const pw = gridPower || Object.fromEntries(grid.map(g => [g, power({ ...cfg, n1: g, n2: nb(g), delta, reps, seed })]));
    const need = {};
    for (const k of OUTCOMES) { need[k] = null;
      for (let i = 0; i < grid.length; i++) if (pw[grid[i]][k] >= target) {
        if (i === 0) { need[k] = grid[0]; break; }
        let a = grid[i - 1], b = grid[i];
        for (let it = 0; it < steps && b - a > 1; it++) { const m = Math.round((a + b) / 2), v = power({ ...cfg, n1: m, n2: nb(m), delta, reps: bisectReps, seed: seed + 100 })[k]; if (v >= target) b = m; else a = m; }
        need[k] = b; break; }
    }
    return { need, grid: pw };
  }
  /* ---------- precision of the density input (expected Fisher information, n samples) ---------- */
  function precision(mu, sigma, cuts, n) {
    let I;
    if (cuts === null) I = [[1 / (sigma * sigma), 0], [0, 2 / (sigma * sigma)]];
    else { const z = [-Infinity, ...cuts.map(t => (t - mu) / sigma), Infinity], zp = v => (Number.isFinite(v) ? v * pdf(v) : 0); I = [[0, 0], [0, 0]];
      for (let k = 0; k < z.length - 1; k++) { const p = cdf(z[k + 1]) - cdf(z[k]); if (!(p > 0)) continue;
        const gm = -(pdf(z[k + 1]) - pdf(z[k])) / sigma, gs = -(zp(z[k + 1]) - zp(z[k])) / sigma;
        I[0][0] += gm * gm / p; I[0][1] += gm * gs / p; I[1][1] += gs * gs / p; } I[1][0] = I[0][1]; }
    const det = I[0][0] * I[1][1] - I[0][1] * I[1][0], V = [[I[1][1] / det / n, -I[0][1] / det / n], [-I[1][0] / det / n, I[0][0] / det / n]];
    const lin = g => Math.sqrt(g[0] * g[0] * V[0][0] + 2 * g[0] * g[1] * V[0][1] + g[1] * g[1] * V[1][1]);
    const seMu = Math.sqrt(V[0][0]), seSigma = Math.sqrt(V[1][1]), seP95 = lin([1, 1.6448536269514722]), seAM = lin([1, LN10 * sigma]);
    return { seMu, seSigma, seP95, seAM, foldGM: Math.pow(10, 2 * 1.959963984540054 * seMu), foldAM: Math.pow(10, 2 * 1.959963984540054 * seAM) };
  }
  const log10ArithMean = (mu, sigma) => mu + LN10 * sigma * sigma / 2;
  const api = { erf, erfc, cdf, pdf, inv, lgamma, betai, gammaQ, welch, welchStat, mwu, mwuCounts, beta, pct, CUTS4, EXTRA, T_TOP, union, cat, probs, calibrate2, calibrate, calibrateCounts, dirichlet, fitCategories,
    fitShift, nelderMead, expectedCliff, cliffToShift, cliffToShiftNoTies, OUTCOMES, power, GRID, requiredN, precision, log10ArithMean };
  if (typeof module !== 'undefined') module.exports = api; else root.LVM = api;
})(typeof window !== 'undefined' ? window : globalThis);
