const scene = document.getElementById('envelopeScene');
const invitation = document.getElementById('invitation');
const hint = document.getElementById('tapHint');
const replay = document.getElementById('replayButton');
const petalField = document.getElementById('petalField');
const guestSalutation = document.getElementById('guestSalutation');
const inviteError = document.getElementById('inviteError');
const rsvpSection = document.getElementById('rsvpSection');
const wishSection = document.getElementById('wishSection');
const weddingAudio = document.getElementById('weddingAudio');
const musicToggle = document.getElementById('musicToggle');

let opened = false;
let guestState = null;
let wishPhotoBlob = null;
let wishBgImage = null;
let wishBgPromise = null;
let inviteStatus = 'loading'; // loading | ready | blocked
let openWhenReady = false;

const ATTEND_ACCEPT = 'Joyfully accepting';
const ATTEND_DECLINE = 'Regretfully declining';
const DEFAULT_PHOTO_LIMIT = 10;

function photoLimit() {
  const n = Number(guestState?.photoLimit);
  return Number.isInteger(n) && n >= 1 ? n : DEFAULT_PHOTO_LIMIT;
}

const RSVP_DEADLINE = '14 January 2027';

async function loadSiteConfig() {
  try {
    const res = await fetch('config.json', { cache: 'no-cache' });
    if (!res.ok) return;
    const config = await res.json();
    window.SITE_CONFIG = config;
    applySiteConfig(config);
  } catch {
  /* keep defaults in HTML */
  }
}

function listEventIds(config) {
  return Object.keys(config)
    .filter((k) => /^event_\d+$/.test(k))
    .sort((a, b) => parseInt(a.replace('event_', ''), 10) - parseInt(b.replace('event_', ''), 10));
}

function applySiteConfig(config) {
  applyCoupleDetails(config);
  renderGallery(config.gallery);
  renderEvents(config);
  startCountdown(config);
  renderContact(config.contact);
}

function setPersonDetails(prefix, person) {
  if (!person) return;

  const name = document.getElementById(`${prefix}Name`);
  const parents = document.getElementById(`${prefix}Parents`);
  const parentNames = [person.fatherName || person.father, person.motherName || person.mother]
    .filter(Boolean)
    .join(' & ');
  const relation = prefix === 'bride' ? 'Daughter of' : 'Son of';

  if (name && person.name) name.textContent = person.name;
  if (parents) parents.textContent = parentNames ? `${relation}\n${parentNames}` : '';
}

function applyCoupleDetails(config) {
  setPersonDetails('bride', config.bride);
  setPersonDetails('groom', config.groom);
}

const EVENT_ICONS = {
  date: '<svg viewBox="0 0 24 24" focusable="false"><rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M3 9h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  time: '<svg viewBox="0 0 24 24" focusable="false"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>',
  venue: '<svg viewBox="0 0 24 24" focusable="false"><path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="12" cy="10" r="2.2" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
};

function eventDetailLine(className, iconKey, text) {
  const row = document.createElement('p');
  row.className = className;
  const icon = document.createElement('span');
  icon.className = 'event-detail-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = EVENT_ICONS[iconKey];
  const label = document.createElement('span');
  label.className = 'event-detail-text';
  label.textContent = text;
  row.append(icon, label);
  return row;
}

/** Titles and dates come from config.json; venues come from the API after a valid code. */
function renderEvents(config, venues = {}) {
  const list = document.getElementById('eventsList');
  const order = listEventIds(config);
  if (list && order.length) {
    list.replaceChildren();
    order.forEach((id) => {
      const ev = config[id];
      if (!ev) return;
      const card = document.createElement('article');
      card.className = 'event-card';
      card.setAttribute('data-event-id', id);

      const title = document.createElement('h3');
      title.className = 'event-title';
      title.textContent = ev.title || id;
      card.appendChild(title);

      if (ev.date) {
        card.appendChild(eventDetailLine('event-date', 'date', ev.date));
      }
      if (ev.time) {
        card.appendChild(eventDetailLine('event-date', 'time', ev.time));
      }

      const place = venues[id] || {};
      if (place.venue) {
        card.appendChild(eventDetailLine('event-venue', 'venue', place.venue.trim()));
      }

      const mapUrl = (place.mapUrl || '').trim();
      if (mapUrl) {
        const link = document.createElement('a');
        link.className = 'event-map-link';
        link.href = mapUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Open in Google Maps';
        card.appendChild(link);
      }

      if (ev.startsAt) {
        const link = document.createElement('a');
        link.className = 'event-map-link';
        link.href = calendarUrl(ev, place.venue);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Add to calendar';
        card.appendChild(link);
      }

      list.appendChild(card);
    });
  }
}

