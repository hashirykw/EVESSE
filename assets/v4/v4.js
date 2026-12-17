/* Variant 4 — clinic footage hero (sage & gold), clinic tour modal */
const d = document, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = window.gsap && window.ScrollTrigger && !RM;
const snd = n => window.EVSound && window.EVSound.play(n);

/* hero: words rise in over the full-screen clinic footage; videos play only while on screen */
(function hero() {
  const h = $('.v4-hero'); if (!h) return;
  const vids = $$('.v4-hero video');
  if (RM) { vids.forEach(v => { v.removeAttribute('autoplay'); v.pause(); }); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? vids.forEach(v => v.play().catch(() => {})) : vids.forEach(v => v.pause()); }), { threshold: .05 });
  io.observe(h);
  if (!G) return;
  gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .1 })
    .from('.v4-h__big', { yPercent: 35, opacity: 0, duration: 1.3 }, .6)
    .from('.v4-h__script', { y: 16, opacity: 0, duration: 1.1 }, .95)
    .from(['.v4-line1', '.v4-hero .v4-cta > *', '.v4-scroll'], { y: 18, opacity: 0, duration: .9, stagger: .08 }, 1.05)
    .from('.v4-reel', { y: 40, opacity: 0, duration: 1.1 }, 1.2);
})();

/* footer wordmark flickers on like a lamp when it scrolls in */
if (G) gsap.from('.v4-foot__word', { opacity: 0, filter: 'blur(8px)', duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: '.v4-foot', start: 'top 80%' } });

/* stats count up from zero */
const STATS = $$('.v4-data b').map(b => {
  /* only the leading number counts up; anything after it (K, the styled +) stays as it is */
  const t = b.firstChild; if (!t || t.nodeType !== 3) return null; const m = t.nodeValue.trim().match(/^(\d+)(.*)$/); if (!m) return null;
  const n = d.createElement('span'); n.className = 'v4-data__n'; n.style.minWidth = t.nodeValue.trim().length + 'ch'; n.textContent = RM ? t.nodeValue.trim() : '0' + m[2]; b.replaceChild(n, t);
  return { b: n, end: +m[1], tail: m[2] }; }).filter(Boolean);
function count() {
  if (RM) return;
  if (count.ran) return; count.ran = true;
  STATS.forEach(({ b, end, tail }, i) => {
    const dur = 1500 + i * 200, t0 = performance.now();
    (function step(now) { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4); b.textContent = Math.round(end * e) + tail; if (p < 1) requestAnimationFrame(step); })(t0);
  });
}
/* the stats sit with Dr Faria now: count when they come into view */
(function () { const u = $('.v4-data'); if (!u) return; const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); count(); } }, { threshold: .4 }); io.observe(u); })();

/* hero footage: waits until the clip can actually play, then the frame opens from fully faded into the sage paper
   and the fade draws back to a thin edge while the footage itself fades up — no poster pop, no stall mid-reveal */
(function reveal() {
  const box = $('.v4-box'), vid = $('.v4-box__vid'); if (!box) return;
  let done = false;
  const go = () => { if (done) return; done = true; requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-in'))); };
  if (!vid || vid.readyState >= 3) go();
  else { vid.addEventListener('canplay', go, { once: true }); vid.addEventListener('playing', go, { once: true }); setTimeout(go, 1800); }
})();

/* scroll cue: glide down to Dr Faria */
$$('[data-scroll-to]').forEach(a => a.addEventListener('click', e => { const t = $(a.dataset.scrollTo); if (!t) return; e.preventDefault(); window.__lenis ? __lenis.scrollTo(t, { duration: 1.4 }) : t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); }));

/* skin study: the lens lives only on her skin. It tours the face zone by zone on its own, follows the mouse (snapping to the
   nearest skin over the backdrop), and on touch screens a finger on her skin grabs it and drags it (a finger on the backdrop still scrolls).
   The side card reads out the zone under the lens, joined by a live wire. All maths is in the photo's own pixels; the lens and its scan
   window move by transform only and nothing reads layout per frame, so it stays smooth on phones. */
