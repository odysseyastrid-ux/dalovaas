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
  function fmt(c) { const v = (c / 100).toFixed(2); return lang() === 'fr' ? v.replace('.', ',') + ' $' : '$' + v; }
  function paint() {
    document.querySelectorAll('[data-price]').forEach((el) => {
      el.textContent = fmt(Math.round(once * (1 - (OFF[el.dataset.price] || 0))));
    });
  }
  paint();
  document.addEventListener('magicstick:langchange', paint);
  if (!url || !key) return;
  fetch(`${url}/rest/v1/services?id=eq.standard&select=base_price_cents,duration_minutes`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
    .then((r) => (r.ok ? r.json() : []))
    .then((rows) => { const sv = rows && rows[0]; if (sv && sv.base_price_cents) { once = Math.round(sv.base_price_cents / ((sv.duration_minutes || 180) / 60)); paint(); } })
    .catch(() => {});
})();
