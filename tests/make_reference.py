"""Regenerate the SciPy reference files used by run_tests.js.  Requires numpy and scipy.  Usage: python make_reference.py"""
import json, random
import numpy as np
from scipy import stats
rng = np.random.default_rng(1)
ref = []
for _ in range(60):
    a = rng.normal(0, 1, rng.integers(8, 60)); b = rng.normal(rng.uniform(-.5, .8), rng.uniform(.6, 1.6), rng.integers(8, 60))
    ref.append(dict(a=a.tolist(), b=b.tolist(), welch=float(stats.ttest_ind(a, b, equal_var=False).pvalue),
                    mwu=float(stats.mannwhitneyu(a, b, alternative='two-sided', method='asymptotic', use_continuity=True).pvalue)))
json.dump(ref, open('ref_tests.json', 'w'))
random.seed(7); tabs = []
for _ in range(300):
    n1 = random.randint(5, 120); n2 = random.randint(5, 120)
    p1 = random.choice([0.5, 0.9, 0.97, 1.0, 0.3]); p2 = random.choice([0.5, 0.9, 0.97, 1.0, 0.3])
    a = sum(random.random() < p1 for _ in range(n1)); c = sum(random.random() < p2 for _ in range(n2))
    tabs.append([a, n1 - a, c, n2 - c, float(stats.fisher_exact([[a, n1 - a], [c, n2 - c]])[1])])
json.dump(tabs, open('fisher_ref.json', 'w'))
