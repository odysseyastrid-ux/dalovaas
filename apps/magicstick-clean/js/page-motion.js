// Site-wide motion: the home page's signature (soft fade-up, drifting foam bubbles,
// lifting cards) on every public page except the quote, payment, booking and account
// pages (they stay calm). Content is always visible without JS or with reduced motion.
(function () {
  'use strict';
  const doc = document.documentElement;
  if (doc.classList.contains('studio')) return;                       // owner dashboard
  const page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
  if (['quote', 'pay', 'book', 'account', 'admin', 'index'].includes(page)) return; // calm / has its own
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  const targets = document.querySelectorAll(
    'main h2, .page-body h2, .page-body p, .page-body li, .hub-card, .loc-areas, .loc-hoods li, .loc-story > *, .loc-card, .loc-steps li, .service-card, .card, .offer .wrap > *, .hero .wrap > *'
  );
  if (!targets.length) return;
  doc.classList.add('motion-ready');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      en.target.classList.add('pm-in');
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  const seen = new Map();
  targets.forEach((el) => {
    const parent = el.parentElement;
    const n = seen.get(parent) || 0;
    seen.set(parent, n + 1);
    el.classList.add('pm');
    el.style.setProperty('--pm-d', `${Math.min(n, 6) * 70}ms`); // gentle stagger inside a group
    io.observe(el);
  });
  // Safety net: never leave content hidden.
  setTimeout(() => document.querySelectorAll('.pm:not(.pm-in)').forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('pm-in'); }), 1800);
})();
