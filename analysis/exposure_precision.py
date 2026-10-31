"""Precision of the density input of an exposure assessment by counting scheme (v0.5).
Large-sample standard errors from the expected Fisher information of the interval-censored normal model at the
calibrated parameters, for 98 samples, of: the latent mean (log10 geometric-mean density), the latent SD,
the 95th percentile and log10 of the arithmetic-mean density (mu + ln(10) sigma^2 / 2), which drives risk at low doses.
Independent check of LVM.precision in the tool. Writes results/exposure_precision.json.  Usage: python exposure_precision.py"""
import json, sys
import numpy as np
from scipy.stats import norm
sys.path.insert(0, '.')
from core import calibrate_normal, CUTS4, CUTS7

mu, sigma = calibrate_normal(2 / 98, 80 / 98); n = 98


def info(cuts):
    c = np.r_[-np.inf, cuts, np.inf]; z = (c - mu) / sigma
    p = np.diff(norm.cdf(z)); phi = norm.pdf(z)
    with np.errstate(invalid='ignore'):
        zphi = np.where(np.isfinite(z), z * phi, 0.0)
    gm = -(phi[1:] - phi[:-1]) / sigma
    gs = -(zphi[1:] - zphi[:-1]) / sigma
    return sum(np.outer([gm[k], gs[k]], [gm[k], gs[k]]) / p[k] for k in range(len(p)))


out = dict(mu=mu, sigma=sigma, n=n, log10_arith_mean=mu + np.log(10) * sigma ** 2 / 2)
for name, I in (('four', info(CUTS4)), ('seven', info(CUTS7)), ('uncensored', np.diag([1 / sigma ** 2, 2 / sigma ** 2]))):
    V = np.linalg.inv(I) / n
    se = lambda g: float(np.sqrt(np.array(g) @ V @ np.array(g)))
    out[name] = dict(se_mu=se([1, 0]), se_sigma=se([0, 1]), se_p95=se([1, norm.ppf(0.95)]), se_log10_am=se([1, np.log(10) * sigma]))
    out[name]['fold95_gm'] = 10 ** (2 * 1.96 * out[name]['se_mu'])
json.dump(out, open('results/exposure_precision.json', 'w'), indent=1)
for k in ('four', 'seven', 'uncensored'): print(k, {a: round(b, 3) for a, b in out[k].items()})
