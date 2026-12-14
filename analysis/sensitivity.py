"""Sensitivity of power to calibration uncertainty (normal model), v0.6.
400 draws of (mu, sigma) from the joint posterior of the category proportions: a Dirichlet(0.5, 0.5, 0.5) prior on
(no growth, intermediate categories combined, top category) with counts (2, 16, 80), so that the proportions share
one denominator (v0.5 drew the two proportions independently from Beta posteriors);
power at 49 per group for a shift of 0.5 SD and of 1.0 log10, 2,000 replicates per draw.
Reports medians, 2.5th and 97.5th percentiles and paired comparisons between outcomes within each draw.
Supersedes lvm/run_extra.py. Writes $OUT/sensitivity.json (default results/).  Usage: python sensitivity.py (about 4 minutes)"""
import json, time, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('OUT', 'results')
from core import *

D, REPS = 400, 2000
rng = np.random.default_rng(20261105)
P = rng.dirichlet(np.array([2, 16, 80]) + 0.5, D); p_none, p_top = P[:, 0], P[:, 2]
t0 = time.time(); res = {'0.5SD': [], '1.0log10': []}; mus, sigmas = [], []
for i in range(D):
    m = Model('normal', p_none=p_none[i], p_top=p_top[i]); mus.append(m.mu); sigmas.append(m.sigma)
    res['0.5SD'].append(power(m, 49, 49, 0.5 * m.sigma, reps=REPS, rng=np.random.default_rng(i)))
    res['1.0log10'].append(power(m, 49, 49, 1.0, reps=REPS, rng=np.random.default_rng(10000 + i)))
    if i % 50 == 49: print(i + 1, round(time.time() - t0, 1), 's', flush=True)
q = lambda v: [float(np.percentile(v, x)) for x in (2.5, 50, 97.5)]
out = dict(draws=D, reps=REPS, sigma=q(sigmas), mu=q(mus))
for key, rows in res.items():
    arr = {k: np.array([r[k] for r in rows]) for k in OUTCOMES}
    out[key] = dict(power={k: q(v) for k, v in arr.items()},
                    paired=dict(extended_gt_ordinal=float(np.mean(arr['extended'] > arr['ordinal'])),
                                ordinal_gt_binaryTop=float(np.mean(arr['ordinal'] > arr['binaryTop'])),
                                binaryTop_gt_binary=float(np.mean(arr['binaryTop'] > arr['binary'])),
                                gain_extended_minus_ordinal=q(arr['extended'] - arr['ordinal'])))
out['seconds'] = round(time.time() - t0, 1)
json.dump(out, open(os.path.join(OUT, 'sensitivity.json'), 'w'), indent=1)
