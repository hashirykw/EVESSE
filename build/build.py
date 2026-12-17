# -*- coding: utf-8 -*-
"""Generates every page of variants 2, 3 and 4 (/v2/, /v3/, /v4/) plus the new variant-1 pages.
Run from the repo root:  python3 build/build.py"""
import json, os, re, sys, hashlib
from jinja2 import Environment, FileSystemLoader, select_autoescape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'build'))
import content as C

env = Environment(loader=FileSystemLoader(os.path.join(ROOT, 'build', 'templates')),
                  autoescape=select_autoescape(['html']), trim_blocks=True, lstrip_blocks=True)

def exists(rel):
    return os.path.exists(os.path.join(ROOT, 'assets', rel))

# Variant 2 only: outdated photos (old moss wall, old pharmacy shelves, blurry certificates) are swapped for
# the new clinic photography, and dropped from V2's gallery sets. Other variants are untouched.
V2_SWAP = {
    'lib/dha-reception-moss-wall-c': 'lib/dha-stone-wall-reception', 'lib/dha-reception-moss-wall': 'lib/dha-stone-wall-reception',
    'lib/gold-sign-moss-wall': 'lib/dha-gold-plaque', 'lib/green-kurta-moss-wall-dha': 'img/dr-reception',
    'lib/skincare-pharmacy-shelves-c': 'lib/nn-skincare-pharmacy', 'lib/skincare-pharmacy-shelves': 'lib/nn-skincare-pharmacy',
    'lib/certificates-wall': 'lib/dha-consultation-room', 'lib/laser-room-c': 'lib/dha-laser-suite', 'lib/laser-room': 'lib/dha-laser-suite',
}
V2_DROP = {'lib/green-kurta-moss-wall-dha', 'lib/dha-reception-moss-wall', 'lib/dha-reception-moss-wall-c', 'lib/skincare-pharmacy-shelves-c',
           'lib/certificates-wall', 'lib/gold-sign-moss-wall'}
CUR = {'v': None}

def img(p, small=False):
    if CUR['v'] == '2':
        p = V2_SWAP.get(p, p)
    if small and exists(p + '-sm.webp'):
        return '/assets/' + p + '-sm.webp'
    return '/assets/' + p + '.webp'

def ver(rel):
    with open(os.path.join(ROOT, rel.lstrip('/')), 'rb') as f:
        return rel + '?v=' + hashlib.md5(f.read()).hexdigest()[:8]

env.globals.update(img=img, ver=ver, C=C, exists=exists)
env.filters['tel'] = lambda p: '+92' + re.sub(r'\D', '', p)[1:]
env.filters['tojs'] = lambda o: json.dumps(o, ensure_ascii=False).replace('</', '<\\/')

CAT = {k: (n, d) for k, n, d in C.CATEGORIES}
TX = C.TREATMENTS
BY = {t['slug']: t for t in TX}

# Public variants: number = folder = template set (build/templates/v2, v3, v4).
# 'look' is the design family the shared partials switch on: variant 3 (Sage Glass) keeps its own templates and
# scripts (ev-core-v3.js, v4-v3.js) but is drawn with the same sage-glass family as variant 4.
VARIANTS = {
    '2': dict(name='Blush Bloom', sub='Pink · 3D flowers', swatch='linear-gradient(135deg,#f6d3d6,#e98aa6)'),
    '3': dict(name='Sage Glass', sub='Sage paper · glass · Bodoni', swatch='linear-gradient(135deg,#9aa9a3,#3c4542)', look='4',
              core='/assets/shared/ev-core-v3.js', css=['/assets/v4/v4.css', '/assets/v4/v3-extra.css'], js='/assets/v4/v4-v3.js'),
    '4': dict(name='Olive & Charcoal', sub='Cream + olive · marble + charcoal', swatch='linear-gradient(135deg,#e9e0cd,#5c614a)'),
}
ALLV = [('1', 'Current site', 'The original build', 'linear-gradient(135deg,#2c3b2f,#c9a86a)')] + \
       [(k, v['name'], v['sub'], v['swatch']) for k, v in VARIANTS.items()]

