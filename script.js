const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
if (hasGsap) gsap.registerPlugin(ScrollTrigger);

// ─── Nav: scrolled state, mobile menu, progress, active link ───
const nav = document.getElementById('nav');
const progress = document.getElementById('progress');
const navLinks = document.getElementById('nav-links');
const navToggle = document.getElementById('nav-toggle');

function onScroll() {
    nav.classList.toggle('scrolled', window.scrollY > 30);
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

navToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open);
});
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
}));

const sectionLinks = [...navLinks.querySelectorAll('a[href^="#"]')];
if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                sectionLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
            }
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sectionLinks.forEach(l => {
        const t = document.querySelector(l.getAttribute('href'));
        if (t) spy.observe(t);
    });
}

// ─── Experience tabs ──────────────────────────────────────
const tabs = [...document.querySelectorAll('.tab')];
function selectTab(tab, focus) {
    tabs.forEach(t => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        if (on && hasGsap && !reduced) {
            gsap.fromTo(panel.querySelectorAll('h3, li'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.05, ease: 'power2.out', clearProps: 'all' });
        }
    });
    if (focus) tab.focus();
}
tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); selectTab(tabs[(i + 1) % tabs.length], true); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); selectTab(tabs[(i - 1 + tabs.length) % tabs.length], true); }
    });
});

// ─── Animations ───────────────────────────────────────────
if (hasGsap && !reduced) {
    document.documentElement.classList.add('js');

    // Hero intro
    gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.eyebrow', { y: 20, opacity: 0, duration: 0.6 })
        .from('.hero h1', { y: 40, opacity: 0, duration: 0.8 }, '-=0.3')
        .from('.hero-sub', { y: 24, opacity: 0, duration: 0.6 }, '-=0.5')
        .from('.hero-cta .btn', { y: 20, opacity: 0, duration: 0.5, stagger: 0.1 }, '-=0.4')
        .from('.hero-links a', { opacity: 0, duration: 0.5, stagger: 0.1 }, '-=0.3')
        .from('.ops', { x: 60, opacity: 0, duration: 0.9 }, 0.3)
        .from('.ops-card', { y: 30, opacity: 0, duration: 0.6, stagger: 0.15 }, 0.7)
        .from('.bar i', { scaleX: 0, duration: 1.4, ease: 'power2.out' }, 1.0);

    // Gentle float on hero panel cards
    gsap.to('.ops-card', { y: -5, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: 0.4, from: 'start' }, delay: 2.4 });

    // Hero background parallax
    gsap.to('.hero-bg', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    // Reveals: one trigger per element so nothing is left hidden
    gsap.utils.toArray('[data-reveal]').forEach(el => {
        gsap.to(el, {
            opacity: 1, y: 0, duration: 0.7, ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 95%', once: true },
        });
    });

    // Skills: each card fades in as it scrolls into view (left/right column offset only)
    gsap.utils.toArray('.skill').forEach((el, i) => {
        gsap.from(el, {
            opacity: 0, y: 24, duration: 0.6, delay: (i % 2) * 0.1, ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 95%', once: true },
        });
    });

    // Layout shifts after fonts/icons load would leave triggers stale
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

    // Count-up
    document.querySelectorAll('[data-count]').forEach(el => {
        const end = parseInt(el.dataset.count, 10);
        const o = { v: 0 };
        ScrollTrigger.create({
            trigger: el, start: 'top 92%', once: true,
            onEnter: () => gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v); } }),
        });
    });

    // Card tilt (mouse only)
    if (window.matchMedia('(pointer: fine)').matches) {
        document.querySelectorAll('.pcard').forEach(card => {
            card.addEventListener('mousemove', e => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5;
                const y = (e.clientY - r.top) / r.height - 0.5;
                gsap.to(card, { rotateY: x * 6, rotateX: -y * 6, transformPerspective: 800, duration: 0.4, ease: 'power2.out' });
            });
            card.addEventListener('mouseleave', () => gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.5 }));
        });
    }
}

// ─── DR failover diagram (wide + mobile versions share one timeline) ───
(function drDiagram() {
    const svgs = [...document.querySelectorAll('.dr-svg')];
    if (!svgs.length) return;

    const stateEl = document.getElementById('dr-state');
    const timerEl = document.getElementById('dr-timer');
    const all = role => svgs.flatMap(s => [...s.querySelectorAll('[data-dr="' + role + '"]')]);
    const cls = (role, c, on) => all(role).forEach(el => el.classList.toggle(c, on));
    const txt = (role, t) => all(role).forEach(el => { el.textContent = t; });

    const setState = (text, kind) => {
        stateEl.textContent = text;
        stateEl.classList.toggle('bad', kind === 'bad');
        stateEl.classList.toggle('work', kind === 'work');
    };
    const clock = { m: 0 };
    const showClock = () => {
        const s = Math.round(clock.m * 60);
        timerEl.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    };

    function steady() {
        clock.m = 0; showClock();
        setState('Steady state · Region A serving');
        cls('regA', 'on', true); cls('regA', 'down', false);
        cls('regB', 'on', false); cls('nodeS', 'on', false);
        txt('regAsub', 'Primary · serving'); txt('regBsub', 'DR · standby');
        cls('pathA', 'off', false); cls('pathB', 'off', true);
    }
    function outage() {
        cls('regA', 'on', false); cls('regA', 'down', true);
        txt('regAsub', 'Outage detected'); setState('Region A outage detected', 'bad');
    }
    function shifting() {
        cls('nodeS', 'on', true); cls('pathA', 'off', true);
        setState('SSM runbook shifting traffic…', 'work');
    }
    function done() {
        clock.m = 25; showClock();
        cls('regA', 'on', false); cls('regA', 'down', true);
        cls('regB', 'on', true); cls('nodeS', 'on', false);
        txt('regAsub', 'Outage'); txt('regBsub', 'Now serving traffic');
        cls('pathA', 'off', true); cls('pathB', 'off', false);
        setState('Failover complete · Region B serving');
    }

    steady();
    if (reduced || !hasGsap) { done(); return; }

    const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1, onRepeat: steady });
    tl.to({}, { duration: 2.2 })
      .call(outage)
      .to({}, { duration: 1.2 })
      .call(shifting)
      .to(clock, { m: 25, duration: 4.5, ease: 'none', onUpdate: showClock }, '<')
      .call(done)
      .to({}, { duration: 3.2 });

    ScrollTrigger.create({
        trigger: '.diagram-card', start: 'top 85%', end: 'bottom 10%',
        onEnter: () => tl.play(), onEnterBack: () => tl.play(),
        onLeave: () => tl.pause(), onLeaveBack: () => tl.pause(),
    });
})();

// ─── AI triage flow: walk through the steps ───────────────
(function triageFlow() {
    const steps = [...document.querySelectorAll('#flow .fstep')];
    if (!steps.length) return;
    const show = n => steps.forEach((s, i) => {
        s.classList.toggle('active', i === n);
        s.classList.toggle('done', i < n);
    });
    if (reduced) { show(steps.length - 1); return; }
    let i = 0, timer = null;
    const tick = () => { show(i); i = (i + 1) % (steps.length + 1); if (i === 0) setTimeout(() => show(-1), 900); };
    const start = () => { if (!timer) { tick(); timer = setInterval(tick, 1300); } };
    const stop = () => { clearInterval(timer); timer = null; };
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : stop()), { threshold: 0.3 })
            .observe(document.getElementById('flow'));
    } else { show(steps.length - 1); }
})();