(function lens() {
  const v = $('.v4-vis'), stage = $('.v4-vis__stage'), data = $('#v4-zones'); if (!v || !stage || !data) return;
  const IW = 1536, IH = 1018, PAD = 140, TOP = 210 /* backdrop added left of and above the photo */, SKIN = [[470,97],[456,93],[441,104],[441,116],[435,119],[435,129],[430,130],[430,148],[424,153],[409,201],[404,233],[386,250],[385,268],[360,308],[367,355],[375,356],[376,391],[361,423],[338,424],[337,417],[330,415],[330,408],[323,405],[282,403],[277,397],[242,397],[232,392],[209,407],[206,418],[216,435],[247,468],[276,487],[280,513],[288,517],[299,555],[294,601],[288,602],[280,627],[273,629],[261,649],[250,715],[229,743],[143,821],[100,878],[99,888],[94,889],[92,900],[86,904],[68,942],[58,973],[58,1007],[53,1008],[53,1017],[725,1017],[693,940],[671,904],[651,884],[619,865],[581,850],[487,833],[476,825],[469,806],[471,712],[481,674],[509,606],[526,586],[542,577],[634,561],[650,551],[659,536],[660,524],[647,496],[647,472],[653,453],[647,444],[646,412],[636,399],[636,374],[654,358],[661,343],[650,325],[625,310],[593,282],[585,267],[584,247],[575,244],[575,213],[539,152],[503,117]];
  const { base, zones: Z } = JSON.parse(data.textContent);
  const card = $('.v4-zone', v), media = $('.v4-vis__media', v), wire = $('.v4-vis__wire', v), skin = $('.v4-vis__skin', v);
  const glass = $('.v4-vis__glass', v), scan = $('.v4-vis__scan', v), ring = $('.v4-vis__lens', v);
  const wPath = wire && $('path', wire), wDot = wire && $('.dot', wire), wRing = wire && $('.ring', wire);
  const el = { name: $('.v4-zone__name', card), c: $('.v4-zone__c', card), d: $('.v4-zone__d', card), tx: $('.v4-zone__tx', card), i: $('.v4-zone__i', card), xy: $('.v4-zone__xy', card) };
  const wide = matchMedia('(min-width: 901px)');
  const pad = n => String(n).padStart(2, '0');

  const inside = (x, y) => { let o = false; for (let i = 0, j = SKIN.length - 1; i < SKIN.length; j = i++) { const [xi, yi] = SKIN[i], [xj, yj] = SKIN[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
  const nearest = (x, y) => { let best = null, bd = Infinity; for (let i = 0, j = SKIN.length - 1; i < SKIN.length; j = i++) { const [ax, ay] = SKIN[j], [bx, by] = SKIN[i], dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); const px = ax + t * dx, py = ay + t * dy, d = (px - x) ** 2 + (py - y) ** 2; if (d < bd) { bd = d; best = [px, py]; } } return best; };
  const zoneAt = (x, y) => { let k = 0, bd = Infinity; Z.forEach((z, i) => { const d = (z.x - x) ** 2 + (z.y - y) ** 2; if (d < bd) { bd = d; k = i; } }); return k; };
  const clamp = (x, y) => { x = Math.max(0, Math.min(IW, x)); y = Math.max(0, Math.min(IH, y)); if (inside(x, y)) return [x, y];
    const [px, py] = nearest(x, y), z = Z[zoneAt(px, py)], dx = z.x - px, dy = z.y - py, l = Math.hypot(dx, dy) || 1, s = Math.min(26, l);
    return [px + dx / l * s, py + dy / l * s]; };

  /* layout is read only here (on resize, on entering view, and when the card changes height) — never per frame */
  let S = { k: 1, l: 0, t: 0, lr: 90, sl: 0, st: 0 }, C = { x: 0, t: 0, b: 0 }, box = null;
  const measureCard = () => { const p = v.getBoundingClientRect(), c = card.getBoundingClientRect(); C = { x: c.left - p.left, t: c.top - p.top, b: c.bottom - p.top }; };
  const measure = () => {
    const r = stage.getBoundingClientRect(), p = v.getBoundingClientRect(), k = r.height / (IH + TOP), lr = Math.round(k * IW * .062);
    S = { k, l: r.left - p.left, t: r.top - p.top, lr, sl: PAD * k, st: TOP * k };
    v.style.setProperty('--lr', lr + 'px'); scan.style.width = (IW * k) + 'px'; scan.style.height = (IH * k) + 'px';
    measureCard(); box = null;
  };
  new ResizeObserver(measure).observe(media); measure();

  let zi = 0, cur = 0, mode = 'tour', until = 0, tTour = performance.now(), last = performance.now();
  let tx = Z[0].x, ty = Z[0].y, x = tx, y = ty, raf = 0, on = false, xyTxt = '';
  const show = k => {
    if (k === cur) return; cur = k; const z = Z[k];
    el.name.textContent = z.n; el.c.textContent = z.c; el.d.textContent = z.d; el.i.textContent = pad(k + 1) + ' / ' + pad(Z.length);
    el.tx.innerHTML = z.u.map((s, i) => '<a href="' + base + 'treatments/' + s + '.html">' + z.tx[i] + '</a>').join('');
    card.classList.remove('is-swap'); void card.offsetWidth; card.classList.add('is-swap'); measureCard();
  };
  const goZone = (k, hold) => { zi = (k + Z.length) % Z.length; tx = Z[zi].x; ty = Z[zi].y; tTour = performance.now(); if (hold) { mode = 'pin'; until = performance.now() + hold; card.setAttribute('aria-live', 'polite'); } };
  const RATE = { tour: 3.2, pin: 6, hover: 16, drag: 28 };

  const tick = now => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (mode === 'pin' && now > until) { mode = 'tour'; zi = zoneAt(x, y); tTour = now; card.removeAttribute('aria-live'); }
    if (mode === 'tour') {
      if (!RM && now - tTour > 3400) goZone(zi + 1);
      const s = now / 1000, z = Z[zi]; [tx, ty] = clamp(z.x + Math.sin(s * .9) * 16, z.y + Math.cos(s * .7) * 12);
    }
    const e = RM ? 1 : 1 - Math.exp(-RATE[mode] * dt); x += (tx - x) * e; y += (ty - y) * e;
    const sx = x * S.k, sy = y * S.k, ox = sx - S.lr, oy = sy - S.lr;
    const t1 = 'translate3d(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px,0)';
    glass.style.transform = t1; ring.style.transform = t1;
    scan.style.transform = 'translate3d(' + (-ox).toFixed(2) + 'px,' + (-oy).toFixed(2) + 'px,0)';
    const t = 'x ' + (x / IW).toFixed(2) + ' · y ' + (y / IH).toFixed(2); if (t !== xyTxt) { xyTxt = t; el.xy.textContent = t; }
    show(zoneAt(x, y));
    if (wire && wide.matches) {
      const ax = S.l + S.sl + sx, ay = S.t + S.st + sy, bx = C.x, by = Math.max(C.t + 28, Math.min(C.b - 28, ay)), kx = bx - 48;
      wPath.setAttribute('d', 'M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + 'L' + kx.toFixed(1) + ' ' + ay.toFixed(1) + 'L' + bx.toFixed(1) + ' ' + by.toFixed(1));
      wDot.setAttribute('cx', ax.toFixed(1)); wDot.setAttribute('cy', ay.toFixed(1)); wRing.setAttribute('cx', ax.toFixed(1)); wRing.setAttribute('cy', ay.toFixed(1));
    }
  };
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !on) { on = true; measure(); last = performance.now(); raf = requestAnimationFrame(tick); } else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); } })).observe(v);

  /* pointer → photo pixels; the skin layer's box is cached for the length of a gesture */
  const toImg = (cx, cy) => { if (!box) box = skin.getBoundingClientRect(); const k = box.height / IH; return [(cx - box.left) / k, (cy - box.top) / k]; };
  media.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mode = 'hover'; [tx, ty] = clamp(...toImg(e.clientX, e.clientY)); });
  media.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; box = null; mode = 'tour'; zi = zoneAt(x, y); tTour = performance.now(); });
  addEventListener('scroll', () => { box = null; }, { passive: true });

  /* touch never blocks scrolling: a finger that lands ON the lens drags it; a quick tap on her skin moves the lens there;
     any other swipe — on her face included — scrolls the page as normal */
  let drag = false, t0 = null;
  const lift = () => { if (!drag) return; drag = false; v.classList.remove('is-drag'); mode = 'pin'; until = performance.now() + 5000; };
  media.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { t0 = null; return lift(); }
    box = null; const t = e.touches[0], [ix, iy] = toImg(t.clientX, t.clientY), rImg = S.lr / S.k;
    t0 = { x: t.clientX, y: t.clientY, at: performance.now(), ix, iy };
    if (Math.hypot(ix - x, iy - y) > rImg * 1.1) return;               // not on the lens: let the page scroll
    e.preventDefault(); drag = true; v.classList.add('is-drag'); mode = 'drag'; [tx, ty] = clamp(ix, iy);
  }, { passive: false });
  media.addEventListener('touchmove', e => { if (!drag) return; e.preventDefault(); const t = e.touches[0]; [tx, ty] = clamp(...toImg(t.clientX, t.clientY)); }, { passive: false });
  media.addEventListener('touchend', e => {
    if (drag) return lift();
    const t = e.changedTouches[0];
    if (t0 && t && Math.hypot(t.clientX - t0.x, t.clientY - t0.y) < 10 && performance.now() - t0.at < 350 && inside(t0.ix, t0.iy)) {
      [tx, ty] = clamp(t0.ix, t0.iy); mode = 'pin'; until = performance.now() + 6000;
    }
    t0 = null;
  }, { passive: true });
  media.addEventListener('touchcancel', () => { t0 = null; lift(); });
  $$('[data-zone]', card).forEach(b => b.addEventListener('click', () => goZone(cur + +b.dataset.zone, 8000)));
})();

