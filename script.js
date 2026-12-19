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

const ATTEND_ACCEPT = 'Joyfully accepting';
const ATTEND_DECLINE = 'Regretfully declining';

let siteCopy = {
  rsvpEditUntil: '1 February 2027',
};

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
  const shaadi = config.event_2;
  if (shaadi?.venue) {
    const venueEl = document.getElementById('saveDateVenue');
    if (venueEl) venueEl.textContent = shaadi.venue;
  }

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
        const dateEl = document.createElement('p');
        dateEl.className = 'event-date';
        dateEl.textContent = ev.date;
        card.appendChild(dateEl);
      }

      if (ev.venue) {
        const venueEl = document.createElement('p');
        venueEl.className = 'event-venue';
        venueEl.textContent = ev.venue;
        card.appendChild(venueEl);
      }

      const mapUrl = (ev.mapUrl || '').trim();
      if (mapUrl) {
        const link = document.createElement('a');
        link.className = 'event-map-link';
        link.href = mapUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Open in Google Maps';
        card.appendChild(link);
      }

      list.appendChild(card);
    });
  }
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

function showInviteError(message) {
  if (!inviteError) return;
  inviteError.hidden = false;
  inviteError.textContent = message;
}

function prefillRsvp(data) {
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

function setWishLocked(locked) {
  const note = document.getElementById('wishLockedNote');
  const ids = [
    'wishCameraInput',
    'wishGalleryInput',
    'submitWishPhoto',
    'submitWishNote',
    'wishNoteText',
    'clearWishPhoto',
  ];
  if (locked) {
    note?.removeAttribute('hidden');
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = true;
    });
    document.querySelectorAll('.wish-btn').forEach((l) => l.classList.add('disabled'));
  } else {
    note?.setAttribute('hidden', '');
  }
}

