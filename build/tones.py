# -*- coding: utf-8 -*-
"""V3 colourways. Source of truth stays assets/v4/v4.css (sage). This script writes
assets/v4/v4-olive.css (Cream + Olive) and assets/v4/v4-charcoal.css (Marble-grey + Charcoal)
by re-toning every sage colour, and makes the matching stone-paper textures in assets/gen/.
Run:  python3 build/tones.py   (then python3 build/build.py 3)"""
import os, re, colorsys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, 'assets', *p)

# ── textures: keep the petal-paper relief, change the colour ──
def tone_paper(src, dst, rgb, detail=1.0, size=None, seamless=False):
    im = Image.open(src).convert('RGB')
    if size: im = im.resize((size, size), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    lum = a @ np.array([.299, .587, .114], np.float32)
    d = (lum - lum.mean()) / (lum.std() + 1e-6) * .085 * detail          # relief, mean 0
    base = np.array(rgb, np.float32)[None, None, :] / 255
    out = np.clip(base * (1 + d[..., None] * 1.15), 0, 1)
    if seamless:   # light bands run taller than one tile: blend the bottom into the top so it repeats without a line
        k = out.shape[0] // 6
        w = np.linspace(0, 1, k, dtype=np.float32)[:, None, None]
        out[-k:] = out[-k:] * (1 - w) + out[:k] * w
        out = out[k:]                                                        # the end now runs on into the new first row
    Image.fromarray((out * 255).astype(np.uint8)).save(dst, 'WEBP', quality=86, method=6)

PAPERS = {  # name: (rgb, relief)
    'olive':    ((92, 97, 74), .72),    # NN entrance wall, keeps the roses
    'cream':    ((244, 242, 235), .34),   # near-white, the faintest olive warmth; roses just visible
    'graphite': ((72, 70, 67), .8),      # DHA entrance, lifted a little
    'marble':   ((241, 241, 239), .34),   # near-white marble
}

def edge_mask(w=1600, h=400):
    """The join between a dark and a light band: one long, soft fade along a slow curve, with no edge anywhere in it.
    Dithered, so it never shows steps. Both strips tile sideways."""
    x = np.arange(w, dtype=np.float32)[None] / w * 2 * np.pi; y = (np.arange(h, dtype=np.float32)[:, None] + .5) / h
    env = np.sin(np.pi * y) ** 1.2                                               # flat at both ends, so it meets plain stone
    t = np.clip(y + env * (.075 * np.sin(x + .6) + .03 * np.sin(2 * x + 2.1)), 0, 1)
    a = t * t * t * (t * (t * 6 - 15) + 10)
    a = a + np.random.default_rng(2).uniform(-.5, .5, (h, w)).astype(np.float32) / 255 * (a > .004) * (a < .996)
    for name, al in (('band-edge-top.webp', a), ('band-edge-bot.webp', np.roll(a[::-1, ::-1], w // 3, axis=1))):
        o = np.zeros((h, w, 4), np.uint8); o[..., 3] = np.round(np.clip(al, 0, 1) * 255).astype(np.uint8)
        Image.fromarray(o, 'RGBA').save(A('gen', name), 'WEBP', quality=50, alpha_quality=90, method=6)

# ── stylesheet re-tone ──
def hx(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
SAGE = lambda h, s, l: 0.33 <= h <= 0.50 and s < 0.55          # V3's greens / sage greys
def retone(rgb, tone):
    r, g, b = [x / 255 for x in rgb]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if not SAGE(h, s, l) or s < 0.015:
        if tone == 'charcoal' and s < 0.02 and l < 0.5 and rgb != (0, 0, 0):   # neutral near-blacks: lift slightly
            l = min(1, l + 0.02)
            return tuple(round(x * 255) for x in colorsys.hls_to_rgb(h, l, s))
        return rgb
    if (abs(rgb[0] - 191) < 3 and abs(rgb[1] - 230) < 3 and abs(rgb[2] - 214) < 3) or (l > .7 and s > .25):
        return (226, 205, 152) if tone == 'olive' else (222, 205, 165)        # mint accent -> champagne gold
    if tone == 'olive':
        if l > .85: h, s = 45 / 360, min(s * 1.4, .35)                          # tints -> warm ivory
        else: h, s = 70 / 360, min(s * 1.25 + .02, .2)                           # sage -> olive
    else:
        if l > .85: h, s = 40 / 360, s * .35                                     # tints -> marble white
        else: h, s, l = 30 / 360, s * .22, min(1, l + (.035 if l < .45 else .015))  # sage -> warm graphite, a bit lighter
    return tuple(round(x * 255) for x in colorsys.hls_to_rgb(h, l, s))

def css_for(tone):
    src = open(A('v4', 'v4.css'), encoding='utf-8').read()
    def rep_hex(m):
        return '#%02x%02x%02x' % retone(hx(m.group(0)), tone)
    def rep_rgba(m):
        rgb = tuple(int(x) for x in m.group(2, 3, 4))
        return '%s(%d, %d, %d%s' % ((m.group(1),) + retone(rgb, tone) + (m.group(5),))
    out = re.sub(r'#[0-9a-fA-F]{6}\b', rep_hex, src)
    out = re.sub(r'(rgba?)\(\s*(\d+),\s*(\d+),\s*(\d+)(\s*[,)])', rep_rgba, out)
    dark, light = ('olive', 'cream') if tone == 'olive' else ('graphite', 'marble')
    out = out.replace('/assets/gen/v4-sage-paper-sm.webp', '/assets/gen/tone-%s-sm.webp' % dark).replace('/assets/gen/v4-sage-paper.webp', '/assets/gen/tone-%s.webp' % dark)
    for part in ('tone-extra.css', 'glass.css'):
        out += '\n' + open(A('v4', part), encoding='utf-8').read().replace('{{dark}}', dark).replace('{{light}}', light)
    return out

if __name__ == '__main__':
    src = A('gen', 'v4-sage-paper.webp')
    for name, (rgb, rel) in PAPERS.items():
        sl = name in ('cream', 'marble')
        tone_paper(src, A('gen', 'tone-%s.webp' % name), rgb, rel, seamless=sl)
        tone_paper(src, A('gen', 'tone-%s-sm.webp' % name), rgb, rel, 627, seamless=sl)
    edge_mask()
    for t in ('olive', 'charcoal'):
        open(A('v4', 'v4-%s.css' % t), 'w', encoding='utf-8').write(css_for(t))
    print('tones written')