/* treatments in eight words: each word fills in letter by letter as its card rises; a card steps back only once the next has fully landed */
(function eightWords() {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sec = document.querySelector('.tw'); if (!sec) return;
  const cards = [...sec.querySelectorAll('.tw__card')];
  const fills = cards.map(c => [...c.querySelectorAll('.tw__l .f')]);
  const stick = cards.map(c => 0);
  let vh = innerHeight, on = false, raf = 0;
  const measure = () => { vh = innerHeight; cards.forEach((c, i) => { stick[i] = parseFloat(getComputedStyle(c).top) || 0; }); };
  addEventListener('resize', measure, { passive: true }); measure();
  const last = cards.map(() => -1), under = cards.map(() => false);
  const tick = () => {
    raf = requestAnimationFrame(tick);
    const tops = cards.map(c => c.getBoundingClientRect().top);                       // reads
    const arrive = tops.map((t, i) => Math.min(1, Math.max(0, (vh - t) / Math.max(1, vh - stick[i]))));
    cards.forEach((c, i) => {                                                         // writes
      const a = RM ? 1 : arrive[i], L = fills[i], n = L.length;
      const p = Math.min(1, Math.max(0, (a - .25) / .7)) * n;                       // letters filled, fractional
      if (Math.abs(p - last[i]) > .001) {
        last[i] = p;
        for (let j = 0; j < n; j++) { const f = Math.min(1, Math.max(0, p - j)); L[j].style.clipPath = `inset(0 ${((1 - f) * 100).toFixed(1)}% 0 0)`; }
      }
      const u = i < cards.length - 1 && arrive[i + 1] >= .999;                       // the next card has fully landed
      if (u !== under[i]) { under[i] = u; c.classList.toggle('is-under', u); }
    });
  };
  new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting && !on) { on = true; measure(); raf = requestAnimationFrame(tick); } else if (!en.isIntersecting && on) { on = false; cancelAnimationFrame(raf); } }), { rootMargin: '20% 0px' }).observe(sec);
})();

/* cookie bar: shows once, a moment after the page has settled; choice kept in this browser */
(() => { const c = $('.v4-ck'); if (!c) return; let k = null; try { k = localStorage.getItem('ev-cookies'); } catch (e) {}
  if (k) return; setTimeout(() => { c.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('is-on'))); }, 1400);
  $$('[data-ck]', c).forEach(b => b.addEventListener('click', () => { try { localStorage.setItem('ev-cookies', b.dataset.ck + '|' + Date.now()); } catch (e) {} c.classList.remove('is-on'); setTimeout(() => c.hidden = true, 500); })); })();

/* every accordion on the site opens one item at a time */
d.addEventListener('click', e => { const b = e.target.closest('.ev-acc > button'); if (!b) return; const me = b.parentNode, box = me.parentNode;
  [...box.children].forEach(a => { if (a === me || !a.classList || !a.classList.contains('is-open')) return; a.classList.remove('is-open'); const bt = $('button', a), p = $('.ev-acc__p', a); bt && bt.setAttribute('aria-expanded', 'false'); p && (p.style.maxHeight = '0px'); }); });
/* <details> lists (treatment popups and pages): opening one closes its siblings */
d.addEventListener('toggle', e => { const dt = e.target; if (!(dt instanceof HTMLDetailsElement) || !dt.open) return;
  [...dt.parentNode.children].forEach(x => { if (x !== dt && x.tagName === 'DETAILS' && x.open) x.open = false; }); }, true);

/* concierge chat: answer options become menu rows (icon tile, label, arrow), like the Treatments dropdown */
(function chatRows() {
  const foot = $('.ev-chat__foot'), set = $('#v4-icset'); if (!foot || !set) return;
  const IC = { 'skin & glow': 'c-skin', 'acne & scars': 'c-concerns', 'pigmentation': 'c-wellness', 'lines & lifting': 'c-lift', 'hair': 'c-hair', 'body & weight': 'c-body', 'bridal': 'star', 'not sure yet': 'doctor',
    'first time': 'star', 'tried before': 'c-concerns', 'dha phase 6': 'pin', 'north nazimabad': 'pin', 'either is fine': 'clinic', 'this week': 'calendar', 'next week': 'calendar', 'this month': 'calendar', 'just exploring': 'chat', 'skip': 'chat' };
  const ic = k => { const n = set.querySelector('[data-k="' + (IC[k] || 'c-skin') + '"]'); return n ? n.innerHTML : ''; };
  const deco = () => $$('.ev-chip:not(.is-row)', foot).forEach(b => { if (b.classList.contains('ev-chat__skip')) return; const t = b.textContent.trim(); b.classList.add('is-row');
    b.innerHTML = '<i class="v4-menu__ic">' + ic(t.toLowerCase()) + '</i><span>' + t + '</span><svg class="v4-row__go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'; });
  new MutationObserver(deco).observe(foot, { childList: true, subtree: true });
})();