/** Apple devices open the .ics file in Calendar; everyone else gets Google Calendar. */
function calendarUrl(ev, venue) {
  if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) return 'asset/wedding.ics';
  const start = Date.parse(ev.startsAt);
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Prerna & Shivam — Wedding',
    dates: `${stamp(start)}/${stamp(start + 5 * 3600 * 1000)}`,
    location: (venue || '').trim(),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Shown only for a complete phone number; 10 digits are treated as Indian (+91). */
function renderContact(contact) {
  const box = document.getElementById('contact');
  let digits = String(contact?.phone || '').replace(/\D/g, '');
  if (digits.length === 10) digits = `91${digits}`;
  if (!box || digits.length < 11 || digits.length > 15) return;
  document.getElementById('contactCall').href = `tel:+${digits}`;
  document.getElementById('contactWhatsApp').href = `https://wa.me/${digits}`;
  box.hidden = false;
}

let countdownTimer = null;

/** Counts down to event_2.startsAt, which includes the India offset (+05:30). */
function startCountdown(config) {
  const box = document.getElementById('countdown');
  const start = Date.parse(config.event_2?.startsAt || '');
  if (!box || Number.isNaN(start)) return;

  const tick = () => {
    const left = Math.floor((start - Date.now()) / 1000);
    const started = left <= 0;
    document.getElementById('countdownGrid').hidden = started;
    box.hidden = left < -86400; // hide a day after the start
    if (started) {
      document.getElementById('countdownTitle').textContent = 'The celebration has begun!';
      if (box.hidden) clearInterval(countdownTimer);
      return;
    }
    const values = {
      countDays: Math.floor(left / 86400),
      countHours: Math.floor(left / 3600) % 24,
      countMinutes: Math.floor(left / 60) % 60,
      countSeconds: left % 60,
    };
    Object.entries(values).forEach(([id, value]) => {
      document.getElementById(id).textContent = String(value).padStart(2, '0');
    });
  };

  clearInterval(countdownTimer);
  countdownTimer = setInterval(tick, 1000);
  tick();
}

/** Photos come from the "gallery" list in config.json. */
function renderGallery(photos) {
  const section = document.getElementById('gallerySection');
  const track = document.getElementById('galleryTrack');
  if (!section || !track || !Array.isArray(photos) || !photos.length) return;

  track.replaceChildren(...photos.map((src, i) => {
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = src;
    img.alt = `Prerna and Shivam, photo ${i + 1} of ${photos.length}`;
    img.draggable = false;
    return img;
  }));
  document.getElementById('galleryNav').hidden = photos.length < 2;
  section.hidden = false;

  const move = (direction) => track.scrollBy({ left: direction * track.clientWidth * 0.86, behavior: 'smooth' });
  document.getElementById('galleryPrev').onclick = () => move(-1);
  document.getElementById('galleryNext').onclick = () => move(1);
}

function getInviteCode() {
  return new URLSearchParams(window.location.search).get('code')?.trim() || '';
}

function apiBase() {
  return (window.GAS_WEB_APP_URL || window.RSVP_ENDPOINT || '').trim().replace(/\/$/, '');
}

function mapRsvpToAttendance(status) {
  if (status === 'Accepted') return ATTEND_ACCEPT;
  if (status === 'Declined') return ATTEND_DECLINE;
  return '';
}

async function apiGetInvite(code) {
  const base = apiBase();
  if (!base) return { ok: false, error: 'no_api' };
  const url = `${base}?action=invite&code=${encodeURIComponent(code)}`;
  const res = await fetch(url);
  return res.json();
}

