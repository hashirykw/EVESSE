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
const STATS = $$('.v4-data b').map(b => { const m = b.textContent.trim().match(/^(\d+)(.*)$/); if (!m) return null; b.style.minWidth = (b.textContent.trim().length * .62) + 'em'; if (!RM) b.textContent = '0' + m[2]; return { b, end: +m[1], tail: m[2] }; }).filter(Boolean);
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
   nearest skin when the pointer is over the backdrop), jumps where you tap, and the side card reads out the zone under it,
   joined by a live wire. Everything is computed in the photo's own pixels (1536 × 1018), so it stays exact at any screen size. */
(function lens() {
  const v = $('.v4-vis'), stage = $('.v4-vis__stage'), data = $('#v4-zones'); if (!v || !stage || !data) return;
  const IW = 1536, IH = 1018, PAD = 140, TOP = 210 /* backdrop added left of and above the photo */, SKIN = [[470,97],[456,93],[441,104],[441,116],[435,119],[435,129],[430,130],[430,148],[424,153],[409,201],[404,233],[386,250],[385,268],[360,308],[367,355],[375,356],[376,391],[361,423],[338,424],[337,417],[330,415],[330,408],[323,405],[282,403],[277,397],[242,397],[232,392],[209,407],[206,418],[216,435],[247,468],[276,487],[280,513],[288,517],[299,555],[294,601],[288,602],[280,627],[273,629],[261,649],[250,715],[229,743],[143,821],[100,878],[99,888],[94,889],[92,900],[86,904],[68,942],[58,973],[58,1007],[53,1008],[53,1017],[725,1017],[693,940],[671,904],[651,884],[619,865],[581,850],[487,833],[476,825],[469,806],[471,712],[481,674],[509,606],[526,586],[542,577],[634,561],[650,551],[659,536],[660,524],[647,496],[647,472],[653,453],[647,444],[646,412],[636,399],[636,374],[654,358],[661,343],[650,325],[625,310],[593,282],[585,267],[584,247],[575,244],[575,213],[539,152],[503,117]];
  const { base, zones: Z } = JSON.parse(data.textContent);
  const card = $('.v4-zone', v), media = $('.v4-vis__media', v), wire = $('.v4-vis__wire', v);
  const wPath = wire && $('path', wire), wDot = wire && $('.dot', wire), wRing = wire && $('.ring', wire);
  const el = { name: $('.v4-zone__name', card), c: $('.v4-zone__c', card), d: $('.v4-zone__d', card), tx: $('.v4-zone__tx', card), i: $('.v4-zone__i', card), xy: $('.v4-zone__xy', card) };
  const pad = n => String(n).padStart(2, '0');

  const inside = (x, y) => { let o = false; for (let i = 0, j = SKIN.length - 1; i < SKIN.length; j = i++) { const [xi, yi] = SKIN[i], [xj, yj] = SKIN[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
  const nearest = (x, y) => { let best = null, bd = Infinity; for (let i = 0, j = SKIN.length - 1; i < SKIN.length; j = i++) { const [ax, ay] = SKIN[j], [bx, by] = SKIN[i], dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); const px = ax + t * dx, py = ay + t * dy, d = (px - x) ** 2 + (py - y) ** 2; if (d < bd) { bd = d; best = [px, py]; } } return best; };
  const zoneAt = (x, y) => { let k = 0, bd = Infinity; Z.forEach((z, i) => { const d = (z.x - x) ** 2 + (z.y - y) ** 2; if (d < bd) { bd = d; k = i; } }); return k; };
  /* keep a point on skin: if it falls on the backdrop or hair, take the closest skin edge and step a little inwards */
  const clamp = (x, y) => { x = Math.max(0, Math.min(IW, x)); y = Math.max(0, Math.min(IH, y)); if (inside(x, y)) return [x, y];
    const [px, py] = nearest(x, y), z = Z[zoneAt(px, py)], dx = z.x - px, dy = z.y - py, l = Math.hypot(dx, dy) || 1, s = Math.min(26, l);
    return [px + dx / l * s, py + dy / l * s]; };

  let S = { k: 1, l: 0, t: 0 }; /* photo-pixel scale and stage offset, relative to the panel */
  const measure = () => { const r = stage.getBoundingClientRect(), p = v.getBoundingClientRect(); S = { k: r.height / (IH + TOP), l: r.left - p.left, t: r.top - p.top }; v.style.setProperty('--lr', Math.round(S.k * IW * .062) + 'px'); };
  new ResizeObserver(measure).observe(media); measure();

  let zi = 0, cur = 0, mode = 'tour', until = 0, tTour = performance.now();
  let tx = Z[0].x, ty = Z[0].y, x = tx, y = ty, raf = 0, on = false;
  const show = k => {
    if (k === cur) return; cur = k; const z = Z[k];
    el.name.textContent = z.n; el.c.textContent = z.c; el.d.textContent = z.d; el.i.textContent = pad(k + 1) + ' / ' + pad(Z.length);
    el.tx.innerHTML = z.u.map((s, i) => '<a href="' + base + 'treatments/' + s + '.html">' + z.tx[i] + '</a>').join('');
    card.classList.remove('is-swap'); void card.offsetWidth; card.classList.add('is-swap');
  };
  const goZone = (k, hold) => { zi = (k + Z.length) % Z.length; tx = Z[zi].x; ty = Z[zi].y; tTour = performance.now(); if (hold) { mode = 'pin'; until = performance.now() + hold; card.setAttribute('aria-live', 'polite'); } };

  const tick = now => {
    raf = requestAnimationFrame(tick);
    if (mode === 'pin' && now > until) { mode = 'tour'; card.removeAttribute('aria-live'); zi = zoneAt(x, y); tTour = now; }
    if (mode === 'tour') {
      if (!RM && now - tTour > 3400) goZone(zi + 1);
      const k = now / 1000, z = Z[zi]; [tx, ty] = clamp(z.x + Math.sin(k * .9) * 16, z.y + Math.cos(k * .7) * 12);
    }
    const e = RM ? 1 : (mode === 'hover' ? .2 : .06); x += (tx - x) * e; y += (ty - y) * e;
    const sx = x * S.k, sy = y * S.k;
    v.style.setProperty('--mx', sx.toFixed(1) + 'px'); v.style.setProperty('--my', sy.toFixed(1) + 'px');
    el.xy.textContent = 'x ' + (x / IW).toFixed(2) + ' · y ' + (y / IH).toFixed(2);
    show(zoneAt(x, y));
    if (wire && wire.getBoundingClientRect().width && getComputedStyle(wire).display !== 'none') {
      const p = v.getBoundingClientRect(), c = card.getBoundingClientRect();
      const ax = S.l + PAD * S.k + sx, ay = S.t + TOP * S.k + sy, bx = c.left - p.left, by = Math.max(c.top - p.top + 28, Math.min(c.bottom - p.top - 28, ay)), kx = bx - 48;
      wPath.setAttribute('d', 'M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + 'L' + kx.toFixed(1) + ' ' + ay.toFixed(1) + 'L' + bx.toFixed(1) + ' ' + by.toFixed(1));
      [wDot, wRing].forEach(cc => { cc.setAttribute('cx', ax.toFixed(1)); cc.setAttribute('cy', ay.toFixed(1)); });
    }
  };
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !on) { on = true; measure(); raf = requestAnimationFrame(tick); } else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); } })).observe(v);

  const toImg = e => { const r = stage.getBoundingClientRect(), k = r.height / (IH + TOP); return [(e.clientX - r.left) / k - PAD, (e.clientY - r.top) / k - TOP]; };
  media.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mode = 'hover'; [tx, ty] = clamp(...toImg(e)); });
  media.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; mode = 'tour'; zi = zoneAt(x, y); tTour = performance.now(); });
  media.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; [tx, ty] = clamp(...toImg(e)); mode = 'pin'; until = performance.now() + 6000; });
  $$('[data-zone]', card).forEach(b => b.addEventListener('click', () => { goZone(cur + +b.dataset.zone, 8000); }));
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

