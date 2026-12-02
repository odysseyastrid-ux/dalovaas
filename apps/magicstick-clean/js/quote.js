const t = (key, vars) => (window.MagicstickI18N ? window.MagicstickI18N.t(key, vars) : key);

// Mobile menu toggle (same behavior as the main site)
const burger = document.getElementById('burgerBtn');
const mobileMenu = document.getElementById('mobileMenu');
burger.addEventListener('click', () => {
  const isOpen = mobileMenu.classList.toggle('open');
  burger.classList.toggle('open', isOpen);
  burger.setAttribute('aria-expanded', isOpen);
});
mobileMenu.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    mobileMenu.classList.remove('open');
    burger.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  });
});

// Close/back button: return to wherever the visitor came from, or home.
const quoteClose = document.getElementById('quoteClose');
if (quoteClose) {
  quoteClose.addEventListener('click', (e) => {
    if (window.history.length > 1) {
      e.preventDefault();
      window.history.back();
    }
  });
}

// Preferred day: custom calendar dropdown (see js/date-picker.js) instead of
// the native <input type="date">, with every past day greyed out.
const qDateDisplay = document.getElementById('qDateDisplay');
const qDateHidden = document.getElementById('qDate');
if (qDateDisplay && qDateHidden && window.MagicstickDatePicker) {
  window.MagicstickDatePicker.attach(qDateDisplay, qDateHidden);
}

// Pill-button groups (bedrooms, bathrooms, home type, pets): single-select,
// click the active one again to clear it — every field here is optional.
let selectedBedrooms = '';
let selectedBathrooms = '';
let selectedHomeType = '';
let selectedPets = '';

function setupPillGroup(groupId, onSelect) {
  const group = document.getElementById(groupId);
  if (!group) return;
  group.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wasActive = btn.classList.contains('active');
      group.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
      if (!wasActive) {
        btn.classList.add('active');
        onSelect(btn.dataset.value);
        // One short pop confirms the tap registered — removed once the
        // animation finishes so clicking the same pill again can replay it.
        btn.classList.remove('just-selected');
        void btn.offsetWidth;
        btn.classList.add('just-selected');
        btn.addEventListener('animationend', () => btn.classList.remove('just-selected'), { once: true });
      } else {
        onSelect('');
      }
    });
  });
}

setupPillGroup('bedroomsGroup', (value) => { selectedBedrooms = value; });
setupPillGroup('bathroomsGroup', (value) => { selectedBathrooms = value; });
setupPillGroup('homeTypeGroup', (value) => { selectedHomeType = value; });
setupPillGroup('petsGroup', (value) => { selectedPets = value; });

// Pill groups reveal with a light stagger the first time each scrolls into
// view (see .pill-reveal in styles.css), instead of appearing fully formed.
document.querySelectorAll('.pill-group.pill-reveal').forEach((group) => {
  if (!('IntersectionObserver' in window)) { group.classList.add('in-view'); return; }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        group.classList.add('in-view');
        observer.disconnect();
      }
    });
  }, { threshold: 0.3 });
  observer.observe(group);
});

// Photo/video attachments on the quote form. Kept as plain File objects
// until submit — only uploaded to storage if the backend is configured.
const MAX_PHOTOS = 6;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
let selectedPhotos = [];
let selectedVideo = null;

