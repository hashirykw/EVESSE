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

/* consultation panel: the scan lens follows the pointer; with no pointer it drifts slowly over the face */
(function lens() {
  const v = $('.v4-vis'); if (!v) return; const xy = $('.v4-vis__xy', v);
  let hover = false, tx = 0, ty = 0, x = 0, y = 0, raf = 0, t0 = performance.now(), on = false;
  const set = (px, py) => { v.style.setProperty('--mx', px + 'px'); v.style.setProperty('--my', py + 'px'); if (xy) { const r = v.getBoundingClientRect(); xy.textContent = 'x ' + (px / r.width).toFixed(2) + ' · y ' + (py / r.height).toFixed(2); } };
  const tick = now => {
    raf = requestAnimationFrame(tick); const r = v.getBoundingClientRect(), mob = r.width < 900;
    if (!hover) { const k = (now - t0) / 1000, faceW = mob ? r.width : r.width * .34, faceH = mob ? r.width * .62 : r.height; tx = faceW * (mob ? .42 : .82) + Math.sin(k * .45) * faceW * .16; ty = faceH * (mob ? .42 : .4) + Math.sin(k * .7 + 1) * faceH * .12; }
    x += (tx - x) * (RM ? 1 : .12); y += (ty - y) * (RM ? 1 : .12); set(x, y);
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !on) { on = true; raf = requestAnimationFrame(tick); } else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); } }));
  io.observe(v);
  v.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = v.getBoundingClientRect(); hover = true; tx = e.clientX - r.left; ty = e.clientY - r.top; });
  v.addEventListener('pointerleave', () => { hover = false; t0 = performance.now(); });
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

