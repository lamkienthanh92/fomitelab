# Superseded in v0.5 by ../sensitivity.py (400 draws, paired comparisons); kept for the record. Not used in the manuscript.
# Phân tích bổ sung (hậu nghiệm, ghi rõ là thăm dò): (1) V1 có phân biệt được mô hình với giả thuyết "mọi nhóm đều 98%" không; (2) độ nhạy của sức mạnh theo (mu, sigma) hậu nghiệm
import numpy as np, json
from scipy import stats
from scipy.stats import norm, binom, betabinom
rng = np.random.default_rng(20261102)
T0, T1, T2 = 0.0, 2.0, float(np.log10(300.5)); D = 40000
p_none = rng.beta(2.5, 96.5, D); p_high = rng.beta(80.5, 18.5, D)
z_n = norm.ppf(p_none); z_h = norm.ppf(1 - p_high); sg = (T2 - T0) / (z_h - z_n); mu = T0 - z_n * sg
G = {'scratched/worn': (55, 64, 64), 'new': (25, 34, 32), 'non-daily': (36, 40, 40), 'daily': (44, 58, 56)}
out = {'V1_logscore': {}}
tot_l = tot_n = 0
for g, (xh, n, x) in G.items():
    ph = rng.beta(xh + .5, n - xh + .5, D); mg = T2 - sg * norm.ppf(1 - ph); prev = norm.cdf((mg - T0) / sg)
    pl = binom.pmf(x, n, prev).mean(); pn = betabinom.pmf(x, n, 96.5, 2.5)
    out['V1_logscore'][g] = dict(p_LVM=float(pl), p_null_98=float(pn)); tot_l += np.log(pl); tot_n += np.log(pn)
out['V1_logscore']['total_log_LVM'] = float(tot_l); out['V1_logscore']['total_log_null'] = float(tot_n)
# độ nhạy: sức mạnh ở delta=0.5, n=49 theo 40 cặp (mu, sigma) hậu nghiệm
idx = rng.choice(D, 40, replace=False)
def pw(mu0, s, n=49, d=0.5, reps=300):
    h4 = h7 = hb = 0
    for _ in range(reps):
        a = rng.normal(mu0 - d * s / 2, s, n); b = rng.normal(mu0 + d * s / 2, s, n)
        ia, ib = a >= T0, b >= T0
        pb = 1.0 if (ia.all() and ib.all()) else stats.fisher_exact([[ib.sum(), n - ib.sum()], [ia.sum(), n - ia.sum()]])[1]
        hb += pb < .05
        for c, k in (([T0, T1, T2], 4), ([T0, T1, T2, 3.5, 4.5, 5.5], 7)):
            ca, cb = np.digitize(a, c), np.digitize(b, c)
            if len(np.unique(np.r_[ca, cb])) > 1 and stats.mannwhitneyu(cb, ca)[1] < .05:
                if k == 4: h4 += 1
                else: h7 += 1
    return hb / reps, h4 / reps, h7 / reps
R = np.array([pw(mu[i], sg[i]) for i in idx])
out['sens'] = dict(sigma_range=[float(sg[idx].min()), float(sg[idx].max())],
                   binary=[float(R[:, 0].mean()), float(R[:, 0].min()), float(R[:, 0].max())],
                   ordinal4=[float(R[:, 1].mean()), float(R[:, 1].min()), float(R[:, 1].max())],
                   ordinal7=[float(R[:, 2].mean()), float(R[:, 2].min()), float(R[:, 2].max())])
json.dump(out, open('lvm_extra.json', 'w'), indent=1); print(json.dumps(out, indent=1))
