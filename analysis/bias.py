"""Bias of the density input when the normal model is fitted to data from other distributions (v0.6).
Samples of 98 swabs are drawn from each latent distribution of the robustness analysis (each calibrated to 2/98 with
no growth and 80/98 above 300 colonies). Each sample is recorded under three schemes (four study categories; seven
extended categories; uncensored counts, with no growth left-censored below 1 colony) and an interval-censored normal
model is fitted by maximum likelihood. From the fit we estimate the median (geometric-mean) density, the 95th
percentile and log10 of the arithmetic-mean density, and compare them with their true values under the generating
distribution (structural zeros included). Writes $OUT/bias.json (default results/).  Usage: python bias.py (about 2 minutes)"""
import json, os, sys, time
import numpy as np
from scipy import optimize, stats
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from core import Model, CUTS4, CUTS7, calibrate_normal

OUT = os.environ.get('OUT', 'results'); N, R = 98, 1000
MODELS = [('Normal', dict(kind='normal')), ('Normal truncated at 10^7', dict(kind='truncated', upper=7.0)),
          ('Skew-normal, shape -4', dict(kind='skewnormal', shape=-4.0)), ('Zero-inflated, SD 1.5', dict(kind='zinormal', sigma=1.5)),
          ('Zero-inflated, SD 1.0', dict(kind='zinormal', sigma=1.0))]


def true_values(m):
    """Median, 95th percentile and log10 arithmetic mean of the generating distribution (structural zeros as no load)."""
    q = lambda p: optimize.brentq(lambda t: (1 - m.sf(t)) - p, -30, 30)
    return dict(median=q(0.5), p95=q(0.95), log10_am=m.log10_arith_mean())


def fit(x, scheme):
    if scheme == 'uncensored':
        obs = x[x >= 0]; n0 = int((x < 0).sum())
        def nll(v):
            m, s = v[0], np.exp(v[1])
            return -(stats.norm.logpdf(obs, m, s).sum() + n0 * stats.norm.logcdf(-m / s))
        start = [np.mean(obs), np.log(np.std(obs) + 0.1)]
    else:
        cuts = CUTS4 if scheme == 'four' else CUTS7
        k = np.bincount(np.digitize(x, cuts), minlength=len(cuts) + 1)
        c = np.r_[-np.inf, cuts, np.inf]
        def nll(v):
            p = np.diff(stats.norm.cdf((c - v[0]) / np.exp(v[1])))
            return -(k * np.log(np.maximum(p, 1e-300))).sum()
        p0, pt = max(k[0], 0.5) / (N + 1), max(k[-1], 0.5) / (N + 1)
        m0, s0 = calibrate_normal(p0, pt, cuts[0], cuts[-1]) if pt < 1 - p0 else (cuts[-1] + 2, 2.0)
        start = [m0, np.log(max(s0, 0.1))]
    r = optimize.minimize(nll, start, method='Nelder-Mead', options=dict(xatol=1e-7, fatol=1e-9, maxiter=4000))
    m, s = r.x[0], np.exp(r.x[1])
    return dict(median=m, p95=m + 1.6448536 * s, log10_am=m + np.log(10) * s * s / 2, sigma=s)


t0 = time.time(); rows = []
for i, (name, kw) in enumerate(MODELS):
    m = Model(**kw); tv = true_values(m); rng = np.random.default_rng(3000 + i)
    est = {sch: {k: [] for k in ('median', 'p95', 'log10_am', 'sigma')} for sch in ('four', 'seven', 'uncensored')}
    for r in range(R):
        x = m.sample(rng, (1, N), 0.0)[0]
        for sch in est:
            f = fit(x, sch)
            for k in f: est[sch][k].append(f[k])
    row = dict(model=name, true=tv, schemes={})
    for sch, d in est.items():
        row['schemes'][sch] = {}
        for k in ('median', 'p95', 'log10_am'):
            e = np.array(d[k]) - tv[k]
            row['schemes'][sch][k] = dict(mean_bias=float(e.mean()), median_bias=float(np.median(e)), rmse=float(np.sqrt((e ** 2).mean())),
                                          q025=float(np.percentile(e, 2.5)), q975=float(np.percentile(e, 97.5)))
        row['schemes'][sch]['sigma_median'] = float(np.median(d['sigma']))
    rows.append(row); print(name, round(time.time() - t0, 1), 's', flush=True)
json.dump(dict(n=N, reps=R, rows=rows, seconds=round(time.time() - t0, 1)), open(os.path.join(OUT, 'bias.json'), 'w'), indent=1)