/* outlined wordmarks rise in once, when they come into view */
(function words() {
  const ws = $$('.v4s-clinics__dr, .v4-vis__yr'); if (!ws.length) return;
  if (RM || !('IntersectionObserver' in window)) { ws.forEach(w => w.classList.add('is-in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  ws.forEach(w => io.observe(w));
})();

/* treatments page: speciality + area filters, forgiving search, and a details popup per treatment */
(function treatments() {
  const cards = $$('.v4t-card'); if (!cards.length) return;
  const F = window.EVFuzzy, q = $('.v4t-q input'), qx = $('.v4t-q__x'), dym = $('.v4t-dym'), count = $('[data-tcount]'), groups = $$('.v4t-group'), empty = $('.v4t-empty'), areaOn = $('.v4t-areaon');
  const catBtns = $$('[data-tcat]'), meta = cards.map(c => { const n = F ? F.norm(c.dataset.name) : c.dataset.name.toLowerCase(); return { c, n, w: n.split(' '), g: F ? F.norm($('.v4t-card__cat', c).textContent) : '', k: F ? F.norm(c.dataset.kw) : c.dataset.kw.toLowerCase() }; });
  let cat = 'all', area = '', areaName = '';
  const apply = () => {
    const t = F && q ? F.norm(q.value) : ''; let shown = 0, best = null, exact = false; const syn = t && F && F.SYN[t] ? F.norm(F.SYN[t]) : null;
    meta.forEach(m => { let ok = (cat === 'all' || m.c.dataset.cat === cat) && (!area || (' ' + m.c.dataset.areas + ' ').includes(' ' + area + ' '));
      let sc = 0; if (ok && t) { let r = F.fscore(t, m); if (syn) { const r2 = F.fscore(syn, m); if (r2.s > r.s) r = r2; } sc = r.s; ok = sc > 0; if (ok && (!best || sc > best.s)) best = { s: sc, m }; if (r.hit) exact = true; }
      m.c.hidden = !ok; m.c.style.order = t && ok ? String(1000 - Math.round(sc)) : ''; if (ok) shown++; });
    groups.forEach(g => { const n = $$('.v4t-card', g).filter(c => !c.hidden).length; g.hidden = !n; const sm = $('.v4t-group__h > small', g); sm && (sm.textContent = n); });
    count.textContent = shown; empty.hidden = shown > 0; qx && (qx.hidden = !q.value);
    if (dym) { if (t && best && !exact) { dym.hidden = false; dym.innerHTML = 'Did you mean <button type="button">' + best.m.c.dataset.name + '</button>?'; $('button', dym).onclick = () => openTx(best.m.c.dataset.slug, best.m.c); } else dym.hidden = true; }
  };
  catBtns.forEach(b => b.addEventListener('click', () => { cat = b.dataset.tcat; catBtns.forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); snd('tap'); }));
  q && q.addEventListener('input', apply);
  q && q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const v = cards.filter(c => !c.hidden).sort((a, b) => (+a.style.order || 0) - (+b.style.order || 0)); v[0] && openTx(v[0].dataset.slug, v[0]); } });
  qx && qx.addEventListener('click', () => { q.value = ''; apply(); q.focus(); });
  const setArea = (k, n) => { area = k; areaName = n; $$('.v4t-area').forEach(a => a.setAttribute('aria-pressed', a.dataset.area === k)); if (areaOn) { areaOn.hidden = !k; $('b', areaOn).textContent = n; } cat = 'all'; catBtns.forEach(x => x.setAttribute('aria-pressed', x.dataset.tcat === 'all')); apply(); };
  $$('.v4t-area').forEach(a => a.addEventListener('click', () => { setArea(a.dataset.area, $('b', a).textContent); snd('tap'); const tgt = $('#catalogue'); window.__lenis ? __lenis.scrollTo(tgt, { offset: -70 }) : tgt.scrollIntoView({ behavior: 'smooth' }); }));
  $('[data-area-clear]') && $('[data-area-clear]').addEventListener('click', () => setArea('', ''));

  /* popup */
  const m = $('.v4t-m'), box = m && $('.v4t-m__in', m), pos = m && $('.v4t-m__pos', m); let cur = null, last = null;
  const visible = () => cards.filter(c => !c.hidden);
  function openTx(slug, from) {
    const tp = $('#tx-' + slug); if (!tp || !m) return; cur = slug; if (from) last = from;
    box.innerHTML = ''; box.appendChild(tp.content.cloneNode(true)); box.scrollTop = 0;
    const v = visible(), i = v.findIndex(c => c.dataset.slug === slug); pos.textContent = i >= 0 ? String(i + 1).padStart(2, '0') + ' / ' + String(v.length).padStart(2, '0') : '';
    if (m.hidden) { m.hidden = false; requestAnimationFrame(() => m.classList.add('is-open')); window.__lenis && __lenis.stop(); snd('chime'); }
    try { history.replaceState(null, '', '#' + slug); } catch (e) {}
    $('.v4t-m__x', m).focus({ preventScroll: true });
  }
  const close = () => { m.classList.remove('is-open'); setTimeout(() => { m.hidden = true; box.innerHTML = ''; }, 380); window.__lenis && __lenis.start(); try { history.replaceState(null, '', location.pathname); } catch (e) {} last && last.focus({ preventScroll: true }); };
  const step = d => { const v = visible(); if (!v.length) return; let i = v.findIndex(c => c.dataset.slug === cur); i = (i + d + v.length) % v.length; openTx(v[i].dataset.slug); };
  cards.forEach(c => { $('.v4t-card__open', c).addEventListener('click', () => openTx(c.dataset.slug, $('.v4t-card__open', c))); $('.v4t-card__go', c).addEventListener('click', () => openTx(c.dataset.slug, $('.v4t-card__open', c))); });
  if (m) {
    $('.v4t-m__x', m).addEventListener('click', close);
    $$('[data-txnav]', m).forEach(b => b.addEventListener('click', () => step(+b.dataset.txnav)));
    m.addEventListener('click', e => { if (e.target === m) close(); });
    d.addEventListener('keydown', e => { if (m.hidden) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' && !/input|textarea/i.test(e.target.tagName)) step(1); else if (e.key === 'ArrowLeft' && !/input|textarea/i.test(e.target.tagName)) step(-1); });
  }
  /* deep links: #skin (a speciality), #eyes (an area) or #botox (one treatment) open the list right there */
  const goList = (smooth) => { const tgt = $('#catalogue'); if (!tgt) return; const y = tgt.getBoundingClientRect().top + scrollY - 70; window.__lenis && smooth ? __lenis.scrollTo(y) : scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' }); };
  const route = (smooth) => { const h = decodeURIComponent(location.hash.slice(1)); if (!h) return;
    const cb = catBtns.find(b => b.dataset.tcat === h), ab = $('.v4t-area[data-area="' + h + '"]'), card = cards.find(c => c.dataset.slug === h);
    if (cb) { area = ''; $$('.v4t-area').forEach(a => a.setAttribute('aria-pressed', 'false')); areaOn && (areaOn.hidden = true); cat = h; catBtns.forEach(x => x.setAttribute('aria-pressed', x === cb)); apply(); goList(smooth); }
    else if (ab) { setArea(h, $('b', ab).textContent); goList(smooth); }
    else if (card) { const c = catBtns.find(b => b.dataset.tcat === card.dataset.cat); area = ''; cat = card.dataset.cat; catBtns.forEach(x => x.setAttribute('aria-pressed', x === c)); apply(); goList(smooth); setTimeout(() => openTx(h, $('.v4t-card__open', card)), smooth ? 650 : 350); } };
  setTimeout(() => route(false), 120);
  addEventListener('hashchange', () => { if (m && !m.hidden && cur === decodeURIComponent(location.hash.slice(1))) return; route(true); });
  /* menu links on this page: same-page category links just re-route */
  $$('a[href*="treatments.html#"]').forEach(a => a.addEventListener('click', e => { const h = a.getAttribute('href').split('#')[1]; if (location.pathname.endsWith('treatments.html') || location.pathname.endsWith('/treatments')) { e.preventDefault(); if (location.hash.slice(1) === h) route(true); else location.hash = h; $$('[data-dd]').forEach(x => x.classList.remove('is-open')); } }));
  {
  }
})();

/* media page: filters and a details popup per appearance */
(function media() {
  const cards = $$('.v4m-card'); if (!cards.length) return; const m = $('.v4m-m'), box = $('.v4t-m__in', m), pos = $('.v4t-m__pos', m), n = $('[data-mcount]'); let cur = -1, last = null;
  $$('[data-mf]').forEach(b => b.addEventListener('click', () => { const g = b.dataset.mf; $$('[data-mf]').forEach(x => x.setAttribute('aria-pressed', x === b)); let k = 0; cards.forEach(c => { c.hidden = !(g === 'all' || c.dataset.g === g); if (!c.hidden) k++; }); n && (n.textContent = k); snd('tap'); }));
  const vis = () => cards.filter(c => !c.hidden).map(c => +$('[data-media]', c).dataset.media);
  const open = (i, from) => { const tp = $('#md-' + i); if (!tp) return; cur = i; if (from) last = from; box.innerHTML = ''; box.appendChild(tp.content.cloneNode(true)); box.scrollTop = 0;
    const v = vis(), k = v.indexOf(i); pos.textContent = k >= 0 ? String(k + 1).padStart(2, '0') + ' / ' + String(v.length).padStart(2, '0') : '';
    if (m.hidden) { m.hidden = false; requestAnimationFrame(() => m.classList.add('is-open')); window.__lenis && __lenis.stop(); snd('chime'); } $('.v4t-m__x', m).focus({ preventScroll: true }); };
  const close = () => { m.classList.remove('is-open'); setTimeout(() => { m.hidden = true; box.innerHTML = ''; }, 380); window.__lenis && __lenis.start(); last && last.focus({ preventScroll: true }); };
  const step = dd => { const v = vis(); if (!v.length) return; let k = v.indexOf(cur); k = (k + dd + v.length) % v.length; open(v[k]); };
  $$('[data-media]').forEach(b => b.addEventListener('click', () => open(+b.dataset.media, b)));
  cards.forEach(c => $('.v4t-card__go', c).addEventListener('click', () => open(+$('[data-media]', c).dataset.media, $('[data-media]', c))));
  $('.v4t-m__x', m).addEventListener('click', close); $$('[data-mnav]', m).forEach(b => b.addEventListener('click', () => step(+b.dataset.mnav)));
  m.addEventListener('click', e => { if (e.target === m) close(); });
  d.addEventListener('keydown', e => { if (m.hidden) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });
})();

/* TV & Talks | Gallery switch: the thumb slides across before the other page opens */
(function sw() {
  const n = $('.v4x-sw'); if (!n) return;
  $$('.v4x-sw__a', n).forEach(a => a.addEventListener('click', e => { if (a.hasAttribute('aria-current')) { e.preventDefault(); const h = a.getAttribute('href').split('#')[1], t = h && $('#' + h); t && (window.__lenis ? __lenis.scrollTo(t, { offset: -140 }) : t.scrollIntoView({ behavior: 'smooth' })); return; }
    if (e.metaKey || e.ctrlKey || RM) return; e.preventDefault(); n.dataset.active = n.dataset.active === 'media' ? 'gallery' : 'media'; snd('tap'); setTimeout(() => { location.href = a.href; }, 320); }));
})();

const root = document.documentElement;
/* sticky sub-bars (treatment filters, TV/Gallery switch) ride directly under the navbar and merge with it once stuck */
(function subbars() {
  const nav = $('.ev-nav'), bars = $$('.v4t-bar, .v4x-sw'); if (!nav || !bars.length) return; let raf = 0;
  const tick = () => { raf = 0; const nb = Math.max(0, Math.round(nav.getBoundingClientRect().bottom)); root.style.setProperty('--navb', nb + 'px'); let any = false;
    bars.forEach(b => { const st = Math.abs(b.getBoundingClientRect().top - (nb - 1)) < 3 && scrollY > 200; b.classList.toggle('is-stuck', st); any = any || st; });
    root.classList.toggle('has-sub-stuck', any); };
  const req = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); nav.addEventListener('transitionend', req); req();
})();

/* clinics page: tapping a clinic's mosaic opens that campus popup */
$$('[data-campus-open]').forEach(f => f.addEventListener('click', () => { const v = $('#' + f.dataset.campusOpen + ' .v4s-clinic__view'); v && v.click(); }));

/* gallery page: 3D walk-through — slim panels angle towards the open photo in the middle */
(function walk() {
  const st = $('.v4g-walk__stage'); if (!st) return; const ps = $$('.v4g-walk__p', st), num = $('[data-walk-n]'); let at = 0, timer = 0, hovering = false;
  const set = i => { at = (i + ps.length) % ps.length;
    ps.forEach((p, k) => { const d = k - at, a = Math.abs(d); p.classList.toggle('is-on', !d); p.style.setProperty('--d', d); p.style.setProperty('--a', Math.min(a, 8)); p.style.zIndex = 100 - a;
      if (a <= 7) { const ig = p.firstElementChild; if (ig && ig.dataset.sm) { ig.src = ig.dataset.sm; delete ig.dataset.sm; } }
      if (!d) { const im = $('img', p); if (im.dataset.full && im.src.indexOf(im.dataset.full) < 0) { const pre = new Image(); pre.onload = () => { im.src = im.dataset.full; }; pre.src = im.dataset.full; } } });
    st.style.setProperty('--at', at); num && (num.textContent = String(at + 1).padStart(2, '0')); };
  const auto = () => { clearInterval(timer); if (RM) return; timer = setInterval(() => { if (!hovering && !d.hidden) set(at + 1); }, 4200); };
  ps.forEach((p, k) => { p.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) set(k); }); p.addEventListener('click', () => { if (k !== at) { set(k); snd('tap'); } else { const v = $('.v4g-grid figure img[src*="' + $('img', p).dataset.full.split('/').pop().replace('.webp', '') + '"]'); v ? v.closest('figure').click() : 0; } }); });
  st.addEventListener('mouseenter', () => hovering = true); st.addEventListener('mouseleave', () => { hovering = false; });
  $$('[data-walk]').forEach(b => b.addEventListener('click', () => { set(at + +b.dataset.walk); snd('tap'); auto(); }));
  st.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); set(at + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); set(at - 1); } });
  let x0 = null; st.addEventListener('pointerdown', e => { x0 = e.clientX; }, { passive: true });
  st.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { set(at + (dx < 0 ? 1 : -1)); auto(); } });
  new IntersectionObserver(es => { es[0].isIntersecting ? auto() : clearInterval(timer); }).observe(st);
  set(Math.min(4, ps.length - 1));
})();

