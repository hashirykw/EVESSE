/* Evessé — shared engine for variants 2–4 (and the switcher + extras on variant 1).
   Lenis + GSAP ScrollTrigger, variant switcher, premium sound, concierge chat, branch finder,
   fanned gallery + lightbox, rising card stack, hollow-text fill, themed listbox. No dependencies beyond the vendored libs. */
(() => {
  'use strict';
  const d = document, root = d.documentElement, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EV = window.EV || {};
  const V = root.dataset.variant || '1';
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  /* ───────── smooth scroll + GSAP ───────── */
  let lenis = null;
  if (window.__lenis) {
    // variant 1 pages: site.js already runs Lenis — only connect ScrollTrigger to it
    lenis = window.__lenis;
    if (window.gsap && window.ScrollTrigger) { gsap.registerPlugin(ScrollTrigger); lenis.on('scroll', ScrollTrigger.update); }
  } else if (window.Lenis && !RM) {
    lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .95 });
    window.__lenis = lenis;
    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    } else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const id = a.getAttribute('href'); if (id.length > 1 && $(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -90 }); } }));
  } else if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  // treatment links etc. carry the active variant's base path
  const vbase = EV.base || '/';
  const G = !!(window.gsap && window.ScrollTrigger) && !RM;

  /* ───────── reveal ───────── */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .12 });
  $$('[data-rv]').forEach((el, i) => { el.style.setProperty('--rv-d', (el.dataset.rv || 0) + 'ms'); io.observe(el); });

  /* ───────── rising card stack (VERZISH "walls") ───────── */
  if (G) $$('.ev-stack').forEach(stack => {
    const cards = $$('.ev-stack__card', stack);
    cards.forEach((c, i) => {
      if (i === cards.length - 1) return;
      gsap.to(c.firstElementChild || c, { scale: .9, filter: 'brightness(.42)', borderRadius: '28px', ease: 'none',
        scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 12%', scrub: true } });
    });
  });

  /* ───────── hollow text that fills on scroll ───────── */
  $$('.ev-hollow').forEach(el => {
    if (!el.dataset.text) el.dataset.text = el.textContent.trim();
    if (!G) { el.style.setProperty('--fill', 1); return; }
    ScrollTrigger.create({ trigger: el, start: 'top 85%', end: 'bottom 35%', scrub: .6,
      onUpdate: s => el.style.setProperty('--fill', s.progress.toFixed(4)) });
  });

  /* ───────── parallax helpers ───────── */
  if (G) $$('[data-par]').forEach(el => gsap.to(el, { yPercent: parseFloat(el.dataset.par) || -12, ease: 'none',
    scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true } }));

  /* ───────── premium sound (synthesised, off by default) ───────── */
  const Sound = (() => {
    let ctx = null, master = null, verb = null, on = store.get('ev-sound') === '1';
    function init() {
      if (ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = .55;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
      master.connect(comp); comp.connect(ctx.destination);
      // small warm room: generated impulse, filtered
      const len = ctx.sampleRate * 1.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const b = ir.getChannelData(ch); for (let i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * .5; }
      verb = ctx.createConvolver(); verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = .22;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; verb.connect(lp); lp.connect(vg); vg.connect(master);
    }
    const now = () => ctx.currentTime;
    function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
    function noise(dur) { const n = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), b = n.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = n; return s; }
    function tone(freq, t, peak, dec, type = 'sine', dest = master, wet = 0) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); env(g, t, .004, peak, dec);
      o.connect(g); g.connect(dest); if (wet && verb) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(verb); } o.start(t); o.stop(t + dec + .05); return o;
    }
    const cues = {
      // felt-and-wood tap: a soft muffled knock, not a click
      tap() { const t = now(); const s = noise(.05), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 2.2; env(g, t, .002, .05, .045); s.connect(bp); bp.connect(g); g.connect(master); s.start(t); tone(196, t, .07, .09, 'sine'); },
      // two-note glass chime (E6 → B6) with a faint inharmonic shimmer
      chime() { const t = now(); [[1318.5, 0], [1975.5, .085]].forEach(([f, dt]) => { tone(f, t + dt, .045, 1.1, 'sine', master, .9); tone(f * 2.76, t + dt, .008, .45, 'sine', master, .6); }); },
      // low warm swell for page changes
      swell() { const t = now(); [130.8, 196, 261.6].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(.022 / (i + 1), t + .35); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); o.connect(g); g.connect(master); const w = ctx.createGain(); w.gain.value = .6; g.connect(w); w.connect(verb); o.start(t); o.stop(t + 1.2); }); },
      // paper rustle (variant 3)
      rustle() { const t = now(); const s = noise(.32), hp = ctx.createBiquadFilter(), g = ctx.createGain(); hp.type = 'bandpass'; hp.frequency.value = 3800; hp.Q.value = .7; g.gain.setValueAtTime(0.0001, t); for (let i = 0; i < 6; i++) g.gain.linearRampToValueAtTime(.012 + Math.random() * .02, t + i * .05 + .02); g.gain.linearRampToValueAtTime(0.0001, t + .32); s.connect(hp); hp.connect(g); g.connect(master); s.start(t); },
      // wax seal press: a soft low thump with a muted pop
      seal() { const t = now(); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(62, t + .16); env(g, t, .006, .11, .22); o.connect(g); g.connect(master); o.start(t); o.stop(t + .3); const s = noise(.06), lp = ctx.createBiquadFilter(), g2 = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900; env(g2, t + .01, .003, .03, .05); s.connect(lp); lp.connect(g2); g2.connect(master); s.start(t); },
      // liquid plip (variant 4)
      plip() { const t = now(); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(980, t); o.frequency.exponentialRampToValueAtTime(320, t + .11); env(g, t, .003, .07, .14); o.connect(g); g.connect(master); const w = ctx.createGain(); w.gain.value = .7; g.connect(w); w.connect(verb); o.start(t); o.stop(t + .2); },
    };
    function play(name) { if (!on) return; init(); if (!ctx) return; if (ctx.state === 'suspended') ctx.resume(); (cues[name] || cues.tap)(); }
    function set(v) { on = v; store.set('ev-sound', v ? '1' : '0'); $$('[data-sound]').forEach(b => { b.setAttribute('aria-pressed', v); b.classList.toggle('is-on', v); }); if (v) { init(); ctx && ctx.resume(); play('chime'); } }
    return { play, set, get on() { return on; } };
  })();
  window.EVSound = Sound;
  $$('[data-sound]').forEach(b => { b.setAttribute('aria-pressed', Sound.on); b.classList.toggle('is-on', Sound.on); b.addEventListener('click', () => Sound.set(!Sound.on)); });
  d.addEventListener('click', e => { const t = e.target.closest('a, button, [role="option"]'); if (!t || t.matches('[data-sound]')) return; const c = t.closest('[data-cue]'); const internal = t.matches('a[href^="/"]') && !t.target; Sound.play(c ? c.dataset.cue : (t.dataset.cue || (internal ? 'swell' : 'tap'))); }, true);

  /* ───────── variant switcher (same page in every variant) ───────── */
  (function switcher() {
    const el = $('.ev-switch'); if (!el) return;
    const here = location.pathname.replace(/\/v[234]\//, '/');
    const page = here.endsWith('/') ? here + 'index.html' : here;
    $$('a[data-v]', el).forEach(a => {
      const v = a.dataset.v, base = v === '1' ? '' : '/v' + v;
      a.href = base + page; if (v === (root.dataset.vpub || V)) a.setAttribute('aria-current', 'true');
    });
    const tog = $('.ev-switch__tog', el);
    tog && tog.addEventListener('click', () => { const o = el.classList.toggle('is-open'); tog.setAttribute('aria-expanded', o); });
    d.addEventListener('click', e => { if (!el.contains(e.target)) { el.classList.remove('is-open'); tog && tog.setAttribute('aria-expanded', false); } });
  })();

  /* ───────── nav: dropdowns, mobile card, scroll state ───────── */
  const nav = $('.ev-nav');
  if (nav) {
    let last = 0;
    const onScroll = y => { nav.classList.toggle('is-scrolled', y > 40); nav.classList.toggle('is-hidden', y > 420 && y > last && !nav.matches(':focus-within')); last = y; root.style.setProperty('--sp', Math.min(1, y / Math.max(1, d.body.scrollHeight - innerHeight)).toFixed(4)); };
    if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll)); else addEventListener('scroll', () => onScroll(scrollY), { passive: true });
  }
  $$('[data-dd]').forEach(dd => {
    const btn = $('[data-dd-btn]', dd), panel = $('[data-dd-panel]', dd); let tm;
    const open = v => { dd.classList.toggle('is-open', v); btn.setAttribute('aria-expanded', v); };
    dd.addEventListener('mouseenter', () => { clearTimeout(tm); open(true); });
    dd.addEventListener('mouseleave', () => { tm = setTimeout(() => open(false), 160); });
    btn.addEventListener('click', e => { e.preventDefault(); open(!dd.classList.contains('is-open')); });
    dd.addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); btn.focus(); } });
    d.addEventListener('click', e => { if (!dd.contains(e.target)) open(false); });
  });
  const menuBtn = $('[data-menu]'), menu = $('.ev-menu');
  if (menuBtn && menu) {
    const set = v => { menu.classList.toggle('is-open', v); menuBtn.setAttribute('aria-expanded', v); };
    menuBtn.addEventListener('click', () => set(!menu.classList.contains('is-open')));
    d.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    d.addEventListener('click', e => { if (!menu.contains(e.target) && !menuBtn.contains(e.target)) set(false); });
    $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
  }

  /* ───────── themed listbox (replaces native select) ───────── */
  /* fuzzy matching for the treatment search: forgives typos, knows a few everyday words */
  const norm = x => (x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/₂/g, '2').replace(/[^a-z0-9]+/g, ' ').trim();
  function lev(a, b) { if (a === b) return 0; const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
  const SYN = { wrinkle: 'botox', wrinkles: 'botox', lines: 'botox', 'anti aging': 'botox', antiaging: 'botox', glow: 'hydrafacial', facial: 'hydrafacial', whitening: 'pigmentation', fairness: 'pigmentation', melasma: 'pigmentation', freckles: 'pigmentation', acne: 'acne scar', pimples: 'acne scar', scars: 'acne scar', scar: 'acne scar', baldness: 'hair transplant', 'hair fall': 'hair transplant', hairfall: 'hair transplant', fat: 'coolsculpting', belly: 'coolsculpting', tummy: 'coolsculpting', weight: 'weight management', lips: 'lip fillers', lip: 'lip fillers', nose: 'rhinoplasty', eyelid: 'eyelid surgery', eyes: 'eyelid surgery', 'under eye': 'dark circles', tight: 'hifu', tightening: 'hifu', sagging: 'hifu', jawline: 'fillers', chin: 'fillers', 'hair removal': 'laser hair removal', waxing: 'laser hair removal', pores: 'pore refining', drip: 'iv wellness', iv: 'iv wellness', ears: 'otoplasty', lipo: 'liposuction' };
  function fscore(q, it) {
    if (!q) return { s: 0 }; const L = it.n, W = it.w;
    if (L.startsWith(q)) return { s: 1000 - L.length, hit: true };
    if (W.some(w => w.startsWith(q))) return { s: 900 - L.length, hit: true };
    if (L.includes(q)) return { s: 820 - L.indexOf(q), hit: true };
    if (it.k.includes(q)) return { s: 700 };
    if (it.g.includes(q)) return { s: 520 };
    const qs = q.replace(/ /g, ''), tol = qs.length <= 3 ? 0 : qs.length <= 5 ? 1 : 2; let best = 99;
    W.concat([L.replace(/ /g, '')]).forEach(w => { best = Math.min(best, lev(qs, w), lev(qs, w.slice(0, qs.length)) + .5, lev(qs, w.slice(0, qs.length + 1)) + .5); });
    if (best <= tol + .5) return { s: 680 - best * 60, fz: true };
    let i = 0; for (const c of qs) { i = L.indexOf(c, i); if (i < 0) break; i++; } if (i > 0 && qs.length >= 4) return { s: 260, fz: true };
    return { s: 0 };
  }
  const esc = x => x.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function listbox(host, items, onPick, placeholder, opt) {
    opt = opt || {}; host.classList.add('ev-lb'); host.innerHTML = '';
    const b = d.createElement('button'); b.type = 'button'; b.className = 'ev-lb__btn'; b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = '<span>' + placeholder + '</span><i aria-hidden="true"></i>';
    const ul = d.createElement('ul'); ul.setAttribute('role', 'listbox'); ul.tabIndex = -1;
    let pop = ul, q = null, empty = null, dym = null, quick = null, lastGrp = null;
    if (opt.search) {
      pop = d.createElement('div'); pop.className = 'ev-lb__list ev-lb__list--x'; ul.className = 'ev-lb__opts';
      const qw = d.createElement('label'); qw.className = 'ev-lb__q'; qw.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
      q = d.createElement('input'); q.type = 'search'; q.placeholder = opt.search; q.setAttribute('aria-label', opt.search); q.autocomplete = 'off'; q.spellcheck = false; qw.appendChild(q);
      const hint = d.createElement('span'); hint.className = 'ev-lb__hint'; hint.textContent = 'Typos are fine'; qw.appendChild(hint);
      pop.append(qw);
      if (opt.popular && opt.popular.length) { quick = d.createElement('div'); quick.className = 'ev-lb__quick'; quick.innerHTML = '<small>Most booked</small><div></div>'; pop.append(quick); }
      pop.append(ul);
    } else ul.className = 'ev-lb__list';
    const meta = [];
    items.forEach(([label, val, sub, grp, kw]) => {
      if (grp && grp !== lastGrp) { const g = d.createElement('li'); g.className = 'ev-lb__grp'; g.setAttribute('role', 'presentation'); g.textContent = grp; ul.appendChild(g); lastGrp = grp; }
      const li = d.createElement('li'); li.setAttribute('role', 'option'); li.tabIndex = -1; li.dataset.val = val; li.dataset.label = label;
      if (sub) { li.classList.add('has-sub'); li.innerHTML = '<span><b></b><small></small></span>'; li.querySelector('b').textContent = label; li.querySelector('small').textContent = sub; } else li.textContent = label;
      if (!grp && lastGrp === null && opt.search) li.classList.add('is-lead');
      ul.appendChild(li); const n = norm(label); meta.push({ li, label, grp: grp || '', n, w: n.split(' '), g: norm(grp), k: norm(kw), plain: !sub });
    });
    if (q) {
      empty = d.createElement('li'); empty.className = 'ev-lb__empty'; empty.setAttribute('role', 'presentation'); empty.textContent = 'Nothing close to that — choose a consultation and Dr Faria will advise.'; empty.hidden = true; ul.appendChild(empty);
      dym = d.createElement('li'); dym.className = 'ev-lb__dym'; dym.setAttribute('role', 'presentation'); dym.hidden = true; ul.insertBefore(dym, ul.firstChild);
      dym.addEventListener('click', () => { const t = dym._li; t && pick(t); });
      if (quick) { const box = quick.querySelector('div'); opt.popular.forEach(nm => { const m = meta.find(x => x.label === nm); if (!m) return; const t = d.createElement('button'); t.type = 'button'; t.textContent = nm.replace(/ \(.*\)/, ''); t.addEventListener('click', () => pick(m.li)); box.appendChild(t); }); }
    }
    host.append(b, pop);
    const opts = () => [...ul.querySelectorAll('li[role="option"]:not([hidden])')];
    const filter = () => {
      const raw = q.value, t = norm(raw); host.classList.toggle('is-q', !!t); quick && (quick.hidden = !!t);
      ul.querySelectorAll('.ev-lb__grp').forEach(g => g.hidden = !!t);
      let n = 0, top = null, topExact = false;
      const syn = SYN[t] ? norm(SYN[t]) : null;
      meta.forEach(m => {
        if (m.li.classList.contains('is-lead')) { m.li.hidden = false; m.li.style.order = t ? 900 : ''; return; }
        if (!t) { m.li.hidden = false; m.li.style.order = ''; if (m.plain) m.li.textContent = m.label; return; }
        let r = fscore(t, m); if (syn) { const r2 = fscore(syn, m); if (r2.s > r.s) r = { s: r2.s - 1, syn: true }; }
        m.li.hidden = r.s <= 0; m.li.style.order = r.s > 0 ? String(1000 - Math.round(r.s)) : '';
        if (r.s > 0) { n++; if (!top || r.s > top.s) { top = { s: r.s, m, r }; } if (r.hit) topExact = true;
          if (m.plain) { const i = m.n === norm(m.label) && r.hit ? m.label.toLowerCase().indexOf(raw.trim().toLowerCase()) : -1;
            m.li.innerHTML = (i >= 0 ? esc(m.label.slice(0, i)) + '<mark>' + esc(m.label.slice(i, i + raw.trim().length)) + '</mark>' + esc(m.label.slice(i + raw.trim().length)) : esc(m.label)) + (m.grp ? '<small class="ev-lb__cat">' + esc(m.grp) + '</small>' : ''); } }
      });
      empty.hidden = n > 0 || !t;
      if (t && top && !topExact) { dym.hidden = false; dym._li = top.m.li; dym.innerHTML = '<span>' + (top.r.syn ? 'Best match' : 'Did you mean') + '</span><b>' + esc(top.m.label) + '</b><i aria-hidden="true">↵</i>'; dym.style.order = '-1'; }
      else { dym.hidden = true; dym._li = null; }
    };
    const open = v => {
      if (v) { const r = host.getBoundingClientRect(), below = innerHeight - r.bottom; host.classList.toggle('is-up', below < 330 && r.top > below); }
      host.classList.toggle('is-open', v); b.setAttribute('aria-expanded', v);
      if (v) { if (q) { q.value = ''; filter(); } setTimeout(() => { if (q) { q.focus({ preventScroll: true }); const sel = ul.querySelector('[aria-selected="true"]'); sel && (ul.scrollTop = Math.max(0, sel.offsetTop - 60)); } else (ul.querySelector('[aria-selected="true"]') || opts()[0]).focus({ preventScroll: true }); }, 60); }
    };
    b.addEventListener('click', () => open(!host.classList.contains('is-open')));
    ul.addEventListener('click', e => { const li = e.target.closest('li[role="option"]'); if (!li) return; pick(li); });
    q && q.addEventListener('input', filter);
    const ranked = () => opts().filter(x => !x.classList.contains('is-lead')).sort((x, y) => (+x.style.order || 0) - (+y.style.order || 0));
    q && q.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); const o = q.value ? ranked() : opts(); (o[0] || opts()[0]).focus(); } else if (e.key === 'Enter') { e.preventDefault(); const o = ranked(); (dym && dym._li) ? pick(dym._li) : o[0] && pick(o[0]); } else if (e.key === 'Escape') { open(false); b.focus(); } });
    ul.addEventListener('keydown', e => {
      const list = q && q.value ? ranked().concat(opts().filter(x => x.classList.contains('is-lead'))) : opts(), i = list.indexOf(d.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (list[i + 1] || list[0]).focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0 && q) q.focus(); else (list[i - 1] || list.at(-1)).focus(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(d.activeElement); } else if (e.key === 'Escape') { open(false); b.focus(); }
    });
    function pick(li) { ul.querySelectorAll('li[role="option"]').forEach(x => x.removeAttribute('aria-selected')); li.setAttribute('aria-selected', 'true'); $('span', b).textContent = li.dataset.label; open(false); b.focus(); onPick(li.dataset.val, li.dataset.label); }
    d.addEventListener('click', e => { if (!host.contains(e.target)) open(false); });
    return host;
  }
  window.EVListbox = listbox;
  window.EVFuzzy = { norm, fscore, SYN };

  /* ───────── branch finder ───────── */
  const BR = EV.branches || [];
  function hav(a, b, c, e) { const R = 6371, t = x => x * Math.PI / 180, dl = t(c - a), dn = t(e - b); const h = Math.sin(dl / 2) ** 2 + Math.cos(t(a)) * Math.cos(t(c)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
  function branchCard(b, km) {
    return '<div class="ev-bf__card"><span class="ev-bf__eyebrow">' + (km != null ? 'Nearest to you · about ' + km.toFixed(km < 10 ? 1 : 0) + ' km' : 'Recommended for your area') + '</span>' +
      '<h4>Evessé ' + b.name + '</h4><p>' + b.addr + '</p><div class="ev-bf__acts">' +
      '<a class="ev-btn ev-btn--solid" href="' + b.map + '" target="_blank" rel="noopener">Directions</a>' +
      '<a class="ev-btn" href="https://wa.me/' + b.wa + '?text=' + encodeURIComponent('Hello Evessé, I\'d like to book a consultation at the ' + b.name + ' clinic.') + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a class="ev-btn" href="tel:' + b.tel + '">Call</a></div></div>';
  }
  const bf = $('.ev-bf');
  if (bf) {
    const out = $('.ev-bf__out', bf), area = $('.ev-bf__area', bf), pre = $('.ev-bf__pre', bf);
    const openBF = () => { bf.hidden = false; requestAnimationFrame(() => bf.classList.add('is-open')); lenis && lenis.stop(); $('.ev-bf__close', bf).focus(); };
    const closeBF = () => { bf.classList.remove('is-open'); setTimeout(() => { bf.hidden = true; }, 380); lenis && lenis.start(); };
    $$('[data-find-branch]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); openBF(); }));
    $('.ev-bf__close', bf).addEventListener('click', closeBF);
    bf.addEventListener('click', e => { if (e.target === bf) closeBF(); });
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && !bf.hidden) closeBF(); });
    $('[data-locate]', bf).addEventListener('click', () => {
      if (!navigator.geolocation) { pre.textContent = 'Location isn\'t available in this browser — pick your area instead.'; return; }
      pre.textContent = 'Asking your browser for your location…';
      navigator.geolocation.getCurrentPosition(p => {
        const { latitude: la, longitude: lo } = p.coords;
        const ranked = BR.map(b => [b, hav(la, lo, b.lat, b.lng)]).sort((a, b) => a[1] - b[1]);
        pre.textContent = 'Your location is used once, in your browser, and never stored.';
        out.innerHTML = branchCard(ranked[0][0], ranked[0][1]); Sound.play('chime');
      }, () => { pre.textContent = 'No problem — pick your area and we\'ll suggest the closest clinic.'; }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 600000 });
    });
    if (area) listbox(area, (EV.areas || []).map(([n, id]) => [n, id]), id => { const b = BR.find(x => x.id === id); out.innerHTML = branchCard(b, null); Sound.play('chime'); }, 'Choose your area');
  }

  /* ───────── concierge chat ───────── */
  const chat = $('.ev-chat');
  if (chat) {
    const log = $('.ev-chat__log', chat), foot = $('.ev-chat__foot', chat), fab = $('.ev-chat__fab'), panel = $('.ev-chat__panel', chat);
    const lines = EV.chat || {};
    const lead = {};
    let started = false;
    const say = (html, who = 'bot', delay = 520) => new Promise(r => {
      if (who === 'bot') {
        const typing = d.createElement('div'); typing.className = 'ev-msg ev-msg--bot ev-msg--typing'; typing.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(typing); scroll();
        setTimeout(() => { typing.remove(); const m = d.createElement('div'); m.className = 'ev-msg ev-msg--bot'; m.innerHTML = html; log.appendChild(m); scroll(); Sound.play(V === '3' ? 'rustle' : 'chime'); r(); }, RM ? 0 : delay + Math.min(900, html.length * 6));
      } else { const m = d.createElement('div'); m.className = 'ev-msg ev-msg--me'; m.textContent = html; log.appendChild(m); scroll(); r(); }
    });
    const scroll = () => { log.scrollTop = log.scrollHeight; };
    let step = null;
    const chips = (opts, cb, multi) => { step = { opts, cb }; foot.innerHTML = ''; const w = d.createElement('div'); w.className = 'ev-chips'; opts.forEach(o => { const b = d.createElement('button'); b.type = 'button'; b.className = 'ev-chip'; b.textContent = o; b.addEventListener('click', () => { foot.innerHTML = ''; step = null; say(o, 'me'); cb(o); }); w.appendChild(b); }); foot.appendChild(w); askBox(); };
    /* ask anything: typed questions are answered from what the site knows, then the flow carries on */
    const askBox = () => { const f = d.createElement('form'); f.className = 'ev-chat__ask'; f.noValidate = true;
      f.innerHTML = '<input class="ev-chat__in" type="text" placeholder="Or type a question — prices, downtime, clinics…" aria-label="Type a question" autocomplete="off"><button class="ev-chat__send" type="submit" aria-label="Ask"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>';
      foot.appendChild(f); const i = $('input', f);
      f.addEventListener('submit', async e => { e.preventDefault(); const q = i.value.trim(); if (!q) return; const keep = step; foot.innerHTML = ''; await say(q, 'me'); await say(answer(q), 'bot', 300); if (keep) chips(keep.opts, keep.cb); else askBox(); }); };
    const N = x => (x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/₂/g, '2').replace(/[^a-z0-9+ ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const has = (q, words) => words.some(w => (' ' + q + ' ').includes(' ' + w + ' ') || (w.length > 4 && q.includes(w)));
    const tLink = t => '<a href="' + (EV.base || '') + 'treatments/' + t.slug + '.html">' + t.name + '</a>';
    const STOP = new Set('a an the is are do does i my me you your for of to in on at and or it this that what which how can will be with by from about any have has should'.split(' '));
    function findTreatment(q) { const F = window.EVFuzzy, T = EV.treatments || []; if (!F) return null; let best = null;
      const words = q.split(' ').filter(w => w.length > 2 && !STOP.has(w)); const tries = [q].concat(words, words.slice(0, -1).map((w, k) => w + ' ' + words[k + 1]));
      T.forEach(t => { const n = F.norm(t.name), m = { n, w: n.split(' '), g: '', k: F.norm(t.slug.replace(/-/g, ' ')) };
        tries.forEach(x => { let r = F.fscore(x, m); const sy = F.SYN[x]; if (sy) { const r2 = F.fscore(F.norm(sy), m); if (r2.s > r.s) r = r2; } if (r.s >= 600 && (!best || r.s > best.s)) best = { s: r.s, t }; }); });
      return best && best.t; }
    function answer(raw) {
      const q = N(raw), T = EV.treatments || [], D = EV.doctor || {}, B = BR;
      const fact = (t, keys) => (t.facts || []).find(f => keys.some(k => N(f[0]).includes(k)));
      const t = findTreatment(q);
      if (has(q, ['price', 'prices', 'cost', 'costs', 'fee', 'fees', 'charges', 'rate', 'rates', 'kitna', 'kitne', 'kitni', 'paisa', 'paise', 'rupees', 'pkr', 'expensive', 'cheap', 'package', 'packages', 'discount']))
        return (t ? 'For <b>' + t.name + '</b>, the' : 'The') + ' price depends on your skin, the area and the number of sessions, so Dr Faria\'s team sends a personalised quote after a short chat or consultation — no surprises.<br>Tap a concern below and leave your number, or message ' + B[0].name + ' on WhatsApp: <a href="https://wa.me/' + B[0].wa + '" target="_blank" rel="noopener">' + B[0].phones[0] + '</a>.';
      if (t) {
        const c = (t.chips || []).map(x => '<li><b>' + x[0] + ':</b> ' + x[1] + '</li>').join('');
        let extra = '';
        if (has(q, ['pain', 'painful', 'hurt', 'hurts', 'dard', 'numbing'])) { const f = fact(t, ['visit', 'feel', 'session']); extra = f ? '<br>' + f[1] : ''; }
        else if (has(q, ['downtime', 'recovery', 'recover', 'heal', 'healing', 'after', 'aftercare', 'side', 'effects', 'swelling', 'redness'])) { const f = fact(t, ['recovery', 'after', 'downtime']); extra = f ? '<br>' + f[1] : ''; }
        else if (has(q, ['result', 'results', 'last', 'lasts', 'long', 'permanent', 'sessions', 'how many'])) { const f = fact(t, ['result', 'last', 'course', 'sessions']); extra = f ? '<br>' + f[1] : ''; }
        else if (has(q, ['safe', 'safety', 'pregnant', 'pregnancy', 'suitable', 'who', 'not for', 'risk', 'risks'])) { const f = fact(t, ['not for', 'suitab', 'safety', 'who']); extra = f ? '<br>' + f[1] : ''; }
        else { const f = fact(t, ['treat', 'what']); extra = f ? '<br><b>' + f[0] + ':</b> ' + f[1] : ''; }
        return '<b>' + t.name + '</b> — ' + (t.tag || t.card) + (c ? '<ul class="ev-recs">' + c + '</ul>' : '') + extra + '<br>Full details: ' + tLink(t) + '. Dr Faria confirms the plan at your consultation.';
      }
      if (has(q, ['where', 'address', 'location', 'located', 'kahan', 'kidhar', 'branch', 'branches', 'clinic', 'clinics', 'map', 'directions', 'dha', 'north', 'nazimabad', 'bukhari', 'near', 'nearest']))
        return 'Evessé has two locations in Karachi:<ul class="ev-recs">' + B.map(b => '<li><b>' + b.name + '</b> — ' + (b.addr || b.short) + (b.landmark ? ' · ' + b.landmark : '') + ' · <a href="' + b.map + '" target="_blank" rel="noopener">Directions</a> · ' + b.phones[0] + '</li>').join('') + '</ul>Same doctor, same standard at both.';
      if (has(q, ['time', 'timing', 'timings', 'hours', 'open', 'opening', 'close', 'closing', 'sunday', 'saturday', 'today', 'kab', 'appointment', 'appointments', 'available', 'availability', 'slot', 'slots']))
        return 'Slots are confirmed by the team via call or WhatsApp, so you get a time that suits you. Message <b>DHA Phase 6</b> on <a href="https://wa.me/' + B[0].wa + '" target="_blank" rel="noopener">' + B[0].phones[0] + '</a>' + (B[1] ? ' or <b>North Nazimabad</b> on <a href="https://wa.me/' + B[1].wa + '" target="_blank" rel="noopener">' + B[1].phones[0] + '</a>' : '') + ', or leave your number here and they\'ll call you.';
      if (!has(q, ['doctors', 'specialist', 'specialists']) && has(q, ['doctor', 'dr', 'faria', 'khan', 'qualified', 'qualification', 'qualifications', 'degree', 'experience', 'experienced', 'dermatologist', 'certified', 'who']))
        return '<b>' + (D.name || 'Dr Faria Khan') + '</b> — ' + (D.title || '') + ', ' + (D.years || '11+') + ' years in dermatology.<ul class="ev-recs">' + (D.timeline || []).slice(0, 4).map(x => '<li><b>' + x[0] + '</b> — ' + x[1] + '</li>').join('') + '</ul>Every plan at Evessé is set by her. <a href="' + (EV.base || '') + 'about.html">Meet Dr Faria</a>.';
      if (has(q, ['book', 'booking', 'consult', 'consultation', 'visit', 'come', 'meet', 'start']))
        return 'Booking is simple: pick a concern below and leave your name and number — or use the <a href="' + (EV.base || '') + 'book.html">booking form</a>. Every treatment starts with a consultation with Dr Faria.';
      if (has(q, ['aftercare', 'after', 'recovery', 'supervision', 'followup']))
        return 'Every treatment comes with <b>24-hour aftercare</b> — our team supervises you on WhatsApp for 24 hours after your visit, then follows up.';
      if (has(q, ['specialist', 'specialists', 'team', 'staff', 'doctors']))
        return 'One founder and 17 specialists, all working under <b>Dr Faria Khan</b>. Every plan is set by her. <a href="' + (EV.base || '') + 'about.html">Meet Dr Faria</a>.';
      if (has(q, ['whatsapp', 'phone', 'number', 'contact', 'call', 'email', 'reach']))
        return B.map(b => '<b>' + b.name + '</b>: <a href="tel:' + b.tel + '">' + b.phones.join(' / ') + '</a> · <a href="https://wa.me/' + b.wa + '" target="_blank" rel="noopener">WhatsApp</a>').join('<br>');
      if (has(q, ['celebrity', 'celebrities', 'bushra', 'saba', 'neha', 'famous', 'actress']))
        return 'Familiar faces like Bushra Ansari, Saba Hamid and Neha Yousuf have trusted Dr Faria with their skin — see the <a href="' + (EV.base || '') + 'celebrities.html">celebrity portfolio</a>.';
      if (has(q, ['tv', 'show', 'podcast', 'interview', 'media', 'ary', 'samaa', 'aaj']))
        return 'Dr Faria has appeared on ARY Digital, AAJ News, Samaa TV and several podcasts — see <a href="' + (EV.base || '') + 'media.html">TV & Talks</a>.';
      /* FAQs: best word overlap */
      let bf = null; const qw = q.split(' ').filter(w => w.length > 2 && !STOP.has(w));
      (EV.faqs || []).forEach(f => { const fw = N(f[0] + ' ' + f[1]).split(' '); const sc = qw.filter(w => fw.some(x => x === w || (w.length > 4 && x.startsWith(w.slice(0, 5))))).length; if (sc >= 2 && (!bf || sc > bf.sc)) bf = { sc, f }; });
      if (bf) return '<b>' + bf.f[0] + '</b><br>' + bf.f[1];
      if (has(q, ['hi', 'hello', 'salam', 'assalam', 'aoa', 'hey'])) return 'Hello! Ask me about any treatment, prices, downtime or our clinics — or tap a concern below.';
      if (has(q, ['thanks', 'thank', 'shukriya', 'ok', 'okay'])) return 'My pleasure. Tap a concern below whenever you\'re ready, and the team will take it from there.';
      return 'Good question — that one is best answered by Dr Faria\'s team personally. Message <a href="https://wa.me/' + B[0].wa + '?text=' + encodeURIComponent(raw) + '" target="_blank" rel="noopener">WhatsApp</a> with it, or tap a concern below and they\'ll call you.';
    }
    const field = (ph, type, cb, validate) => {
      foot.innerHTML = ''; const f = d.createElement('form'); f.className = 'ev-chat__form'; f.noValidate = true; f.innerHTML = '<input class="ev-chat__in" type="' + (type === 'email' ? 'text' : type) + '" inputmode="' + (type === 'tel' ? 'tel' : type === 'email' ? 'email' : 'text') + '" placeholder="' + ph + '" aria-label="' + ph + '" autocomplete="' + (type === 'tel' ? 'tel' : type === 'email' ? 'email' : 'name') + '">' + (type === 'email' ? '<button class="ev-chip ev-chat__skip" type="button">Skip</button>' : '') + '<button class="ev-chat__send" type="submit" aria-label="Send" data-cue="' + (V === '3' ? 'seal' : 'tap') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>';
      foot.appendChild(f); const i = $('input', f); setTimeout(() => i.focus({ preventScroll: true }), 50);
      const sk = $('.ev-chat__skip', f); sk && sk.addEventListener('click', () => { foot.innerHTML = ''; say('Skip', 'me'); cb('skip'); });
      f.addEventListener('submit', e => { e.preventDefault(); const v = i.value.trim(); const err = validate ? validate(v) : (!v && 'Please fill this in.'); if (err) { i.setCustomValidity(err); i.reportValidity(); i.setCustomValidity(''); return; } foot.innerHTML = ''; say(type === 'email' ? v : v, 'me'); cb(v); });
    };
    const CONCERNS = { 'Skin & glow': ['HydraFacial', 'Profhilo', 'PRX-T33', 'Polynucleotides'], 'Acne & scars': ['Acne Scar Treatment', 'Microneedling', 'Fractional CO₂ Laser'], 'Pigmentation': ['Pigmentation & Melasma', 'Q-Switch Laser & Carbon Facial', 'PRX-T33'], 'Lines & lifting': ['Botox', 'HIFU Skin Tightening', 'Thread Lift', 'Dermal Fillers'], 'Hair': ['Hair Transplant (FUE & DHI)', 'Regenera Activa', 'Exosome Therapy'], 'Body & weight': ['Medical Weight Management', 'CoolSculpting', 'Emsculpt Neo'], 'Bridal': ['Bridal Skin Plan', 'HydraFacial', 'PRX-T33'], 'Not sure yet': ['A consultation with Dr Faria'] };
    async function run() {
      started = true;
      await say(lines.hello || 'Welcome to Evessé. I\'ll help you find the right treatment with Dr Faria Khan — and arrange a personalised quote.', 'bot', 200);
      await say('What would you like to work on?');
      chips(Object.keys(CONCERNS), async c => {
        lead.concern = c;
        await say(c === 'Not sure yet' ? 'That\'s exactly what a consultation is for. Dr Faria will look at your skin and history first.' : 'Lovely. A quick question so the plan fits you.');
        if (c === 'Not sure yet') return when();
        await say('Is this your first treatment for it?');
        chips(['First time', 'Tried before'], async h => { lead.history = h; await say('Treatments Dr Faria often starts with for this:<ul class="ev-recs">' + CONCERNS[c].map(n => { const t = (EV.treatments || []).find(x => x.name === n); return '<li>' + (t ? '<a href="' + (EV.base || '') + 'treatments/' + t.slug + '.html">' + n + '</a>' : n) + '</li>'; }).join('') + '</ul>The final plan is always set after a consultation.', 'bot', 700); when(); });
      });
    }
    async function when() {
      await say('Which clinic suits you?');
      chips(['DHA Phase 6', 'North Nazimabad', 'Either is fine'], async b => { lead.branch = b; await say('And when would you like to come in?'); chips(['This week', 'Next week', 'This month', 'Just exploring'], async t => { lead.when = t; contact(); }); });
    }
    async function contact() {
      await say('Where should our team reach you with your personalised quote? Your details stay private and are only used to arrange your visit.');
      await say('Your name?', 'bot', 200);
      const askEmail = async () => { await say('And an email, if you\'d like a written plan (optional).', 'bot', 200);
        foot.innerHTML = ''; field('name@email.com', 'email', async m => { lead.email = /skip/i.test(m) ? '' : m; finish(); }, v => !v ? 'Type your email, or press Skip.' : (/skip/i.test(v) || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? '' : 'That email doesn\'t look right.')); };
      field('Full name', 'text', async n => {
        lead.name = n;
        if (lead.phone) { await say('Thank you, ' + n.split(' ')[0] + '. We\'ll call you on ' + lead.phone + '.', 'bot', 200); return askEmail(); }
        await say('Thank you, ' + n.split(' ')[0] + '. Your phone or WhatsApp number?', 'bot', 200);
        field('03XX XXXXXXX', 'tel', async p => { lead.phone = p; askEmail(); }, v => (v.replace(/\D/g, '').length >= 10 ? '' : 'Please enter a valid number.'));
      });
    }
    async function finish() {
      const b = BR.find(x => lead.branch && lead.branch.startsWith(x.name.split(' ')[0])) || BR[0];
      const msg = 'Hello Evessé, I\'d like a personalised quote.\nName: ' + lead.name + '\nPhone: ' + lead.phone + (lead.email ? '\nEmail: ' + lead.email : '') + '\nConcern: ' + lead.concern + (lead.history ? ' (' + lead.history + ')' : '') + '\nClinic: ' + (lead.branch || b.name) + '\nWhen: ' + (lead.when || '—');
      await say('Perfect. Our team will connect with you shortly to confirm your plan and quote.', 'bot', 300);
      await say('To jump the queue, send your details to the ' + b.name + ' clinic on WhatsApp now:', 'bot', 200);
      foot.innerHTML = '<div class="ev-chat__done"><a class="ev-btn ev-btn--solid" href="https://wa.me/' + b.wa + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">Send on WhatsApp</a><a class="ev-btn" href="tel:' + b.tel + '">Call the clinic</a></div><p class="ev-chat__note">' + b.name + ' · ' + b.phones[0] + '</p>';
      try { const L = JSON.parse(store.get('ev-leads') || '[]'); L.push({ ...lead, at: new Date().toISOString() }); store.set('ev-leads', JSON.stringify(L.slice(-5))); } catch (e) {}
    }
    const open = v => { chat.classList.toggle('is-open', v); fab && fab.setAttribute('aria-expanded', v); if (v) { if (!started) run(); setTimeout(() => { const f = $('button, input', foot); f && f.focus({ preventScroll: true }); }, 400); } };
    fab && fab.addEventListener('click', () => open(!chat.classList.contains('is-open')));
    $('.ev-chat__close', chat).addEventListener('click', () => { open(false); fab && fab.focus(); });
    $$('[data-chat]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); open(true); }));
    $$('form[data-prefill-chat]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); const i = $('input', f), v = (i && i.value || '').trim(); if (v && v.replace(/\D/g, '').length < 10) { i.setCustomValidity('Please enter a valid number.'); i.reportValidity(); i.setCustomValidity(''); return; } if (v) lead.phone = v; open(true); }));
    window.EVChat = { open: () => open(true) };
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && chat.classList.contains('is-open')) open(false); });
    // keep wheel inside the chat log
    log.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
    panel && panel.setAttribute('data-lenis-prevent', '');
  }

  /* ───────── fanned gallery + lightbox (from the VERZISH build) ───────── */
  const fan = $('.ev-fan');
  if (fan && EV.gallery) {
    const SETS = EV.gallery, tabs = $('.ev-fan__tabs'), count = $('.ev-fan__n'), lb = $('.ev-lb-view'), lbImg = $('.ev-lb-view img'), lbCap = $('.ev-lb-view figcaption span'), lbNum = $('.ev-lb-view .ev-lb-view__num');
    const ROT = [-6, 4, -2.5, 5, -4, 3, -5], LIFT = [14, -8, 10, -12, 6, -6, 12];
    const touch = () => matchMedia('(hover: none), (max-width: 760px)').matches;
    let list = [], gi = 0, cur = -1, lastFocus = null, liveIO = null;
    const src = p => (EV.assets || '') + p + '.webp', srcSm = p => (EV.assets || '') + p + '-sm.webp';
    SETS.forEach((s, i) => { const b = d.createElement('button'); b.type = 'button'; b.className = 'ev-fan__tab'; b.setAttribute('role', 'tab'); b.innerHTML = '<img src="' + srcSm(s.items[0][0]) + '" alt="" width="22" height="22">' + s.label + ' <small>' + s.items.length + '</small>'; b.addEventListener('click', () => show(i, true)); tabs.appendChild(b); });
    const PER = 9; let pg = 0, pager = null;
    function pagerUI(n) {
      if (!pager) { pager = d.createElement('div'); pager.className = 'ev-fan__pg'; pager.innerHTML = '<button type="button" data-pg="-1" aria-label="Previous photos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span></span><button type="button" data-pg="1" aria-label="More photos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'; fan.after(pager);
        $$('[data-pg]', pager).forEach(b => b.addEventListener('click', () => { const pages = Math.ceil(list.length / PER); pg = (pg + +b.dataset.pg + pages) % pages; const ins = $$('.ev-fcard__in', fan); const go = () => { render(cur); deal(); }; if (V4 && window.gsap && !RM) swap4(() => render(cur), +b.dataset.pg); else if (window.gsap && !RM && ins.length) gsap.to(ins, { y: 90, opacity: 0, duration: .28, ease: 'power2.in', stagger: .02, onComplete: go }); else go(); })); }
      const on = !touch() && n > PER; pager.hidden = !on;
      if (on) $('span', pager).innerHTML = '<b>' + (pg * PER + 1) + '–' + Math.min(n, pg * PER + PER) + '</b> of ' + n;
    }
    function render(i) {
      const all = SETS[i].items, N = all.length; list = all; fan.innerHTML = '';
      const paged = !touch() && N > PER, off = paged ? pg * PER : 0, it = paged ? all.slice(off, off + PER) : all, n = it.length;
      pagerUI(N);
      it.forEach(([p, cap], kk) => {
        const k = kk + off;
        const x = n === 1 ? 50 : 9 + kk * (82 / (n - 1));
        const c = d.createElement('button'); c.type = 'button'; c.className = 'ev-fcard'; c.style.cssText = '--x:' + x + '%;--r:' + ROT[kk % 7] + 'deg;--y:' + LIFT[kk % 7] + 'px;--z:' + (10 + kk);
        c.setAttribute('aria-label', 'Open photo: ' + cap); if (k % 2) c.classList.add('is-alt');
        c.innerHTML = '<span class="ev-fcard__in"><img src="' + srcSm(p) + '" alt="' + cap + '" loading="lazy"><span class="ev-fcard__frame" aria-hidden="true"></span><span class="ev-fcard__tag">' + cap + '</span></span>';
        c.addEventListener('click', () => openLB(k, c)); fan.appendChild(c);
      });
      count && (count.textContent = N);
      $$('.ev-fan__tab', tabs).forEach((b, k) => b.setAttribute('aria-selected', k === i));
      if (liveIO) liveIO.disconnect();
      if (touch()) { liveIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-live', e.intersectionRatio > .6)), { root: fan, threshold: [.6] }); $$('.ev-fcard', fan).forEach(c => liveIO.observe(c)); }
    }
    const V4 = d.documentElement.dataset.variant === '4';
    // V3 (sage set): floating labels over the deck
    let tagA = null, tagB = null;
    if (V4) { tagA = d.createElement('span'); tagA.className = 'ev-fan__float ev-fan__float--a'; tagB = d.createElement('span'); tagB.className = 'ev-fan__float ev-fan__float--b'; tagA.setAttribute('aria-hidden', 'true'); tagB.setAttribute('aria-hidden', 'true'); fan.parentNode.insertBefore(tagA, fan); fan.parentNode.insertBefore(tagB, fan); }
    const floatTags = (i) => { if (!tagA) return; fan.parentNode.style.setProperty('--fan-top', fan.offsetTop + 'px'); const s = SETS[i]; tagA.textContent = s.label; tagB.textContent = s.items.length + ' photos'; };
    const centreX = (el, w) => (50 - parseFloat(el.parentNode.style.getPropertyValue('--x'))) / 100 * w;
    // V3 intro: one card rises, the photos flip through the stack, then the deck fans out
    function deal4() {
      const ins = $$('.ev-fcard__in', fan), w = fan.clientWidth, n = ins.length, top = n - 1;
      if (touch()) { gsap.fromTo(ins, { y: 120, opacity: 0, rotation: k => (k % 2 ? 6 : -6) }, { y: 0, opacity: 1, rotation: 0, duration: 1, ease: 'expo.out', stagger: .08, overwrite: true }); tagA && gsap.fromTo([tagA, tagB], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .8, delay: .5, stagger: .12 }); return; }
      const jit = k => ((k * 37) % 9) - 4;
      gsap.killTweensOf(ins); const tl = gsap.timeline();
      gsap.set(ins, { x: (k, el) => centreX(el, w), y: 0, rotation: (k, el) => -parseFloat(el.parentNode.style.getPropertyValue('--r')) + jit(k) * .6, scale: .62, opacity: 0, transformOrigin: '50% 60%' });
      gsap.set(tagA ? [tagA, tagB] : [], { opacity: 0, y: 18, scale: .9 });
      // 1 · the first card rises from below
      tl.fromTo(ins[0], { y: Math.max(260, fan.clientHeight * .7), opacity: 1 }, { y: 0, duration: .85, ease: 'expo.out' });
      // 2 · the rest of the stack drops onto it, one photo at a time
      for (let k = 1; k < n; k++) tl.fromTo(ins[k], { y: -26, opacity: 0, scale: .66 }, { y: 0, opacity: 1, scale: .62, duration: .2, ease: 'power2.out' }, k === 1 ? '-=.15' : '>-0.08');
      // 3 · the deck fans out from the centre
      tl.to(ins, { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.05, ease: 'expo.inOut', stagger: { each: .045, from: 'center' } }, '+=.12');
      if (tagA) tl.to([tagA, tagB], { opacity: 1, y: 0, scale: 1, duration: .8, ease: 'back.out(1.6)', stagger: .12 }, '-=.55');
    }
    // V3 between sets / pages: the deck straightens into a row and slides away, the next row slides in and fans
    function swap4(go, dir) {
      const ins = $$('.ev-fcard__in', fan), w = fan.clientWidth;
      if (touch() || !ins.length) { gsap.to(ins, { opacity: 0, y: 30, duration: .25, onComplete: () => { go(); deal4(); } }); return; }
      const s = dir < 0 ? 1 : -1;
      gsap.timeline({ onComplete: () => {
        go(); const nx = $$('.ev-fcard__in', fan);
        gsap.fromTo(nx, { x: -s * w * .55, rotation: (k, el) => -parseFloat(el.parentNode.style.getPropertyValue('--r')), y: (k, el) => -parseFloat(el.parentNode.style.getPropertyValue('--y')), opacity: 0 },
          { keyframes: [{ x: 0, opacity: 1, duration: .6, ease: 'power3.out' }, { rotation: 0, y: 0, duration: .7, ease: 'back.out(1.5)' }], stagger: { each: .04, from: s < 0 ? 'end' : 'start' }, overwrite: true });
        floatTags(cur); tagA && gsap.fromTo([tagA, tagB], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .6, delay: .5, stagger: .1 });
      } })
        .to(tagA ? [tagA, tagB] : [], { opacity: 0, y: -10, duration: .25 }, 0)
        .to(ins, { rotation: (k, el) => -parseFloat(el.parentNode.style.getPropertyValue('--r')), y: (k, el) => -parseFloat(el.parentNode.style.getPropertyValue('--y')), duration: .35, ease: 'power2.out', stagger: .015 }, 0)
        .to(ins, { x: s * w * .6, opacity: 0, duration: .5, ease: 'power3.in', stagger: { each: .03, from: s < 0 ? 'start' : 'end' } }, .25);
    }
    function deal() { if (!window.gsap || RM) return; if (V4) return deal4(); const ins = $$('.ev-fcard__in', fan), w = fan.clientWidth, deck = !touch(); gsap.fromTo(ins, { y: deck ? 170 : 0, x: (k, el) => deck ? (50 - parseFloat(el.parentNode.style.getPropertyValue('--x'))) / 100 * w : 0, rotation: k => deck ? -ROT[k % 7] * 2 : 0, opacity: 0 }, { y: 0, x: 0, rotation: 0, opacity: 1, duration: 1.15, ease: 'expo.out', stagger: .07, overwrite: true }); }
    function show(i, anim) {
      if (i === cur) return; const go = () => { cur = i; pg = 0; render(i); floatTags(i); if (anim) deal(); };
      if (V4 && anim && window.gsap && !RM && cur > -1) { const from = cur; return swap4(() => { cur = i; pg = 0; render(i); }, i < from ? -1 : 1); }
      const ins = $$('.ev-fcard__in', fan);
      if (anim && window.gsap && !RM && ins.length) gsap.to(ins, { y: touch() ? 0 : 90, opacity: 0, duration: .3, ease: 'power2.in', stagger: .025, onComplete: go }); else go();
    }
    show(0, false);
    fan.addEventListener('pointerover', e => { if (!touch()) fan.classList.toggle('is-hovering', !!e.target.closest('.ev-fcard')); });
    fan.addEventListener('pointerleave', () => fan.classList.remove('is-hovering'));
    let dealt = false; new IntersectionObserver((es, o) => { if (es[0].isIntersecting && !dealt) { dealt = true; deal(); o.disconnect(); } }, { threshold: .25 }).observe(fan);
    if (window.gsap && !RM) { gsap.set($$('.ev-fcard__in', fan), { opacity: 0, y: touch() ? 0 : 170 }); tagA && gsap.set([tagA, tagB], { opacity: 0 }); }
    function lbShow(i) { gi = (i + list.length) % list.length; const [p, cap] = list[gi]; lbImg.src = src(p); lbImg.alt = cap; lbCap.textContent = cap; lbNum.textContent = (gi + 1) + ' / ' + list.length; }
    function openLB(i, from) { lastFocus = from; lb.hidden = false; requestAnimationFrame(() => lb.classList.add('is-open')); lenis && lenis.stop(); lbShow(i); $('.ev-lb-view__close', lb).focus(); }
    function closeLB() { lb.classList.remove('is-open'); setTimeout(() => lb.hidden = true, 320); lenis && lenis.start(); lastFocus && lastFocus.focus({ preventScroll: true }); }
    if (lb) {
      $('.ev-lb-view__close', lb).addEventListener('click', closeLB); $('.ev-lb-view__prev', lb).addEventListener('click', () => lbShow(gi - 1)); $('.ev-lb-view__next', lb).addEventListener('click', () => lbShow(gi + 1));
      lb.addEventListener('click', e => { if (e.target === lb) closeLB(); });
      d.addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'Escape') closeLB(); else if (e.key === 'ArrowRight') lbShow(gi + 1); else if (e.key === 'ArrowLeft') lbShow(gi - 1); });
      let tx = null; lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true }); lb.addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) lbShow(gi + (dx < 0 ? 1 : -1)); tx = null; });
    }
  }
  // full-gallery masonry (gallery page) — open any tile in the lightbox
  $$('.ev-masonry').forEach(m => {
    const lb = $('.ev-lb-view'); if (!lb) return;
    const tiles = $$('figure[data-src]', m), filt = $$('[data-gfilter]');
    filt.forEach(f => f.addEventListener('click', () => { filt.forEach(x => x.setAttribute('aria-pressed', x === f)); const k = f.dataset.gfilter; tiles.forEach(t => t.hidden = !(k === 'all' || t.dataset.set === k)); if (G) ScrollTrigger.refresh(); }));
    tiles.forEach(t => t.addEventListener('click', () => { const vis = tiles.filter(x => !x.hidden); const i = vis.indexOf(t); const img = $('img', lb), cap = $('figcaption span', lb), num = $('.ev-lb-view__num', lb); let k = i;
      const showK = j => { k = (j + vis.length) % vis.length; img.src = vis[k].dataset.src; img.alt = vis[k].dataset.cap; cap.textContent = vis[k].dataset.cap; num.textContent = (k + 1) + ' / ' + vis.length; };
      lb.hidden = false; requestAnimationFrame(() => lb.classList.add('is-open')); lenis && lenis.stop(); showK(i);
      const p = $('.ev-lb-view__prev', lb), n = $('.ev-lb-view__next', lb), c = $('.ev-lb-view__close', lb);
      p.onclick = () => showK(k - 1); n.onclick = () => showK(k + 1); c.onclick = () => { lb.classList.remove('is-open'); setTimeout(() => lb.hidden = true, 320); lenis && lenis.start(); };
    }));
  });

  /* ───────── treatment filter (treatments page) ───────── */
  const tf = $('.ev-tfilter');
  if (tf) {
    const cards = $$('[data-cat]', $('.ev-tgrid')), btns = $$('[data-tcat]', tf), q = $('input', tf);
    let cat = 'all';
    const apply = () => { const s = (q && q.value || '').toLowerCase().trim(); let n = 0; cards.forEach(c => { const ok = (cat === 'all' || c.dataset.cat === cat) && (!s || c.textContent.toLowerCase().includes(s)); c.hidden = !ok; n += ok; }); const e = $('.ev-tempty'); e && (e.hidden = n > 0); if (G) ScrollTrigger.refresh(); };
    btns.forEach(b => b.addEventListener('click', () => { cat = b.dataset.tcat; btns.forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); }));
    q && q.addEventListener('input', apply);
    const hash = location.hash.slice(1); const hb = btns.find(b => b.dataset.tcat === hash); hb && hb.click();
    const qq = new URLSearchParams(location.search).get('q'); if (qq && q) { q.value = qq; apply(); }
  }

  /* ───────── accordions ───────── */
  // opening one accordion closes the others in the same group
  $$('.ev-acc').forEach(a => { const b = $('button', a), p = $('.ev-acc__p', a); b.addEventListener('click', () => { const o = a.classList.toggle('is-open'); b.setAttribute('aria-expanded', o); p.style.maxHeight = o ? p.scrollHeight + 'px' : '0px';
    if (o) $$('.ev-acc.is-open', a.parentNode).forEach(x => { if (x === a) return; x.classList.remove('is-open'); const xb = $('button', x), xp = $('.ev-acc__p', x); xb && xb.setAttribute('aria-expanded', 'false'); xp && (xp.style.maxHeight = '0px'); }); }); });

  /* ───────── book form → WhatsApp ───────── */
  $$('.ev-book').forEach(f => {
    const br = $('.ev-book__branch', f), tr = $('.ev-book__tx', f); let branch = BR[0] && BR[0].id, tx = '';
    br && listbox(br, BR.map(b => [b.name, b.id, b.label]), v => branch = v, 'Choose a clinic');
    tr && listbox(tr, [['Not sure — book a consultation', 'Consultation', 'Dr Faria will advise the right plan']].concat((EV.treatments || []).map(t => [t.name, t.name, '', (EV.cats || {})[t.cat] || '', t.slug.replace(/-/g, ' ')])), (v) => tx = v, 'Choose a treatment', { search: 'Type a treatment or concern', popular: ['HydraFacial', 'Botox', 'HIFU Skin Tightening', 'Laser Hair Removal'] });
    const q = new URLSearchParams(location.search).get('t'), qt = (EV.treatments || []).find(t => t.slug === q);
    if (qt && tr) { tx = qt.name; $('.ev-lb__btn span', tr).textContent = qt.name; const li = $$('li[role="option"]', tr).find(l => l.dataset.val === qt.name); li && li.setAttribute('aria-selected', 'true'); }
    if (br) { $('.ev-lb__btn span', br).textContent = BR[0].name; $('li[role="option"]', br).setAttribute('aria-selected', 'true'); }
    f.addEventListener('submit', e => {
      e.preventDefault(); const n = f.elements.name.value.trim(), p = f.elements.phone.value.trim();
      if (!n || p.replace(/\D/g, '').length < 10) { f.classList.add('is-invalid'); (n ? f.elements.phone : f.elements.name).focus(); return; }
      const b = BR.find(x => x.id === branch) || BR[0];
      const msg = 'Hello Evessé, I\'d like to book a consultation.\nName: ' + n + '\nPhone: ' + p + '\nTreatment: ' + (tx || 'Consultation') + '\nClinic: ' + b.name + (f.elements.note && f.elements.note.value ? '\nNote: ' + f.elements.note.value : '');
      window.open('https://wa.me/' + b.wa + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
      const ok = $('.ev-book__ok', f); ok && (ok.hidden = false); Sound.play('chime');
    });
  });

  /* sticky book bar on treatment pages */
  const bb = $('[data-bookbar]');
  if (bb) { const hero = $('.ev-phero'); const onS = () => { const r = hero.getBoundingClientRect(); bb.classList.toggle('is-on', r.bottom < 0 && (innerHeight + scrollY) < d.body.scrollHeight - 500); }; if (lenis) lenis.on('scroll', onS); else addEventListener('scroll', onS, { passive: true }); }

  /* year */
  $$('[data-year]').forEach(e => e.textContent = new Date().getFullYear());
  window.addEventListener('load', () => { if (G) ScrollTrigger.refresh(); });
})();