async function apiPostJson(payload) {
  const base = apiBase();
  if (!base) return { ok: false, error: 'no_api' };
  const res = await fetch(base, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  try {
    return await res.json();
  } catch {
    return { ok: false, error: 'bad_response' };
  }
}

/** Shows why the invitation can't be opened and keeps the envelope sealed. */
function showInviteError(message) {
  inviteStatus = 'blocked';
  openWhenReady = false;
  scene?.setAttribute('aria-disabled', 'true');
  if (hint) hint.textContent = 'This invitation opens with your personal link';
  if (!inviteError) return;
  inviteError.hidden = false;
  inviteError.textContent = message;
}

/** Reminds the guest what they have already answered. */
function showCurrentRsvp(status) {
  const el = document.getElementById('rsvpCurrent');
  if (!el) return;
  const messages = {
    Accepted: 'You’ve accepted — we can’t wait to see you!',
    Declined: 'You’ve let us know you can’t make it. We’ll miss you!',
  };
  el.textContent = messages[status] || '';
  el.hidden = !messages[status];
}

function prefillRsvp(data) {
  showCurrentRsvp(data.rsvpStatus);
  const attendance = mapRsvpToAttendance(data.rsvpStatus);
  if (attendance) {
    const radio = document.querySelector(`input[name="attendance"][value="${attendance}"]`);
    if (radio) radio.checked = true;
  }
  const msg = document.getElementById('rsvpMessage');
  if (msg && data.rsvpNote) msg.value = data.rsvpNote;
}

/** Headcount is set on the sheet (GuestNumber); guests only accept or decline. */
function rsvpGuestCountForSubmit(attendance) {
  if (attendance === ATTEND_DECLINE) return 1;
  const n = Number(guestState?.guestNumber);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

function setRsvpLocked(locked) {
  if (guestState) guestState.rsvpLocked = locked;
  const form = document.getElementById('rsvpForm');
  const note = document.getElementById('rsvpLockedNote');
  const submit = document.getElementById('submitRsvp');
  if (locked) {
    note?.removeAttribute('hidden');
    form?.querySelectorAll('input, select, textarea, button').forEach((el) => {
      if (el.id !== 'submitRsvp') el.disabled = true;
    });
    if (submit) submit.disabled = true;
  } else {
    note?.setAttribute('hidden', '');
  }
}

function photoCountFromInvite(data) {
  if (Number.isInteger(data.photoCount)) {
    const cap = Number.isInteger(data.photoLimit) && data.photoLimit >= 1 ? data.photoLimit : DEFAULT_PHOTO_LIMIT;
    return Math.min(cap, Math.max(0, data.photoCount));
  }
  return data.photoUploaded ? 1 : 0;
}

/** Disables photo picks at 10/10 or when wishes are locked; note card is separate. */
function updateWishPhotoLimitUI() {
  const count = guestState?.photoCount ?? 0;
  const wishLocked = !!guestState?.wishLocked;
  const limit = photoLimit();
  const atMax = !wishLocked && count >= limit;

  const countEl = document.getElementById('wishPhotoCount');
  const maxNote = document.getElementById('wishPhotoMaxNote');
  const submit = document.getElementById('submitWishPhoto');
  const photoIds = ['wishCameraInput', 'wishGalleryInput', 'clearWishPhoto'];

  if (countEl) {
    countEl.hidden = wishLocked;
    countEl.textContent = count
      ? `${count} of ${limit} photo${count === 1 ? '' : 's'} sent`
      : `You can send up to ${limit} photos.`;
  }
  if (maxNote) {
    maxNote.textContent = `You’ve reached the maximum of ${limit} photos. Thank you!`;
    maxNote.toggleAttribute('hidden', !atMax);
  }

  const blockPhoto = wishLocked || atMax;
  photoIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = blockPhoto;
  });
  document.querySelectorAll('.wish-photo-actions .wish-btn').forEach((label) => {
    label.classList.toggle('disabled', blockPhoto);
  });
  if (submit) {
    submit.disabled = blockPhoto;
    submit.textContent = atMax ? 'Photo limit reached' : 'Send photo';
  }
}

