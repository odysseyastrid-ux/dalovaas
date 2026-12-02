// express.html: urgent same-day request. Goes through the same public
// submit-quote function as the quote form (saved in the dashboard Orders, owner
// emailed); the message starts with "CLEAN EXPRESS" so it stands out. The owner
// confirms by text, then sends the pay link: nothing is charged here.
(function () {
  const cfg = window.MAGICSTICK_CONFIG || {};
  const i18n = window.MagicstickI18N;
  const t = (k) => (i18n ? i18n.t(k) : k);
  const lang = () => (i18n ? i18n.getLang() : 'en');
  const $ = (id) => document.getElementById(id);
  const form = $('expressForm');
  const err = $('expressError');
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const isPhone = (v) => v.replace(/\D/g, '').length >= 10;
  const guard = window.MagicstickFormGuard ? window.MagicstickFormGuard.attach($('expressFormGuard')) : () => 'ok';

  const burger = $('burgerBtn'); const mobileMenu = $('mobileMenu');
  if (burger && mobileMenu) burger.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('open');
    burger.classList.toggle('open', open); burger.setAttribute('aria-expanded', open);
  });

  const svc = $('xService');
  const rate = () => Number(svc.options[svc.selectedIndex].dataset.rate) || 55;
  function showRate() {
    const r = rate();
    $('xRate').textContent = t('express.rateLine').replace('{rate}', '$' + r).replace('{total}', '$' + (r * 3));
  }
  svc.addEventListener('change', showRate);
  document.addEventListener('magicstick:langchange', showRate);
  showRate();

  function flag(id, bad) { const f = $(id).closest('.field'); if (f) f.classList.toggle('invalid', bad); return bad; }
  // Dates in Eastern time, the way the server counts them.
  function easternDay(offset) {
    const d = new Date(Date.now() + offset * 86400000);
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    const phone = $('xPhone').value.trim();
    const email = $('xEmail').value.trim();
    const bad = [
      flag('xName', !$('xName').value.trim()),
      flag('xPhone', (!phone && !email) || (!!phone && !isPhone(phone))),
      flag('xEmail', !!email && !isEmail(email)),
      flag('xAddress', !$('xAddress').value.trim()),
    ].some(Boolean);
    if (bad) return;
    const g = guard();
    if (g === 'wrong-answer') return;
    if (!cfg.FUNCTIONS_URL) { err.textContent = t('express.err'); err.hidden = false; return; }
    const btn = $('expressSubmit');
    btn.disabled = true;
    const tomorrow = $('xWhen').value === 'tomorrow';
    const note = `⚡ CLEAN EXPRESS — urgent, ${tomorrow ? 'tomorrow first thing' : 'TODAY as soon as possible'} (rate $${rate()}/h, 3 h minimum, no discount). Reply within 30 min.`;
    try {
      const res = await fetch(`${cfg.FUNCTIONS_URL}/submit-quote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit', source: 'quote', lang: lang(),
          name: $('xName').value.trim(), phone: phone || null, email: email || null,
          address: $('xAddress').value.trim(), zone: $('xZone').value,
          service: $('xService').options[$('xService').selectedIndex].text,
          frequency: 'One-time', preferred_date: easternDay(tomorrow ? 1 : 0),
          message: `${note}\n${$('xMessage').value.trim()}`.trim(),
          website: g === 'honeypot' ? 'x' : '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) { form.hidden = true; $('expressSent').hidden = false; $('expressSent').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      err.textContent = data.error === 'rate_limited' ? t('pay.err.tooMany') : t('express.err');
      err.hidden = false;
    } catch (_) {
      err.textContent = t('express.err'); err.hidden = false;
    } finally { btn.disabled = false; }
  });
})();
