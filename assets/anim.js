/* Shared motion for project pages: scroll reveals, count-ups, typing, sequential highlights.
   Content stays fully visible if JS is off or the user prefers reduced motion. */
(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cfg = window.ANIM || {};
  const root = document.documentElement;
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // 1) Scroll reveals with per-parent stagger
  const groups = cfg.reveal || [];
  groups.forEach(([sel, kind]) => {
    $$(sel).forEach(el => {
      if (el.hasAttribute('data-a')) return;
      el.setAttribute('data-a', kind || 'up');
      const sibs = [...el.parentElement.children].filter(c => c.matches(sel));
      el.style.setProperty('--d', Math.min(sibs.indexOf(el), 8) * 90 + 'ms');
    });
  });
  if (!reduced && 'IntersectionObserver' in window) {
    root.classList.add('anim');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('[data-a]').forEach(el => io.observe(el));
    // safety: never leave content hidden
    setTimeout(() => $$('[data-a]').forEach(el => el.classList.add('in')), 6000);
  }

  // 2) Decorative glows in the hero
  (cfg.glow || []).forEach(sel => $$(sel).forEach(h => {
    if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
    h.style.overflow = 'hidden';
    h.insertAdjacentHTML('afterbegin', '<span class="anim-glow" aria-hidden="true"></span><span class="anim-glow two" aria-hidden="true"></span>');
  }));
  (cfg.float || []).forEach(sel => $$(sel).forEach(el => el.classList.add('anim-float')));
  (cfg.sheen || []).forEach(sel => $$(sel).forEach(el => el.classList.add('anim-sheen')));
  (cfg.pulse || []).forEach(sel => $$(sel).forEach(el => el.classList.add('anim-pulse')));

  const onView = (el, fn, threshold = 0.35) => {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fn(); io.disconnect(); } }), { threshold });
    io.observe(el);
  };

  // 3) Count-up numbers: <b data-count="13" data-suffix="+">13</b>
  $$('[data-count]').forEach(el => {
    if (reduced) return;
    const end = parseFloat(el.dataset.count), pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    const final = el.innerHTML;
    el.textContent = pre + '0' + suf;
    onView(el, () => {
      const t0 = performance.now(), dur = 1400;
      const step = t => {
        const p = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = pre + v + suf;
        if (p < 1) requestAnimationFrame(step); else el.innerHTML = final;
      };
      requestAnimationFrame(step);
    });
  });

  // 4) Typing effect for terminal blocks (keeps the highlighted HTML)
  (cfg.type || []).forEach(sel => $$(sel).forEach(pre => {
    if (reduced) return;
    const html = pre.innerHTML, text = pre.textContent;
    pre.style.minHeight = pre.offsetHeight + 'px';
    pre.textContent = '';
    onView(pre, () => {
      let i = 0; pre.classList.add('typing');
      const speed = Math.max(6, Math.min(22, 2200 / text.length));
      const tick = () => {
        i += 2; pre.textContent = text.slice(0, i);
        if (i < text.length) setTimeout(tick, speed);
        else { pre.innerHTML = html; setTimeout(() => pre.classList.remove('typing'), 1800); }
      };
      tick();
    });
  }));

  // 5) Sequential highlight loops: walk through items one by one while visible
  (cfg.seq || []).forEach(({ box, items, cls = 'lit', every = 1100, hold = 1400 }) => {
    $$(box).forEach(b => {
      const els = $$(items, b);
      if (!els.length || reduced) return;
      let i = -1, t = null;
      const run = () => {
        els.forEach(e => e.classList.remove(cls));
        i = (i + 1) % (els.length + 1);
        if (i < els.length) { els[i].classList.add(cls); t = setTimeout(run, every); }
        else t = setTimeout(run, hold);
      };
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting && !t) run();
        else if (!e.isIntersecting) { clearTimeout(t); t = null; i = -1; els.forEach(x => x.classList.remove(cls)); }
      }), { threshold: 0.25 });
      io.observe(b);
    });
  });
})();