def ev_data(v, base):
    return {
        'base': base, 'assets': '/assets/',
        'branches': C.BRANCHES, 'areas': C.AREAS,
        'cats': {k: n for k, n, _ in C.CATEGORIES},
        'treatments': [{'slug': t['slug'], 'name': t['name'], 'cat': t['cat'], 'tag': t.get('tag', ''), 'card': t.get('card', ''),
                        'chips': [list(c) for c in t.get('chips', [])], 'facts': [[k, (v if len(v) < 260 else v[:257].rsplit(' ', 1)[0] + '…')] for k, v in t.get('facts', [])]} for t in TX],
        'faqs': [list(f) for f in C.FAQS],
        'doctor': {'name': C.DOCTOR['name'], 'title': C.DOCTOR['title'], 'years': C.DOCTOR['years'], 'timeline': [list(x) for x in C.DOCTOR['timeline']], 'roles': C.DOCTOR['roles']},
        'gallery': [{'label': lab, 'key': key, 'items': [[p, cap] for p, cap in items]} for lab, key, items in C.GALLERY],
        'chat': {
            '2': {'hello': 'Hello, lovely. I’m the Evessé concierge — I’ll help you find the right treatment with Dr Faria Khan and arrange a personalised quote.'},
            '3': {'hello': 'Welcome to Evessé. Tell me what your skin needs, and I’ll prepare a personalised quote for Dr Faria’s team.'},
            '4': {'hello': 'Welcome to Evessé. In a few questions I’ll match you to the right treatment and arrange your personalised quote.'},
        }.get(v, {}),
    }

def write(path, html):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    html = re.sub(r'\n\s*\n+', '\n', html)
    with open(full, 'w', encoding='utf-8') as f:
        f.write(html)

PAGES = [
    # (template, out path, key, title, description)
    ('home.html', 'index.html', 'home', 'Evessé by Dr. Faria Khan — Dermatologist & Aesthetic Clinic, Karachi',
     'Evessé Skin & Aesthetic Clinic by Dr. Faria Khan, Consultant Dermatologist. Two Karachi locations: DHA Phase 6 and North Nazimabad.'),
    ('treatments.html', 'treatments.html', 'treatments', 'Treatments — Evessé by Dr. Faria Khan',
     'Every treatment at Evessé — skin, injectables, lasers, lifting, hair, body and wellness — planned by a dermatologist.'),
    ('about.html', 'about.html', 'about', 'Dr. Faria Khan — Consultant Dermatologist | Evessé',
     'Dow MBBS, dermatology at PNS Shifa, superspecialty at Aga Khan University. Assistant Professor & HOD at KMDC, founder of Evessé.'),
    ('clinics.html', 'clinics.html', 'clinics', 'Our locations — DHA Phase 6 & North Nazimabad | Evessé',
     'Evessé in Karachi: DHA Flagship, opposite Defence Gold Souq, and North Nazimabad Flagship, above Ahbab Sweets. Directions, WhatsApp and phone numbers.'),
    ('celebrities.html', 'celebrities.html', 'celebrities', 'Faces who trust Evessé | Evessé by Dr. Faria',
     'Actresses and public figures who have visited Evessé by Dr. Faria Khan.'),
    ('gallery.html', 'gallery.html', 'gallery', 'Gallery — inside Evessé | Evessé by Dr. Faria',
     'Inside both Evessé clinics: interiors, events, Dr Faria and the team.'),
    ('media.html', 'media.html', 'media', 'In the media — Dr. Faria Khan on TV & podcasts | Evessé',
     'Dr Faria Khan on ARY Digital, AAJ News, Samaa TV and podcasts.'),
    ('book.html', 'book.html', 'book', 'Book a consultation | Evessé by Dr. Faria',
     'Book a consultation at Evessé DHA Phase 6 or North Nazimabad by WhatsApp, phone or our concierge.'),
    ('privacy.html', 'privacy.html', 'privacy', 'Privacy | Evessé by Dr. Faria', 'How Evessé handles your information.'),
    ('404.html', '404.html', '404', 'Page not found | Evessé', 'This page could not be found.'),
]

