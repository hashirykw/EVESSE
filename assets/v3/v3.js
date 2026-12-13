/* Variant 3 — Silk & Apothecary */
const d = document, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = window.gsap && window.ScrollTrigger && !RM;
const snd = n => window.EVSound && window.EVSound.play(n);
const base = (window.EV && EV.base) || '/v3/';

/* 1 · loader: the brush writes, the seal stamps, then the page */
(function loader() {
  const pre = $('.v3-pre');
  const go = () => { d.body.classList.add('is-ready'); };
  if (!pre || RM) { pre && pre.remove(); return go(); }
  const seen = sessionStorage.getItem('v3-pre');
  const t = seen ? 900 : 3400;
  if (seen) pre.classList.add('is-quick');
  setTimeout(() => snd('seal'), seen ? 0 : 2600);
  setTimeout(() => { pre.classList.add('is-done'); go(); try { sessionStorage.setItem('v3-pre', '1'); } catch (e) {} setTimeout(() => pre.remove(), 1200); }, t);
})();

/* 3 · water: WebGL ripples under the cursor over the river photo */
(function water() {
  const sec = $('.v3-water'), cv = $('.v3-water__gl'); if (!sec || !cv || RM) return;
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && sec.classList.add('in')), { threshold: .35 }).observe(sec);
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false }); if (!gl) return;
  const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 res,img;uniform float time;uniform vec4 rip[8];
  void main(){
    vec2 uv=v; float ra=res.x/res.y, ia=img.x/img.y; vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);
    vec2 tuv=(uv-.5)*s/1.35+vec2(.5,.3); tuv.y=1.-tuv.y;
    vec2 off=vec2(0.); float hl=0.;
    for(int i=0;i<8;i++){ vec4 r=rip[i]; if(r.w<=0.) continue; vec2 dv=(uv-r.xy)*vec2(ra,1.); float dd=length(dv); float age=time-r.z;
      float w=sin(dd*55.-age*7.)*exp(-dd*5.)*exp(-age*1.1)*r.w; off+=normalize(dv+1e-5)*w*.012; hl+=w; }
    // gentle ambient caustics
    vec2 c=uv*vec2(ra,1.)*7.; float k=sin(c.x+time*.6)*sin(c.y*1.3-time*.5)+sin((c.x+c.y)*.7+time*.4);
    off+=vec2(k)*.0018;
    vec3 col=texture2D(t,tuv+off).rgb; col+=vec3(1.,.9,.75)*(max(hl,0.)*.18+max(k,0.)*.025);
    gl_FragColor=vec4(col,1.);
  }`;
  const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pl = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), uRes = U('res'), uImg = U('img'), uTime = U('time'), uRip = U('rip');
  const im = new Image(); im.src = cv.dataset.src;
  const tex = gl.createTexture();
  const rips = new Float32Array(32); let ri = 0, t0 = performance.now(), visible = false, ready = false, lastAdd = 0;
  im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.uniform2f(uImg, im.naturalWidth, im.naturalHeight); ready = true; sec.classList.add('is-gl'); };
  const size = () => { const r = Math.min(1.5, devicePixelRatio || 1); cv.width = sec.clientWidth * r; cv.height = sec.clientHeight * r; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uRes, cv.width, cv.height); };
  size(); addEventListener('resize', size);
  const add = (x, y, s) => { const t = (performance.now() - t0) / 1000; rips.set([x, y, t, s], ri * 4); ri = (ri + 1) % 8; };
  sec.addEventListener('pointermove', e => { const now = performance.now(); if (now - lastAdd < 70) return; lastAdd = now; const r = cv.getBoundingClientRect(); add((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, .55); });
  sec.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); add((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, 1.4); snd('plip'); });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(sec);
  setInterval(() => { if (visible) add(.25 + Math.random() * .6, .2 + Math.random() * .5, .35); }, 2600);
  (function loop() { requestAnimationFrame(loop); if (!visible || !ready) return; gl.uniform1f(uTime, (performance.now() - t0) / 1000); gl.uniform4fv(uRip, rips); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); })();
})();

/* plan store (shared by stones, drawers, silk, drawer panel) */
const Plan = (() => {
  let items = []; try { items = JSON.parse(sessionStorage.getItem('v3-plan') || '[]'); } catch (e) {}
  const subs = [];
  const save = () => { try { sessionStorage.setItem('v3-plan', JSON.stringify(items)); } catch (e) {} subs.forEach(f => f(items)); };
  return {
    add(slug, name) { if (items.find(i => i.slug === slug)) return false; if (items.length >= 5) items.shift(); items.push({ slug, name }); save(); return true; },
    remove(slug) { items = items.filter(i => i.slug !== slug); save(); },
    clear() { items = []; save(); }, get items() { return items; }, on(f) { subs.push(f); f(items); },
  };
})();
function sendPlan() {
  if (!Plan.items.length) { window.EVChat && EVChat.open(); return; }
  const b = (EV.branches || [])[0];
  const msg = 'Hello Evessé, I\'d like to discuss this plan with Dr Faria:\n' + Plan.items.map(i => '• ' + i.name).join('\n') + '\n\nMy name: \nMy phone: ';
  const cloth = $('.v3-silk__cloth'); cloth && cloth.classList.add('is-tied'); snd('seal');
  setTimeout(() => window.open('https://wa.me/' + b.wa + '?text=' + encodeURIComponent(msg), '_blank', 'noopener'), cloth ? 900 : 0);
}
$$('[data-plan-add]').forEach(btn => btn.addEventListener('click', () => {
  Plan.add(btn.dataset.planAdd, btn.dataset.planName);
  const st = btn.closest('.v3-stone'); if (st) { st.classList.remove('is-sealed'); void st.offsetWidth; st.classList.add('is-sealed'); }
  btn.textContent = 'In your plan';
}));
$$('[data-plan-send]').forEach(b => b.addEventListener('click', sendPlan));

/* plan drawer + floating button */
(function planUI() {
  const aside = $('.v3-plan'), btn = $('.v3-planbtn'); if (!aside) return;
  const list = $('.v3-plan__list', aside), stones = $$('.v3-plan__stones i', aside);
  const open = v => { if (v) { aside.hidden = false; requestAnimationFrame(() => aside.classList.add('is-open')); window.__lenis && __lenis.stop(); } else { aside.classList.remove('is-open'); setTimeout(() => aside.hidden = true, 450); window.__lenis && __lenis.start(); } };
  btn.addEventListener('click', () => open(true));
  $('[data-plan-close]', aside).addEventListener('click', () => open(false));
  aside.addEventListener('click', e => { if (e.target === aside) open(false); });
  $('[data-plan-clear]', aside).addEventListener('click', () => Plan.clear());
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && !aside.hidden) open(false); });
  Plan.on(items => {
    btn.hidden = !items.length; $('b', btn).textContent = items.length;
    list.innerHTML = items.map(i => '<li>' + i.name + '<button type="button" data-rm="' + i.slug + '">Remove</button></li>').join('') || '<li class="muted" style="font-family:var(--f-sans);font-size:.9rem">Nothing yet.</li>';
    stones.forEach((s, k) => s.classList.toggle('on', k < items.length));
    $$('[data-rm]', list).forEach(r => r.addEventListener('click', () => Plan.remove(r.dataset.rm)));
    // silk section mirror
    const sl = $('.v3-silk__list'), items_ = $('.v3-silk__items'), cnt = $('.v3-silk__count b');
    if (sl) sl.innerHTML = items.length ? items.map(i => '<li>' + i.name + '</li>').join('') : '<li class="muted">Nothing added yet — choose a stone or open a drawer.</li>';
    if (items_) { const have = $$('span', items_).map(s => s.textContent); items_.innerHTML = ''; items.forEach(i => { const s = d.createElement('span'); s.textContent = i.name; if (have.includes(i.name)) s.style.animation = 'none'; items_.appendChild(s); }); }
    if (cnt) cnt.textContent = items.length;
    const cl = $('.v3-silk__cloth'); cl && cl.classList.remove('is-tied');
  });
})();

/* 4 · stones: open one card at a time */
$$('.v3-stone').forEach(st => {
  const b = $('.v3-stone__obj', st);
  b.addEventListener('click', e => { e.stopPropagation(); const on = !st.classList.contains('is-open'); $$('.v3-stone').forEach(x => { x.classList.remove('is-open'); $('.v3-stone__obj', x).setAttribute('aria-expanded', 'false'); }); st.classList.toggle('is-open', on); b.setAttribute('aria-expanded', on); });
  if (matchMedia('(hover: hover)').matches) st.addEventListener('mouseenter', () => { $$('.v3-stone').forEach(x => x.classList.remove('is-open')); st.classList.add('is-open'); });
});
d.addEventListener('click', e => { if (!e.target.closest('.v3-stone')) $$('.v3-stone').forEach(x => x.classList.remove('is-open')); });
// start the river scroller centred on mobile
$$('.v3-scrollx').forEach(s => { if (s.scrollWidth > s.clientWidth) s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2; s.setAttribute('data-lenis-prevent-horizontal', ''); });

/* 5 · noon quiz */
(function quiz() {
  const out = $('.v3-quiz__out'); if (!out) return;
  const R = {
    oily: ['Shine by noon usually means busy oil glands and congested pores.', ['hydrafacial', 'HydraFacial'], ['pores', 'Pore Refining']],
    tight: ['Tightness is a barrier asking for water — hydration from within helps most.', ['profhilo', 'Profhilo'], ['hydrafacial', 'HydraFacial']],
    combo: ['Combination skin needs balance: clear the T-zone, hydrate the cheeks.', ['hydrafacial', 'HydraFacial'], ['prx-t33', 'PRX-T33']],
    red: ['Redness or reactivity needs a diagnosis first — rosacea and dermatitis look alike.', ['medical-dermatology', 'Medical Dermatology'], ['polynucleotides', 'Polynucleotides']],
    dull: ['Dullness is often slow turnover and uneven tone.', ['prx-t33', 'PRX-T33'], ['q-switch-laser', 'Q-Switch Laser']],
  };
  $$('.v3-pebble').forEach(p => p.addEventListener('click', () => {
    $$('.v3-pebble').forEach(x => x.setAttribute('aria-pressed', x === p)); const [t, a, b] = R[p.dataset.q];
    out.innerHTML = '<p>' + t + ' Dr Faria often starts with <a class="ev-link" href="' + base + 'treatments/' + a[0] + '.html">' + a[1] + '</a> or <a class="ev-link" href="' + base + 'treatments/' + b[0] + '.html">' + b[1] + '</a>.</p><button class="ev-btn ev-btn--solid ev-btn--sm" type="button" data-q-chat>Get my suggested plan</button>';
    $('[data-q-chat]', out).addEventListener('click', () => window.EVChat && EVChat.open());
  }));
})();

/* 6 · mirror ritual: scroll moves through Consult → Treat → Maintain */
(function ritual() {
  const sec = $('.v3-ritual'); if (!sec) return;
  const steps = $$('.v3-ritual__steps li', sec), imgs = $$('.v3-ritual__glass img', sec);
  const set = i => { steps.forEach((s, k) => s.classList.toggle('is-on', k === i)); imgs.forEach((m, k) => m.classList.toggle('is-on', k === i)); };
  if (G && innerWidth > 860) {
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: '+=160%', pin: $('.v3-ritual__pin', sec), scrub: true, onUpdate: s => set(Math.min(2, Math.floor(s.progress * 3))) });
  } else steps.forEach((s, k) => { s.addEventListener('click', () => set(k)); new IntersectionObserver(es => es[0].isIntersecting && set(k), { rootMargin: '-45% 0px -45% 0px' }).observe(s); });
})();

/* 7 · cabinet drawers */
(function cabinet() {
  const view = $('.v3-drawerview'), data = $('#v3-drawers'); if (!view || !data) return;
  const T = JSON.parse(data.textContent), F = n => $('[data-f="' + n + '"]', view); let last = null, cur = null;
  const close = () => { view.classList.remove('is-open'); setTimeout(() => view.hidden = true, 350); window.__lenis && __lenis.start(); last && last.focus({ preventScroll: true }); };
  $$('.v3-drawer').forEach(b => b.addEventListener('click', () => {
    cur = T.find(t => t.slug === b.dataset.drawer); last = b; snd('rustle');
    F('cat').textContent = cur.cat; F('name').textContent = cur.name; F('intro').textContent = cur.treats;
    F('href').href = base + 'treatments/' + cur.slug + '.html';
    F('add').textContent = Plan.items.find(i => i.slug === cur.slug) ? 'In your plan' : 'Add to my plan';
    $('.v3-drawerview__dl', view).innerHTML = cur.chips.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('');
    view.hidden = false; requestAnimationFrame(() => view.classList.add('is-open')); window.__lenis && __lenis.stop(); $('.v3-drawerview__x', view).focus();
  }));
  F('add').addEventListener('click', () => { if (cur) { Plan.add(cur.slug, cur.name); F('add').textContent = 'In your plan'; } });
  $('.v3-drawerview__x', view).addEventListener('click', close);
  view.addEventListener('click', e => { if (e.target === view) close(); });
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && !view.hidden) close(); });
})();

/* 9 · seals stamp one by one */
(function seals() {
  const li = $$('.v3-scroll li'); if (!li.length) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const k = li.indexOf(e.target); setTimeout(() => { e.target.classList.add('in'); snd('seal'); }, k * 140); io.unobserve(e.target); } }), { threshold: .8 });
  li.forEach(l => io.observe(l));
})();

/* 10 · FAQ stones */
(function faq() {
  const card = $('.v3-faq__card'); if (!card) return;
  $$('.v3-fstone[data-a]').forEach(s => s.addEventListener('click', () => {
    $$('.v3-fstone').forEach(x => x.classList.toggle('is-on', x === s));
    $('h3', card).textContent = s.textContent.trim(); $('p', card).textContent = s.dataset.a; card.classList.add('is-on'); snd('rustle');
  }));
})();

/* 11 · footer DHA / North toggle */
$$('.v3-foot__toggle button').forEach(b => b.addEventListener('click', () => {
  const id = b.dataset.br;
  $$('.v3-foot__toggle button').forEach(x => x.setAttribute('aria-selected', x === b));
  $$('.v3-foot__img, .v3-foot__br').forEach(x => x.classList.toggle('is-on', x.dataset.br === id));
}));

/* book page: silk ties when the request is sent */
$$('.ev-book--v3').forEach(f => f.addEventListener('submit', () => setTimeout(() => { if (!$('.ev-book__ok', f).hidden) f.classList.add('is-sent'); }, 50)));
