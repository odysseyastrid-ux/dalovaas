// book.html: book a Standard Cleaning and pay right away (owner's decision,
// Nov 4, 2026: only this service is booked and paid directly; the others go
// through a free personalized quote). The price shown here is only a preview:
// the quote-pay function recomputes it from the services table (floor
// $39.50/h) and returns a pay code; the client then pays on pay.html.
(function () {
  const cfg = window.MAGICSTICK_CONFIG || {};
  const i18n = window.MagicstickI18N;
  const t = (k, v) => (i18n ? i18n.t(k, v) : k);
  const lang = () => (i18n ? i18n.getLang() : 'en');
  const $ = (id) => document.getElementById(id);
  const form = $('bookForm');
  const err = $('bookError');
  const MIN_RATE = 3950;
  let rateCents = null;
  const MAX_HOURS = { standard: 8, deep: 10, 'move-in-out': 10, airbnb: 8 };
  const service = () => ($('bService') ? $('bService').value : 'standard');

  const money = (cents) => new Intl.NumberFormat(lang() === 'fr' ? 'fr-CA' : 'en-CA', { style: 'currency', currency: 'CAD' }).format(cents / 100);
  const hours = () => parseFloat($('bHours').value) || 3;
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const isPhone = (v) => v.replace(/\D/g, '').length >= 10;

  let addons = [];            // active options from the dashboard (service_addons)
  const picked = {};          // option id -> quantity
  const optionsTotal = () => addons.reduce((sum, a) => sum + (picked[a.id] || 0) * a.price_cents, 0);

  function renderTotal() {
    if (rateCents === null) { $('bookTotal').textContent = '…'; return; }
    const full = Math.round(rateCents * hours());
    const opts = optionsTotal();
    const first = Math.round(full * 0.85) + opts;
    $('bookTotal').innerHTML = `<s>${money(full + opts)}</s> ${money(first)}`;
    $('bookRate').textContent = t('book.rateLine', { hours: String(hours()).replace('.', lang() === 'fr' ? ',' : '.'), rate: money(rateCents) }) + ' · ' + t('book.firstDiscount') + (opts ? ' · ' + t('book.optionsLine', { amount: money(opts) }) : '');
  }

  const unitKey = { flat: 'book.unit.flat', window: 'book.unit.window', room: 'book.unit.room', load: 'book.unit.load' };
  function renderOptions() {
    const box = $('bOptionsList');
    $('bookOptionsField').hidden = !addons.length;
    box.replaceChildren(...addons.map((a) => {
      const row = document.createElement('label');
      row.className = 'book-option';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!picked[a.id];
      const name = document.createElement('span');
      name.className = 'book-option-name';
      name.textContent = lang() === 'fr' && a.name_fr ? a.name_fr : a.name;
      const price = document.createElement('span');
      price.className = 'book-option-price';
      price.textContent = `${money(a.price_cents)}${a.unit && a.unit !== 'flat' ? ' / ' + t(unitKey[a.unit] || 'book.unit.flat') : ''}`;
      row.append(cb, name, price);
      const qty = document.createElement('input');
      qty.type = 'number'; qty.min = '1'; qty.max = '20'; qty.value = String(picked[a.id] || 1);
      qty.className = 'book-option-qty';
      qty.setAttribute('aria-label', name.textContent);
      qty.hidden = !(a.unit && a.unit !== 'flat') || !cb.checked;
      const sync = () => { picked[a.id] = cb.checked ? Math.max(1, Math.min(20, parseInt(qty.value, 10) || 1)) : 0; qty.hidden = !(a.unit && a.unit !== 'flat') || !cb.checked; renderTotal(); };
      cb.addEventListener('change', sync); qty.addEventListener('input', sync);
      row.append(qty);
      return row;
    }));
  }

  async function loadOptions() {
    try {
      const res = await fetch(`${cfg.SUPABASE_URL}/rest/v1/service_addons?active=eq.true&select=id,name,name_fr,price_cents,unit&order=sort_order`, { headers: { apikey: cfg.SUPABASE_ANON_KEY } });
      const rows = await res.json();
      addons = Array.isArray(rows) ? rows : [];
    } catch (_) { addons = []; }
    renderOptions();
    renderTotal();
  }

  async function loadRate() {
    try {
      const res = await fetch(`${cfg.SUPABASE_URL}/rest/v1/services?id=eq.${service()}&select=base_price_cents,duration_minutes`, {
        headers: { apikey: cfg.SUPABASE_ANON_KEY },
      });
      const [sv] = await res.json();
      rateCents = Math.max(MIN_RATE, Math.round(sv.base_price_cents / ((sv.duration_minutes || 180) / 60)));
    } catch (_) {
      rateCents = MIN_RATE;
    }
    renderTotal();
  }

  const guard = window.MagicstickFormGuard ? window.MagicstickFormGuard.attach($('bookFormGuard')) : () => 'ok';
  if (window.MagicstickDatePicker) window.MagicstickDatePicker.attach($('bDateDisplay'), $('bDate'));

  function flag(id, bad) {
    const field = $(id).closest('.field');
    if (field) field.classList.toggle('invalid', bad);
    return bad;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    const phone = $('bPhone').value.trim();
    const email = $('bEmail').value.trim();
    const date = $('bDate').value;
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const bad = [
      flag('bName', !$('bName').value.trim()),
      flag('bPhone', (!phone && !email) || (!!phone && !isPhone(phone))),
      flag('bEmail', !!email && !isEmail(email)),
      flag('bAddress', !$('bAddress').value.trim()),
      flag('bDateDisplay', !date || date < tomorrow),
    ].some(Boolean);
    if (bad) return;
    const g = guard();
    if (g === 'wrong-answer') return;
    if (!cfg.FUNCTIONS_URL) { err.textContent = t('book.err.unavailable'); err.hidden = false; return; }
    const btn = $('bookSubmit');
    btn.disabled = true;
    try {
      const res = await fetch(`${cfg.FUNCTIONS_URL}/quote-pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'book_standard', service: service(), lang: lang(), name: $('bName').value.trim(), phone, email,
          address: $('bAddress').value.trim(), zone: $('bZone').value, preferred_date: date,
          preferred_time: $('bTime').value, frequency: $('bFrequency').value, hours: hours(), message: $('bMessage').value.trim(),
          addons: Object.entries(picked).filter(([, q]) => q > 0).map(([id, qty]) => ({ id, qty })),
          website: g === 'honeypot' ? 'x' : '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.code) { location.href = `pay.html?code=${data.code}&lang=${lang()}`; return; }
      if (res.ok) { form.reset(); err.textContent = t('book.err.unavailable'); err.hidden = false; return; }
      const key = { invalid_date: 'book.dateErr', rate_limited: 'pay.err.tooMany', invalid_phone: 'form.phoneOrEmailErr', invalid_email: 'form.emailErr', invalid_contact: 'form.phoneOrEmailErr', invalid_hours: 'book.err.unavailable' }[data.error] || 'book.err.unavailable';
      err.textContent = t(key);
      err.hidden = false;
    } catch (_) {
      err.textContent = t('book.err.unavailable');
      err.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  function syncHours() {
    const max = MAX_HOURS[service()] || 8;
    [...$('bHours').options].forEach((o) => { const on = parseFloat(o.value) <= max; o.hidden = !on; o.disabled = !on; });
    if (parseFloat($('bHours').value) > max) $('bHours').value = String(max);
  }
  if ($('bService')) {
    const wanted = new URLSearchParams(location.search).get('service');
    if (wanted && MAX_HOURS[wanted]) $('bService').value = wanted;
    $('bService').addEventListener('change', () => { syncHours(); rateCents = null; renderTotal(); loadRate(); });
    syncHours();
  }
  $('bHours').addEventListener('change', renderTotal);
  document.addEventListener('magicstick:langchange', () => { renderOptions(); renderTotal(); });
  document.addEventListener('magicstick:langchange', renderTotal);
  loadRate();
  loadOptions();
})();