function setWishLocked(locked) {
  if (guestState) guestState.wishLocked = locked;
  const note = document.getElementById('wishLockedNote');
  const noteIds = ['submitWishNote', 'wishNoteText'];
  if (locked) {
    note?.removeAttribute('hidden');
    noteIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = true;
    });
  } else {
    note?.setAttribute('hidden', '');
    noteIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = false;
    });
  }
  updateWishPhotoLimitUI();
}

async function loadInvite() {
  const code = getInviteCode();
  document.getElementById('inviteCode')?.setAttribute('value', code);
  const codeInput = document.getElementById('inviteCode');
  if (codeInput) codeInput.value = code;

  if (!code) {
    showInviteError('This invitation needs your personal link. Please use the URL shared with you, or contact Prerna & Shivam.');
    return;
  }

  if (!apiBase()) {
    showInviteError('The invitation isn’t ready yet. Please check back soon.');
    return;
  }

  try {
    const data = await apiGetInvite(code);
    if (!data.ok) {
      showInviteError('This link doesn’t look right. Please ask Prerna & Shivam for your personal invitation.');
      return;
    }
    guestState = {
      ...data,
      inviteCode: code,
      photoCount: photoCountFromInvite(data),
      photoLimit: Number.isInteger(data.photoLimit) ? data.photoLimit : DEFAULT_PHOTO_LIMIT,
    };
    if (guestSalutation) {
      guestSalutation.hidden = false;
      guestSalutation.textContent = `Dear ${data.guestName},`;
    }
    renderEvents(window.SITE_CONFIG || {}, data.venues);
    prefillRsvp(data);
    setRsvpLocked(data.rsvpLocked);
    setWishLocked(data.wishLocked);
    updateWishPhotoLimitUI();
    rsvpSection?.removeAttribute('hidden');
    wishSection?.removeAttribute('hidden');
    initWishCanvas();
    inviteStatus = 'ready';
    if (openWhenReady) openInvitation();
  } catch {
    showInviteError('We couldn’t load your invitation. Please try again on a better network or contact the couple.');
  }
}

function setupMusic() {
  const src = (window.WEDDING_MUSIC_URL || '').trim();
  if (!src || !weddingAudio) return;
  weddingAudio.src = src;
}

function tryPlayMusic() {
  if (!weddingAudio?.src) return;
  musicToggle?.removeAttribute('hidden');
  weddingAudio.volume = 0.45;
  weddingAudio.play().then(() => {
    if (musicToggle) musicToggle.textContent = 'Music on';
  }).catch(() => {
    if (musicToggle) musicToggle.textContent = 'Tap for music';
  });
}

function pauseMusic() {
  weddingAudio?.pause();
}

function makePetals() {
  petalField.innerHTML = '';
  for (let i = 0; i < 34; i++) {
    const petal = document.createElement('span');
    petal.className = 'petal';
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.animationDelay = `${Math.random() * 4}s`;
    petal.style.animationDuration = `${5 + Math.random() * 5}s`;
    petal.style.setProperty('--drift', `${-90 + Math.random() * 180}px`);
    petal.style.transform = `rotate(${Math.random() * 360}deg)`;
    petalField.appendChild(petal);
  }
}

const blessing = document.getElementById('blessing');
const ENVELOPE_MS = 900;
const BLESSING_MS = 6000;
const BLESSING_FADE_MS = 900;
let revealTimer = null;

/** Wraps each mantra word so they can appear one after another. */
function setupBlessing() {
  let index = 0;
  document.querySelectorAll('#blessingMantra p').forEach((line) => {
    const words = line.textContent.trim().split(' ').map((word) => {
      const span = document.createElement('span');
      span.textContent = word;
      span.style.setProperty('--i', index++);
      return span;
    });
    line.replaceChildren(...words.flatMap((span, i) => (i ? [' ', span] : [span])));
  });
  document.fonts?.load('24px "Tiro Devanagari Sanskrit"', 'श्री').catch(() => {});
  blessing?.addEventListener('click', showInvitation);
}

function openInvitation() {
  if (opened || inviteStatus === 'blocked') return;
  if (inviteStatus === 'loading') {
    openWhenReady = true;
    hint.textContent = 'Opening your invitation…';
    return;
  }
  opened = true;
  document.body.classList.add('opening');
  scene.classList.add('open');
  hint.textContent = 'A little something, just for you…';
  tryPlayMusic();
  revealTimer = window.setTimeout(showBlessing, ENVELOPE_MS);
}

