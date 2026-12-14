"""Draws the graphical abstract (SVG) from data/exhibits.json.  Usage: python tools/graphical_abstract.py out.svg"""
import json, sys, math
from scipy.stats import norm
d = json.load(open(__file__.rsplit('/', 2)[0] + '/data/exhibits.json'))
mu, sg = d['model']['mu'], d['model']['sigma']; now = d['now']; pr = d['precision']
INK, TEAL, GOLD, LT, BG = '#130A0B', '#125069', '#9E7A38', '#3A93AF', '#F2EEE6'
o = ['<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="800" viewBox="0 0 1500 800" font-family="Arial, Helvetica, sans-serif">',
     f'<defs><pattern id="g" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" stroke="{GOLD}" stroke-width="3"/></pattern></defs>',
     '<rect width="1500" height="800" fill="#fff"/>']
T = lambda x, y, s, size=26, w=400, fill=INK, anchor='start': o.append(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{anchor}">{s}</text>')
# column 1: the latent load and the top category
T(50, 58, 'Most samples are positive', 30, 700); T(50, 98, 'Counts stop at &gt; 300 colonies', 26)
X = lambda v: 50 + (v + 3) / 14 * 370; Y = lambda v: 440 - 200 * math.exp(-((v - mu) ** 2) / (2 * sg * sg))
t2 = math.log10(300.5); xs = [-3 + i * 0.05 for i in range(281)]
o.append('<path d="M' + ' L'.join(f'{X(v):.1f} {Y(v):.1f}' for v in xs) + f'" fill="none" stroke="{TEAL}" stroke-width="3.5"/>')
hx = [v for v in xs if v >= t2]
o.append(f'<path d="M{X(t2):.1f} 440 ' + ' '.join(f'L{X(v):.1f} {Y(v):.1f}' for v in [t2] + hx) + f' L{X(11):.1f} 440 Z" fill="url(#g)" stroke="none"/>')
o.append(f'<line x1="{X(t2):.1f}" x2="{X(t2):.1f}" y1="210" y2="440" stroke="{INK}" stroke-width="2.5" stroke-dasharray="7 6"/>')
o.append(f'<line x1="50" x2="420" y1="440" y2="440" stroke="{INK}" stroke-width="2.5"/>')
T(X(t2), 474, '300', 24, 400, INK, 'middle'); T(X(mu) + 10, 205, f"{d['model']['shares4'][3] * 100:.1f}%", 40, 700, GOLD, 'middle')
T(50, 520, 'Group differences sit above', 24); T(50, 552, 'the top category', 24)
# column 2: power by outcome
T(500, 58, 'Power at 49 per group', 34, 700); T(500, 98, 'Two equal groups, about 1 log10 apart', 24)
rows = [('Positive vs negative', 'binary', INK), ('Top category vs the rest', 'binaryTop', LT), ('4 ordered categories', 'ordinal', TEAL),
        ('+ 3 dilution categories', 'extended', GOLD), ('Uncensored count', 'continuous', LT)]
for i, (lab, k, c) in enumerate(rows):
    y = 150 + i * 102; T(500, y, lab, 24); o.append(f'<rect x="500" y="{y + 12}" width="330" height="36" fill="{BG}"/>')
    o.append(f'<rect x="500" y="{y + 12}" width="{max(4, 330 * now[k]):.1f}" height="36" fill="{c}"/>')
    v = now[k] * 100; T(846, y + 42, f'{v:.1f}%' if v < 1 else f'{v:.0f}%', 30, 700)
o.append(f'<line x1="{500 + 330 * 0.8}" x2="{500 + 330 * 0.8}" y1="128" y2="625" stroke="{INK}" stroke-width="2.5" stroke-dasharray="3 6"/>')
T(500 + 330 * 0.8, 655, '80% power', 22, 400, INK, 'middle')
# column 3: exposure input and the tool
T(1010, 58, 'Exposure input', 34, 700); T(1010, 98, 'If the normal model holds, 98 samples', 22)
for i, (lab, k, c) in enumerate([('4 categories', 'four', TEAL), ('+ 3 dilution categories', 'seven', GOLD)]):
    y = 128 + i * 128; o.append(f'<rect x="1010" y="{y}" width="440" height="108" rx="12" fill="#fff" stroke="{c}" stroke-width="3"/>')
    T(1032, y + 44, lab, 24); T(1032, y + 90, f"SE {pr[k]['seAM']:.1f} log10", 38, 700, c)
T(1010, 404, 'SE of the log10 arithmetic-mean density;', 22); T(1010, 432, 'the unseen tail shape still matters', 22)
o.append(f'<rect x="1010" y="470" width="440" height="150" rx="12" fill="#fff" stroke="{INK}" stroke-width="3"/>')
T(1032, 515, 'FomiteLab: open, in the browser', 24, 700); T(1032, 556, 'Plan: sample size by outcome', 24); T(1032, 592, 'Interpret: what a design could detect', 24)
o.append(f'<rect x="0" y="690" width="1500" height="110" fill="{GOLD}"/>')
T(750, 757, 'Analyse the categories, count beyond the top one, judge results against a stated margin', 31, 700, '#fff', 'middle')
o.append('</svg>'); open(sys.argv[1], 'w').write('\n'.join(o))