/* gallery page: live photo count, keyboard opening, smooth scroll to the grid */
(function galleryPage() {
  const g = $('.v4g-grid'); if (!g) return; const n = $('[data-gcount]');
  $$('[data-gfilter]').forEach(b => b.addEventListener('click', () => requestAnimationFrame(() => { n && (n.textContent = $$('figure', g).filter(f => !f.hidden).length); snd('tap'); })));
  $$('figure', g).forEach(f => f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.click(); } }));
})();

/* her journey: the path fills and the steps light up as you scroll */
(function journey() {
  const ol = $('.v4s-jr__line'); if (!ol) return; const lis = $$('li', ol); let on = false, raf = 0;
  const tick = () => { raf = 0; const r = ol.getBoundingClientRect(), mid = innerHeight * .62; const p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
    ol.style.setProperty('--p', p.toFixed(3)); lis.forEach(li => { const b = li.getBoundingClientRect(); li.classList.toggle('is-on', b.top + 28 < mid); }); };
  const req = () => { if (!raf) raf = requestAnimationFrame(tick); };
  new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) { req(); addEventListener('scroll', req, { passive: true }); } else removeEventListener('scroll', req); }, { rootMargin: '100px 0px' }).observe(ol);
})();

/* campus popup: each clinic's photos, details and actions */
(function campus() {
  const m = $('.v4-cm'), E = window.EV || {}; if (!m) return;
  const img = $('.v4-cm__img', m), cap = $('.v4-cm__cap span', m), num = $('.v4-cm__n', m), th = $('.v4-cm__thumbs', m);
  let list = [], at = 0, last = null;
  const src = (p, sm) => (E.assets || '/assets/') + p + (sm ? '-sm' : '') + '.webp';
  const show = i => { at = (i + list.length) % list.length; const [p, c] = list[at];
    img.classList.remove('is-in'); const pre = new Image(); pre.onload = pre.onerror = () => { img.src = pre.src; img.alt = c; requestAnimationFrame(() => img.classList.add('is-in')); }; pre.src = src(p);
    cap.textContent = c; num.textContent = String(at + 1).padStart(2, '0') + ' / ' + String(list.length).padStart(2, '0');
    $$('button', th).forEach((b, k) => { b.setAttribute('aria-selected', k === at); if (k === at) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }); };
  const open = (id, from) => {
    const b = (E.branches || []).find(x => x.id === id), set = (E.gallery || []).find(g => g.key === id), card = $('#' + id + '.v4s-clinic'); if (!b || !set) return;
    last = from; list = set.items; th.innerHTML = '';
    list.forEach(([p, c], k) => { const t = d.createElement('button'); t.type = 'button'; t.setAttribute('role', 'tab'); t.setAttribute('aria-label', c); t.innerHTML = '<img src="' + src(p, 1) + '" alt="" loading="lazy">'; t.addEventListener('click', () => show(k)); th.appendChild(t); });
    $('.v4-cm__tag span', m).textContent = b.label; $('#cm-t', m).innerHTML = '<small>Evessé</small>' + b.name;
    $('.v4-cm__addr', m).textContent = b.addr; $('.v4-cm__note', m).textContent = b.note;
    $('.v4-cm__tel', m).innerHTML = b.phones.map(p => '<a href="tel:' + p.replace(/\D/g, '') + '">' + p + '</a>').join('');
    const act = card && $('.v4s-clinic__act', card); $('.v4-cm__act', m).innerHTML = act ? act.innerHTML : '';
    m.hidden = false; requestAnimationFrame(() => m.classList.add('is-open')); show(0); snd('chime');
    window.__lenis && __lenis.stop(); $('.v4-cm__x', m).focus({ preventScroll: true });
  };
  const close = () => { m.classList.remove('is-open'); setTimeout(() => { m.hidden = true; }, 380); window.__lenis && __lenis.start(); last && last.focus({ preventScroll: true }); };
  $$('.v4s-clinic').forEach(c => c.addEventListener('click', e => { if (e.target.closest('.v4s-clinic__act a, .v4s-clinic__tel a')) return; open(c.id, $('.v4s-clinic__view', c)); }));
  $('.v4-cm__x', m).addEventListener('click', close);
  $('.v4-cm__nav--p', m).addEventListener('click', () => show(at - 1)); $('.v4-cm__nav--n', m).addEventListener('click', () => show(at + 1));
  m.addEventListener('click', e => { if (e.target === m) close(); });
  d.addEventListener('keydown', e => { if (m.hidden) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'ArrowLeft') show(at - 1); });
  let x0 = null; const st = $('.v4-cm__stage', m);
  st.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  st.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1)); x0 = null; });
})();

