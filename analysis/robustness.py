"""Robustness of the power comparison to the shape of the latent distribution (v0.5).
Every model is calibrated to the same two observed proportions (2/98 with no growth, 80/98 above 300 colonies);
groups differ by a pure location shift of 1.0 log10 (and 0.5 log10). Writes results/robustness.json.
Usage: python robustness.py   (about 2 minutes)"""
import json, time, sys
sys.path.insert(0, '.')
from core import *

MODELS = [
    ('Normal (main analysis)', dict(kind='normal')),
    ('Normal truncated at 10^7 colonies', dict(kind='truncated', upper=7.0)),
    ('Skew-normal, short upper tail (shape -4)', dict(kind='skewnormal', shape=-4.0)),
    ('Zero-inflated normal, SD 1.5 log10', dict(kind='zinormal', sigma=1.5)),
    ('Zero-inflated normal, SD 1.0 log10', dict(kind='zinormal', sigma=1.0)),
]
t0 = time.time(); out = []
for i, (name, kw) in enumerate(MODELS):
    m = Model(**kw)
    row = dict(model=name, spec=kw, location=m.mu, scale=m.sigma, structural_zero=m.pi, sd=m.sd(),
               above_300k=m.sf(np.log10(300000.5)), above_1e7=m.sf(7.0), log10_arith_mean=m.log10_arith_mean())
    row['power_49'] = {str(s): power(m, 49, 49, s, reps=10000, rng=np.random.default_rng(1000 + i)) for s in (1.0, 0.5)}
    row['n80_1log10'] = required_n(m, 1.0, reps=2000, seed=41 + i)[0]
    out.append(row); print(name, round(time.time() - t0, 1), 's', flush=True)
json.dump(dict(models=out, note='Structural zeros are given a log10 load of -1 for the uncensored outcome.',
               seconds=round(time.time() - t0, 1)), open('results/robustness.json', 'w'), indent=1)