function showBlessing() {
  document.body.classList.add('revealed');
  blessing.classList.remove('leaving');
  blessing.hidden = false;
  revealTimer = window.setTimeout(showInvitation, BLESSING_MS);
}

function showInvitation() {
  if (invitation.classList.contains('show')) return;
  window.clearTimeout(revealTimer);
  window.scrollTo(0, 0);
  invitation.classList.add('show');
  makePetals();
  blessing.classList.add('leaving');
  revealTimer = window.setTimeout(() => { blessing.hidden = true; }, BLESSING_FADE_MS);
}

function resetInvitation() {
  window.clearTimeout(revealTimer);
  blessing.hidden = true;
  opened = false;
  pauseMusic();
  document.body.classList.remove('revealed', 'opening');
  invitation.classList.remove('show');
  scene.classList.remove('open');
  hint.textContent = 'Tap the seal to open your invitation';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

scene?.addEventListener('click', openInvitation);
scene?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') openInvitation();
});
scene?.setAttribute('role', 'button');
scene?.setAttribute('tabindex', '0');
scene?.setAttribute('aria-label', 'Open invitation');

replay?.addEventListener('click', resetInvitation);

musicToggle?.addEventListener('click', () => {
  if (!weddingAudio?.src) return;
  if (weddingAudio.paused) {
    weddingAudio.play();
    musicToggle.textContent = 'Music on';
  } else {
    weddingAudio.pause();
    musicToggle.textContent = 'Music off';
  }
});

// Pause when the guest switches apps or tabs; resume when they return.
let resumeMusic = false;
document.addEventListener('visibilitychange', () => {
  if (!weddingAudio) return;
  if (document.hidden) {
    resumeMusic = !weddingAudio.paused;
    pauseMusic();
  } else if (resumeMusic) {
    resumeMusic = false;
    tryPlayMusic();
  }
});

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function dataUrlToBase64(dataUrl) {
  const comma = dataUrl.indexOf(',');
  return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
}

async function resizeImageFile(file, maxMb) {
  const maxBytes = maxMb * 1024 * 1024;
  if (file.size <= maxBytes && file.type === 'image/jpeg') return file;

  const dataUrl = await readFileAsDataUrl(file);
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });

  let w = img.naturalWidth;
  let h = img.naturalHeight;
  const maxEdge = 2560;
  if (w > maxEdge || h > maxEdge) {
    if (w > h) {
      h = Math.round((h * maxEdge) / w);
      w = maxEdge;
    } else {
      w = Math.round((w * maxEdge) / h);
      h = maxEdge;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);

  let quality = 0.88;
  let blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
  while (blob && blob.size > maxBytes && quality > 0.45) {
    quality -= 0.08;
    blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
  }
  if (!blob) throw new Error('resize_failed');
  return new File([blob], 'wish.jpg', { type: 'image/jpeg' });
}

function loadWishBackground() {
  wishBgPromise ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      wishBgImage = img;
      resolve(img);
    };
    img.onerror = () => {
      wishBgPromise = null; // allow a retry
      reject(new Error('wish_background'));
    };
    img.src = window.WISH_CARD_BG || 'asset/gallery/note_backgroud.jpg';
  });
  return wishBgPromise;
}

