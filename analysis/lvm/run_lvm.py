import numpy as np, json, hashlib, time
from scipy import stats
from scipy.stats import norm
assert hashlib.sha256(open('LVM_PROTOCOL.md','rb').read()).hexdigest()=='ad19a7664b8342cecc46f676de8dccaa808d198cc980bc3ef63e26f65ebd2012'
rng = np.random.default_rng(20261101); t0_=time.time()
T0, T1, T2 = 0.0, 2.0, float(np.log10(300.5))
D = 40000
# ---------- 1. Hiệu chỉnh từ cận biên (hậu nghiệm) ----------
p_none = rng.beta(2 + .5, 96 + .5, D); p_high = rng.beta(80 + .5, 18 + .5, D)
z_n = norm.ppf(p_none); z_h = norm.ppf(1 - p_high)
sigma = (T2 - T0) / (z_h - z_n); mu = T0 - z_n * sigma
res = dict(sigma=[float(np.percentile(sigma, q)) for q in (2.5, 50, 97.5)], mu=[float(np.percentile(mu, q)) for q in (2.5, 50, 97.5)])
# ---------- 2. Cấu trúc nhóm + kiểm chứng V1 ----------
G = {'scratched/worn': (55, 64, 64), 'new': (25, 34, 32), 'non-daily wash': (36, 40, 40), 'daily wash': (44, 58, 56)}  # (số mật độ>300, n, số nhiễm quan sát)
res['V1'] = {}; mug = {}
for g, (xh, n, xinf) in G.items():
    ph = rng.beta(xh + .5, n - xh + .5, D)
    m_g = T2 - sigma * norm.ppf(1 - ph); mug[g] = m_g
    prev = norm.cdf((m_g - T0) / sigma)
    pred = rng.binomial(n, prev)
    lo, med, hi = [int(np.percentile(pred, q)) for q in (2.5, 50, 97.5)]
    pl = float(np.mean(pred <= xinf)); pu = float(np.mean(pred >= xinf))
    res['V1'][g] = dict(n=n, observed=xinf, pred_ppi=[lo, med, hi], prev_pred=[float(np.percentile(prev, q)) for q in (2.5, 50, 97.5)],
                        ok=bool(lo <= xinf <= hi), tail_p=float(min(1, 2 * min(pl, pu))))
res['V1_all_ok'] = all(v['ok'] for v in res['V1'].values())
# hiệu ứng chuẩn hóa
res['delta_SD'] = {}
for a, b, nm in [('scratched/worn', 'new', 'scratched vs new'), ('non-daily wash', 'daily wash', 'non-daily vs daily washing')]:
    d = (mug[a] - mug[b]) / sigma
    res['delta_SD'][nm] = [float(np.percentile(d, q)) for q in (2.5, 50, 97.5)]
# ---------- 3. Sức mạnh theo delta ----------
sig_hat = res['sigma'][1]; mu_hat = res['mu'][1]
cuts4 = [T0, T1, T2]; cuts7 = [T0, T1, T2, 3.5, 4.5, 5.5]
def power(n, delta, mu0=mu_hat, reps=2000, sg=sig_hat):
    h = {'binary': 0, 'ordinal4': 0, 'ordinal7': 0, 'continuous': 0}
    for _ in range(reps):
        a = rng.normal(mu0 - delta * sg / 2, sg, n); b = rng.normal(mu0 + delta * sg / 2, sg, n)
        ia, ib = (a >= T0), (b >= T0)
        if ia.all() and ib.all(): p = 1.0
        else: p = stats.fisher_exact([[ib.sum(), n - ib.sum()], [ia.sum(), n - ia.sum()]])[1]
        h['binary'] += p < .05
        for key, c in (('ordinal4', cuts4), ('ordinal7', cuts7)):
            ca, cb = np.digitize(a, c), np.digitize(b, c)
            if len(np.unique(np.r_[ca, cb])) < 2: continue
            h[key] += stats.mannwhitneyu(cb, ca, alternative='two-sided')[1] < .05
        h['continuous'] += stats.ttest_ind(b, a, equal_var=False)[1] < .05
    return {k: v / reps for k, v in h.items()}
deltas = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0]
res['power_delta'] = {str(n): {str(d): power(n, d) for d in deltas} for n in (49, 150)}
# ---------- 4. Hiệu ứng trần: sức mạnh theo tỷ lệ nhiễm nền (delta = 0.5, n = 49) ----------
res['power_prev'] = {}
for q in (0.30, 0.50, 0.80, 0.90, 0.95, 0.98):
    mu0 = sig_hat * norm.ppf(q)
    res['power_prev'][str(q)] = power(49, 0.5, mu0=mu0, reps=1500)
# ---------- 5. V2: độ phủ khoảng tin cậy gần 98% ----------
def wil(x, n, z=1.959964):
    p = x / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return c - h, c + h
def newc(x1, n1, x2, n2):
    p1, p2 = x1 / n1, x2 / n2; l1, u1 = wil(x1, n1); l2, u2 = wil(x2, n2); d = p1 - p2
    return d - np.sqrt((p1 - l1) ** 2 + (u2 - p2) ** 2), d + np.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2)
res['V2'] = []
R = 40000
for p in (0.95, 0.98):
    for n in (20, 50, 98):
        x = rng.binomial(n, p, R); l, u = wil(x, n); cov1 = float(np.mean((l <= p) & (p <= u)))
        x1 = rng.binomial(n, p, R); x2 = rng.binomial(n, p, R); L, U = newc(x1, n, x2, n)
        covrd = float(np.mean((L <= 0) & (0 <= U))); wid = float(np.mean(U - L))
        # tỷ lệ bác bỏ Fisher khi RD = 0 (lỗi loại I)
        sub = slice(0, 4000); rej = 0
        for a, b in zip(x1[sub], x2[sub]):
            rej += stats.fisher_exact([[a, n - a], [b, n - b]])[1] < .05
        res['V2'].append(dict(p=p, n=n, wilson_cov=cov1, newcombe_cov=covrd, newcombe_width=wid, fisher_type1=float(rej / 4000)))
res['V2_ok'] = all(0.93 <= r['wilson_cov'] <= 0.97 and 0.93 <= r['newcombe_cov'] <= 0.97 for r in res['V2'])
res['seconds'] = round(time.time() - t0_, 1)
json.dump(res, open('lvm_results.json', 'w'), indent=1)
print('done', res['seconds'])