function formatFileSize(bytes) {
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function renderFileList(listEl, files, onRemove) {
  listEl.innerHTML = '';
  files.forEach((file, index) => {
    const li = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = `${file.name} (${formatFileSize(file.size)})`;
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'file-remove';
    removeBtn.innerHTML = '&times;';
    removeBtn.addEventListener('click', () => onRemove(index));
    li.appendChild(label);
    li.appendChild(removeBtn);
    listEl.appendChild(li);
  });
}

// Photos: two inputs feed the same list — "Choose photos" (gallery/file
// browser, accept="image/*") and "Take a photo" (accept="image/*"
// capture="environment", which opens the device camera directly on
// mobile browsers) — either way the picked files land in selectedPhotos.
const qPhotosInput = document.getElementById('qPhotos');
const qPhotosCameraInput = document.getElementById('qPhotosCamera');
const qPhotosList = document.getElementById('qPhotosList');
const qPhotosNote = document.getElementById('qPhotosNote');

function renderPhotos() {
  renderFileList(qPhotosList, selectedPhotos, (index) => {
    selectedPhotos.splice(index, 1);
    renderPhotos();
  });
}

function handlePhotosPicked(input) {
  qPhotosNote.hidden = true;
  const incoming = Array.from(input.files || []);
  for (const file of incoming) {
    if (selectedPhotos.length >= MAX_PHOTOS) {
      qPhotosNote.textContent = t('form.photos.tooMany');
      qPhotosNote.classList.add('error');
      qPhotosNote.hidden = false;
      break;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      qPhotosNote.textContent = t('form.photos.tooBig', { name: file.name });
      qPhotosNote.classList.add('error');
      qPhotosNote.hidden = false;
      continue;
    }
    selectedPhotos.push(file);
  }
  input.value = '';
  renderPhotos();
}

qPhotosInput.addEventListener('change', () => handlePhotosPicked(qPhotosInput));
qPhotosCameraInput.addEventListener('change', () => handlePhotosPicked(qPhotosCameraInput));

// Some mobile browsers don't reliably open the gallery/camera from a plain
// <label for="..."> click on a hidden file input (the implicit label
// activation gets lost, especially inside a webview). Forwarding the click
// to input.click() ourselves, synchronously inside the tap handler, keeps
// it inside the same user-gesture so every mobile browser honors it.
function wireFileTrigger(label, input) {
  if (!label || !input) return;
  label.addEventListener('click', (e) => {
    e.preventDefault();
    input.click();
  });
}
wireFileTrigger(document.querySelector('label[for="qPhotos"]'), qPhotosInput);
wireFileTrigger(document.querySelector('label[for="qPhotosCamera"]'), qPhotosCameraInput);

// Video: same idea — "Choose a video" vs. "Record a video" (camera capture).
const qVideoInput = document.getElementById('qVideo');
const qVideoCameraInput = document.getElementById('qVideoCamera');
const qVideoList = document.getElementById('qVideoList');
const qVideoNote = document.getElementById('qVideoNote');

function renderVideo() {
  renderFileList(qVideoList, selectedVideo ? [selectedVideo] : [], () => {
    selectedVideo = null;
    renderVideo();
  });
}

function handleVideoPicked(input) {
  qVideoNote.hidden = true;
  const file = input.files && input.files[0];
  input.value = '';
  if (!file) return;
  if (file.size > MAX_VIDEO_BYTES) {
    qVideoNote.textContent = t('form.video.tooBig', { name: file.name });
    qVideoNote.classList.add('error');
    qVideoNote.hidden = false;
    return;
  }
  selectedVideo = file;
  renderVideo();
}

qVideoInput.addEventListener('change', () => handleVideoPicked(qVideoInput));
qVideoCameraInput.addEventListener('change', () => handleVideoPicked(qVideoCameraInput));
wireFileTrigger(document.querySelector('label[for="qVideo"]'), qVideoInput);
wireFileTrigger(document.querySelector('label[for="qVideoCamera"]'), qVideoCameraInput);

function makeId() {
  if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Everything this form sends to the backend goes through the `submit-quote`
// edge function — the browser no longer writes to the database or the storage
// bucket directly. The function validates the data, rate-limits, and hands
// out short-lived signed upload URLs for server-chosen file paths.
const SUPPORTED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const SUPPORTED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp'];
const EXT_TO_MIME = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif',
  mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', '3gp': 'video/3gpp',
};

// The file's MIME type; some browsers leave it empty for HEIC/MOV, so fall
// back to the extension.
function fileMime(file) {
  const declared = (file.type || '').toLowerCase();
  if (declared) return declared === 'image/jpg' ? 'image/jpeg' : declared;
  const ext = ((file.name || '').split('.').pop() || '').toLowerCase();
  return EXT_TO_MIME[ext] || '';
}

async function callSubmitQuote(supabase, payload) {
  const backend = window.MagicstickBackend;
  let accessToken = null;
  try {
    const { data } = await supabase.auth.getSession();
    accessToken = data && data.session ? data.session.access_token : null;
  } catch (e) { /* guest */ }
  const res = await fetch(`${backend.config.FUNCTIONS_URL}/submit-quote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* non-JSON error page */ }
  return { ok: res.ok && data.ok === true, status: res.status, data };
}

// Asks the server for upload permissions, then uploads each file to its own
// signed URL. Returns the paths that made it, and whether anything was
// skipped or failed (the quote is still sent, with a warning).
async function uploadQuoteFiles(supabase) {
  const photos = [];
  let video = null;
  let skipped = 0;
  for (const file of selectedPhotos) {
    const type = fileMime(file);
    if (SUPPORTED_PHOTO_TYPES.includes(type)) photos.push({ file, type }); else skipped++;
  }
  if (selectedVideo) {
    const type = fileMime(selectedVideo);
    if (SUPPORTED_VIDEO_TYPES.includes(type)) video = { file: selectedVideo, type }; else skipped++;
  }
  const result = { quoteId: null, photoPaths: [], videoPath: null, failed: skipped > 0, blockedStatus: null };
  if (!photos.length && !video) return result;

  const prepared = await callSubmitQuote(supabase, {
    action: 'prepare',
    files: {
      photos: photos.map((p) => ({ type: p.type, size: p.file.size })),
      video: video ? { type: video.type, size: video.file.size } : null,
    },
  });
  if (!prepared.ok) {
    result.failed = true;
    result.blockedStatus = prepared.status;
    return result;
  }
  result.quoteId = prepared.data.quote_id;
  // The server answers in the order declared: photos first, then the video.
  const slots = prepared.data.uploads || [];
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const item = slot.kind === 'video' ? video : photos[i];
    if (!item) { result.failed = true; continue; }
    const { error } = await supabase.storage
      .from('quote-uploads')
      .uploadToSignedUrl(slot.path, slot.token, item.file, { contentType: item.type });
    if (error) { result.failed = true; continue; }
    if (slot.kind === 'video') result.videoPath = slot.path; else result.photoPaths.push(slot.path);
  }
  return result;
}

// No login on this page: logging in or creating a profile only happens on
// "My account". If the visitor is already signed in, we just link the
// request to their account and pre-fill their details.
let quoteCustomerId = null;
const quoteSignedIn = document.getElementById('quoteSignedIn');
const backendForAuth = window.MagicstickBackend;

function fillContactFromUser(user) {
  const nameInput = document.getElementById('qName');
  const emailInput = document.getElementById('qEmail');
  if (!nameInput.value.trim()) nameInput.value = user.user_metadata?.full_name || '';
  if (!emailInput.value.trim()) emailInput.value = user.email || '';
}

if (backendForAuth && backendForAuth.isBackendConfigured()) {
  const supabaseForAuth = backendForAuth.getSupabaseClient();

  document.getElementById('quoteSwitchAccount').addEventListener('click', async () => {
    await supabaseForAuth.auth.signOut();
    quoteCustomerId = null;
    quoteSignedIn.hidden = true;
  });

  supabaseForAuth.auth.getSession().then(({ data }) => {
    const user = data?.session?.user;
    if (!user) return;
    quoteCustomerId = user.id;
    quoteSignedIn.hidden = false;
    document.getElementById('quoteSignedInEmail').textContent = user.email;
    fillContactFromUser(user);
  });
}

// Live one-line explanation of the selected frequency's discount.
const freqSelect = document.getElementById('qFrequency');
const freqHint = document.getElementById('qFrequencyHint');
const freqHintKeys = {
  'One-time': 'form.frequency.hint.oneTime',
  'Monthly': 'form.frequency.hint.monthly',
  'Biweekly': 'form.frequency.hint.biweekly',
  'Weekly': 'form.frequency.hint.weekly',
};
function renderFreqHint() {
  freqHint.textContent = t(freqHintKeys[freqSelect.value] || freqHintKeys['One-time']);
}
freqSelect.addEventListener('change', renderFreqHint);
document.addEventListener('magicstick:langchange', renderFreqHint);
renderFreqHint();

// Quote request form: validate, show a loading state on the submit button,
// then save it to the backend (if configured) or fall back to opening the
// visitor's email app as an invisible safety net — either way the customer
// only ever sees the same "request received" tracking panel, never any
// mention of the email mechanism.
const form = document.getElementById('quoteForm');
const note = document.getElementById('formNote');
const quoteSubmitBtn = document.getElementById('quoteSubmitBtn');
const quoteSubmitText = document.getElementById('quoteSubmitText');
const quoteSuccess = document.getElementById('quoteSuccess');
const quoteRefCode = document.getElementById('quoteRefCode');
const quoteSuccessWarning = document.getElementById('quoteSuccessWarning');
const quoteSubmitDefaultLabel = quoteSubmitText.textContent;

const checkFormGuard = window.MagicstickFormGuard
  ? window.MagicstickFormGuard.attach(document.getElementById('quoteFormGuard'))
  : () => 'ok';

function setSubmitLoading(loading, label) {
  quoteSubmitBtn.disabled = loading;
  quoteSubmitBtn.classList.toggle('is-loading', loading);
  quoteSubmitText.textContent = loading ? (label || t('form.note.sending')) : quoteSubmitDefaultLabel;
}

function resetQuoteFormFields() {
  form.reset();
  document.querySelectorAll('.pill-btn.active').forEach((b) => b.classList.remove('active'));
  selectedBedrooms = '';
  selectedBathrooms = '';
  selectedHomeType = '';
  selectedPets = '';
  selectedPhotos = [];
  selectedVideo = null;
  renderPhotos();
  renderVideo();
}

function showQuoteSuccess(quoteId, uploadsFailed) {
  quoteRefCode.textContent = quoteId.replace(/-/g, '').slice(0, 7).toUpperCase();
  quoteSuccessWarning.hidden = !uploadsFailed;
  if (uploadsFailed) quoteSuccessWarning.textContent = t('form.note.uploadFailed');
  form.hidden = true;
  quoteSuccess.hidden = false;
  quoteSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

document.getElementById('quoteAnotherBtn').addEventListener('click', () => {
  quoteSuccess.hidden = true;
  form.hidden = false;
  note.hidden = true;
  setSubmitLoading(false);
  form.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

// Phone or email: at least one, and whatever is typed must be valid.
const qPhoneEl = document.getElementById('qPhone');
const qEmailEl = document.getElementById('qEmail');
const isPhoneValue = (v) => /^[0-9+()\-.\s]+$/.test(v) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15;
const isEmailValue = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
function quotePhoneOk() { const v = qPhoneEl.value.trim(); return v ? isPhoneValue(v) : Boolean(qEmailEl.value.trim()); }
function quoteEmailOk() { const v = qEmailEl.value.trim(); return v ? isEmailValue(v) : Boolean(qPhoneEl.value.trim()); }
// A flagged field loses its red outline as soon as it is fixed.
[['qName', () => Boolean(document.getElementById('qName').value.trim())],
 ['qAddress', () => Boolean(document.getElementById('qAddress').value.trim())],
 ['qPhone', quotePhoneOk], ['qEmail', quoteEmailOk]].forEach(([id, ok]) => {
  document.getElementById(id).addEventListener('input', () => {
    const field = document.getElementById(id).closest('.field');
    if (field.classList.contains('invalid') && ok()) field.classList.remove('invalid');
    if (id === 'qPhone' || id === 'qEmail') {
      if (quotePhoneOk()) qPhoneEl.closest('.field').classList.remove('invalid');
      if (quoteEmailOk()) qEmailEl.closest('.field').classList.remove('invalid');
    }
  });
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const guardResult = checkFormGuard();
  if (guardResult === 'honeypot') {
    // Looks like an automated bot filled the form, not a person — show the
    // normal success state without actually sending anything, so nothing
    // tips the bot off that it was caught.
    resetQuoteFormFields();
    showQuoteSuccess(makeId(), false);
    return;
  }
  // Name, address or area, and a phone or an email (whatever is typed must be valid).
  const problems = [
    ['qName', !document.getElementById('qName').value.trim()],
    ['qPhone', !quotePhoneOk()],
    // Both empty: the phone field carries the "phone or email" message.
    ['qEmail', qEmailEl.value.trim() !== '' && !isEmailValue(qEmailEl.value.trim())],
    ['qAddress', !document.getElementById('qAddress').value.trim()],
  ].filter(([, bad]) => bad).map(([id]) => document.getElementById(id));
  form.querySelectorAll('.field.invalid').forEach((f) => f.classList.remove('invalid'));
  if (problems.length) {
    problems.forEach((el) => el.closest('.field').classList.add('invalid'));
    note.textContent = t('form.note.invalid');
    note.classList.add('error');
    note.hidden = false;
    problems[0].closest('.field').scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => problems[0].focus({ preventScroll: true }), 350);
    return;
  }
  // The anti-spam question comes after the fields, so a missing name is
  // reported as such rather than as a wrong answer.
  if (guardResult === 'wrong-answer') {
    note.textContent = t('form.security.error');
    note.classList.add('error');
    note.hidden = false;
    return;
  }
  note.hidden = true;
  note.classList.remove('error');

  const name = document.getElementById('qName').value.trim();
  const phone = document.getElementById('qPhone').value.trim();
  const email = document.getElementById('qEmail').value.trim();
  const contact = [phone, email].filter(Boolean).join(' · ');
  const address = document.getElementById('qAddress').value.trim();
  const selectedZone = document.getElementById('qZone').value;
  const homeSize = document.getElementById('qSize').value;
  const service = document.getElementById('qService').value;
  const frequency = document.getElementById('qFrequency').value;
  const message = document.getElementById('qMsg').value.trim();
  const preferredDate = document.getElementById('qDate').value;
  const freqDiscounts = { 'Weekly': 10, 'Biweekly': 10, 'Monthly': 10, 'One-time': 0 };
  const freqLowerKeys = { 'Weekly': 'freq.weekly.lower', 'Biweekly': 'freq.biweekly.lower', 'Monthly': 'freq.monthly.lower', 'One-time': 'freq.oneTime.lower' };
  const discountPct = freqDiscounts[frequency] || 0;
  const utm = window.MagicstickUtm ? window.MagicstickUtm.get() : null;
  const extrasPicked = Array.from(document.querySelectorAll('#extrasGroup input:checked')).map((i) => t(`form.extra.${i.value}`));
  const extrasLine = extrasPicked.length ? `[${t('form.extras')}: ${extrasPicked.join(', ')}]` : '';
  const messageBase = extrasLine ? `${extrasLine}${message ? '\n' : ''}${message}` : message;
  const messageWithUtm = utm ? `${messageBase}${message ? '\n\n' : ''}[${window.MagicstickUtm.describe()}]` : messageBase;

  setSubmitLoading(true);

  const backend = window.MagicstickBackend;
  if (backend && backend.isBackendConfigured()) {
    const supabase = backend.getSupabaseClient();
    let quoteId = null;
    let uploadsFailed = false;
    let photoPaths = [];
    let videoPath = null;

    // Too many requests from this connection, or the protection is briefly
    // unavailable: say so (and how to reach us) instead of silently opening
    // the email app.
    const showTryLater = () => {
      note.textContent = t('form.note.tooMany');
      note.classList.add('error');
      note.hidden = false;
      setSubmitLoading(false);
    };

    try {
      if (selectedPhotos.length || selectedVideo) {
        setSubmitLoading(true, t('form.note.uploading'));
        const uploaded = await uploadQuoteFiles(supabase);
        if (uploaded.blockedStatus === 429 || uploaded.blockedStatus === 503) { showTryLater(); return; }
        quoteId = uploaded.quoteId;
        photoPaths = uploaded.photoPaths;
        videoPath = uploaded.videoPath;
        uploadsFailed = uploaded.failed;
      }

      setSubmitLoading(true, t('form.note.sending'));
      const sent = await callSubmitQuote(supabase, {
        action: 'submit',
        quote_id: quoteId,
        name,
        phone: phone || null,
        email: email || null,
        address: address || null,
        home_size: homeSize || null,
        source: 'quote',
        lang: window.MagicstickI18N ? window.MagicstickI18N.getLang() : 'en',
        service,
        frequency,
        zone: selectedZone || null,
        message: messageWithUtm,
        bedrooms: selectedBedrooms || null,
        bathrooms: selectedBathrooms || null,
        home_type: selectedHomeType || null,
        preferred_date: preferredDate || null,
        pets: selectedPets || null,
        photo_paths: photoPaths,
        video_path: videoPath,
      });
      if (sent.ok) {
        resetQuoteFormFields();
        setSubmitLoading(false);
        showQuoteSuccess(sent.data.quote_id || makeId(), uploadsFailed || Number(sent.data.uploads_missing) > 0);
        return;
      }
      if (sent.status === 429 || sent.status === 503) { showTryLater(); return; }
      console.error('Quote request failed, falling back to email:', sent.status, sent.data && sent.data.error);
    } catch (err) {
      console.error('Quote request failed, falling back to email:', err);
    }
  }

  const homeParts = [selectedBedrooms && `${selectedBedrooms} ${t('bed.suffix')}`, selectedBathrooms && `${selectedBathrooms} ${t('bath.suffix')}`].filter(Boolean);
  const homeLine = (selectedHomeType || t('common.notSpecified')) + (homeParts.length ? ', ' + homeParts.join(', ') : '');
  const discountLine = discountPct > 0
    ? t('mail.discount.pct', { pct: discountPct, frequency: t(freqLowerKeys[frequency]) })
    : t('mail.discount.none');

  const subject = t('mail.subject.quote', { service });
  const body =
    `${t('mail.label.name')}: ${name}\n` +
    `${t('mail.label.contact')}: ${contact}\n` +
    `${t('mail.label.address')}: ${address || t('common.notSpecified')}\n` +
    `${t('form.homeSize')}: ${homeSize || t('common.notSpecified')}\n` +
    `${t('mail.label.area')}: ${selectedZone || t('common.notSpecified')}\n` +
    `${t('mail.label.frequency')}: ${frequency}\n` +
    `${t('mail.label.service')}: ${service}\n` +
    `${t('mail.label.home')}: ${homeLine}\n` +
    `${t('mail.label.preferredDay')}: ${preferredDate || t('common.notSpecified')}\n` +
    `${t('mail.label.pets')}: ${selectedPets || t('common.notSpecified')}\n` +
    `${t('mail.label.discount')}: ${discountLine}\n` +
    `${t('mail.label.notes')}: ${messageWithUtm || t('common.none')}\n`;

  // The request did NOT reach us: say so plainly and hand over two sure ways
  // to send it (the email app, prefilled, or a call/text). Never show the
  // "request received" panel here.
  const mailto = `mailto:magicstickclean@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  setSubmitLoading(false);
  note.classList.add('error');
  note.innerHTML = `${window.MagicstickI18N ? window.MagicstickI18N.escapeHtml(t('form.note.notSent')) : t('form.note.notSent')}`
    + ` <a href="${mailto}" class="form-note-action">${t('form.note.notSentEmail')}</a>`
    + ` <a href="tel:3438437761" class="form-note-action">${t('form.note.notSentCall')}</a>`;
  note.hidden = false;
  note.scrollIntoView({ behavior: 'smooth', block: 'center' });
});


// Live summary of the request (price stays hidden: the owner sends a personalized one).
(function () {
  const list = document.getElementById('quoteSummaryList');
  const box = document.getElementById('quoteSummary');
  const form = document.getElementById('quoteForm');
  if (!list || !box || !form) return;
  const opt = (id) => { const el = document.getElementById(id); return el && el.value ? el.options[el.selectedIndex].text : ''; };
  const active = (id) => { const b = document.querySelector(`#${id} .pill-btn.active, #${id} .pill-btn[aria-pressed="true"], #${id} .pill-btn.selected`); return b ? b.textContent.trim() : ''; };
  const discountText = () => ({ 'One-time': 'form.discount.first', Monthly: 'form.discount.monthly', Biweekly: 'form.discount.biweekly', Weekly: 'form.discount.weekly' }[document.getElementById('qFrequency').value] || '');
  function update() {
    const rows = [
      [t('form.summary.service'), opt('qService')],
      [t('form.summary.frequency'), opt('qFrequency')],
      [t('form.summary.discount'), discountText() ? t(discountText()) : ''],
      [t('form.summary.size'), opt('qSize')],
      [t('form.bedrooms'), active('bedroomsGroup')],
      [t('form.bathrooms'), active('bathroomsGroup')],
      [t('form.homeType'), active('homeTypeGroup')],
      [t('form.extras'), Array.from(document.querySelectorAll('#extrasGroup input:checked')).map((i) => t(`form.extra.${i.value}`)).join(', ')],
    ].filter((r) => r[1]);
    list.replaceChildren(...rows.map(([k, v]) => { const li = document.createElement('li'); const b = document.createElement('b'); b.textContent = `${k}: `; li.append(b, document.createTextNode(v)); return li; }));
    box.classList.toggle('has-rows', rows.length > 0);
  }
  form.addEventListener('change', update);
  form.addEventListener('click', () => setTimeout(update, 0));
  form.addEventListener('reset', () => setTimeout(update, 0));
  document.addEventListener('magicstick:langchange', update);
  update();
})();
