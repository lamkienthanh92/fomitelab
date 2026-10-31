import numpy as np, json, time, sys
from scipy import stats
import fomite_model as fm, model_spec as ms
fm.verify()
M = int(sys.argv[1]) if len(sys.argv) > 1 else ms.RUN['M']
rng = np.random.default_rng(ms.RUN['seed'])
t0 = time.time()
P = fm.draw_params(rng, M)
cov = fm.make_cov(rng, M, ms.RUN['n_cohort'])
Bp, Bf, Y, rho, fgn = fm.simulate(P, cov, rng)
S = fm.cohort_stats(P, cov, Bp, Bf, Y, rho, fgn, rng)
print('cohort sim', round(time.time() - t0, 1), 's')
O = ms.OBS; res = {}
def inside(x, v): lo, md, hi = fm.ppi(x); return dict(ppi=[lo, md, hi], obs=float(v), ok=bool(lo <= v <= hi))
res['C1'] = inside(S['prev'], O['prev_overall']); res['C2'] = inside(S['high'], O['prop_high'])
res['C3'] = inside(S['fungi'], O['prev_fungi']); res['C4'] = inside(S['gn'], O['prev_gn'])
p0 = float((S['nsig'] == 0).mean())
res['C5'] = dict(p_zero=p0, dist={int(k): float((S['nsig'] == k).mean()) for k in range(0, 11)}, ok=bool(p0 >= 0.05))
dc = float(np.nanmedian(S['dcond'])); dw = float(np.nanmedian(S['dwash']))
res['C6'] = dict(delta_cond_median=dc, delta_cond_ppi=fm.ppi(S['dcond']), obs_ci=O['delta_cond_ci'],
                 delta_wash_median=dw, delta_wash_ppi=fm.ppi(S['dwash']), obs_wash_ci=O['delta_wash_ci'],
                 ok_cond=bool(O['delta_cond_ci'][0] <= dc <= O['delta_cond_ci'][1]), ok_wash=bool(O['delta_wash_ci'][0] <= dw <= O['delta_wash_ci'][1]))
res['C6']['ok'] = res['C6']['ok_cond'] and res['C6']['ok_wash']
# ---- C7: BCIT (29 bình inox) ----
Mb = M; nb = 29
covb = fm.make_cov(rng, Mb, nb)
covb['pet'][:] = 0.0
grpA = np.arange(nb) < 14
days = np.where(grpA[None, :], rng.uniform(0.1, 1.0, (Mb, nb)), 10 ** rng.uniform(0, np.log10(30), (Mb, nb)))
covb['Tw'] = np.full((Mb, nb), 24.0 * 30); covb['tau'] = days * 24.0
Bp2, Bf2, Y2, rho2, fgn2 = fm.simulate(P, covb, rng, horizon=24.0 * 40)
cnt = rng.poisson(np.minimum(rho2 * (Bp2 + Bf2), 1e8)); lg = np.log10(cnt + 1.0)
sig = np.zeros(Mb); dmean = np.zeros(Mb)
for i in range(Mb):
    a, b = lg[i, grpA], lg[i, ~grpA]
    sig[i] = stats.ttest_ind(a, b, equal_var=False)[1] < 0.05; dmean[i] = b.mean() - a.mean()
res['C7'] = dict(p_not_sig=float(1 - sig.mean()), delta_log10_ppi=fm.ppi(dmean), ok=bool((1 - sig.mean()) >= 0.05))
res['meta'] = dict(M=M, seconds=round(time.time() - t0, 1), seed=ms.RUN['seed'])
np.savez('stage1_arrays.npz', **{k: v for k, v in S.items() if k not in ('pw_bin', 'pw_ord')}, pw_bin=S['pw_bin'], pw_ord=S['pw_ord'],
         **{('P_' + k): v for k, v in P.items()})
json.dump(res, open('stage1_results.json', 'w'), indent=1)
print(json.dumps(res, indent=1)[:200], '...')
