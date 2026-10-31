import numpy as np, json, time
import fomite_model as fm, model_spec as ms
fm.verify()
d = np.load('stage1_arrays.npz'); out = {}
# ---- (a) Sức mạnh dự đoán: nhị phân so với thứ bậc, n=98 (từ giai đoạn 1) ----
out['power98'] = dict(binary=d['pw_bin'].tolist(), ordinal=d['pw_ord'].tolist())
# ---- (b) Sức mạnh n=300 ----
rng = np.random.default_rng(ms.RUN['seed'] + 1); M = ms.RUN['M300']
P = fm.draw_params(rng, M); cov = fm.make_cov(rng, M, ms.RUN['n_big'])
Bp, Bf, Y, rho, fgn = fm.simulate(P, cov, rng)
S = fm.cohort_stats(P, cov, Bp, Bf, Y, rho, fgn, rng)
out['power300'] = dict(binary=S['pw_bin'].tolist(), ordinal=S['pw_ord'].tolist(), prev_ppi=fm.ppi(S['prev']), high_ppi=fm.ppi(S['high']))
# ---- (c) PRCC trên giai đoạn 1 ----
names = [k for k in ms.PRIORS]; X = np.column_stack([d['P_' + k] for k in names])
res = {}
for nm, y in [('high', d['high']), ('fungi', d['fungi']), ('gn', d['gn']), ('dcond', np.nan_to_num(d['dcond']))]:
    pr = fm.prcc(X, y); res[nm] = sorted(zip(names, [float(v) for v in pr]), key=lambda t: -abs(t[1]))
out['prcc'] = res
# ---- (d) Kịch bản can thiệp (mẫu ngẫu nhiên thời điểm, cặp đôi số ngẫu nhiên chung) ----
Ms = 2000; n = 30
Pm = fm.draw_params(np.random.default_rng(ms.RUN['seed'] + 2), Ms)
def scen(**kw):
    r = np.random.default_rng(777)               # cùng dòng ngẫu nhiên cho mọi kịch bản
    ones = np.ones((Ms, n)); z = np.zeros((Ms, n))
    cov = dict(pet=z + kw.get('pet', 0), sports=z, scratch=z + kw.get('scratch', 0), wash_cat=z.astype(int),
               soap=ones * kw.get('soap', 1), brush=ones * kw.get('brush', 1), dis=ones * kw.get('dis', 1), dry=z,
               sugar=z + kw.get('sugar', 0), filt=np.ones((Ms, n), bool), tap=z)
    Tw = kw.get('Tw', 24.0); cov['Tw'] = ones * Tw; cov['tau'] = r.uniform(0, 1, (Ms, n)) * Tw
    Bp, Bf, Y, rho, fg = fm.simulate(Pm, cov, r)
    return np.log10(np.maximum((Bp + Bf).mean(1), 1e-9)), np.log10(np.maximum(Y.mean(1), 1e-9))
ref_b, ref_y = scen()
sc = {'rửa mỗi tuần (so với hằng ngày)': dict(Tw=168.0), 'chỉ xả nước, không xà phòng/cọ/tháo rời': dict(soap=0, brush=0, dis=0),
      'bình trầy/mòn': dict(scratch=1), 'bình nhựa PET (so với inox)': dict(pet=1), 'đồ uống có đường/cà phê': dict(sugar=1),
      'rửa mỗi 3 ngày': dict(Tw=72.0)}
out['scenarios'] = {}
for k, kw in sc.items():
    b, y = scen(**kw)
    out['scenarios'][k] = dict(bact=fm.ppi(b - ref_b, 5, 95), fungi=fm.ppi(y - ref_y, 5, 95))
out['scenarios']['_ref_log10_load_ppi'] = fm.ppi(ref_b, 5, 95)
json.dump(out, open('stage2_results.json', 'w'), indent=1)
print('done')
