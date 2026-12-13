# Renders the treatments stack demo (lab/services.html) from build/content.py — one hollow word per major treatment group,
# modelled on the Nexlyr "What we do, in five words" cards. Run: python3 build/lab.py
import os, sys, html
sys.path.insert(0, os.path.dirname(__file__)); import content as C
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
e = html.escape
# category -> (word, tagline, Evessé's own photo, focal point)
WORDS = {
    'skin':        ('Glow',    'Skin that looks rested and lit from within.',          'img/skin-macro',                  '40% 50%'),
    'concerns':    ('Clear',   'Scars, pigment and pores — diagnosed, then treated.',  'lib/q-switch-laser-saba-hamid-c', '50% 30%'),
    'injectables': ('Refine',  'Botox and fillers, placed by a dermatologist.',        'img/dr-injector',                 '35% 40%'),
    'lift':        ('Lift',    'Firmer, lifted skin — without surgery.',               'lib/hifu-with-patient-c',         '60% 45%'),
    'hair':        ('Restore', 'Hair loss treated from its cause.',                    'img/hair-exam',                   '40% 40%'),
    'body':        ('Sculpt',  'Fat reduction and contouring that shows.',             'img/room-bed',                    '55% 55%'),
    'wellness':    ('Renew',   'Private care, led by women doctors.',                  'lib/lumiere-room-door',           '50% 50%'),
    'surgical':    ('Reshape', 'Surgical refinement, planned with care.',              'img/dr-desk',                     '50% 28%'),
}
N = len(C.CATEGORIES)
cards = []
for i, (k, name, desc) in enumerate(C.CATEGORIES):
    word, tag, im, pos = WORDS[k]
    tx = [t for t in C.TREATMENTS if t['cat'] == k]
    chips = ''.join(f'<a href="/v4/treatments/{t["slug"]}.html">{e(t["name"])}</a>' for t in tx[:4])
    letters = ''.join(f'<span class="tw__l"><span class="o">{ch}</span><span class="f">{ch}</span></span>' for ch in word.upper()) + '<span class="tw__l tw__dot"><span class="o">.</span><span class="f">.</span></span>'
    cards.append(f'''<article class="tw__card" style="--i:{i}">
      <img class="tw__bg" src="/assets/{im}.webp" alt="" style="object-position:{pos}" {'loading="eager"' if i < 2 else 'loading="lazy"'} decoding="async">
      <i class="tw__veil" aria-hidden="true"></i><i class="tw__shade" aria-hidden="true"></i>
      <div class="tw__top"><span class="tw__label">{e(name)}</span><span class="tw__n">{i + 1:02d} / {N:02d}</span></div>
      <h3 class="tw__word" style="--len:{len(word) + 1}" aria-label="{e(word)}">{letters}</h3>
      <div class="tw__foot">
        <div class="tw__copy"><b>{e(tag)}</b><p>{e(desc)} {len(tx)} treatments, every plan made by Dr Faria.</p></div>
        <div class="tw__act"><div class="tw__chips">{chips}</div><a class="tw__go" href="/v4/treatments.html#{k}">Explore {e(name.lower())}<i aria-hidden="true">→</i></a></div>
      </div>
    </article>''')
page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Treatments in eight words — design demo · Evessé</title>
<meta name="robots" content="noindex">
<link rel="preload" href="/assets/fonts/bodoni-moda.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/jost.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/lab/services.css">
</head>
<body>
<header class="tw-intro"><p class="tw-tag">Design demo · for approval</p><p class="tw-lede">Scroll down — each card stacks on the last, and its word fills in as it arrives.</p></header>
<section class="tw" aria-labelledby="tw-h">
  <h2 id="tw-h" class="tw__h"><span>everything we do,</span>in eight words.</h2>
  <div class="tw__list">{''.join(cards)}</div>
</section>
<footer class="tw-outro"><p>End of demo — approve it and it goes into the home page in place of the signature treatments.</p><a href="/v4/">Back to the V4 home page</a></footer>
<script src="/assets/vendor/lenis.min.js" defer></script>
<script src="/assets/lab/services.js" defer></script>
</body>
</html>
'''
open(os.path.join(ROOT, 'lab', 'services.html'), 'w').write(page)
print('built lab/services.html')
