"""Where a yes/no outcome loses power: baseline prevalence of any growth from 5% to 98% (v0.5).
The SD of the latent load is fixed at the calibrated 2.17 log10 and the mean is moved to give each prevalence;
the shift between groups is 0.5 SD, with 49 samples per group. Two extensions of the four study categories are compared:
three categories above 300 colonies, and two categories below the detection limit (a detection limit 10 and 100 times lower).
Writes results/prevalence.json.  Usage: python prevalence.py"""
import json, sys
sys.path.insert(0, '.')
from core import *

base = Model('normal'); s = base.sigma
LOWER = np.array([-2.0, -1.0, 0.0, 2.0, T_TOP])
out = []
for i, prev in enumerate((0.05, 0.20, 0.50, 0.80, 0.95, 0.98)):
    m = Model('normal'); m.mu = s * stats.norm.ppf(prev)          # P(X >= 0) = prev
    up = power(m, 49, 49, 0.5 * s, reps=10000, rng=np.random.default_rng(500 + i))
    low = power(m, 49, 49, 0.5 * s, reps=10000, rng=np.random.default_rng(500 + i), cuts7=LOWER)
    out.append(dict(prevalence=prev, share_top=m.sf(T_TOP), binary=up['binary'], binaryTop=up['binaryTop'], ordinal=up['ordinal'],
                    extended_up=up['extended'], extended_down=low['extended'], continuous=up['continuous']))
    print(out[-1], flush=True)
json.dump(dict(sigma=s, n=49, shift_sd=0.5, rows=out), open('results/prevalence.json', 'w'), indent=1)
