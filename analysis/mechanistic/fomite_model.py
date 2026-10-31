"""Mô hình in silico động học ô nhiễm bình nước + lấy mẫu. Đọc tham số từ model_spec.py (đã khóa)."""
import numpy as np, hashlib, json, time, sys
from scipy import stats
import model_spec as ms

EXPECT = {'model_spec.py': 'f9ee979112bb7b89f8e7450f5d74aa6e943601aaa6a106671fa273fc87177017',
          'PROTOCOL.md': '9d9a5a155927bf4dc2266b593f7fbf0345a9f3f2bcb267c3746573cca84bc4e9'}
def verify():
    for fn, h in EXPECT.items():
        assert hashlib.sha256(open(fn, 'rb').read()).hexdigest() == h, f'{fn} đã bị thay đổi sau khi khóa'

def draw_params(rng, M):
    P = {}
    for k, (t, a, src, _) in ms.PRIORS.items():
        if t == 'ln':   P[k] = a[0] * np.exp(a[1] * rng.standard_normal(M))
        elif t == 'lu': P[k] = 10 ** rng.uniform(a[0], a[1], M)
        elif t == 'u':  P[k] = rng.uniform(a[0], a[1], M)
        elif t == 'n':  P[k] = rng.normal(a[0], a[1], M)
        elif t == 'beta': P[k] = rng.beta(a[0], a[1], M)
    P['L_ref'] = np.clip(P['L_ref'], 0.1, None)
    return P

def make_cov(rng, M, n):
    C = ms.COV; sh = (M, n)
    cov = {}
    cov['pet'] = (rng.random(sh) < C['n_pet'] / C['n_total']).astype(float)
    cov['sports'] = (rng.random(sh) < C['n_sports'] / C['n_total']).astype(float)
    pd_ = np.array(C['dur_counts'], float); pd_ /= pd_.sum()
    dur = rng.choice(4, size=sh, p=pd_)
    ps = np.array(C['p_scratch_given_dur'])[dur]
    cov['scratch'] = (rng.random(sh) < ps).astype(float)
    pw = np.array(C['wash_counts'], float); pw /= pw.sum()
    wc = rng.choice(4, size=sh, p=pw)
    cov['wash_cat'] = wc
    cov['soap'] = (rng.random(sh) < C['p_soap']).astype(float)
    cov['brush'] = (rng.random(sh) < C['p_brush']).astype(float)
    cov['dis'] = (rng.random(sh) < C['p_dis']).astype(float)
    cov['dry'] = (rng.random(sh) < C['p_dry_other']).astype(float)
    cov['sugar'] = (rng.random(sh) < C['p_sugary']).astype(float)
    filt = rng.random(sh) < C['p_filtered']
    tap = filt & (rng.random(sh) < C['p_tap_given_filtered'])
    cov['filt'] = filt; cov['tap'] = tap.astype(float)
    Tw = np.array(C['wash_interval_h'])[wc] * np.exp(0.2 * rng.standard_normal(sh))
    cov['Tw'] = Tw; cov['tau'] = rng.uniform(0, 1, sh) * Tw
    return cov

def simulate(P, cov, rng, horizon=None):
    """P: dict mảng (M,), cov: dict mảng (M,n). Trả về (Bp,Bf,Y,rho_i,fgn) dạng (M,n)."""
    M, n = cov['pet'].shape
    B = lambda k: P[k][:, None] * np.ones((1, n))
    het = lambda: np.exp(B('het_sd') * rng.standard_normal((M, n)))
    pet, sp, scr, sug, dry, tap = (cov[k] for k in ('pet', 'sports', 'scratch', 'sugar', 'dry', 'tap'))
    r = B('r_ss') * np.where(pet > 0, B('m_pet_r'), 1.0) * np.where(dry > 0, B('m_dry_r'), 1.0) * het()
    K = 10 ** B('logK') * np.where(pet > 0, B('m_pet_K'), 1.0) * np.where(scr > 0, B('m_scr_K'), 1.0) \
        * np.where(sp > 0, B('m_cap_K'), 1.0) * np.where(sug > 0, B('m_sug_K'), 1.0) * het()
    Kf = ms.FIXED['Kf_ratio'] * K; rf = ms.FIXED['rf_ratio'] * r
    inb = 10 ** B('inoc_log') * np.where(sp > 0, B('m_cap_in'), 1.0) * np.where(tap > 0, B('m_tap_in'), 1.0) * het()
    iny = 10 ** B('inoc_y') * np.where(sp > 0, B('m_cap_in'), 1.0) * het()
    ry = r * B('f_ry') * np.where(sug > 0, np.sqrt(B('m_sug_y')), 1.0)
    Ky = 10 ** B('logKy') * np.where(sug > 0, B('m_sug_y'), 1.0) * het()
    C = ms.COV
    L = B('L_ref') + B('b_soap') * (cov['soap'] - C['p_soap']) + B('b_brush') * (cov['brush'] - C['p_brush']) \
        + B('b_dis') * (cov['dis'] - C['p_dis']) + 0.15 * rng.standard_normal((M, n))
    L = np.clip(L, 0.05, None)
    e = B('e_bio') * np.where(scr > 0, 0.5, 1.0)
    w_p, w_f, w_y = 10 ** (-L), 10 ** (-L * e), 10 ** (-L * B('Ly_ratio'))
    phi, shed = B('phi'), B('shed')
    rho = np.clip(B('rho') * np.exp(B('rho_sd') * rng.standard_normal((M, n)) - B('rho_sd') ** 2 / 2), 1e-4, 1.0)
    dt = ms.FIXED['dt']; H = horizon if horizon is not None else ms.FIXED['horizon_h']
    sips = B('sips_day') / 24.0 * dt
    Tw, tau = cov['Tw'], cov['tau']
    Bp = K * rng.uniform(0.01, 1, (M, n)); Bf = 0.05 * K; Y = Ky * rng.uniform(0.001, 0.3, (M, n))
    for s in range(int(H / dt)):
        t = s * dt
        wash = np.mod(H - tau - t, Tw) < dt
        Bp = Bp * np.where(wash, w_p, 1.0); Bf = Bf * np.where(wash, w_f, 1.0); Y = Y * np.where(wash, w_y, 1.0)
        Bp = Bp + sips * inb; Y = Y + sips * iny
        Bg = K / (1 + (K / np.maximum(Bp, 1e-12) - 1) * np.exp(-r * dt))
        trans = phi * dt * Bg; sh = shed * dt * Bf
        Bp = np.clip(Bg - trans + sh, 0, K)
        Bf = np.clip(Bf + trans + rf * Bf * (1 - Bf / Kf) * dt - sh, 0, Kf)
        Y = np.minimum(Ky / (1 + (Ky / np.maximum(Y, 1e-12) - 1) * np.exp(-ry * dt)), Ky)
    return Bp, Bf, Y, rho, B('f_gn')

