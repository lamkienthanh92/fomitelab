"""Cut the interface artwork out of the three source sheets in art/sources/.

Icons: each tile is found from the white gutters, the artwork inside it is located,
and a square tile is re-cut around it (same relative padding for every icon), its
background flattened to one colour, scaled to 96 px and given rounded corners.
Illustrations: each cell of the 3 x 2 sheet is trimmed, and the white background
connected to the border is made transparent (edges un-blended from white).

    python3 tools/slice_art.py            # writes src/art/*.webp and art/contact_sheet.png
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC, OUT = os.path.join(ROOT, 'art', 'sources'), os.path.join(ROOT, 'src', 'art')
ICON_PX, RADIUS = 96, 0.22

SHEET1 = ('sheet1_navigation_icons.png', 4, 4, [
    'plan-study', 'interpret-results', 'reproduce-paper', 'counts-look',
    'difference-matters', 'category-bounds', 'power-curve', 'write-protocol',
    'paste-counts', 'ordered-compare', 'delta-to-shift', 'latent-load',
    'ceiling', 'exposure', 'dilution-series', 'method-checked'])
SHEET2 = ('sheet2_status_icons.png', 4, 3, [
    'reading-detected', 'reading-within', 'reading-inconclusive', 'near-ceiling',
    'outcome-binary', 'outcome-top', 'outcome-ordinal', 'outcome-extended',
    'outcome-continuous', 'checks-passed', 'warning', 'swab-bottle'])
SHEET3 = ('sheet3_illustrations.png', 3, 2, [
    'ill-start', 'ill-paste', 'ill-saturation', 'ill-dilution', 'ill-error', 'ill-paper'])


def runs(profile, thr, min_len):
    """Index ranges where profile > thr, at least min_len long."""
    on = profile > thr
    out, start = [], None
    for i, v in enumerate(np.append(on, False)):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start >= min_len:
                out.append((start, i))
            start = None
    return out


def tiles(a, ncol, nrow):
    nonwhite = (a.min(axis=2) < 246)
    cols = runs(nonwhite.mean(axis=0), 0.25, 40)
    rows = runs(nonwhite.mean(axis=1), 0.25, 40)
    if len(cols) != ncol or len(rows) != nrow:
        sys.exit(f'expected {ncol} x {nrow} tiles, found {len(cols)} x {len(rows)}')
    return [(x0, x1, y0, y1) for (y0, y1) in rows for (x0, x1) in cols]


def rounded_mask(px, r):
    big = Image.new('L', (px * 4, px * 4), 0)
    ImageDraw.Draw(big).rounded_rectangle([0, 0, px * 4 - 1, px * 4 - 1], radius=int(r * px * 4), fill=255)
    return big.resize((px, px), Image.LANCZOS)


def cut_icons(sheet, ncol, nrow, names, bg_all):
    a = np.asarray(Image.open(os.path.join(SRC, sheet)).convert('RGB')).astype(np.int16)
    found = []
    for (x0, x1, y0, y1), name in zip(tiles(a, ncol, nrow), names):
        ins = 6
        t = a[y0 + ins:y1 - ins, x0 + ins:x1 - ins]
        ring = np.concatenate([t[4:12].reshape(-1, 3), t[-12:-4].reshape(-1, 3), t[:, 4:12].reshape(-1, 3), t[:, -12:-4].reshape(-1, 3)])
        bg = np.median(ring, axis=0)
        diff = np.abs(t - bg).max(axis=2)
        art = (diff > 30) & (t.min(axis=2) < 215)  # not the white tile corners
        lab, n = ndi.label(ndi.binary_opening(art, iterations=1) | (diff > 80))
        sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.flatnonzero(sizes >= 12))
        ys, xs = np.nonzero(keep)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        side = int(round(max(bx1 - bx0, by1 - by0) * 1.30))
        H, W = t.shape[:2]
        side = min(side, H, W)
        cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
        sx = int(round(min(max(cx - side / 2, 0), W - side)))
        sy = int(round(min(max(cy - side / 2, 0), H - side)))
        crop = t[sy:sy + side, sx:sx + side].copy()
        d = np.abs(crop - bg).max(axis=2)
        # flatten the tile background to one shared colour; blend the near-background band
        w = np.clip((d - 6) / 18.0, 0, 1)[..., None]
        crop = (crop * w + bg_all * (1 - w))
        img = Image.fromarray(np.clip(crop, 0, 255).astype(np.uint8), 'RGB').resize((ICON_PX, ICON_PX), Image.LANCZOS).convert('RGBA')
        img.putalpha(rounded_mask(ICON_PX, RADIUS))
        img.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=90, method=6)
        found.append((name, tuple(int(v) for v in bg), side))
    return found


def cut_illustrations(sheet, ncol, nrow, names):
    im = Image.open(os.path.join(SRC, sheet)).convert('RGB')
    a = np.asarray(im).astype(np.float32)
    H, W = a.shape[:2]
    cw, ch = W / ncol, H / nrow
    out = []
    for k, name in enumerate(names):
        c, r = k % ncol, k // ncol
        x0, x1, y0, y1 = int(c * cw), int((c + 1) * cw), int(r * ch), int((r + 1) * ch)
        cell = a[y0:y1, x0:x1]
        nonwhite = cell.min(axis=2) < 238
        lab, n = ndi.label(nonwhite)
        sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.flatnonzero(sizes >= 40))
        ys, xs = np.nonzero(keep)
        pad = 8
        bx0, bx1 = max(xs.min() - pad, 0), min(xs.max() + 1 + pad, cell.shape[1])
        by0, by1 = max(ys.min() - pad, 0), min(ys.max() + 1 + pad, cell.shape[0])
        crop = cell[by0:by1, bx0:bx1]
        # background = near-white region connected to the border
        near_white = crop.min(axis=2) >= 236
        lab2, _ = ndi.label(near_white)
        border = np.unique(np.concatenate([lab2[0], lab2[-1], lab2[:, 0], lab2[:, -1]]))
        bgm = np.isin(lab2, border[border > 0])
        fringe = ndi.binary_dilation(bgm, iterations=2) & ~bgm
        alpha = np.ones(crop.shape[:2], np.float32)
        alpha[bgm] = 0
        # un-blend the fringe from white (colour-to-alpha)
        fa = np.clip((255 - crop[fringe]).max(axis=1) / 255.0 / 0.93, 0.0, 1.0)
        col = crop[fringe]
        safe = np.maximum(fa, 1e-3)[:, None]
        crop = crop.copy()
        crop[fringe] = np.clip((col - (1 - safe) * 255) / safe, 0, 255)
        alpha[fringe] = fa
        rgba = np.dstack([crop, alpha * 255]).astype(np.uint8)
        img = Image.fromarray(rgba, 'RGBA')
        img.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=88, method=6)
        out.append((name, img.size))
    return out


def contact_sheet(names_icons, names_ill):
    pad, s = 18, 72
    cols = 8
    rows_i = (len(names_icons) + cols - 1) // cols
    Wd = cols * (s + pad) + pad
    ill = [Image.open(os.path.join(OUT, n + '.webp')) for n in names_ill]
    iw = 300
    ill = [im.resize((iw, int(im.height * iw / im.width)), Image.LANCZOS) for im in ill]
    ih = max(im.height for im in ill)
    Hd = pad + rows_i * (s + pad) + 2 * (ih + pad)
    out = []
    for bg in [(255, 255, 255), (15, 23, 25)]:
        sheet = Image.new('RGB', (max(Wd, 3 * (iw + pad) + pad), Hd), bg)
        for i, n in enumerate(names_icons):
            ic = Image.open(os.path.join(OUT, n + '.webp')).resize((s, s), Image.LANCZOS)
            x, y = pad + (i % cols) * (s + pad), pad + (i // cols) * (s + pad)
            sheet.paste(ic, (x, y), ic)
        y0 = pad + rows_i * (s + pad)
        for i, im in enumerate(ill):
            x, y = pad + (i % 3) * (iw + pad), y0 + (i // 3) * (ih + pad)
            sheet.paste(im, (x, y), im)
        out.append(sheet)
    both = Image.new('RGB', (out[0].width, out[0].height * 2))
    both.paste(out[0], (0, 0)); both.paste(out[1], (0, out[0].height))
    return both


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    BG = np.array([226, 238, 241], np.float32)  # shared tile colour (median of the source tiles, see printout)
    f1 = cut_icons(*SHEET1, BG)
    f2 = cut_icons(*SHEET2, BG)
    for name, bg, side in f1 + f2:
        print(f'{name:22s} tile bg {bg}  crop {side}px')
    ill = cut_illustrations(*SHEET3)
    for name, size in ill:
        print(f'{name:22s} {size[0]} x {size[1]}')
    icons = [n for n, _, _ in f1 + f2]
    contact_sheet(icons, [n for n, _ in ill]).save(os.path.join(ROOT, 'art', 'contact_sheet.png'))
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'{len(os.listdir(OUT))} files, {total / 1024:.0f} KB')
