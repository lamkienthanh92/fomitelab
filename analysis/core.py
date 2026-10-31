"""Shared simulation engine for the offline analyses (v0.5).

It uses the same tests as the web tool (src/lvm.js): Fisher's exact test for the two binary outcomes,
the Mann-Whitney U test with mid-ranks, tie and continuity correction for the ordinal outcomes,
and Welch's t test for the uncensored log load. Random numbers differ from the tool's, so results
agree with the tool within Monte Carlo error, not digit for digit.

Latent distributions available (all on the log10 colony scale):
  normal        X ~ N(mu, sigma)
  truncated     X ~ N(mu, sigma) truncated above at `upper` (no sample exceeds 10**upper colonies)
  zinormal      with probability pi a sample is a structural zero (no growth whatever the group);
                otherwise X ~ N(mu, sigma) with sigma fixed by the user
  skewnormal    X ~ skew-normal(location xi, scale omega, shape a); a < 0 gives a short upper tail
Groups differ by a pure location shift of the whole distribution (structural zeros stay zeros),
expressed in log10 units so that the models can be compared on the same scale.
"""
import numpy as np
from scipy import stats
from scipy.optimize import brentq, fsolve

T_TOP = float(np.log10(300.5))
CUTS4 = np.array([0.0, 2.0, T_TOP])
EXTRA = np.log10([3000.5, 30000.5, 300000.5])
CUTS7 = np.r_[CUTS4, EXTRA]
OUTCOMES = ['binary', 'binaryTop', 'ordinal', 'extended', 'continuous']
ZERO_LOAD = -1.0   # log10 load assigned to structural zeros for the uncensored outcome


def calibrate_normal(p_none, p_top, t_low=0.0, t_top=T_TOP):
    zn, zh = stats.norm.ppf(p_none), stats.norm.ppf(1 - p_top)
    sigma = (t_top - t_low) / (zh - zn)
    return t_low - zn * sigma, sigma


class Model:
    """A latent distribution calibrated to P(X < 0) = p_none and P(X >= T_TOP) = p_top."""

    def __init__(self, kind, p_none=2 / 98, p_top=80 / 98, sigma=None, upper=7.0, shape=-4.0):
        self.kind, self.upper, self.shape, self.pi = kind, upper, shape, 0.0
        if kind == 'normal':
            self.mu, self.sigma = calibrate_normal(p_none, p_top)
        elif kind == 'truncated':
            def eq(v):
                m, ls = v; s = np.exp(ls); F = lambda t: stats.norm.cdf((t - m) / s) / stats.norm.cdf((upper - m) / s)
                return [F(0.0) - p_none, 1 - F(T_TOP) - p_top]
            m0, s0 = calibrate_normal(p_none, p_top)
            m, ls = fsolve(eq, [m0, np.log(s0)], xtol=1e-12)
            self.mu, self.sigma = float(m), float(np.exp(ls))
            assert max(abs(x) for x in eq([m, ls])) < 1e-8, 'truncated calibration failed'
        elif kind == 'zinormal':
            self.sigma = sigma
            # (1 - pi) * (1 - Phi((T_TOP - mu)/sigma)) = p_top ;  pi + (1 - pi) * Phi(-mu/sigma) = p_none
            def g(m):
                q = stats.norm.cdf(-m / sigma); pi = (p_none - q) / (1 - q)
                return (1 - pi) * stats.norm.sf((T_TOP - m) / sigma) - p_top
            self.mu = brentq(g, -5, 20)
            q = stats.norm.cdf(-self.mu / sigma); self.pi = (p_none - q) / (1 - q)
            assert 0 <= self.pi < p_none + 1e-12, 'zero-inflated calibration infeasible'
        elif kind == 'skewnormal':
            a = shape
            def eq(v):
                xi, lw = v; d = stats.skewnorm(a, loc=xi, scale=np.exp(lw))
                return [d.cdf(0.0) - p_none, d.sf(T_TOP) - p_top]
            m0, s0 = calibrate_normal(p_none, p_top)
            xi, lw = fsolve(eq, [m0 + 1.0, np.log(s0 * 1.5)], xtol=1e-12)
            assert max(abs(x) for x in eq([xi, lw])) < 1e-8, 'skew-normal calibration failed'
            self.mu, self.sigma = float(xi), float(np.exp(lw))   # location and scale
        else:
            raise ValueError(kind)

    def sd(self):
        """SD of the log10 load among samples that are not structural zeros."""
        if self.kind == 'normal' or self.kind == 'zinormal':
            return self.sigma
        if self.kind == 'truncated':
            b = (self.upper - self.mu) / self.sigma
            return float(stats.truncnorm(-np.inf, b, loc=self.mu, scale=self.sigma).std())
        return float(stats.skewnorm(self.shape, loc=self.mu, scale=self.sigma).std())

    def log10_arith_mean(self):
        """log10 of E[10**X] (structural zeros contribute 0), by numerical integration for the non-normal shapes."""
        if self.kind in ('normal', 'zinormal'):
            return float(np.log10(1 - self.pi) + self.mu + np.log(10) * self.sigma ** 2 / 2)
        x = np.linspace(-15, 15, 300001); dx = x[1] - x[0]
        if self.kind == 'truncated':
            f = np.where(x <= self.upper, stats.norm.pdf(x, self.mu, self.sigma), 0) / stats.norm.cdf((self.upper - self.mu) / self.sigma)
        else:
            f = stats.skewnorm.pdf(x, self.shape, loc=self.mu, scale=self.sigma)
        return float(np.log10((f * 10.0 ** x).sum() * dx))

    def sf(self, t):
        """P(X >= t) for the reference distribution (no shift)."""
        if self.kind == 'normal':
            return float(stats.norm.sf((t - self.mu) / self.sigma))
        if self.kind == 'zinormal':
            return float((1 - self.pi) * stats.norm.sf((t - self.mu) / self.sigma))
        if self.kind == 'truncated':
            if t >= self.upper: return 0.0
            F = lambda x: stats.norm.cdf((x - self.mu) / self.sigma) / stats.norm.cdf((self.upper - self.mu) / self.sigma)
            return float(1 - F(t))
        return float(stats.skewnorm(self.shape, loc=self.mu, scale=self.sigma).sf(t))

    def sample(self, rng, size, shift):
        """Draw log10 loads with the location moved by `shift` (log10 units)."""
        m = self.mu + shift
        if self.kind == 'normal':
            return rng.normal(m, self.sigma, size)
        if self.kind == 'truncated':   # the whole distribution, upper limit included, moves by `shift`
            b = (self.upper - self.mu) / self.sigma
            u = rng.random(size) * stats.norm.cdf(b)
            return m + self.sigma * stats.norm.ppf(np.clip(u, 1e-300, None))
        if self.kind == 'zinormal':
            x = rng.normal(m, self.sigma, size)
            x[rng.random(size) < self.pi] = -np.inf    # structural zero
            return x
        return stats.skewnorm.rvs(self.shape, loc=m, scale=self.sigma, size=size, random_state=rng)


