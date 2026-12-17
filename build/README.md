# Evessé — four design variants

| Variant | Where | Look |
|---|---|---|
| 1 · Current | `/` | The original wine-and-gold design. Its pages are templates in `templates/v1/src`, so its facts come from `content.py` too |
| 2 · Blush Bloom | `/v2/` | Blush glass, 3D flowers, extruded headline, falling petals |
| 3 · Sage Glass | `/v3/` | Sage petal paper, glass, Bodoni. Design kept as it was on 14 Dec (`templates/v3`, `ev-core-v3.js`, `v4-v3.js`); its facts and wording follow variant 4 |
| 4 · Olive & Charcoal | `/v4/` | Built from the sage-glass templates (`templates/v4`): Cream + Olive and Marble-grey + Charcoal colourways (`build/tones.py`), Dr Faria's 18 Dec changes |

Every variant has: Home, Treatments (filter + search), 41 treatment pages, Dr Faria, Clinics, Celebrities, Gallery (VERZISH fanned deck + full masonry), Media, Book, Privacy, 404.
The switcher (bottom-left) keeps you on the same page when you change variant.

## Editing content

All facts live in `build/content.py` — treatments, branches, phone numbers, celebrities, media, gallery sets, FAQs.
Change a fact there once, then rebuild:

```
python3 build/build.py          # all variants
python3 build/build.py 3        # just variant 3
```

Templates are in `build/templates/` (`pages/` is shared by variants 2–4; `v2/`, `v3/`, `v4/` hold each home page, footer and loader; `v1/` holds the new variant-1 pages).

## Shared engine — `assets/shared/ev-core.js`

Lenis + GSAP ScrollTrigger, variant switcher, themed dropdowns and listboxes, concierge chat (quote flow → name / phone / email → WhatsApp to the chosen branch), nearest-branch finder (geolocation once, or area list), fanned gallery + lightbox, rising card stack, hollow text that fills on scroll, accordions, booking form → WhatsApp.

Sound is off by default (speaker in the nav). Cues are synthesised with WebAudio — felt tap, two-note glass chime, low swell; variant 3 adds paper rustle and wax-seal press, variant 4 a liquid plip. No whooshes.

## To confirm with Dr Faria before launch

- Celebrity names and photos (consent), and which interiors belong to which branch
- Opening hours for both clinics, exact map pins (current coordinates are area-level, used only to compare distance)
- Google rating, if she wants it shown (V3 "wall of seals" is ready for it)
- Surgeons for the surgical pages
- 323 treatments are quoted everywhere, but only 41 are listed on the site — add the rest to `content.py` when she sends the list
- "FDA-approved devices" — which devices, and which clearance each one has
- "American Board Certified" — the name of the board

## Variant 4: light and dark bands

Every page opens light (navbar, hero and first band are one near-white sheet), then strictly alternates. A section is light when it has the class `v4lt`; `_clinics.html`, `_reviews.html` and `promo()` take it from `lt`. The joins are long soft fades (`assets/gen/band-edge-*.webp`, made by `build/tones.py`); their length is `--feather` in `assets/v4/tone-extra.css`. The glass finish (cards, photo frames, captions, keys, navbar) and the dark shading in the heroes live in `assets/v4/glass.css`; computers get a live blur, phones a denser fill without it. After editing `v4.css`, `tone-extra.css` or `glass.css`, run `python3 build/tones.py`, then `python3 build/build.py`.

## Variant 1: hero model

`build/art/hero_v1.py` writes `assets/img/hero-model.webp`. To change the model, replace that file and its `-sm` copy, then re-map `ZONES` in `assets/js/hero-lens.js`.
