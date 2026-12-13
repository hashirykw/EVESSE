# Renders the services-stack demo (lab/services.html) from build/content.py. Run: python3 build/lab.py
import os, sys, html
sys.path.insert(0, os.path.dirname(__file__)); import content as C
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTO = {  # Evessé's own photographs of each kind of service (clean crops, no post text), with the focal point
    'skin': ('lib/neha-yousuf-at-evesse-c', 'A skin treatment client at Evessé', '50% 30%'),
    'concerns': ('lib/q-switch-laser-close-c', 'Q-switch carbon laser for pigmentation', '50% 40%'),
    'injectables': ('img/dr-injector', 'Dr Faria preparing an injectable', '30% 50%'),
    'lift': ('lib/hifu-with-patient-c', 'HIFU skin tightening in progress', '45% 50%'),
    'hair': ('img/hair-exam', 'A hair and scalp examination', '45% 50%'),
    'body': ('lib/laser-room-c', 'The laser and body suite', '60% 50%'),
    'wellness': ('lib/pink-scrubs-consultation', 'A private consultation with a woman doctor', '50% 45%'),
    'surgical': ('img/dr-desk', 'Surgical consultation with Dr Faria', '50% 35%'),
}
e = html.escape
cards, words, rail = [], [], []
for i, (k, name, desc) in enumerate(C.CATEGORIES):
    im, alt, pos = PHOTO[k]
    tx = [t for t in C.TREATMENTS if t['cat'] == k][:4]
    pills = ''.join(f'<a href="/v4/treatments/{t["slug"]}.html">{e(t["name"])}</a>' for t in tx)
    count = sum(1 for t in C.TREATMENTS if t['cat'] == k)
    cards.append(f'''<article class="sv__card" style="--i:{i}">
      <img src="/assets/{im}.webp" alt="{e(alt)}" style="object-position:{pos}" {'loading="eager"' if i < 2 else 'loading="lazy"'} decoding="async">
      <i class="sv__shade" aria-hidden="true"></i>
      <div class="sv__glass">
        <div class="sv__top"><span class="sv__live"><i></i>{i + 1:02d} / {len(C.CATEGORIES):02d}</span><span class="sv__count">{count} treatments</span></div>
        <h3>{e(name)}</h3>
        <p>{e(desc)}</p>
        <div class="sv__pills">{pills}</div>
        <a class="sv__go" href="/v4/treatments.html#{k}">Explore {e(name.lower())} <b aria-hidden="true">→</b></a>
      </div>
    </article>''')
    fs = min(12.5, 165 / max(len(name), 1))
    words.append(f'<div class="sv__word" style="--fs:{fs:.2f}vw" aria-hidden="true"><span class="o">{e(name)}</span><span class="f">{e(name)}</span></div>')
    rail.append(f'<li><i>{i + 1:02d}</i><span>{e(name)}</span></li>')
page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Services stack — design demo · Evessé</title>
<meta name="robots" content="noindex">
<link rel="preload" href="/assets/fonts/bodoni-moda.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/jost.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/lab/services.css">
</head>
<body>
<header class="sv-intro">
  <p class="sv-tag">Design demo · for approval</p>
  <h1><span>every service at</span>Evessé</h1>
  <p class="sv-lede">Scroll — each service rises into the stack, and its name fills in as it lands.</p>
</header>
<section class="sv" style="--n:{len(cards)}" aria-label="Services">
  <div class="sv__pin">
    <div class="sv__track">{''.join(words)}</div>
    <div class="sv__stack">{''.join(cards)}</div>
    <ol class="sv__rail" aria-hidden="true">{''.join(rail)}<b class="sv__bar"><i></i></b></ol>
  </div>
</section>
<footer class="sv-outro"><p>End of demo — approve it and it goes into the home page in place of the signature treatments.</p><a href="/v4/">Back to the V4 home page</a></footer>
<script src="/assets/vendor/lenis.min.js" defer></script>
<script src="/assets/lab/services.js" defer></script>
</body>
</html>
'''
open(os.path.join(ROOT, 'lab', 'services.html'), 'w').write(page)
print('built lab/services.html')
