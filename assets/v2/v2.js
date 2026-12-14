/* Variant 2 — Blush Bloom: cursor-drift blossoms, a few falling petals behind the content, signature carousel,
   and the gallery wheel (photos on a ring around the viewer, turned by scrolling). Text is never hidden on load. */
const d = document, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = window.gsap && window.ScrollTrigger && !RM;

/* hero: only the photo settles (a slow zoom-out); words and buttons are there from the first paint */
if (G && $('.v2-hero__ph img')) {
  gsap.fromTo('.v2-hero__ph img', { scale: 1.08 }, { scale: 1, duration: 2.2, ease: 'expo.out' });
  gsap.to('.v2-hero__ph img', { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.v2-hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* blossom branches drift a few pixels with the cursor */
if (!RM && matchMedia('(hover: hover)').matches) {
  const els = $$('[data-mouse]'); let mx = 0, my = 0, cx = 0, cy = 0, run = false;
  const loop = () => { cx += (mx - cx) * .06; cy += (my - cy) * .06; els.forEach(el => { const k = parseFloat(el.dataset.mouse) || 10; el.style.translate = `${(cx * k).toFixed(2)}px ${(cy * k * .6).toFixed(2)}px`; });
    if (Math.abs(mx - cx) + Math.abs(my - cy) > .0005) requestAnimationFrame(loop); else run = false; };
  if (els.length) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; if (!run) { run = true; requestAnimationFrame(loop); } }, { passive: true });
}

/* falling petals — a light canvas layer behind the content that reacts to scroll speed */
(function petals() {
  const cv = $('.v2-petals'); if (!cv || RM) return;
  const ctx = cv.getContext('2d'); let W, H; const DPR = Math.min(2, devicePixelRatio || 1);
  const imgs = [1, 3, 5, 7, 9, 11, 13, 15].map(n => { const i = new Image(); i.src = '/assets/gen/petal-' + n + '.webp'; return i; });
  const N = innerWidth < 700 ? 6 : 11, P = [];
  const resize = () => { W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR; };
  resize(); addEventListener('resize', resize);
  const spawn = (p, top) => Object.assign(p, { x: Math.random() * W, y: top ? -60 * DPR : Math.random() * H, s: (14 + Math.random() * 18) * DPR, r: Math.random() * 6.28, vr: (Math.random() - .5) * .02, vy: (.22 + Math.random() * .4) * DPR, ph: Math.random() * 6.28, img: imgs[(Math.random() * imgs.length) | 0], a: .5 + Math.random() * .4 });
  for (let i = 0; i < N; i++) P.push(spawn({}, false));
  let boost = 0, lastY = scrollY, vis = true;
  addEventListener('scroll', () => { boost = Math.min(5, boost + Math.abs(scrollY - lastY) * .015); lastY = scrollY; }, { passive: true });
  d.addEventListener('visibilitychange', () => { vis = !d.hidden; });
  (function tick() {
    requestAnimationFrame(tick); if (!vis) return;
    ctx.clearRect(0, 0, W, H); boost *= .94;
    for (const p of P) {
      p.ph += .012; p.y += p.vy * (1 + boost); p.x += Math.sin(p.ph) * .6 * DPR; p.r += p.vr * (1 + boost * .5);
      if (p.y > H + 60 * DPR) spawn(p, true);
      if (!p.img.complete || !p.img.naturalWidth) continue;
      const k = p.s / Math.max(p.img.naturalWidth, p.img.naturalHeight);
      ctx.save(); ctx.globalAlpha = p.a; ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, .75 + Math.sin(p.ph * 1.7) * .25);
      ctx.drawImage(p.img, -p.img.naturalWidth * k / 2, -p.img.naturalHeight * k / 2, p.img.naturalWidth * k, p.img.naturalHeight * k); ctx.restore();
    }
  })();
})();

