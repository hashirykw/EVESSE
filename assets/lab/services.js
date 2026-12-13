/* Treatments in eight words. Cards are plain CSS sticky (native scrolling, smooth on phones). As each card rises into its
   place, its word fills in letter by letter from the left. A card only steps back (dims, shrinks a touch) once the next card
   has fully landed on top of it — never while the new card is still moving. Reads all positions first, then writes. */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.Lenis && !RM && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const lenis = new Lenis({ lerp: .1, smoothWheel: true }); const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  }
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
