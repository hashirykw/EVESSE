# -*- coding: utf-8 -*-
"""Variant 1 hero: the fair-skinned profile portrait, cut from its green studio backdrop and set on a blush-to-wine
background. Writes assets/img/hero-model.webp and -sm. The page shows it mirrored, so she faces the headline.
To use another photo: save it over those two files and re-map ZONES in assets/js/hero-lens.js.
Run from the repo root:  python3 build/art/hero_v1.py"""
import cv2, numpy as np
from PIL import Image
W, H, S = 2400, 1300, 1.12
src = np.asarray(Image.open('assets/lib/v4-profile.webp').convert('RGB'))
src = cv2.resize(src, None, fx=S, fy=S, interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
h, w = src.shape[:2]
r, g, b = src[..., 0], src[..., 1], src[..., 2]
lum = .299 * r + .587 * g + .114 * b
# the backdrop is the only thing greener than it is red; hair is dark, skin is red-led
bg = cv2.GaussianBlur(src, (0, 0), 1.0)
warm = np.clip((bg[..., 0] - bg[..., 1] + 9) / 12, 0, 1)
dark = np.clip((88 - lum) / 34, 0, 1)
a = np.maximum(warm, dark)
# keep only the figure: solid core, plus soft edges and loose hairs near it
core = (a > .6).astype(np.uint8)
core = cv2.morphologyEx(core, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(core)
core = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
ff = cv2.copyMakeBorder(core, 1, 0, 1, 1, cv2.BORDER_CONSTANT, value=0); m = np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8)
cv2.floodFill(ff, m, (ff.shape[1] - 1, 0), 2); holes = (ff[1:, 1:-1] != 2)
near = cv2.dilate(core, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
a = np.where(cv2.erode(holes.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0, 1, a * near)
a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), .8)
# pull the edge in a touch, round the hair where the photo's own frame cut it, and drop stray specks
a = np.clip((a - .28) / .62, 0, 1)
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
top = np.where(a[6] > .5)[0]; cx, hw = (top[0] + top[-1]) / 2, (top[-1] - top[0]) / 2 + 60
crown = 16 * np.minimum(1.6, np.abs(xx - cx) / hw) ** 2 + 5
a *= np.clip((yy - crown) / 12, 0, 1) ** .8
n, lab, st, _ = cv2.connectedComponentsWithStats((a > .15).astype(np.uint8))
a *= (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]))
# edge colours come from just inside the figure, so no green or grey rim is left
inner = cv2.erode((a > .97).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32)
num = cv2.GaussianBlur(src * inner[..., None], (0, 0), 7); den = cv2.GaussianBlur(inner, (0, 0), 7)[..., None]
near_in = num / np.maximum(den, 1e-4)
# loose hair: how see-through a strand is follows how dark it is against the backdrop, and it takes the hair's own brown
hair = cv2.GaussianBlur(((lum < 62) & (inner > 0)).astype(np.float32), (0, 0), 16) / np.maximum(cv2.GaussianBlur(inner, (0, 0), 16), 1e-3)
hair = np.clip((hair - .45) / .25, 0, 1) * (1 - inner)
strand = np.clip((112 - lum) / 62, 0, 1) ** 1.15
a = a * (1 - hair) + np.minimum(a, strand) * hair
k = np.clip(cv2.GaussianBlur(1 - inner, (0, 0), 1.6), 0, 1)[..., None] * (den > .002)
detail = (src - cv2.GaussianBlur(src, (0, 0), 7)).mean(2, keepdims=True)
fg = src * (1 - k) + (near_in + detail * .35) * k
fg *= np.array([1.03, 1.02, 1.09], np.float32)          # neutral light instead of the green room's yellow cast

# background, in file (un-mirrored) coordinates: light behind her on the left, wine on the right
X, Y = np.meshgrid(np.linspace(0, 1, W, dtype=np.float32), np.linspace(0, 1, H, dtype=np.float32))
stops = [(0, (238, 214, 203)), (.2, (244, 224, 213)), (.36, (226, 186, 174)), (.52, (148, 82, 82)), (.7, (74, 24, 32)), (1, (40, 12, 18))]
t = X + .05 * np.sin(Y * 3.1) + .03 * (Y - .5)
canvas = np.dstack([np.interp(t, [s[0] for s in stops], [s[1][k] for s in stops]) for k in range(3)]).astype(np.float32)
glow = np.exp(-(((X - .2) / .2) ** 2 + ((Y - .36) / .42) ** 2))[..., None]
canvas = canvas * (1 - .5 * glow) + np.array([255, 243, 236], np.float32) * .5 * glow
canvas = cv2.resize(cv2.GaussianBlur(cv2.resize(canvas, (W // 8, H // 8), interpolation=cv2.INTER_AREA), (0, 0), 11), (W, H), interpolation=cv2.INTER_CUBIC)
canvas *= (1 - .16 * np.clip((Y - .55) / .45, 0, 1))[..., None]
rng = np.random.default_rng(4); canvas += rng.normal(0, 1.5, (H, W, 1)).astype(np.float32)

x0, y0 = 0, H - h + 2
ww = min(w, W - x0); hh = H - y0
A = a[:hh, :ww, None]
canvas[y0:y0 + hh, x0:x0 + ww] = canvas[y0:y0 + hh, x0:x0 + ww] * (1 - A) + fg[:hh, :ww] * A
out = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8))
out.save('assets/img/hero-model.webp', quality=88, method=6)
out.resize((1200, 650), Image.LANCZOS).save('assets/img/hero-model-sm.webp', quality=84, method=6)
