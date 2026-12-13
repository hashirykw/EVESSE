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
    .from('.v4-box__vid', { scale: 1.1, duration: 2.4, ease: 'power2.out' }, 0)
    .from('.v4-eyebrow', { y: 18, opacity: 0, duration: 1 }, .5)
    .from('.v4-h__big', { yPercent: 35, opacity: 0, duration: 1.3 }, .6)
    .from('.v4-h__script', { y: 16, opacity: 0, duration: 1.1 }, .95)
    .from(['.v4-sub', '.v4-cta', '.v4-data li'], { y: 18, opacity: 0, duration: .9, stagger: .08 }, 1.05)
    .from('.v4-reel', { y: 40, opacity: 0, duration: 1.1 }, 1.2);
})();

/* footer wordmark flickers on like a lamp when it scrolls in */
if (G) gsap.from('.v4-foot__word', { opacity: 0, filter: 'blur(8px)', duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: '.v4-foot', start: 'top 80%' } });

/* hero footage: opens as a soft mosaic of the clip that resolves tile by tile, and the same mosaic
   carries each cut between clips (Surface Dermatology's family of transition, in our own tiles) */
(function mosaic() {
  const box = $('.v4-box'), vid = $('.v4-box__vid'); if (!box || !vid || RM) return;
  const cv = d.createElement('canvas'); cv.className = 'v4-mosaic'; cv.setAttribute('aria-hidden', 'true'); vid.after(cv);
  const ctx = cv.getContext('2d'), sm = d.createElement('canvas'), sx = sm.getContext('2d', { willReadFrequently: true });
  const poster = new Image(); poster.src = vid.getAttribute('poster');
  let W = 0, H = 0, run = null;
  const size = () => { W = cv.width = Math.round(box.clientWidth); H = cv.height = Math.round(box.clientHeight); };
  size(); addEventListener('resize', () => { size(); mkSheen(); });
  const src = () => (vid.readyState >= 2 ? vid : (poster.complete && poster.naturalWidth ? poster : null));
  const ease = t => 1 - Math.pow(1 - t, 3);
  let sheen = null; const mkSheen = () => { sheen = ctx.createLinearGradient(0, 0, 0, H); sheen.addColorStop(0, 'rgba(255,255,255,.10)'); sheen.addColorStop(.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(20,26,24,.12)'); };
  /* re-tone the tiles into the site's sage greys: the clip's light and shade, none of its colour */
  const DK = [58, 67, 64], LT = [226, 232, 229], STEPS = 5;
  function tint(c, r) {
    const im = sx.getImageData(0, 0, c, r), p = im.data;
    for (let i = 0; i < p.length; i += 4) {
      let l = Math.min(1, Math.max(0, ((.299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]) / 255 - .08) / .84)); l = Math.round(l * (STEPS - 1)) / (STEPS - 1);
      p[i] = DK[0] + (LT[0] - DK[0]) * l; p[i + 1] = DK[1] + (LT[1] - DK[1]) * l; p[i + 2] = DK[2] + (LT[2] - DK[2]) * l;
    }
    sx.putImageData(im, 0, 0);
  }
  function play(o) {
    const cols = o.cols, rows = Math.max(3, Math.round(cols * H / W)), n = cols * rows;
    const order = Array.from({ length: n }, (_, k) => k).sort(() => Math.random() - .5);
    const start = new Float32Array(n); order.forEach((k, j) => { start[k] = o.hold + (j / n) * o.spread + Math.random() * 90; });
    run = { o, cols, rows, n, start, t0: performance.now() };
    cv.style.opacity = 1;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!run) return;
    const { o, cols, rows, n, start, t0 } = run, t = now - t0, S = src();
    if (t > o.hold + o.spread + o.fade + 120) { ctx.clearRect(0, 0, W, H); run = null; return; }
    if (sm.width !== cols || sm.height !== rows) { sm.width = cols; sm.height = rows; }
    if (S) { try { sx.drawImage(S, 0, 0, cols, rows); tint(cols, rows); } catch (e) {} } else { sx.fillStyle = '#4b5552'; sx.fillRect(0, 0, cols, rows); }
    ctx.clearRect(0, 0, W, H); ctx.imageSmoothingEnabled = false;
    const tw = W / cols, th = H / rows, appear = o.in ? ease(Math.min(1, t / o.in)) : 1;
    ctx.fillStyle = 'rgba(40, 47, 45, ' + (.9 * appear * Math.max(0, 1 - Math.max(0, t - o.hold) / (o.spread + o.fade))) + ')'; ctx.fillRect(0, 0, W, H);
    const R = Math.min(tw, th) * .06;
    for (let k = 0; k < n; k++) {
      const p = Math.min(1, Math.max(0, (t - start[k]) / o.fade)); let a = (1 - p) * appear; if (a <= .01) continue;
      const cx = k % cols, cy = (k / cols) | 0, sc = 1 - .14 * ease(p);
      const w = tw * sc, h = th * sc, x = cx * tw + (tw - w) / 2, y = cy * th + (th - h) / 2;
      ctx.globalAlpha = a;
      ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + .75, y + .75, w - 1.5, h - 1.5, R * (p ? 2 : 1)) : ctx.rect(x, y, w, h); ctx.clip();
      ctx.drawImage(sm, cx, cy, 1, 1, x - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = sheen; ctx.fillRect(x, y, w, h);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1; ctx.strokeRect(Math.round(x) + .5, Math.round(y) + .5, Math.round(w) - 1, Math.round(h) - 1);
    }
    ctx.globalAlpha = 1;
  }
  mkSheen(); requestAnimationFrame(frame);
  /* opening: the frame starts as large soft tiles of the clinic, then clears */
  play({ cols: 7, in: 0, hold: 420, spread: 1150, fade: 380 });
  /* the cuts inside the b-roll: a quicker, finer mosaic over each join */
  const CUTS = [6, 15.5], seen = new Set();
  vid.addEventListener('timeupdate', () => { if (vid.currentTime < .5) seen.clear(); });
  (function watch() {
    requestAnimationFrame(watch);
    if (vid.paused || run) return;
    const ct = vid.currentTime, dur = vid.duration || 19;
    for (const c of CUTS) { const at = Math.min(c, dur); if (!seen.has(c) && at - ct < .22 && at - ct > 0) { seen.add(c); play({ cols: 9, in: 160, hold: 380, spread: 560, fade: 280 }); } }
  })();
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

