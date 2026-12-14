"""Group-level fit of the latent-variable model to the published category counts (v0.6).
Counts per category (no growth, 1-100, 101-300, > 300 colonies) for each group were read from the percentages in
Figure 1B-C of Le et al. (2026) and checked against the published totals (data/group_counts.json).
For each comparison, an interval-censored normal (ordered-probit) model with the known category bounds is fitted by
maximum likelihood with a mean for each group and a common SD; we report the shift (group A minus group B) with a 95%
profile-likelihood interval, the likelihood-ratio test of no shift, a test of equal SDs, and the fit of the model to
the eight observed cells (Pearson chi-square, 3 df, with a parametric-bootstrap p value). As a check on the reading
of the figure, Cliff's delta and the Mann-Whitney p value are recomputed from the counts and compared with the
published values. Writes $OUT/group_fit.json (default results/).  Usage: python group_fit.py (about 1 minute)"""
import json, os, sys
import numpy as np
from scipy import optimize, stats
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from core import CUTS4

OUT = os.environ.get('OUT', 'results')
G = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'group_counts.json')))
C = np.r_[-np.inf, CUTS4, np.inf]
OPT = dict(method='Nelder-Mead', options=dict(xatol=1e-9, fatol=1e-11, maxiter=20000))


def p(m, s): return np.maximum(np.diff(stats.norm.cdf((C - m) / s)), 1e-300)
def nll_common(v, a, b): return -(a * np.log(p(v[0], np.exp(v[2])))).sum() - (b * np.log(p(v[1], np.exp(v[2])))).sum()
def nll_sep(v, a, b): return -(a * np.log(p(v[0], np.exp(v[2])))).sum() - (b * np.log(p(v[1], np.exp(v[3])))).sum()


def fit(a, b):
    r = optimize.minimize(nll_common, [4.6, 4.2, np.log(2.0)], args=(a, b), **OPT)
    r = optimize.minimize(nll_common, r.x, args=(a, b), **OPT)
    return r


def profile_ci(a, b, best):
    d0, f0 = best.x[0] - best.x[1], best.fun
    def prof(d):
        g = lambda v: nll_common([v[0] + d, v[0], v[1]], a, b)
        r = optimize.minimize(g, [best.x[1], best.x[2]], **OPT)
        return 2 * (r.fun - f0) - stats.chi2.ppf(0.95, 1)
    return optimize.brentq(prof, d0 - 6, d0), optimize.brentq(prof, d0, d0 + 6)


def cliff_mw(a, b):
    xa = np.repeat(np.arange(4), a.astype(int)); xb = np.repeat(np.arange(4), b.astype(int))
    d = (np.sign(xa[:, None] - xb[None, :])).mean()
    pmw = stats.mannwhitneyu(xa, xb, alternative='two-sided', method='asymptotic', use_continuity=True).pvalue
    return float(d), float(pmw)


rng = np.random.default_rng(20261213); out = {}
for comp, g in G['comparisons'].items():
    a, b = np.array(g['A']['counts'], float), np.array(g['B']['counts'], float); na, nb = a.sum(), b.sum()
    best = fit(a, b); mA, mB, s = best.x[0], best.x[1], float(np.exp(best.x[2]))
    null = optimize.minimize(lambda v: nll_common([v[0], v[0], v[1]], a, b), [best.x[1], best.x[2]], **OPT)
    lr = 2 * (null.fun - best.fun)
    sep = optimize.minimize(nll_sep, [mA, mB, best.x[2], best.x[2]], args=(a, b), **OPT)
    lo, hi = profile_ci(a, b, best)
    ea, eb = p(mA, s) * na, p(mB, s) * nb
    chi = float(((a - ea) ** 2 / ea).sum() + ((b - eb) ** 2 / eb).sum())
    # parametric bootstrap of the Pearson statistic under the fitted common-SD model
    B, cnt = 2000, 0
    for _ in range(B):
        sa, sb = rng.multinomial(int(na), p(mA, s) / p(mA, s).sum()).astype(float), rng.multinomial(int(nb), p(mB, s) / p(mB, s).sum()).astype(float)
        rb = fit(sa, sb); s2 = np.exp(rb.x[2]); fa, fb = p(rb.x[0], s2) * na, p(rb.x[1], s2) * nb
        cnt += (((sa - fa) ** 2 / fa).sum() + ((sb - fb) ** 2 / fb).sum()) >= chi
    d, pmw = cliff_mw(a, b)
    out[comp] = dict(A=g['A'], B=g['B'], muA=mA, muB=mB, sigma=s, shift_log10=mA - mB, shift_ci_log10=[lo, hi],
                     shift_sd=(mA - mB) / s, shift_ci_sd=[lo / s, hi / s], lrt=float(lr), lrt_p=float(stats.chi2.sf(lr, 1)),
                     equal_sd_lrt=float(2 * (best.fun - sep.fun)), equal_sd_p=float(stats.chi2.sf(2 * (best.fun - sep.fun), 1)),
                     sigmaA=float(np.exp(sep.x[2])), sigmaB=float(np.exp(sep.x[3])),
                     expectedA=ea.tolist(), expectedB=eb.tolist(), pearson=chi, pearson_df=3, pearson_p_asymptotic=float(stats.chi2.sf(chi, 3)),
                     pearson_p_bootstrap=(cnt + 1) / (B + 1), cliff_recomputed=d, mw_p_recomputed=pmw, published=g['published'])
    o = out[comp]
    print(comp, f"shift {o['shift_log10']:.2f} log10 ({lo:.2f} to {hi:.2f}); {o['shift_sd']:.2f} SD ({o['shift_ci_sd'][0]:.2f} to {o['shift_ci_sd'][1]:.2f}); "
          f"sigma {s:.2f}; LRT p {o['lrt_p']:.3f}; equal-SD p {o['equal_sd_p']:.2f} (sA {o['sigmaA']:.2f}, sB {o['sigmaB']:.2f}); "
          f"Pearson {chi:.2f} (boot p {o['pearson_p_bootstrap']:.2f}); Cliff {d:.3f} vs {g['published']['cliff']}; MW p {pmw:.3f} vs {g['published']['p']}", flush=True)
json.dump(out, open(os.path.join(OUT, 'group_fit.json'), 'w'), indent=1)
