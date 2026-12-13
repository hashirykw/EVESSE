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
    .from('.v4-eyebrow', { y: 18, opacity: 0, duration: 1 }, .5)
    .from('.v4-h__big', { yPercent: 35, opacity: 0, duration: 1.3 }, .6)
    .from('.v4-h__script', { y: 16, opacity: 0, duration: 1.1 }, .95)
    .from(['.v4-sub', '.v4-cta', '.v4-data li'], { y: 18, opacity: 0, duration: .9, stagger: .08 }, 1.05)
    .from('.v4-reel', { y: 40, opacity: 0, duration: 1.1 }, 1.2);
})();

/* footer wordmark flickers on like a lamp when it scrolls in */
if (G) gsap.from('.v4-foot__word', { opacity: 0, filter: 'blur(8px)', duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: '.v4-foot', start: 'top 80%' } });

/* hero footage: on first load only, opens as a soft pixel mosaic of the clip (Surface's square blocks) that clears block by block */
(function mosaic() {
  const box = $('.v4-box'), vid = $('.v4-box__vid'); if (!box || !vid) return;
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-in')));
  if (RM) return;
  const cv = d.createElement('canvas'); cv.className = 'v4-mosaic'; cv.setAttribute('aria-hidden', 'true'); vid.after(cv);
  const ctx = cv.getContext('2d'), sm = d.createElement('canvas'), sx = sm.getContext('2d', { willReadFrequently: true });
  const poster = new Image(); poster.src = vid.getAttribute('poster');
  let W = 0, H = 0, run = null;
  const size = () => { W = cv.width = Math.round(box.clientWidth); H = cv.height = Math.round(box.clientHeight); };
  size(); addEventListener('resize', size);
  const src = () => (vid.readyState >= 2 ? vid : (poster.complete && poster.naturalWidth ? poster : null));
  const ease = t => 1 - Math.pow(1 - t, 3);
  /* re-tone the tiles into the site's sage greys: the clip's light and shade, none of its colour */
  const DK = [58, 67, 64], LT = [226, 232, 229];
  function tint(c, r) {
    const im = sx.getImageData(0, 0, c, r), p = im.data;
    for (let i = 0; i < p.length; i += 4) {
      const l = Math.min(1, Math.max(0, ((.299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]) / 255 - .08) / .84));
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
    for (let k = 0; k < n; k++) {
      const a = (t < start[k] ? 1 : 0) * appear; if (!a) continue;
      const cx = k % cols, cy = (k / cols) | 0;
      ctx.globalAlpha = a; ctx.drawImage(sm, cx, cy, 1, 1, Math.floor(cx * tw), Math.floor(cy * th), Math.ceil(tw) + 1, Math.ceil(th) + 1);
    }
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
  /* opening: the frame starts as large soft tiles of the clinic, then clears */
  play({ cols: 7, in: 0, hold: 420, spread: 1150, fade: 380 });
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

