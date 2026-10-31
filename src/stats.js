// Shared statistics (browser + Node)
const Z = 1.959963984540054;
const LF = [0]; for (let i = 1; i <= 5000; i++) LF[i] = LF[i - 1] + Math.log(i);
const lC = (n, k) => (k < 0 || k > n) ? -Infinity : LF[n] - LF[k] - LF[n - k];

function wilson(x, n, z = Z) {
  if (n <= 0) return [NaN, NaN];
  const p = x / n, d = 1 + z * z / n;
  const c = (p + z * z / (2 * n)) / d;
  const h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
// Newcombe hybrid score interval (method 10) for RD = p1 - p2
function newcombe(x1, n1, x2, n2) {
  const p1 = x1 / n1, p2 = x2 / n2, [l1, u1] = wilson(x1, n1), [l2, u2] = wilson(x2, n2), d = p1 - p2;
  return { rd: d, lo: d - Math.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2), hi: d + Math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2) };
}
// two-sided Fisher exact test (as in R and SciPy: sum of table probabilities <= that of the observed table)
function fisher(a, b, c, d) {
  const r1 = a + b, c1 = a + c, N = a + b + c + d;
  const lo = Math.max(0, c1 - (N - r1)), hi = Math.min(r1, c1);
  const lp = x => lC(r1, x) + lC(N - r1, c1 - x) - lC(N, c1);
  const lobs = lp(a); let p = 0;
  for (let x = lo; x <= hi; x++) { const v = lp(x); if (v <= lobs + 1e-7) p += Math.exp(v); }
  return Math.min(1, p);
}
// seeded PRNG (mulberry32)
function rng(seed) { let s = seed >>> 0; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function norm(r) { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function gamma(a, r) {
  if (a < 1) return gamma(a + 1, r) * Math.pow(r(), 1 / a);
  const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) { let x, v; do { x = norm(r); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r();
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; }
}
const beta = (a, b, r) => { const x = gamma(a, r), y = gamma(b, r); return x / (x + y); };
// posterior of RD (beta-binomial), prior Beta(a0, a0)
function bayesRD(x1, n1, x2, n2, { a0 = 0.5, draws = 20000, seed = 12345, rope = 0.05 } = {}) {
  const r = rng(seed), d = new Float64Array(draws);
  for (let i = 0; i < draws; i++) d[i] = beta(x1 + a0, n1 - x1 + a0, r) - beta(x2 + a0, n2 - x2 + a0, r);
  d.sort();
  const q = p => d[Math.min(draws - 1, Math.max(0, Math.floor(p * draws)))];
  let gt0 = 0, inRope = 0; for (let i = 0; i < draws; i++) { if (d[i] > 0) gt0++; if (Math.abs(d[i]) < rope) inRope++; }
  return { med: q(0.5), lo: q(0.025), hi: q(0.975), pGt0: gt0 / draws, pRope: inRope / draws };
}
function binom(n, p, r) { let k = 0; for (let i = 0; i < n; i++) if (r() < p) k++; return k; }
// simulated power of Fisher's exact test: group 1 (n1, p1) vs group 2 (n2, p2)
function power(n1, p1, n2, p2, { reps = 1500, seed = 7, alpha = 0.05 } = {}) {
  const r = rng(seed); let h = 0;
  for (let i = 0; i < reps; i++) { const x1 = binom(n1, p1, r), x2 = binom(n2, p2, r);
    if (fisher(x1, n1 - x1, x2, n2 - x2) < alpha) h++; }
  return h / reps;
}
// smallest RD reaching the target power; dir = +1 (comparison group higher) or -1 (lower); null if impossible
function mde(p0, n1, n2, dir, target = 0.8, opts = {}) {
  const maxd = dir > 0 ? 1 - p0 : p0;
  if (maxd < 0.005) return null;
  const pw = d => power(n1, p0 + dir * d, n2, p0, opts);
  if (pw(maxd) < target) return null;
  let lo = 0, hi = maxd;
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (pw(m) >= target) hi = m; else lo = m; }
  return hi;
}

// Monte Carlo permutation test for a k x 2 table (contaminated / not).
// Returns two p values: tables ordered by probability (Fisher–Freeman–Halton) and by Pearson's chi-square.
function ffh(xs, ns, { reps = 20000, seed = 99 } = {}) {
  const k = xs.length, N = ns.reduce((a, b) => a + b, 0), X = xs.reduce((a, b) => a + b, 0);
  const lprob = (pos) => { let s = -lC(N, X); for (let i = 0; i < k; i++) s += lC(ns[i], pos[i]); return s; };
  const chi = (pos) => { let s = 0; for (let i = 0; i < k; i++) { const ep = ns[i] * X / N, en = ns[i] - ep;
    if (ep > 0) s += (pos[i] - ep) ** 2 / ep; if (en > 0) s += ((ns[i] - pos[i]) - en) ** 2 / en; } return s; };
  const o1 = lprob(xs), o2 = chi(xs), r = rng(seed);
  const lab = []; for (let i = 0; i < k; i++) for (let j = 0; j < ns[i]; j++) lab.push(i);
  const isPos = new Uint8Array(N); for (let i = 0; i < X; i++) isPos[i] = 1;
  let h1 = 0, h2 = 0;
  for (let t = 0; t < reps; t++) {
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const a = isPos[i]; isPos[i] = isPos[j]; isPos[j] = a; }
    const pos = new Array(k).fill(0); for (let i = 0; i < N; i++) if (isPos[i]) pos[lab[i]]++;
    if (lprob(pos) <= o1 + 1e-9) h1++;
    if (chi(pos) >= o2 - 1e-9) h2++;
  }
  return { pProb: (h1 + 1) / (reps + 1), pChi: (h2 + 1) / (reps + 1) };
}

// Cliff's delta for two groups on ordered categories: d = P(B > A) - P(B < A), with an asymptotic 95% CI
// from DeLong placement values (ties count one half) and the Mann–Whitney p value. ca, cb: counts per category.
function cliffCounts(ca, cb) {
  const K = ca.length, na = ca.reduce((s, x) => s + x, 0), nb = cb.reduce((s, x) => s + x, 0);
  if (!(na > 1 && nb > 1)) return null;
  const cumA = [0], cumB = [0]; for (let k = 0; k < K; k++) { cumA.push(cumA[k] + ca[k]); cumB.push(cumB[k] + cb[k]); }
  const vB = k => (cumA[k] + 0.5 * ca[k]) / na, vA = k => (nb - cumB[k + 1] + 0.5 * cb[k]) / nb; // placements
  let th = 0; for (let k = 0; k < K; k++) th += cb[k] * vB(k); th /= nb;
  let sB = 0, sA = 0; for (let k = 0; k < K; k++) { sB += cb[k] * (vB(k) - th) ** 2; sA += ca[k] * (vA(k) - th) ** 2; }
  const se = Math.sqrt(sB / (nb - 1) / nb + sA / (na - 1) / na), d = 2 * th - 1;
  return { d, lo: Math.max(-1, d - 2 * Z * se), hi: Math.min(1, d + 2 * Z * se), na, nb };
}

const api = { cliffCounts, ffh, Z, wilson, newcombe, fisher, bayesRD, power, mde, rng };
if (typeof module !== 'undefined') module.exports = api; else window.FS = api;