/* clinic tour modal */
(function vmodal() {
  const m = $('.v4-vmodal'); if (!m) return; const vid = $('video', m), t = $('.v4-vmodal__t', m); let last = null;
  const close = () => { vid.pause(); m.classList.remove('is-open'); setTimeout(() => { m.hidden = true; vid.removeAttribute('src'); vid.load(); }, 350); window.__lenis && __lenis.start(); last && last.focus({ preventScroll: true }); };
  $$('[data-video]').forEach(b => b.addEventListener('click', () => {
    last = b; vid.src = b.dataset.video; t.textContent = b.dataset.videoTitle || ''; m.hidden = false; requestAnimationFrame(() => m.classList.add('is-open'));
    window.__lenis && __lenis.stop(); vid.play().catch(() => {}); $('.v4-vmodal__x', m).focus();
  }));
  $('.v4-vmodal__x', m).addEventListener('click', close);
  m.addEventListener('click', e => { if (e.target === m) close(); });
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) close(); });
})();


/* ───── motion, after the reference: headings write in word by word (faint → solid), card and photo groups fly in
   one after another and settle, icon tiles pop. Layout and design are untouched — this only animates what is there.
   Anything already on screen when the page opens is left alone, so text never blinks on load. ───── */
(function motion() {
  if (RM || !('IntersectionObserver' in window)) return;
  const vh = innerHeight, inView = el => el.getBoundingClientRect().top < vh * .98;
  const SKIP = '.v4-hero, .ev-nav, .v4-foot, .ev-chat, template, .v4t-m, .v4-cm, .ev-dock, [data-rv], .tw';
  d.documentElement.classList.add('mo');

  /* 1 · words */
  const split = (el, step) => {
    const w = d.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() ? 1 : 2 }), nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    let i = 0;
    nodes.forEach(n => {
      const f = d.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) { f.appendChild(d.createTextNode(p)); return; }
        const s = d.createElement('span'); s.className = 'mw'; s.textContent = p;
        s.style.setProperty('--wd', Math.min(i++ * step, 1100) + 'ms'); f.appendChild(s);
      });
      n.parentNode.replaceChild(f, n);
    });
  };
  const wio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-w'); wio.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  [['.v4s__h, .v4k-info__h, .v4c-story__h, .v4c-seal__h, .v4b-cl__b h3, .v4s-form__h', 80], ['.v4s__lede, .v4c-story__b4 > p, .v4k-detail .v4k-info > p', 16]].forEach(([sel, step]) => {
    $$(sel).forEach(el => { if (el.closest(SKIP) || el.dataset.mo || inView(el)) return; el.dataset.mo = 1; el.classList.add('mo-w'); split(el, step); wio.observe(el); });
  });

  /* 2 · cards and photos fly in, one after another */
  const GROUPS = '.v4s-cel, .v4s-cel__wall, .v4s-media__list, .v4s-clinics__grid, .v4t-grid, .v4t1-grid, .v4t-areas__grid, .v4t-steps, .v4m-grid, .v4m-topics__grid, .v4k-mosaic, .v4c-story__pics, .v4b-direct__grid, .v4b-steps, .v4g-stats, .v4g-hero__art, .v4x-promo__art, .v4a-art, .v4s-faq';
  const fio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; fio.unobserve(e.target);
    const kids = [...e.target.children].filter(k => k.classList.contains('mo-f'));
    kids.forEach((k, i) => {
      k.style.setProperty('--fd', Math.min(i * 90, 900) + 'ms');
      k.classList.add('is-f');
      k.addEventListener('animationend', () => k.classList.remove('mo-f', 'is-f'), { once: true });
    });
  }), { rootMargin: '0px 0px -8% 0px' });
  $$(GROUPS).forEach(g => {
    if (g.closest(SKIP) || inView(g)) return;
    [...g.children].forEach((k, i) => { if (k.matches('template, script, [hidden]')) return; k.classList.add('mo-f'); k.style.setProperty('--fx', (i % 2 ? -1 : 1) * 34 + 'px'); });
    fio.observe(g);
  });
})();


/* reviews deck: the top card is read; drag it (or press next) and it flies off to the back, the rest step forward.
   Prev pulls the last card back in from the left. Auto-advances, pausing on hover, off screen or in a hidden tab. */
