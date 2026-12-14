"""Model-based test versus the Mann-Whitney test on count categories (v0.6).
For each simulated study, an interval-censored normal model with the known category bounds is fitted by maximum
likelihood with a common SD, once with a common mean (null) and once with a mean for each group (alternative), and
the likelihood-ratio statistic is referred to chi-square with 1 df. This is ordered-probit (interval-censored) regression
on a group indicator. Power and type I error are compared with the Mann-Whitney test on the same simulated data,
for four and seven categories, under the normal model and the skew-normal alternative (shape -4).
Writes $OUT/model_test.json (default results/).  Usage: python model_test.py (about 5 minutes; resumes if interrupted)"""
import json, os, sys, time
import numpy as np
from scipy import optimize, stats
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from core import Model, CUTS4, CUTS7, counts, mwu_counts

OUT = os.environ.get('OUT', 'results')


def lrt(ca, cb, cuts):
    """Likelihood-ratio test of equal means in an interval-censored normal model with known bounds and common SD."""
    c = np.r_[-np.inf, cuts, np.inf]
    def nll(v, two):
        s = np.exp(v[-1]); ma, mb = (v[0], v[1]) if two else (v[0], v[0])
        pa = np.diff(stats.norm.cdf((c - ma) / s)); pb = np.diff(stats.norm.cdf((c - mb) / s))
        return -(ca * np.log(np.maximum(pa, 1e-300))).sum() - (cb * np.log(np.maximum(pb, 1e-300))).sum()
    k = ca + cb; n = k.sum()
    top = max(k[-1], 0.5) / (n + 1); low = max(k[0], 0.5) / (n + 1)
    z0, z1 = stats.norm.ppf(low), stats.norm.ppf(1 - top)
    s0 = max((cuts[-1] - cuts[0]) / max(z1 - z0, 0.1), 0.2); m0 = cuts[0] - z0 * s0
    opt = dict(method='Nelder-Mead', options=dict(xatol=1e-6, fatol=1e-8, maxiter=3000))
    r0 = optimize.minimize(nll, [m0, np.log(s0)], args=(False,), **opt)
    r1 = optimize.minimize(nll, [r0.x[0], r0.x[0], r0.x[1]], args=(True,), **opt)
    stat = max(0.0, 2 * (r0.fun - r1.fun))
    return stats.chi2.sf(stat, 1), r1.x[0] - r1.x[1]


def run(model, shift, reps, n=49, seed=0):
    rng = np.random.default_rng(seed)
    a = model.sample(rng, (reps, n), shift / 2); b = model.sample(rng, (reps, n), -shift / 2)   # A higher by `shift`
    out = {}
    for name, cuts in (('four', CUTS4), ('seven', CUTS7)):
        ca, cb = counts(a, cuts), counts(b, cuts)
        mw = mwu_counts(ca, cb) < 0.05
        lr = np.array([lrt(ca[i], cb[i], cuts)[0] for i in range(reps)]) < 0.05
        out[name] = dict(mann_whitney=float(mw.mean()), model_lrt=float(lr.mean()))
    return out


t0 = time.time()
PART = os.path.join(OUT, 'model_test_partial.json')   # results are saved after each scenario, so an interrupted run resumes
res = json.load(open(PART)) if os.path.exists(PART) else []
done = {(r['model'], r['shift_log10']) for r in res}
SCEN = (('Normal (main analysis)', dict(kind='normal'), (0.0, 1.08)), ('Skew-normal, shape -4', dict(kind='skewnormal', shape=-4.0), (0.0, 1.0)))
for i, (label, kw, shifts) in enumerate(SCEN):
    m = Model(**kw)
    for j, sh in enumerate(shifts):
        if (label, sh) in done: continue
        r = run(m, sh, 2000, seed=900 + 10 * i + j); res.append(dict(model=label, shift_log10=sh, reps=2000, **r))
        json.dump(res, open(PART, 'w'), indent=1)
        print(label, sh, r, round(time.time() - t0, 1), 's', flush=True)
json.dump(dict(n=49, rows=res), open(os.path.join(OUT, 'model_test.json'), 'w'), indent=1)