/** Black text over a faded, watermark-style picture, signed with the guest's name. */
function drawWishCard() {
  const canvas = document.getElementById('wishCanvas');
  const text = document.getElementById('wishNoteText')?.value?.trim() || '';
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = '#fffaf2';
  ctx.fillRect(0, 0, w, h);
  if (wishBgImage) {
    ctx.globalAlpha = 0.3;
    ctx.drawImage(wishBgImage, 0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  const maxWidth = w - 180;
  const maxHeight = h - 240;
  const signature = guestState?.guestName ? `- ${guestState.guestName}` : '';
  const font = (size) => `600 ${size}px "Cormorant Garamond", Georgia, serif`;

  // Use the largest text size that fits the card.
  let size = 72;
  let lines;
  do {
    size -= 2;
    ctx.font = font(size);
    lines = wrapCanvasLines(ctx, text || 'Your wish…', maxWidth);
  } while ((lines.length + 1.5) * size * 1.2 > maxHeight && size > 20);

  const lineHeight = size * 1.2;
  const firstY = h / 2 - ((lines.length + 0.5) * lineHeight) / 2;
  ctx.fillStyle = '#000';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  lines.forEach((line, i) => ctx.fillText(line, w / 2, firstY + i * lineHeight));

  ctx.textAlign = 'right';
  ctx.fillText(signature, w - 90, firstY + (lines.length + 0.5) * lineHeight, maxWidth);
}

async function drawWishCardWithBackground() {
  try {
    await loadWishBackground();
  } catch {
    /* plain card if the picture can't load */
  }
  drawWishCard();
}

function wrapCanvasLines(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  text.split(/\s+/).forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
      return;
    }
    if (line) lines.push(line);
    line = '';
    // Break a single word that is wider than the panel.
    for (const char of word) {
      if (line && ctx.measureText(line + char).width > maxWidth) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function initWishCanvas() {
  const textarea = document.getElementById('wishNoteText');
  if (!textarea) return;
  textarea.addEventListener('input', drawWishCard);
  drawWishCard();

  // The picture is large, so fetch it only when the guest gets near this section.
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    drawWishCardWithBackground();
  }, { rootMargin: '200px' });
  observer.observe(wishSection);
}

async function fileToBase64Payload(file) {
  const resized = await resizeImageFile(file, window.MAX_UPLOAD_MB || 5);
  const dataUrl = await readFileAsDataUrl(resized);
  return { base64: dataUrlToBase64(dataUrl), mime: 'image/jpeg' };
}

async function canvasToBase64Payload(canvas) {
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
  if (!blob) throw new Error('canvas_blob');
  const dataUrl = await readFileAsDataUrl(blob);
  return { base64: dataUrlToBase64(dataUrl), mime: 'image/jpeg' };
}

function bindRsvpForm() {
  const rsvpForm = document.getElementById('rsvpForm');
  const submitRsvp = document.getElementById('submitRsvp');
  const rsvpStatus = document.getElementById('rsvpStatus');
  if (!rsvpForm || !submitRsvp) return;

  rsvpForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (guestState?.rsvpLocked) return;

    const code = getInviteCode();
    const data = new FormData(rsvpForm);
    const attendance = data.get('attendance');
    if (!attendance) {
      rsvpStatus.textContent = 'Please choose whether you can join us.';
      return;
    }

    submitRsvp.disabled = true;
    submitRsvp.textContent = 'Sending…';
    rsvpStatus.textContent = '';

    let result;
    try {
      result = await apiPostJson({
        action: 'rsvp',
        inviteCode: code,
        attendance,
        guestCount: rsvpGuestCountForSubmit(attendance),
        message: data.get('message') || '',
      });
    } catch {
      result = { ok: false, error: 'network' };
    }

    if (result.ok) {
      rsvpStatus.textContent = 'Thank you! Your RSVP has been saved.';
      guestState.rsvpStatus = attendance === ATTEND_ACCEPT ? 'Accepted' : 'Declined';
      showCurrentRsvp(guestState.rsvpStatus);
    } else if (result.error === 'rsvp_locked') {
      rsvpStatus.textContent = `RSVPs closed on ${RSVP_DEADLINE}.`;
      setRsvpLocked(true);
    } else if (result.error === 'network') {
      rsvpStatus.textContent = 'We couldn’t reach the server. Please check your connection and try again.';
    } else {
      rsvpStatus.textContent = 'We could not save your RSVP. Please try again.';
    }

    submitRsvp.disabled = guestState?.rsvpLocked;
    submitRsvp.textContent = 'Send my RSVP';
  });
}