def build_variant(pub):
    base = '/v%s/' % pub
    v = VARIANTS[pub].get('look', pub)
    CUR['v'] = pub
    EVD = ev_data(v, base)
    if pub == '2':
        EVD['gallery'] = [dict(g, items=[[V2_SWAP.get(p, p), c] for p, c in g['items'] if p not in V2_DROP]) for g in EVD['gallery']]
    ctx = dict(v=v, vpub=pub, tset='v' + pub, V=VARIANTS[pub], base=base, ALLV=ALLV, CAT=CAT, TX=TX, BY=BY,
               EV=EVD, year=2026, V2_DROP=V2_DROP)
    for tpl, out, key, title, desc in PAGES:
        t = env.get_template('v%s/%s' % (pub, tpl)) if os.path.exists(os.path.join(ROOT, 'build/templates/v%s/%s' % (pub, tpl))) else env.get_template('pages/' + tpl)
        write('v%s/%s' % (pub, out), t.render(page=key, path=out, title=title, desc=desc, **ctx))
    tt = env.get_template('v%s/treatment.html' % pub) if os.path.exists(os.path.join(ROOT, 'build/templates/v%s/treatment.html' % pub)) else env.get_template('pages/treatment.html')
    for i, t in enumerate(TX):
        related = [x for x in TX if x['cat'] == t['cat'] and x['slug'] != t['slug']][:3]
        if len(related) < 3:
            related += [BY[s] for s in C.SIGNATURE if s != t['slug'] and BY[s] not in related][:3 - len(related)]
        out = 'treatments/%s.html' % t['slug']
        write('v%s/%s' % (pub, out), tt.render(page='treatment', path=out, t=t, related=related,
              prev=TX[i - 1], next=TX[(i + 1) % len(TX)],
              title='%s in Karachi — %s | Evessé by Dr. Faria' % (t['name'], t['tag'].rstrip('.')),
              desc=t['intro'][:155], **ctx))

V1_LINKS = '<li><a href="celebrities.html">Celebrities</a></li><li><a href="gallery.html">Gallery</a></li><li><a href="media.html">Media</a></li>'
V1_PANEL = '<li><a href="celebrities.html">Celebrities <small>Portfolio</small></a></li><li><a href="gallery.html">Gallery <small>Inside Evessé</small></a></li><li><a href="media.html">Media <small>TV &amp; podcasts</small></a></li>'

def patch_v1():
    """Renders the original variant-1 pages from build/templates/v1/src (facts come from content.py), then adds the
    newer pages to their menus, the variant switcher, and the full treatment index between <!--ev:...--> markers."""
    ctx = dict(v='1', base='/', ALLV=ALLV, CAT=CAT, TX=TX, BY=BY, EV=ev_data('1', '/'), year=2026)
    def put(html, key, anchor, block, before=True):
        a, b = '<!--ev:%s-->' % key, '<!--/ev:%s-->' % key
        html = re.sub(re.escape(a) + '.*?' + re.escape(b), '', html, flags=re.S)
        i = html.index(anchor)
        ins = a + block + b
        return html[:i] + ins + html[i:] if before else html[:i + len(anchor)] + ins + html[i + len(anchor):]
    addon_head = '<link rel="stylesheet" href="%s">' % ver('/assets/shared/ev-v1.css')
    addon_body = env.get_template('partials/switcher.html').render(**ctx) + env.get_template('partials/lightbox.html').render(**ctx) + \
        ('<script src="%s" defer></script><script src="%s" defer></script><script>window.EV=%s</script><script src="%s" defer></script>' % (
            ver('/assets/vendor/gsap.min.js'), ver('/assets/vendor/ScrollTrigger.min.js'),
            json.dumps(ctx['EV'], ensure_ascii=False).replace('</', '<\\/'), ver('/assets/shared/ev-core.js')))
    for f in ['index.html', 'treatments.html', 'about.html', 'clinics.html', '404.html']:
        path = os.path.join(ROOT, f); html = env.get_template('v1/src/' + f).render(page=f[:-5], path=f, **ctx)
        html = put(html, 'links', '</ul></nav>', V1_LINKS)
        html = put(html, 'panel', '</ul>\n    <div class="nav__panel-foot">', V1_PANEL)
        html = put(html, 'head', '</head>', addon_head)
        html = put(html, 'body', '</body>', addon_body)
        if f == 'treatments.html':
            block = env.get_template('v1/_index.html').render(**ctx)
            html = put(html, 'index', '</main>', block)
        open(path, 'w', encoding='utf-8').write(html)