(function deck() {
  const dk = $('[data-dk-deck]'); if (!dk) return;
  const sec = dk.closest('.v4dk'), cards = $$('.v4dk-c', dk), n = cards.length, inn = c => c.firstElementChild;
  const cnt = $('.v4dk-cnt b', sec), nxt = $('.v4dk-next b', sec), bar = $('.v4dk-bar', sec), DUR = 6500, RZ = [0, 3.6, -4.2, 2.4], PX = [0, 22, -24, 12];
  const names = cards.map(c => $('footer b', c).textContent);
  let at = 0, timer = 0, vis = false, hold = false, busy = false;
  bar.style.setProperty('--dur', DUR + 'ms');
  cards.forEach(c => {
    const p = $('p', c), tw = d.createTreeWalker(p, NodeFilter.SHOW_TEXT), nodes = []; let i = 0;
    while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(t => { const f = d.createDocumentFragment(); t.nodeValue.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) { f.appendChild(d.createTextNode(w)); return; } const s = d.createElement('span'); s.className = 'mw'; s.textContent = w; s.style.setProperty('--wd', Math.min(i++ * 24, 850) + 'ms'); f.appendChild(s); }); t.parentNode.replaceChild(f, t); });
  });
  const lay = () => cards.forEach((c, k) => {
    const p = (k - at + n) % n;
    c.style.setProperty('--p', Math.min(p, 4)); c.style.setProperty('--rz', (RZ[p] || 0) + 'deg'); c.style.setProperty('--px', (innerWidth < 600 ? .55 : 1) * (PX[p] || 0) + 'px'); c.style.zIndex = n - p;
    c.classList.toggle('is-top', p === 0); c.classList.toggle('is-far', p > 3); c.setAttribute('aria-hidden', p ? 'true' : 'false');
  });
  const write = c => { c.classList.remove('is-w'); void c.offsetWidth; c.classList.add('is-w'); };
  const run = () => { clearTimeout(timer); bar.classList.remove('is-run'); if (RM || !vis) return; void bar.offsetWidth; bar.classList.add('is-run'); if (!hold) timer = setTimeout(() => next(1), DUR); };
  const ui = () => { cnt.textContent = String(at + 1).padStart(2, '0'); nxt.textContent = names[(at + 1) % n]; run(); };
  const done = (c, cls) => { const el = inn(c); let ok = false; const fin = () => { if (ok) return; ok = true; c.classList.add('no-tr'); c.classList.remove(cls, 'is-snap'); el.style.translate = el.style.rotate = ''; void c.offsetWidth; c.classList.remove('no-tr'); busy = false; }; el.addEventListener('animationend', fin, { once: true }); setTimeout(fin, 950); };
  function next(dir = 1) {
    if (busy) return; busy = true;
    const top = cards[at];
    top.style.setProperty('--dir', dir < 0 ? -1 : 1);
    if (RM) { at = (at + 1) % n; lay(); busy = false; ui(); return; }
    top.classList.add('is-out'); done(top, 'is-out');
    at = (at + 1) % n; lay(); write(cards[at]); ui();
  }
  function prev() {
    if (busy) return; busy = true;
    at = (at - 1 + n) % n; const c = cards[at];
    c.classList.add('no-tr'); lay(); void c.offsetWidth; c.classList.remove('no-tr');
    if (RM) { busy = false; ui(); return; }
    c.classList.add('is-in'); done(c, 'is-in'); write(c); ui();
  }
  $$('[data-dk]', sec).forEach(b => b.addEventListener('click', () => +b.dataset.dk > 0 ? next(1) : prev()));
  dk.addEventListener('keydown', e => { if (e.key === 'ArrowRight') next(1); if (e.key === 'ArrowLeft') prev(); });
  const setHold = h => { hold = h; sec.classList.toggle('is-hold', h); if (h) clearTimeout(timer); else run(); };
  dk.addEventListener('mouseenter', () => setHold(true)); dk.addEventListener('mouseleave', () => setHold(false));
  /* drag the top card */
  let x0 = null, y0 = 0, dx = 0, drag = false, pid = 0;
  dk.addEventListener('pointerdown', e => { const c = cards[at]; if (busy || !c.contains(e.target) || e.target.closest('a')) return; x0 = e.clientX; y0 = e.clientY; dx = 0; drag = false; pid = e.pointerId; });
  dk.addEventListener('pointermove', e => {
    if (x0 === null || e.pointerId !== pid) return; dx = e.clientX - x0;
    if (!drag) { if (Math.abs(dx) < 8) return; if (Math.abs(e.clientY - y0) > Math.abs(dx)) { x0 = null; return; } drag = true; dk.setPointerCapture(pid); clearTimeout(timer); }
    const el = inn(cards[at]); el.style.translate = dx + 'px ' + (-Math.abs(dx) * .06) + 'px'; el.style.rotate = (dx * .05) + 'deg';
  });
  const up = () => {
    if (x0 === null) return; x0 = null; if (!drag) return; drag = false;
    if (Math.abs(dx) > 90) next(dx < 0 ? -1 : 1);
    else { const c = cards[at], el = inn(c); c.classList.add('is-snap'); el.style.translate = el.style.rotate = ''; setTimeout(() => c.classList.remove('is-snap'), 520); run(); }
  };
  dk.addEventListener('pointerup', up); dk.addEventListener('pointercancel', up);
  /* start */
  lay(); cards[0].classList.add('is-w');
  const startInView = dk.getBoundingClientRect().top < innerHeight; let first = !startInView && !RM;
  if (first) cards[0].classList.remove('is-w');
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && first) { first = false; write(cards[at]); } run(); }, { threshold: .3 }).observe(dk);
  d.addEventListener('visibilitychange', () => { if (d.hidden) clearTimeout(timer); else run(); });
})();

/* book page: the three steps play through on their own (line fills, active step previews what happens); tap a step to jump */
(function flow() {
  const f = $('[data-flow]'); if (!f) return;
  const steps = $$('li', f), n = steps.length; let at = 0, timer = 0, vis = false;
  const set = i => { at = (i + n) % n; steps.forEach((s, k) => s.classList.toggle('is-on', k === at)); f.style.setProperty('--fp', n > 1 ? at / (n - 1) : 0); };
  const run = () => { clearTimeout(timer); if (RM || !vis) return; timer = setTimeout(() => { set(at + 1); run(); }, at === n - 1 ? 3600 : 3000); };
  steps.forEach((s, k) => $('.v4b-flow__row', s).addEventListener('click', () => { set(k); run(); }));
  new IntersectionObserver(es => { vis = es[0].isIntersecting; run(); }, { threshold: .3 }).observe(f);
  set(0);
})();

/* big one-word headings never spill past the screen (a phone's larger text setting can push them wider) */
(function fitHeads() {
  const fit = () => $$('.v4-h__big').forEach(h => {
    h.style.fontSize = ''; const c = (h.parentElement && h.parentElement.parentElement) || d.body; const cr = c.getBoundingClientRect();
    const limit = Math.min(cr.right - parseFloat(getComputedStyle(c).paddingRight || 0), innerWidth - 8);
    let fs = parseFloat(getComputedStyle(h).fontSize), k = 0;
    const right = () => { const r = d.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().right; };
    while (right() > limit + 1 && k++ < 14) { fs *= .94; h.style.fontSize = fs + 'px'; }
  });
  fit(); addEventListener('resize', () => { clearTimeout(fit.t); fit.t = setTimeout(fit, 150); }, { passive: true });
  d.fonts && d.fonts.ready.then(fit);
})();

