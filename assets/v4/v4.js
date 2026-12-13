/* Variant 4 — Amber Serum: opening wipe, bottle rise, splash, orbiting outcomes, dive into the drop */
const d = document, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = window.gsap && window.ScrollTrigger && !RM;
const snd = n => window.EVSound && window.EVSound.play(n);

(function story() {
  const st = $('.v4-story'); if (!st) return;
  if (!G) { $('.v4-wipe') && $('.v4-wipe').remove(); return; }
  const mob = matchMedia('(max-width: 860px)').matches;
  const bottle = $('.v4-bottle'), plinth = $('.v4-plinth--hero'), splash = $('.v4-splash'), orbit = $$('.v4-orbit li'), dive = $('.v4-dive'), acts = $$('.v4-active'), ret = $('.v4-return'), txt = $('.v4-hero__txt');
  gsap.set([bottle, plinth], { xPercent: -50 }); gsap.set(splash, { xPercent: -50, yPercent: -50 });

  // 1 · opening: an ivory window wipes away, the plinth rises, then the bottle rises out of the page
  const intro = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
  intro.fromTo('.v4-window', { scale: .9, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.1, ease: 'expo.out' })
    .to('.v4-wipe', { scaleX: 0, duration: 1.2 }, '+=.1')
    .from(plinth, { yPercent: 100, duration: 1.3, ease: 'expo.out' }, '-=.6')
    .from(bottle, { y: 160, opacity: 0, duration: 1.5, ease: 'expo.out', onStart: () => snd('swell') }, '-=.9')
    .from(txt.children, { y: 30, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out' }, '-=1.4')
    .from('.ev-nav .ev-mark', { scale: 0, rotate: -90, duration: 1, ease: 'back.out(1.7)' }, '-=1.2');

  // 2-5 · scrubbed story
  const R = mob ? 120 : Math.min(260, innerWidth * .17);
  const orb = { a: 0, o: 0 };
  const placeOrbit = () => orbit.forEach((li, k) => { const ang = orb.a + k * (Math.PI * 2 / orbit.length); const z = Math.sin(ang); li.style.transform = `translate(${Math.cos(ang) * R}px, ${z * R * .42}px) scale(${.85 + (z + 1) * .1})`; li.style.opacity = orb.o * (.45 + (z + 1) * .28); li.style.zIndex = z > 0 ? 2 : 0; });
  let dropped = false, actIdx = -1;
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: st, start: 'top top', end: 'bottom bottom', scrub: .8,
    onUpdate: s => {
      if (s.progress > .27 && !dropped) { dropped = true; snd('plip'); } else if (s.progress < .2) dropped = false;
      const p = gsap.utils.clamp(0, .9999, (s.progress - .5) / .34); const i = s.progress > .5 && s.progress < .84 ? Math.floor(p * acts.length) : -1;
      if (i !== actIdx) { actIdx = i; acts.forEach((a, k) => gsap.to(a, { opacity: k === i ? 1 : 0, y: k === i ? 0 : (k < i ? -30 : 30), duration: .5, overwrite: true })); if (i >= 0) snd('chime'); }
      ret.classList.toggle('is-on', s.progress > .9);
      const want = s.progress < .44 || s.progress > .86; if (want !== vidsOn) { vidsOn = want; heroVids.forEach(v => want ? v.play().catch(() => {}) : v.pause()); }
    } } });
  const heroVids = $$('.v4-window video'); let vidsOn = true;
  tl.to([txt, '.v4-reel'], { opacity: 0, y: -40, duration: .12 }, .12)
    .to(bottle, { rotate: -24, y: -30, duration: .12 }, .14)
    .to(bottle, { opacity: 0, duration: .06 }, .24)
    .fromTo(splash, { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: .08, immediateRender: false }, .22)
    .to(orb, { o: 1, duration: .08, onUpdate: placeOrbit }, .26)
    .to(orb, { a: Math.PI * 1.4, duration: .22, onUpdate: placeOrbit }, .24)
    .to(orb, { o: 0, duration: .05, onUpdate: placeOrbit }, .43)
    .to(dive, { clipPath: mob ? 'circle(150% at 50% 62%)' : 'circle(150% at 74% 40%)', duration: .08, ease: 'power2.in' }, .42)
    .to(splash, { scale: 1.6, duration: .08, ease: 'power2.in' }, .42)
    .to(dive, { clipPath: mob ? 'circle(0% at 50% 62%)' : 'circle(0% at 74% 40%)', duration: .06, ease: 'power2.out' }, .86)
    .set(splash, { opacity: 0 }, .86)
    .fromTo(bottle, { rotate: 0, y: -120, opacity: 0 }, { y: 0, opacity: 1, duration: .05, ease: 'power3.out', immediateRender: false }, .9)
    .fromTo(ret, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .05, immediateRender: false }, .92)
    .to('.v4-window__l', { opacity: .35, duration: .05 }, .9);
  placeOrbit();
})();

/* the dive: WebGL lens wobble over the amber macro */
(function lens() {
  const dv = $('.v4-dive'), cv = $('.v4-dive__gl'); if (!dv || !cv || RM) return;
  const gl = cv.getContext('webgl'); if (!gl) return;
  const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 res,img,m;uniform float time;
  void main(){ vec2 uv=v; float ra=res.x/res.y, ia=img.x/img.y; vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);
    vec2 c=(uv-.5)*vec2(ra,1.); float r=length(c);
    float wob=sin(atan(c.y,c.x)*3.+time*.9)*.012+sin(r*14.-time*1.6)*.006;
    vec2 lens=c*(1.-.18*smoothstep(.75,0.,r))+normalize(c+1e-4)*wob + (m-.5)*.03;
    vec2 tuv=lens/vec2(ra,1.)*s+.5; tuv.y=1.-tuv.y;
    vec3 col=texture2D(t,tuv).rgb;
    float rim=smoothstep(.62,.5,r)*smoothstep(.3,.55,r); col+=vec3(1.,.75,.4)*rim*.08*(1.+sin(time+r*20.));
    col*=1.-.35*smoothstep(.45,.95,r);
    gl_FragColor=vec4(col,1.); }`;
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pl = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  const im = new Image(); im.src = cv.dataset.src; let ready = false;
  im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); ['TEXTURE_MIN_FILTER', 'TEXTURE_MAG_FILTER'].forEach(k => gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.LINEAR)); ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T'].forEach(k => gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.uniform2f(U('img'), im.naturalWidth, im.naturalHeight); ready = true; dv.classList.add('is-gl'); };
  const size = () => { const r = Math.min(1.25, devicePixelRatio || 1); cv.width = innerWidth * r; cv.height = innerHeight * r; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('res'), cv.width, cv.height); };
  size(); addEventListener('resize', size);
  let mx = .5, my = .5; addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = 1 - e.clientY / innerHeight; }, { passive: true });
  const t0 = performance.now();
  (function loop() { requestAnimationFrame(loop); if (!ready) return; const cp = getComputedStyle(dv).clipPath; if (cp.startsWith('circle(0')) return; gl.uniform1f(U('time'), (performance.now() - t0) / 1000); gl.uniform2f(U('m'), mx, my); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); })();
})();

/* footer wordmark flickers on like a lamp when it scrolls in */
if (G) gsap.from('.v4-foot__word', { opacity: 0, filter: 'blur(8px)', duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: '.v4-foot', start: 'top 80%' } });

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
/* respect reduced motion: hold hero videos on their poster */
if (RM) $$('.v4-window video').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
