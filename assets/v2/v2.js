/* Variant 2 — Blush Bloom: preloader, hero intro, cursor-drift flowers, falling petals, signature carousel */
const d = document, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = window.gsap && !RM;

/* preloader: real image-load progress, then a soft lift */
(function pre() {
  const el = $('.v2-pre'); if (!el) return intro();
  const imgs = $$('.v2-hero img, .v2-hero__dr').filter(i => !i.complete);
  let done = 0; const total = Math.max(1, imgs.length), bar = $('.v2-pre__bar i');
  const step = () => { done++; bar && bar.style.setProperty('--p', Math.min(1, done / total)); if (done >= total) finish(); };
  if (!imgs.length) { bar && bar.style.setProperty('--p', 1); setTimeout(finish, 350); }
  imgs.forEach(i => { i.addEventListener('load', step, { once: true }); i.addEventListener('error', step, { once: true }); });
  setTimeout(finish, 4000);
  let fin = false;
  function finish() { if (fin) return; fin = true; setTimeout(() => { el.classList.add('is-done'); intro(); }, 250); }
})();

function intro() {
  if (!G || !$('.v2-hero')) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.v2-hero__panel', { scale: .96, opacity: 0, duration: 1.2 })
    .from('.v2-hero__dr', { yPercent: 18, opacity: 0, duration: 1.5 }, '-=.8')
    .from('.v2-hero__flowers', { yPercent: 30, opacity: 0, duration: 1.6 }, '-=1.2')
    .from('.v2-ext', { yPercent: 60, opacity: 0, duration: 1.3, stagger: .12 }, '-=1.3')
    .from('.v2-hero__h em', { opacity: 0, y: 12, duration: 1 }, '-=.8')
    .from('.v2-hero__br--l', { x: -60, y: -40, rotate: -8, opacity: 0, duration: 1.6 }, '-=1.4')
    .from('.v2-hero__br--r', { x: 60, rotate: 8, opacity: 0, duration: 1.6 }, '<');
  // scroll: Dr Faria drifts up slightly and the flowers rise as the hero leaves
  gsap.to('.v2-hero__flowers', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.v2-hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.v2-hero__dr', { yPercent: -4, scale: 1.03, ease: 'none', scrollTrigger: { trigger: '.v2-hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* flowers & branches drift a few pixels with the cursor */
if (!RM && matchMedia('(hover: hover)').matches) {
  const els = $$('[data-mouse]'); let mx = 0, my = 0, cx = 0, cy = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  (function loop() { cx += (mx - cx) * .06; cy += (my - cy) * .06; els.forEach(el => { const k = parseFloat(el.dataset.mouse) || 10; el.style.translate = `${(cx * k).toFixed(2)}px ${(cy * k * .6).toFixed(2)}px`; }); requestAnimationFrame(loop); })();
}

/* falling petals — a light canvas layer that reacts to scroll speed */
(function petals() {
  const cv = $('.v2-petals'); if (!cv || RM) return;
  const ctx = cv.getContext('2d'); let W, H, DPR = Math.min(2, devicePixelRatio || 1);
  const srcs = Array.from({ length: 15 }, (_, i) => '/assets/gen/petal-' + (i + 1) + '.webp').filter((_, i) => i % 1 === 0);
  const imgs = srcs.map(s => { const i = new Image(); i.src = s; return i; });
  const N = innerWidth < 700 ? 9 : 16, P = [];
  const resize = () => { W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; };
  resize(); addEventListener('resize', resize);
  const spawn = (p, top) => Object.assign(p, { x: Math.random() * W, y: top ? -60 * DPR : Math.random() * H, s: (14 + Math.random() * 22) * DPR, r: Math.random() * 6.28, vr: (Math.random() - .5) * .02, vy: (.25 + Math.random() * .45) * DPR, ph: Math.random() * 6.28, img: imgs[(Math.random() * imgs.length) | 0], a: .55 + Math.random() * .4 });
  for (let i = 0; i < N; i++) P.push(spawn({}, false));
  let boost = 0, lastY = scrollY, vis = true;
  addEventListener('scroll', () => { boost = Math.min(6, boost + Math.abs(scrollY - lastY) * .02); lastY = scrollY; }, { passive: true });
  d.addEventListener('visibilitychange', () => { vis = !d.hidden; });
  (function tick(t) {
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
  cards.forEach((_, i) => dots.appendChild(d.createElement('i')));
  const di = $$('i', dots);
  const cur = () => { const x = c.scrollLeft; let best = 0, bd = 1e9; cards.forEach((k, i) => { const dd = Math.abs(k.offsetLeft - c.offsetLeft - x - parseFloat(getComputedStyle(c).paddingLeft)); if (dd < bd) { bd = dd; best = i; } }); return best; };
  const sync = () => { const i = cur(); di.forEach((x, k) => x.classList.toggle('on', k === i)); };
  c.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true }); sync();
  $$('[data-car]').forEach(b => b.addEventListener('click', () => { const i = Math.max(0, Math.min(cards.length - 1, cur() + +b.dataset.car)); c.scrollTo({ left: cards[i].offsetLeft - parseFloat(getComputedStyle(c).paddingLeft), behavior: 'smooth' }); }));
  // drag to scroll with the mouse
  let down = false, sx = 0, sl = 0, moved = false;
  c.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = c.scrollLeft; c.style.scrollSnapType = 'none'; });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; c.scrollLeft = sl - dx; });
  addEventListener('pointerup', () => { if (!down) return; down = false; c.style.scrollSnapType = ''; });
  c.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  c.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation(); }, { passive: true });
  c.setAttribute('data-lenis-prevent-horizontal', '');
})();

/* category cards: images glide inside the rising stack */
if (G && window.ScrollTrigger) $$('.v2-cat__img img').forEach(im => gsap.fromTo(im, { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: im.closest('.ev-stack__card'), start: 'top bottom', end: 'top top', scrub: true } }));

/* navbar icons: give each stroked line a normalised length so the hover can redraw it */
(function () {
  document.querySelectorAll('.ev-nav svg path, .ev-nav svg circle, .ev-nav svg line, .ev-nav svg polyline, .ev-nav svg rect, .ev-nav svg ellipse').forEach(el => {
    const cs = getComputedStyle(el); if (cs.stroke === 'none' && !el.getAttribute('stroke')) return;
    el.setAttribute('pathLength', '1'); el.classList.add('v2-draw');
  });
})();