/* phones: lock the page while the chat sheet is open; tapping the dimmed page closes it */
(function chatSheet() {
  const chat = $('.ev-chat'); if (!chat) return;
  const sync = () => { const on = chat.classList.contains('is-open') && innerWidth <= 760; d.documentElement.classList.toggle('ev-chat-lock', on); if (window.__lenis) on ? __lenis.stop() : __lenis.start(); };
  new MutationObserver(sync).observe(chat, { attributes: true, attributeFilter: ['class'] });
  chat.addEventListener('click', e => { if (e.target === chat && chat.classList.contains('is-open')) { const x = $('.ev-chat__close', chat); x && x.click(); } });
})();

/* light stone bands: anchor the texture to the page, so neighbouring bands read as one wall */
(() => {
  const L = [...document.querySelectorAll('.v4lt')]; if (!L.length) return;
  const f = () => L.forEach(s => s.style.setProperty('--bgy', -Math.round(s.getBoundingClientRect().top + scrollY) + 'px'));
  f(); addEventListener('load', f); let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(f, 200); }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(t); t = setTimeout(f, 200); }).observe(document.body);
})();

/* colourway switch: Olive (cream + olive stone) / Charcoal (marble + graphite stone) */
(() => {
  let link = document.getElementById('ev-tone-css'); if (!link) return;
  const d = document.documentElement;
  const sync = () => document.querySelectorAll('[data-tone-toggle]').forEach(b => { b.setAttribute('aria-pressed', d.dataset.tone === 'charcoal' ? 'true' : 'false'); if (b.dataset.tip) b.dataset.tip = d.dataset.tone === 'charcoal' ? 'Olive' : 'Charcoal'; });
  /* the switch is a plain cross-fade of the whole page: the other sheet and its stone textures load first
     (not applied), then one swap inside a view transition — no flash, no half-styled page in between */
  const TEX = { olive: ['olive', 'cream'], charcoal: ['graphite', 'marble'] };
  const img = (u) => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = u; (i.decode ? i.decode().then(r, r) : 0); });
  const ready = {};
  const prep = (t) => ready[t] || (ready[t] = new Promise(res => {
    const next = link.cloneNode(); next.removeAttribute('id'); next.href = link.dataset[t]; next.media = 'print';
    const sheet = new Promise(r => { next.onload = next.onerror = r; }); link.after(next);
    const tex = TEX[t].flatMap(n => ['/assets/gen/tone-' + n + '.webp', '/assets/gen/tone-' + n + '-sm.webp']).map(img);
    Promise.race([Promise.all([sheet, ...tex]), new Promise(r => setTimeout(r, 2500))]).then(() => res(next));
  }));
  let busy = false;
  const set = async (t) => {
    if (d.dataset.tone === t || busy) return; busy = true;
    const next = await prep(t);
    const swap = () => { next.media = 'all'; next.id = 'ev-tone-css'; link.remove(); link = next; d.dataset.tone = t; sync(); };
    try { localStorage.setItem('ev-tone', t); } catch (e) {}
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !RM) {
      d.classList.add('is-toning');
      const vt = document.startViewTransition(swap);
      vt.finished.finally(() => { d.classList.remove('is-toning'); busy = false; delete ready[t]; });
    } else { swap(); busy = false; delete ready[t]; }
  };
  /* warm the other colourway as soon as the page is idle, so the first switch is instant */
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => prep(d.dataset.tone === 'charcoal' ? 'olive' : 'charcoal')), 2500);
  sync();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tone-toggle]'); if (!b) return;
    set(d.dataset.tone === 'charcoal' ? 'olive' : 'charcoal');
  });
})();

/* celebrities showcase: the next card grows into the stage, the name fills, autoplay with a progress line, swipe on phones */
(() => {
  const S = document.querySelector('[data-show]'); if (!S) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, G = window.gsap;
  const slides = [...S.querySelectorAll('.v4c-show__slide')], bgs = [...S.querySelectorAll('.v4c-show__bg img')], cards = [...S.querySelectorAll('.v4c-show__card')];
  const hero = S.querySelector('.v4c-show__hero'), heroImg = hero.querySelector('img'), nEl = S.querySelector('[data-show-n]'), big = S.querySelector('[data-show-big]'), bar = S.querySelector('.v4c-show__bar i');
  const N = slides.length, DUR = 6.5; let cur = 0, busy = false, prog = null, inView = false;
  const pad = n => String(n + 1).padStart(2, '0');
  const queue = () => cards.forEach((c, k) => { const order = (k - cur + N) % N; c.style.order = order; c.classList.toggle('is-gone', order === 0 || order > 3); });
  function text(i) {
    slides.forEach((s, k) => { const on = k === i; s.classList.toggle('is-on', on); s.setAttribute('aria-hidden', on ? 'false' : 'true'); });
    if (G && !RM) { const s = slides[i]; G.fromTo(s.querySelectorAll('.v4c-show__role, .v4c-show__name span, .v4c-show__what, .v4c-show__d'), { y: 38, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .07 }); }
    nEl.textContent = pad(i); big.textContent = pad(i);
    bgs.forEach((b, k) => b.classList.toggle('is-on', k === i));
  }
  function run() { if (!G || RM || !inView) return; prog && prog.kill(); prog = G.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: DUR, ease: 'none', onComplete: () => go(cur + 1) }); }
  function go(i) {
    if (busy) return; i = (i + N) % N; if (i === cur) return;
    const card = cards[i], to = hero.getBoundingClientRect();
    const swap = () => { heroImg.src = card.querySelector('img').src.replace('-sm.webp', '.webp'); heroImg.style.objectPosition = card.querySelector('img').style.objectPosition; heroImg.alt = card.querySelector('b').textContent + ' at Evessé'; };
    cur = i; text(i);
    if (!G || RM || card.classList.contains('is-gone')) { swap(); queue(); run(); return; }
    busy = true; const from = card.getBoundingClientRect();
    const fly = document.createElement('figure'); fly.className = 'v4c-show__fly'; fly.innerHTML = '<img alt="">'; fly.querySelector('img').src = card.querySelector('img').src; fly.querySelector('img').style.objectPosition = card.querySelector('img').style.objectPosition;
    Object.assign(fly.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' }); document.body.appendChild(fly);
    card.style.opacity = 0;
    G.timeline({ onComplete: () => { swap(); fly.remove(); card.style.opacity = ''; queue(); G.fromTo(cards.filter(c => !c.classList.contains('is-gone')), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .6, ease: 'power3.out', stagger: .06 }); busy = false; run(); } })
      .to(heroImg, { scale: 1.06, opacity: .35, duration: .7, ease: 'power2.inOut' }, 0)
      .to(fly, { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: 10, duration: .95, ease: 'expo.inOut' }, 0)
      .set(heroImg, { scale: 1, opacity: 1 });
  }
  S.querySelectorAll('[data-show-go]').forEach(b => b.addEventListener('click', () => go(cur + +b.dataset.showGo)));
  cards.forEach((c, k) => c.addEventListener('click', () => go(k)));
  S.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
  let tx = null; S.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  S.addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 45) go(cur + (dx < 0 ? 1 : -1)); tx = null; });
  S.addEventListener('pointerenter', () => prog && prog.pause()); S.addEventListener('pointerleave', () => prog && prog.resume());
  new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) { if (!prog) run(); else prog.resume(); } else prog && prog.pause(); }, { threshold: .35 }).observe(S);
  queue(); text(0);
})();
