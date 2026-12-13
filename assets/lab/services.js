/* Services stack: as the page scrolls, each card rises from below (a little from the side) and lands on the pile in the middle.
   Behind it the services' names slide sideways, each one filling in from the bottom as its card lands. Cards underneath stay
   sharp and bright while a new card is moving; they only step back once the new card has fully landed on top of them.
   One layout read per frame (the section's position); everything else is transform / opacity, so it stays smooth on phones. */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.Lenis && !RM && matchMedia('(hover: hover)').matches) {           // smooth wheel on desktop; phones keep native touch scrolling
    const lenis = new Lenis({ lerp: .09, smoothWheel: true }); const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  }
  const sec = document.querySelector('.sv'); if (!sec) return;
  const cards = [...sec.querySelectorAll('.sv__card')], fills = [...sec.querySelectorAll('.sv__word .f')], track = sec.querySelector('.sv__track');
  const rail = [...sec.querySelectorAll('.sv__rail li')], bar = sec.querySelector('.sv__bar i'), N = cards.length;
  const SIDE = i => (i % 2 ? 1 : -1), REST = [0, 2.4, -1.8, 1.4, -2.6, 1.9, -1.2, 2.2];   // landing tilt of each card, degrees — a gathered pile
  const ease = t => 1 - Math.pow(1 - t, 3);
  let vh = innerHeight, vw = innerWidth, last = -1, settledPrev = -1, onRail = -1;
  addEventListener('resize', () => { vh = innerHeight; vw = innerWidth; last = -1; }, { passive: true });
  const frame = () => {
    requestAnimationFrame(frame);
    const r = sec.getBoundingClientRect(), span = r.height - vh;
    const p = Math.min(1, Math.max(0, -r.top / span)), c = p * (N - 1);               // c: 0 → N-1, the stack's progress
    if (Math.abs(c - last) < 1e-4) return; last = c;
    for (let i = 0; i < N; i++) {
      const e = i === 0 ? 1 : ease(Math.min(1, Math.max(0, c - (i - 1))));            // this card's arrival, 0 → 1
      const k = 1 - e, s = SIDE(i);
      const x = k * s * vw * .18, y = k * (vh * .95), rot = REST[i % REST.length] + k * s * 9;
      cards[i].style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg)`;
      cards[i].style.visibility = e <= 0 ? 'hidden' : 'visible';
      // the name fills from the bottom while the card travels its last 65%
      const f = Math.min(1, Math.max(0, (e - .35) / .65));
      fills[i].style.clipPath = `inset(${((1 - f) * 100).toFixed(2)}% 0 0 0)`;
    }
    track.style.transform = `translate3d(${(-c * vw).toFixed(1)}px,-50%,0)`;          // names slide sideways, one screen per card
    // cards fully covered by a landed card step back; nothing dims while the new card is still moving
    const settled = Math.floor(c + 1e-3);
    if (settled !== settledPrev) {
      settledPrev = settled;
      cards.forEach((el, i) => { const depth = Math.max(0, settled - i); el.querySelector('.sv__shade').style.opacity = depth ? Math.min(.5, .22 + depth * .08) : 0; });
    }
    const on = Math.round(c); if (on !== onRail) { onRail = on; rail.forEach((li, i) => li.classList.toggle('is-on', i === on)); }
    bar.style.transform = `scaleY(${p.toFixed(4)})`;
  };
  requestAnimationFrame(frame);
})();