function bindWishPhoto() {
  const maxMb = window.MAX_UPLOAD_MB || 5;
  const preview = document.getElementById('wishPhotoPreview');
  const thumb = document.getElementById('wishPhotoThumb');
  const status = document.getElementById('wishPhotoStatus');
  const submit = document.getElementById('submitWishPhoto');

  async function onPick(file) {
    if (!file) return;
    if ((guestState?.photoCount ?? 0) >= photoLimit() || guestState?.wishLocked) return;
    try {
      wishPhotoBlob = await resizeImageFile(file, maxMb);
      thumb.src = URL.createObjectURL(wishPhotoBlob);
      preview.hidden = false;
      status.textContent = '';
    } catch {
      status.textContent = 'Could not read that photo. Try another image.';
    }
  }

  document.getElementById('wishCameraInput')?.addEventListener('change', (e) => onPick(e.target.files?.[0]));
  document.getElementById('wishGalleryInput')?.addEventListener('change', (e) => onPick(e.target.files?.[0]));

  document.getElementById('clearWishPhoto')?.addEventListener('click', () => {
    wishPhotoBlob = null;
    preview.hidden = true;
    thumb.removeAttribute('src');
  });

  submit?.addEventListener('click', async () => {
    if (guestState?.wishLocked) return;
    if ((guestState?.photoCount ?? 0) >= photoLimit()) {
      status.textContent = `You’ve reached the maximum of ${photoLimit()} photos.`;
      updateWishPhotoLimitUI();
      return;
    }
    if (!wishPhotoBlob) {
      status.textContent = 'Choose or take a photo first.';
      return;
    }
    submit.disabled = true;
    status.textContent = 'Uploading…';
    try {
      const { base64, mime } = await fileToBase64Payload(wishPhotoBlob);
      const result = await apiPostJson({
        action: 'upload_photo',
        inviteCode: getInviteCode(),
        imageBase64: base64,
        mimeType: mime,
      });
      if (result.ok) {
        guestState.photoCount = Number.isInteger(result.photoCount)
          ? result.photoCount
          : (guestState.photoCount ?? 0) + 1;
        guestState.photoUploaded = guestState.photoCount > 0;
        wishPhotoBlob = null;
        preview.hidden = true;
        thumb.removeAttribute('src');
        if (Number.isInteger(result.photoLimit)) guestState.photoLimit = result.photoLimit;
        status.textContent = `Photo sent — ${guestState.photoCount} of ${photoLimit()}. Thank you!`;
        updateWishPhotoLimitUI();
      } else if (result.error === 'photo_limit') {
        status.textContent = `You’ve reached the maximum of ${photoLimit()} photos.`;
        if (Number.isInteger(result.photoCount)) guestState.photoCount = result.photoCount;
        if (Number.isInteger(result.photoLimit)) guestState.photoLimit = result.photoLimit;
        updateWishPhotoLimitUI();
      } else if (result.error === 'wish_locked') {
        status.textContent = 'Wish sharing has closed.';
        setWishLocked(true);
      } else {
        status.textContent = 'Upload failed. Please try again.';
        updateWishPhotoLimitUI();
      }
    } catch {
      status.textContent = 'Upload failed. Please try again.';
      updateWishPhotoLimitUI();
    }
  });
}

function bindWishNote() {
  const submit = document.getElementById('submitWishNote');
  const status = document.getElementById('wishNoteStatus');
  const textarea = document.getElementById('wishNoteText');

  submit?.addEventListener('click', async () => {
    if (guestState?.wishLocked) return;
    const text = textarea?.value?.trim();
    if (!text) {
      status.textContent = 'Write a short wish first.';
      return;
    }
    submit.disabled = true;
    status.textContent = 'Sending…';
    await drawWishCardWithBackground();
    try {
      const canvas = document.getElementById('wishCanvas');
      const { base64, mime } = await canvasToBase64Payload(canvas);
      const result = await apiPostJson({
        action: 'upload_note_image',
        inviteCode: getInviteCode(),
        imageBase64: base64,
        mimeType: mime,
      });
      if (result.ok) {
        status.textContent = 'Your wish card was sent — thank you!';
        guestState.noteImageUploaded = true;
      } else if (result.error === 'wish_locked') {
        status.textContent = 'Wish sharing has closed.';
        setWishLocked(true);
      } else {
        status.textContent = 'Could not send. Please try again.';
      }
    } catch {
      status.textContent = 'Could not send. Please try again.';
    }
    submit.disabled = guestState?.wishLocked;
  });
}

(async function init() {
  setupMusic();
  setupBlessing();
  await loadSiteConfig();
  loadInvite();
  bindRsvpForm();
  bindWishPhoto();
  bindWishNote();
})();