def observe(Bp, Bf, Y, rho, fgn, rng):
    cap = lambda lam: np.minimum(rng.poisson(np.minimum(lam, 1e8)), 301)
    ba = cap(rho * (Bp + Bf + Y)); mac = cap(rho * fgn * (Bp + Bf)); sda = cap(rho * Y)
    total = ba + mac + sda
    cat = np.digitize(total, [1, 101, 301])      # 0:0, 1:1-100, 2:101-300, 3:>300
    return total, cat, sda > 0, mac > 0

def cliff(a, b):
    if len(a) < 2 or len(b) < 2: return np.nan, np.nan
    u, p = stats.mannwhitneyu(a, b, alternative='two-sided')
    return 2 * u / (len(a) * len(b)) - 1, p

FACTORS = ['material (PET)', 'condition (scratched)', 'cap (sports)', 'washing (non-daily)', 'soap (no)',
           'brush (no)', 'disassembly (no)', 'drying (other)', 'beverage (sugary)', 'water source (tap)']
def factor_masks(cov, i):
    g = lambda k: cov[k][i] > 0
    filt = cov['filt'][i]
    return [g('pet'), g('scratch'), g('sports'), cov['wash_cat'][i] > 0, ~g('soap'), ~g('brush'), ~g('dis'), g('dry'),
            g('sugar'), None], filt, g('tap')

def cohort_stats(P, cov, Bp, Bf, Y, rho, fgn, rng):
    total, cat, fung, gn = observe(Bp, Bf, Y, rho, fgn, rng)
    M, n = total.shape
    out = dict(prev=(cat > 0).mean(1), high=(cat == 3).mean(1), fungi=fung.mean(1), gn=gn.mean(1))
    nsig = np.zeros(M); dcond = np.full(M, np.nan); dwash = np.full(M, np.nan)
    pw_bin = np.zeros((M, 10)); pw_ord = np.zeros((M, 10))
    for i in range(M):
        masks, filt, tap = factor_masks(cov, i)
        inf = (cat[i] > 0)
        for j in range(10):
            if j == 9:
                idx = filt; a = tap[idx]; y = inf[idx]; o = cat[i][idx]
                grp = a > 0
            else:
                grp = masks[j]; y = inf; o = cat[i]
            x1, n1 = y[grp].sum(), grp.sum(); x2, n2 = y[~grp].sum(), (~grp).sum()
            if n1 < 2 or n2 < 2: p = 1.0
            else: p = stats.fisher_exact([[x1, n1 - x1], [x2, n2 - x2]])[1]
            pw_bin[i, j] = p < 0.05
            if n1 >= 2 and n2 >= 2:
                d, po = cliff(o[grp], o[~grp])
                pw_ord[i, j] = (po < 0.05) if not np.isnan(po) else 0
                if j == 1: dcond[i] = d
                if j == 3: dwash[i] = d
        nsig[i] = pw_bin[i].sum()
    out.update(nsig=nsig, dcond=dcond, dwash=dwash, pw_bin=pw_bin.mean(0), pw_ord=pw_ord.mean(0))
    return out

def ppi(x, lo=2.5, hi=97.5): return [float(np.nanpercentile(x, lo)), float(np.nanpercentile(x, 50)), float(np.nanpercentile(x, hi))]

def prcc(X, y):
    from scipy.stats import rankdata
    R = np.column_stack([rankdata(X[:, j]) for j in range(X.shape[1])] + [rankdata(y)])
    Cm = np.corrcoef(R, rowvar=False); Pm = np.linalg.pinv(Cm)
    return [-Pm[j, -1] / np.sqrt(Pm[j, j] * Pm[-1, -1]) for j in range(X.shape[1])]
