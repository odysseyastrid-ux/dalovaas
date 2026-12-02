// Price list: the one-time rate is the Standard Cleaning rate from the dashboard (services table,
// same source as book.html); recurring rates are percentage discounts off it.
(function () {
  'use strict';
  const cfg = window.MAGICSTICK_CONFIG || {};
  const url = cfg.SUPABASE_URL, key = cfg.SUPABASE_ANON_KEY;
  const FALLBACK = 3950; // cents/h, only if the backend can't be reached
  const OFF = { weekly: 0.125, biweekly: 0.10, monthly: 0.05, once: 0 };
  const lang = () => (window.MagicstickI18N ? window.MagicstickI18N.getLang() : 'en');
  let once = FALLBACK;
  const per = {}; // service id -> cents per hour
  function fmt(c) { const v = (c / 100).toFixed(2); return lang() === 'fr' ? v.replace('.', ',') + ' $' : '$' + v; }
  function paint() {
    document.querySelectorAll('[data-price]').forEach((el) => {
      el.textContent = fmt(Math.round(once * (1 - (OFF[el.dataset.price] || 0))));
    });
    document.querySelectorAll('[data-first-full]').forEach((el) => { el.textContent = fmt(once * 3); });
    document.querySelectorAll('[data-first-price]').forEach((el) => { el.textContent = fmt(Math.round(once * 3 * 0.85)); });
    document.querySelectorAll('[data-svc]').forEach((el) => {
      const c = el.dataset.svc === 'standard' ? once : per[el.dataset.svc];
      el.textContent = c ? fmt(c) : '—';
    });
  }
  paint();
  document.addEventListener('magicstick:langchange', paint);
  if (!url || !key) return;
  fetch(`${url}/rest/v1/services?active=eq.true&select=id,base_price_cents,duration_minutes`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
    .then((r) => (r.ok ? r.json() : []))
    .then((rows) => {
      (rows || []).forEach((sv) => { if (sv.base_price_cents) per[sv.id] = Math.round(sv.base_price_cents / ((sv.duration_minutes || 180) / 60)); });
      if (per.standard) once = per.standard;
      paint();
    })
    .catch(() => {});
})();