def mwu_counts(ca, cb):
    """Two-sided Mann-Whitney p values from counts per ordered category (rows are replicates)."""
    na, nb = ca.sum(1), cb.sum(1); N = na + nb
    t = ca + cb
    below = np.cumsum(t, 1) - t
    R1 = (ca * (below + (t + 1) / 2)).sum(1)
    T = (t ** 3 - t).sum(1)
    U1 = R1 - na * (na + 1) / 2
    U = np.maximum(U1, na * nb - U1)
    sd = np.sqrt(na * nb / 12 * ((N + 1) - T / (N * (N - 1))))
    with np.errstate(invalid='ignore', divide='ignore'):
        z = (U - na * nb / 2 - 0.5) / sd
        p = np.where(sd > 0, np.minimum(1, 2 * stats.norm.sf(z)), 1.0)
    return p


class FisherCache:
    def __init__(self, n1, n2):
        self.n1, self.n2, self.c = n1, n2, {}

    def p(self, xb, xa):
        out = np.empty(len(xb))
        for i, (b, a) in enumerate(zip(xb, xa)):
            key = (int(b), int(a))
            if key not in self.c:
                if (a == self.n1 and b == self.n2) or (a == 0 and b == 0):
                    self.c[key] = 1.0
                else:
                    self.c[key] = stats.fisher_exact([[b, self.n2 - b], [a, self.n1 - a]])[1]
            out[i] = self.c[key]
        return out


def counts(x, cuts):
    k = np.digitize(x, cuts)   # number of bounds <= x, as in the tool
    K = len(cuts) + 1
    return np.stack([(k == j).sum(1) for j in range(K)], 1)


def power(model, n1, n2, shift, reps=2000, rng=None, alpha=0.05, cuts4=CUTS4, cuts7=CUTS7, batch=2000):
    """Power of the five outcomes for groups shifted by -shift/2 and +shift/2 (log10 units)."""
    rng = rng if rng is not None else np.random.default_rng(1)
    h = dict.fromkeys(OUTCOMES, 0)
    fc = FisherCache(n1, n2)
    done = 0
    while done < reps:
        r = min(batch, reps - done); done += r
        a = model.sample(rng, (r, n1), -shift / 2); b = model.sample(rng, (r, n2), shift / 2)
        ga, gb = (a >= cuts4[0]).sum(1), (b >= cuts4[0]).sum(1)
        ta, tb = (a >= cuts4[-1]).sum(1), (b >= cuts4[-1]).sum(1)
        h['binary'] += int((fc.p(gb, ga) < alpha).sum())
        h['binaryTop'] += int((fc.p(tb, ta) < alpha).sum())
        h['ordinal'] += int((mwu_counts(counts(b, cuts4), counts(a, cuts4)) < alpha).sum())
        h['extended'] += int((mwu_counts(counts(b, cuts7), counts(a, cuts7)) < alpha).sum())
        ac, bc = np.where(np.isfinite(a), a, ZERO_LOAD), np.where(np.isfinite(b), b, ZERO_LOAD)
        with np.errstate(invalid='ignore', divide='ignore'):
            p = stats.ttest_ind(bc, ac, axis=1, equal_var=False).pvalue
        h['continuous'] += int((np.nan_to_num(p, nan=1.0) < alpha).sum())
    return {k: v / reps for k, v in h.items()}


def required_n(model, shift, target=0.8, grid=(10, 15, 20, 30, 40, 60, 80, 100, 150, 200, 300, 500, 800), reps=2000, seed=41, steps=7):
    """Smallest equal group size reaching the target power: grid search, then bisection with common seeds."""
    pw = {g: power(model, g, g, shift, reps, np.random.default_rng(seed)) for g in grid}
    need = {}
    for k in OUTCOMES:
        need[k] = None
        for i, g in enumerate(grid):
            if pw[g][k] >= target:
                if i == 0:
                    need[k] = g; break
                a, b = grid[i - 1], g
                for _ in range(steps):
                    if b - a <= 1: break
                    m = int(round((a + b) / 2))
                    if power(model, m, m, shift, reps, np.random.default_rng(seed + 100))[k] >= target: b = m
                    else: a = m
                need[k] = b; break
    return need, pw