def build_v1():
    """New variant-1 pages, wrapped in the existing variant-1 header/footer so they look native."""
    src = open(os.path.join(ROOT, 'about.html'), encoding='utf-8').read()
    head, rest = src.split('<main id="main"', 1)
    foot = rest[rest.index('</main>'):]
    ctx = dict(v='1', base='/', ALLV=ALLV, CAT=CAT, TX=TX, BY=BY, EV=ev_data('1', '/'), year=2026)
    pages = [('celebrities.html', 'celebrities', 'Faces who trust Evessé | Evessé by Dr. Faria'),
             ('gallery.html', 'gallery', 'Gallery — inside Evessé | Evessé by Dr. Faria'),
             ('media.html', 'media', 'In the media — Dr. Faria Khan | Evessé'),
             ('book.html', 'book', 'Book a consultation | Evessé by Dr. Faria'),
             ('privacy.html', 'privacy', 'Privacy | Evessé by Dr. Faria')]
    for tpl, key, title in pages:
        body = env.get_template('v1/' + tpl).render(page=key, path=tpl, **ctx)
        write(tpl, wrap_v1(head, foot, body, title, key, tpl, ctx, desc=next(p[4] for p in PAGES if p[2] == key)))
    tt = env.get_template('v1/treatment.html')
    for i, t in enumerate(TX):
        related = [x for x in TX if x['cat'] == t['cat'] and x['slug'] != t['slug']][:3]
        out = 'treatments/%s.html' % t['slug']
        body = tt.render(page='treatment', path=out, t=t, related=related, **ctx)
        write(out, wrap_v1(head, foot, body, '%s in Karachi | Evessé by Dr. Faria' % t['name'], 'treatments', out, ctx, depth=1, desc=t['intro'][:155]))

def wrap_v1(head, foot, body, title, key, path, ctx, depth=0, desc=''):
    h = re.sub(r'<title>.*?</title>', '<title>%s</title>' % title, head, flags=re.S)
    # link previews and search: this page's own title, description and address, not the ones copied from about.html
    for attr, val in (('name="description"', desc), ('property="og:title"', title), ('property="og:description"', desc), ('name="twitter:title"', title),
                      ('name="twitter:description"', desc), ('property="og:url"', 'https://evesse.nexlyr.solutions/' + path)):
        h = re.sub(r'(<meta %s content=")[^"]*' % re.escape(attr), lambda m: m.group(1) + val.replace('&', '&amp;').replace('"', '&quot;'), h)
    h = re.sub(r'data-page="[^"]*"', 'data-page="%s"' % key, h)
    h = h.replace(' aria-current="page"', '')
    target = {'treatments': 'treatments.html'}.get(key, path if '/' not in path else '')
    if target:
        h = h.replace('<li><a href="%s">' % target, '<li><a href="%s" aria-current="page">' % target, 1)
    h = re.sub(r'(<link rel="canonical" href=")[^"]*', r'\g<1>https://evesse.nexlyr.solutions/' + path.replace('index.html', ''), h)
    if depth:
        # page lives one folder down: make the copied relative asset/page links absolute
        h = re.sub(r'(href|src)="(?!https?:|/|#|mailto:|tel:|data:)', r'\1="/', h)
        f = re.sub(r'(href|src)="(?!https?:|/|#|mailto:|tel:|data:)', r'\1="/', foot)
    else:
        f = foot
    # head and foot come from the patched about.html, so the switcher, ev-v1.css and ev-core are already in them
    return h + '<main id="main" class="ev1">' + body + f

if __name__ == '__main__':
    only = sys.argv[1:] or ['1', '2', '3', '4']
    for v in only:
        CUR['v'] = None
        if v == '1':
            patch_v1()
            build_v1()
        else:
            build_variant(v)
        print('built variant', v)
