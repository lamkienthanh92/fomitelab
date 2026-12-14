"""How the uncensored outcome treats samples without growth (v0.6).
Under the zero-inflated models, samples without growth have no defined log10 load. The main analysis gives them
a load of -1 (one tenth of a colony) for Welch's t test. Here the same simulated studies (49 per group, shift 1.0 log10)
are analysed with a load of 0, -1 and -3 and with those samples left out, beside the seven-category ordinal outcome.
Writes $OUT/zeros.json (default results/).  Usage: python zeros.py"""
import json, os, sys
import numpy as np
from scipy import stats
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from core import Model, CUTS7, counts, mwu_counts

OUT = os.environ.get('OUT', 'results'); R, n = 10000, 49; res = []
for j, sd in enumerate((1.5, 1.0)):
    m = Model('zinormal', sigma=sd); rng = np.random.default_rng(700 + j)
    a = m.sample(rng, (R, n), -0.5); b = m.sample(rng, (R, n), 0.5)
    row = dict(model=f'Zero-inflated normal, SD {sd}', structural_zero=m.pi)
    for z in (0.0, -1.0, -3.0):
        p = stats.ttest_ind(np.where(np.isfinite(b), b, z), np.where(np.isfinite(a), a, z), axis=1, equal_var=False).pvalue
        row[f'load_{z:g}'] = float(np.mean(np.nan_to_num(p, nan=1) < 0.05))
    ps = [stats.ttest_ind(bb[np.isfinite(bb)], aa[np.isfinite(aa)], equal_var=False).pvalue for aa, bb in zip(a, b)]
    row['excluded'] = float(np.mean(np.nan_to_num(ps, nan=1) < 0.05))
    row['seven_categories'] = float(np.mean(mwu_counts(counts(b, CUTS7), counts(a, CUTS7)) < 0.05))
    res.append(row); print(row, flush=True)
json.dump(dict(reps=R, n=n, shift_log10=1.0, rows=res), open(os.path.join(OUT, 'zeros.json'), 'w'), indent=1)