async function loadInvite() {
  const code = getInviteCode();
  document.getElementById('inviteCode')?.setAttribute('value', code);
  const codeInput = document.getElementById('inviteCode');
  if (codeInput) codeInput.value = code;

  if (!code) {
    showInviteError('This invitation needs your personal link. Please use the URL shared with you, or contact Prerna & Shivam.');
    scene?.setAttribute('aria-disabled', 'true');
    return;
  }

  if (!apiBase()) {
    showInviteError('Your invite code is noted. The couple will connect the response form soon — please check back.');
    if (guestSalutation) {
      guestSalutation.hidden = false;
      guestSalutation.textContent = 'Welcome, friend.';
    }
    rsvpSection?.removeAttribute('hidden');
    wishSection?.removeAttribute('hidden');
    return;
  }

  try {
    const data = await apiGetInvite(code);
    if (!data.ok) {
      showInviteError('This link doesn’t look right. Please ask Prerna & Shivam for your personal invitation.');
      return;
    }
    guestState = { ...data, inviteCode: code };
    if (guestSalutation) {
      guestSalutation.hidden = false;
      guestSalutation.textContent = `Dear ${data.guestName},`;
    }
    prefillRsvp(data);
    setRsvpLocked(data.rsvpLocked);
    setWishLocked(data.wishLocked);
    rsvpSection?.removeAttribute('hidden');
    wishSection?.removeAttribute('hidden');
    initWishCanvas();
  } catch {
    showInviteError('We couldn’t load your invitation. Please try again on better network or contact the couple.');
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
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;
  weddingAudio.volume = 0.45;
  weddingAudio.play().catch(() => {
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

function openInvitation() {
  if (opened) return;
  opened = true;
  scene.classList.add('open');
  hint.textContent = 'A little something, just for you…';
  tryPlayMusic();
  window.setTimeout(() => {
    document.body.classList.add('revealed');
    invitation.classList.add('show');
    makePetals();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, 1050);
}

function resetInvitation() {
  opened = false;
  pauseMusic();
  document.body.classList.remove('revealed');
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
  const maxEdge = 1600;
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

async function loadWishBackground() {
  if (wishBgImage) return wishBgImage;
  const url = window.WISH_CARD_BG || 'assets/back_ground_image.jpeg';
  wishBgImage = await new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
  return wishBgImage;
}

async function drawWishCardPreview() {
  const canvas = document.getElementById('wishCanvas');
  const text = document.getElementById('wishNoteText')?.value?.trim() || '';
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  try {
    const bg = await loadWishBackground();
    ctx.drawImage(bg, 0, 0, w, h);
  } catch {
    ctx.fillStyle = '#f9e9e8';
    ctx.fillRect(0, 0, w, h);
  }

  ctx.fillStyle = 'rgba(49, 11, 20, 0.42)';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#fff8f4';
  ctx.textAlign = 'center';
  ctx.font = '600 22px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('With love', w / 2, 72);

  wrapCanvasText(ctx, text || 'Your wish…', w / 2, 140, w - 80, 32, '400 26px "Cormorant Garamond", Georgia, serif');

  ctx.font = 'italic 28px "Great Vibes", cursive';
  ctx.fillStyle = '#f2d8cf';
  ctx.fillText('Prerna & Shivam', w / 2, h - 56);
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, font) {
  ctx.font = font;
  const words = text.split(/\s+/);
  let line = '';
  let drawY = y;
  for (let n = 0; n < words.length; n++) {
    const test = line + words[n] + ' ';
    if (ctx.measureText(test).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, drawY);
      line = words[n] + ' ';
      drawY += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, drawY);
}

function initWishCanvas() {
  const textarea = document.getElementById('wishNoteText');
  if (!textarea) return;
  const rerender = () => drawWishCardPreview();
  textarea.addEventListener('input', rerender);
  rerender();
}

async function fileToBase64Payload(file) {
  const resized = await resizeImageFile(file, window.MAX_UPLOAD_MB || 10);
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
    const result = await apiPostJson({
      action: 'rsvp',
      inviteCode: code,
      attendance,
      guestCount: rsvpGuestCountForSubmit(attendance),
      message: data.get('message') || '',
    });

    submitRsvp.disabled = true;
    submitRsvp.textContent = 'Sending…';

    if (result.ok) {
      rsvpStatus.textContent = 'Thank you! Your RSVP has been saved.';
      guestState.rsvpStatus = data.get('attendance') === ATTEND_ACCEPT ? 'Accepted' : 'Declined';
    } else if (result.error === 'rsvp_locked') {
      rsvpStatus.textContent = `RSVP changes are closed after ${siteCopy.rsvpEditUntil}.`;
      setRsvpLocked(true);
    } else {
      rsvpStatus.textContent = 'We could not save your RSVP. Please try again.';
    }

    submitRsvp.disabled = guestState?.rsvpLocked;
    submitRsvp.textContent = 'Send my RSVP';
  });
}

function bindWishPhoto() {
  const maxMb = window.MAX_UPLOAD_MB || 10;
  const preview = document.getElementById('wishPhotoPreview');
  const thumb = document.getElementById('wishPhotoThumb');
  const status = document.getElementById('wishPhotoStatus');
  const submit = document.getElementById('submitWishPhoto');

  async function onPick(file) {
    if (!file) return;
    if (file.size > maxMb * 1024 * 1024) {
      status.textContent = `Please choose a photo under ${maxMb} MB.`;
      return;
    }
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
        status.textContent = 'Photo sent — thank you!';
        guestState.photoUploaded = true;
      } else if (result.error === 'wish_locked') {
        status.textContent = 'Wish sharing has closed.';
        setWishLocked(true);
      } else {
        status.textContent = 'Upload failed. Please try again.';
      }
    } catch {
      status.textContent = 'Upload failed. Please try again.';
    }
    submit.disabled = guestState?.wishLocked;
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
    await drawWishCardPreview();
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
  await loadSiteConfig();
  setupMusic();
  loadInvite();
  bindRsvpForm();
  bindWishPhoto();
  bindWishNote();
})();