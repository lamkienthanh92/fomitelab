"""Independent Python checks of numbers produced by the tool (data/exhibits.json), v0.5.
Checks: calibration, tie-aware conversion of Cliff's delta, precision of the density input, and power at the example
design (agreement within Monte Carlo error). Writes results/cross_check.json; exits with code 1 if a check fails.
Usage: python cross_check.py  (run node tools/exhibits.js first)"""
import json, sys
import numpy as np
from scipy import stats
from scipy.optimize import brentq
sys.path.insert(0, '.')
from core import Model, power, CUTS4, calibrate_normal

ex = json.load(open('../data/exhibits.json')); pr = json.load(open('results/exposure_precision.json'))
mu, sigma = calibrate_normal(2 / 98, 80 / 98); checks = []
ok = lambda name, cond, detail='': checks.append(dict(check=name, ok=bool(cond), detail=detail))
ok('calibration', abs(mu - ex['model']['mu']) < 1e-9 and abs(sigma - ex['model']['sigma']) < 1e-9, f'{mu:.4f}, {sigma:.4f}')


def probs(m, s, cuts):
    c = np.r_[-np.inf, cuts, np.inf]; return np.diff(stats.norm.cdf((c - m) / s))


def cliff(delta, cuts=CUTS4):
    pb, pa = probs(mu + delta * sigma / 2, sigma, cuts), probs(mu - delta * sigma / 2, sigma, cuts)
    return sum(pb[k] * (pa[:k].sum() - pa[k + 1:].sum()) for k in range(len(pb)))


for c in ex['cliff']:
    py = [brentq(lambda x: cliff(x) - d, -12, 12) for d in c['d']]
    ok('Cliff conversion ' + c['name'], np.allclose(py, c['shiftTies'], atol=1e-6), ', '.join(f'{v:.3f}' for v in py))
for k, j in (('four', 'four'), ('seven', 'seven'), ('uncensored', 'uncensored')):
    a, b = pr[k], ex['precision'][j]
    ok('precision ' + k, all(abs(a[x] - b[y]) < 1e-6 for x, y in (('se_mu', 'seMu'), ('se_sigma', 'seSigma'), ('se_p95', 'seP95'), ('se_log10_am', 'seAM'))))
R = 20000; pw = power(Model('normal'), 49, 49, 0.5 * sigma, reps=R, rng=np.random.default_rng(7))
for k, v in pw.items():
    js = ex['now'][k]; se = np.sqrt(v * (1 - v) / R + js * (1 - js) / 10000)
    ok('power ' + k, abs(v - js) <= 3 * se + 1e-9, f'Python {v:.4f}, tool {js:.4f}')
json.dump(checks, open('results/cross_check.json', 'w'), indent=1)
for c in checks: print(('PASS ' if c['ok'] else 'FAIL ') + c['check'], c['detail'])
sys.exit(0 if all(c['ok'] for c in checks) else 1)
