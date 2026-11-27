/* Osteopathie Anna Bergen – Interaktionen & Animationen */
(() => {
  window.__ab = true;
  const d = document;
  const root = d.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];

  // Start-Animation des Hero
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-loaded')));
  if (reduce) $$('svg').forEach(s => s.pauseAnimations && s.pauseAnimations());

  // Hinweise mit Ablaufdatum ausblenden (data-until="JJJJ-MM-TT")
  $$('[data-until]').forEach(el => {
    if (new Date() >= new Date(el.dataset.until + 'T00:00:00')) el.hidden = true;
  });

  // Jahr im Footer
  $$('[data-year]').forEach(el => (el.textContent = new Date().getFullYear()));

  /* ---------- Einblenden beim Scrollen ---------- */
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add('is-in');
      revealIO.unobserve(el);
      // Danach eigene Hover-Übergänge wieder freigeben
      const done = e => {
        if (e.target !== el || e.propertyName !== 'opacity') return;
        el.removeAttribute('data-reveal');
        el.removeEventListener('transitionend', done);
      };
      el.addEventListener('transitionend', done);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('[data-reveal]').forEach(el => revealIO.observe(el));
  // Icons ohne eigenes data-reveal zeichnen, sobald sichtbar
  $$('.draw').forEach(el => { if (!el.closest('[data-reveal]')) revealIO.observe(el); });

  /* ---------- Zähler (Jahre seit …) ---------- */
  const year = new Date().getFullYear();
  $$('[data-since]').forEach(el => {
    const target = year - Number(el.dataset.since);
    if (reduce) { el.textContent = target; return; }
    el.textContent = '0';
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1800;
      const tick = t => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(tick);
      };
      setTimeout(() => requestAnimationFrame(tick), 250);
    }, { threshold: 0.6 });
    io.observe(el);
  });

  /* ---------- Kopfzeile ---------- */
  const header = $('.header');
  let lastY = scrollY;

  /* ---------- Mobiles Menü ---------- */
  const burger = $('.burger');
  const menu = $('#menu');
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    if (open) header.classList.remove('is-hidden');
  };
  setMenu(false);
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  matchMedia('(min-width: 1081px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  /* ---------- Aktiver Menüpunkt ---------- */
  const navLinks = $$('.nav__link');
  const secIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) navLinks.forEach(l => l.classList.toggle('is-active', l.hash === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach(l => { const s = $(l.hash); if (s) secIO.observe(s); });

  /* ---------- Satz, der sich beim Scrollen „füllt“ ---------- */
  const statement = $('[data-fill]');
  let words = [];
  if (statement) {
    const split = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const s = d.createElement('span');
            s.className = 'word';
            s.textContent = part;
            frag.append(s);
            words.push(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) split(n);
      });
    };
    split(statement);
    if (reduce) words.forEach(w => w.classList.add('on'));
  }
  const updateStatement = () => {
    if (!words.length || reduce) return;
    const r = statement.getBoundingClientRect();
    const vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.88 - r.top) / (r.height + vh * 0.4)));
    const n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };

  /* ---------- Ablauf: Linie wächst mit ---------- */
  const steps = $('.steps');
  const dots = steps ? $$('.step__dot', steps) : [];
  const updateSteps = () => {
    if (!dots.length) return;
    const sr = steps.getBoundingClientRect();
    const f = dots[0].getBoundingClientRect();
    const l = dots[dots.length - 1].getBoundingClientRect();
    const top = f.top + f.height / 2 - sr.top;
    const bottom = l.top + l.height / 2 - sr.top;
    const mid = (reduce ? innerHeight : innerHeight * 0.62) - sr.top;
    steps.style.setProperty('--t', top + 'px');
    steps.style.setProperty('--len', (bottom - top) + 'px');
    steps.style.setProperty('--h', Math.max(0, Math.min(bottom - top, mid - top)) + 'px');
    dots.forEach(dot => {
      const r = dot.getBoundingClientRect();
      dot.parentElement.classList.toggle('is-active', r.top + r.height / 2 - sr.top <= mid + 1);
    });
  };

  /* ---------- Scroll-Schleife ---------- */
  let ticking = false;
  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle('is-scrolled', y > 20);
    if (Math.abs(y - lastY) > 6) {
      header.classList.toggle('is-hidden', y > lastY && y > 520 && !root.classList.contains('menu-open'));
      lastY = y;
    }
    updateStatement();
    updateSteps();
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Leistungen: Bereiche + Schaubild ---------- */
  const pillars = $$('.pillar');
  const circles = $$('.venn__c');
  const openPillar = key => {
    // Erneuter Klick auf das offene Feld schließt es
    if (pillars.some(p => p.dataset.key === key && p.classList.contains('is-open'))) key = null;
    pillars.forEach(p => {
      const on = p.dataset.key === key;
      p.classList.toggle('is-open', on);
      $('.pillar__btn', p).setAttribute('aria-expanded', String(on));
    });
    circles.forEach(c => c.classList.toggle('is-active', c.dataset.key === key));
  };
  pillars.forEach(p => $('.pillar__btn', p).addEventListener('click', () => openPillar(p.dataset.key)));
  circles.forEach(c => c.addEventListener('click', () => openPillar(c.dataset.key)));

  /* ---------- FAQ ---------- */
  $$('.faq__q').forEach(btn => btn.addEventListener('click', () => {
    const item = btn.closest('.faq__item');
    const open = !item.classList.contains('is-open');
    item.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
  }));

  /* ---------- Hero: sanfte Parallaxe mit der Maus ---------- */
  const hero = $('.hero');
  const par = $('.hero__parallax');
  if (hero && par && !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      par.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      par.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => { par.style.setProperty('--mx', 0); par.style.setProperty('--my', 0); });
  }

  /* ---------- Mobile Terminleiste ---------- */
  const bar = $('.callbar');
  if (bar && hero) {
    const hide = new Set();
    const targets = [hero, $('#kontakt'), $('.footer')].filter(Boolean);
    const barIO = new IntersectionObserver(entries => {
      entries.forEach(en => (en.isIntersecting ? hide.add(en.target) : hide.delete(en.target)));
      const show = hide.size === 0;
      bar.classList.toggle('is-visible', show);
      bar.inert = !show;
    });
    targets.forEach(t => barIO.observe(t));
  }
})();