/* signature carousel: arrows, dots, drag */
(function car() {
  const c = $('.v2-car'); if (!c) return;
  const cards = $$('.v2-card', c), dots = $('.v2-car__dots');
  cards.forEach(() => dots.appendChild(d.createElement('i')));
  const di = $$('i', dots);
  const pad = () => parseFloat(getComputedStyle(c).paddingLeft);
  const cur = () => { const x = c.scrollLeft; let best = 0, bd = 1e9; cards.forEach((k, i) => { const dd = Math.abs(k.offsetLeft - c.offsetLeft - x - pad()); if (dd < bd) { bd = dd; best = i; } }); return best; };
  const sync = () => { const i = cur(); di.forEach((x, k) => x.classList.toggle('on', k === i)); };
  c.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true }); sync();
  $$('[data-car]').forEach(b => b.addEventListener('click', () => { const i = Math.max(0, Math.min(cards.length - 1, cur() + +b.dataset.car)); c.scrollTo({ left: cards[i].offsetLeft - c.offsetLeft - pad(), behavior: 'smooth' }); }));
  let down = false, sx = 0, sl = 0, moved = false;
  c.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = c.scrollLeft; c.style.scrollSnapType = 'none'; });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; c.scrollLeft = sl - dx; });
  addEventListener('pointerup', () => { if (!down) return; down = false; c.style.scrollSnapType = ''; });
  c.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  c.setAttribute('data-lenis-prevent-horizontal', '');
})();

/* gallery wheel — panels stand on a ring; the viewer sits at its centre (perspective = radius), so the photo in
   front is life-size and the ones either side curve away around you. Scrolling turns the ring. */
(function wheel() {
  const sec = $('.v2-wheel'); if (!sec) return;
  const stage = $('.v2-wheel__stage', sec), ring = $('.v2-wheel__ring', sec), ps = $$('.v2-wheel__p', ring), N = ps.length;
  if (RM || !N) { sec.classList.add('is-flat'); return; }
  const step = 360 / N; let R = 900, theta = 0, target = 0, shown = [], raf = 0, inView = false;
  function layout() {
    const w = ps[0].offsetWidth || 220, gap = w * .16;
    R = Math.round((w + gap) / (2 * Math.sin(Math.PI / N)));
    stage.style.setProperty('--wr', R + 'px');
    ps.forEach((p, i) => { p.style.transform = `rotateY(${(i * step).toFixed(3)}deg) translateZ(${-R}px)`; });
    draw(true);
  }
  function draw(force) {
    ring.style.transform = `translateZ(${R}px) rotateY(${theta.toFixed(3)}deg)`;
    ps.forEach((p, i) => { let a = ((i * step + theta) % 360 + 540) % 360 - 180; const on = Math.abs(a) < 62;
      if (force || shown[i] !== on) { shown[i] = on; p.style.visibility = on ? 'visible' : 'hidden'; } });
  }
  const tick = () => { const dlt = target - theta; theta += dlt * .085; draw(); raf = (Math.abs(dlt) > .01 && inView) ? requestAnimationFrame(tick) : 0; };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  // scroll position → angle (about one and a half photos per screen of scrolling), plus whatever a drag adds
  let extra = 0;
  const aim = () => { const r = sec.getBoundingClientRect(), vh = innerHeight; const p = (vh - r.top) / (vh + r.height); target = 50 - p * step * 7.5 + extra; kick(); };
  new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) aim(); }, { rootMargin: '200px 0px' }).observe(sec);
  addEventListener('scroll', () => { if (inView) aim(); }, { passive: true });
  let down = false, sx = 0, base = 0;
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; base = extra; stage.style.cursor = 'grabbing'; });
  addEventListener('pointermove', e => { if (!down) return; extra = base + (e.clientX - sx) * .12; aim(); }, { passive: true });
  addEventListener('pointerup', () => { if (down) { down = false; stage.style.cursor = ''; } });
  addEventListener('resize', () => { layout(); aim(); });
  layout(); aim(); theta = target; draw(true);
})();

/* navbar icons: give each stroked line a normalised length so the hover can redraw it */
(function () {
  $$('.ev-nav svg path, .ev-nav svg circle, .ev-nav svg line, .ev-nav svg polyline, .ev-nav svg rect, .ev-nav svg ellipse').forEach(el => {
    const cs = getComputedStyle(el); if (cs.stroke === 'none' && !el.getAttribute('stroke')) return;
    el.setAttribute('pathLength', '1'); el.classList.add('v2-draw');
  });
})();
