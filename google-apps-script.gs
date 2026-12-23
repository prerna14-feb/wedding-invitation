/**
 * Prerna & Shivam — Wedding invite API (Sheet + Drive).
 *
 * PASTE INTO GOOGLE: Open wedding sheet → Extensions → Apps Script → replace ALL of
 * Code.gs with ONLY this file's contents. Do not add README, markdown ``` fences,
 * or "github" filenames — Apps Script runs JavaScript only.
 *
 * Deploy: Deploy → New deployment → Web app → Execute as: Me | Who has access: Anyone
 *
 * Sheet tabs: Guest list, RSVPs, Uploads, Config
 * Config WISHES_DRIVE_FOLDER: "Wedding-Wishes" (production)
 */
var GUEST_SHEET = 'Guest list';
var RSVP_AUDIT_SHEET = 'RSVPs';
var UPLOADS_SHEET = 'Uploads';
var CONFIG_SHEET = 'Config';

var COL = {
  INVITE_CODE: 1,
  GUEST_NAME: 2,
  GUEST_NUMBER: 3,
  GIFT_REQUIRED: 4,
  CUSTOM_LINK: 5,
  RSVP: 6,
  RSVP_AT: 7,
  RSVP_GUEST_COUNT: 8,
  RSVP_NOTE: 9,
  PHOTO_UPLOADED: 10,
  NOTE_IMAGE_UPLOADED: 11,
  DRIVE_FOLDER_ID: 12,
};

var RSVP_ACCEPT = 'Joyfully accepting';
var RSVP_DECLINE = 'Regretfully declining';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Wedding invites')
    .addItem('Setup sheet headers', 'setupSheets')
    .addItem('Generate invite codes (empty rows)', 'menuGenerateInviteCodes')
    .addItem('Generate custom links', 'menuGenerateCustomLinks')
    .addToUi();
}

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureGuestList_(ss);
  ensureSheetWithHeader_(ss, RSVP_AUDIT_SHEET, [
    'Submitted at', 'InviteCode', 'GuestName', 'Attendance', 'GuestCount', 'Message',
  ]);
  ensureSheetWithHeader_(ss, UPLOADS_SHEET, [
    'Submitted at', 'InviteCode', 'GuestName', 'Type', 'DriveFileId', 'FileName', 'SizeBytes',
  ]);
  var config = ensureSheetWithHeader_(ss, CONFIG_SHEET, ['Key', 'Value']);
  seedConfig_(config);
  SpreadsheetApp.getUi().alert('Sheets are ready. Add guests on the Guest list tab.');
}

function seedConfig_(sheet) {
  var defaults = {
    SITE_BASE_URL: 'https://YOUR-USERNAME.github.io/YOUR-REPO/',
    RSVP_EDIT_CUTOFF: '2027-01-14',
    WISH_UPLOAD_CUTOFF: '2027-02-15',
    TIMEZONE: 'Asia/Kolkata',
    WISHES_DRIVE_FOLDER: 'Wedding-Wishes',
    GUEST_PHOTO_LIMIT: '10',
    // Fill these in on the sheet, not here: this file is public.
    EVENT_1_VENUE: '',
    EVENT_1_MAP_URL: '',
    EVENT_2_VENUE: '',
    EVENT_2_MAP_URL: '',
  };
  var data = sheet.getDataRange().getValues();
  var keys = {};
  for (var i = 1; i < data.length; i++) {
    keys[String(data[i][0])] = true;
  }
  var row = sheet.getLastRow() + 1;
  for (var k in defaults) {
    if (!keys[k]) {
      sheet.getRange(row, 1, 1, 2).setValues([[k, defaults[k]]]);
      row++;
    }
  }
}

function ensureGuestList_(ss) {
  var sheet = ss.getSheetByName(GUEST_SHEET);
  if (!sheet) sheet = ss.insertSheet(GUEST_SHEET);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'InviteCode', 'GuestName', 'GuestNumber', 'GiftRequired', 'CustomLink', 'RSVP',
      'RSVPAt', 'RSVPGuestCount', 'RSVPNote', 'PhotoUploaded', 'NoteImageUploaded', 'DriveFolderId', // PhotoUploaded = photos sent (count)
    ]);
    sheet.setFrozenRows(1);
  }
}

function ensureSheetWithHeader_(ss, name, header) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(header);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getConfigValue_(key) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CONFIG_SHEET);
  if (!sheet) return '';
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === key) return String(data[i][1]).trim();
  }
  return '';
}

function getTimezone_() {
  return getConfigValue_('TIMEZONE') || 'Asia/Kolkata';
}

/** Config tab: GUEST_PHOTO_LIMIT (plain number, default 10, max 50). */
function getMaxGuestPhotos_() {
  var n = Number(getConfigValue_('GUEST_PHOTO_LIMIT') || '10');
  if (!Number.isFinite(n) || n < 1) return 10;
  if (n > 50) return 50;
  return Math.floor(n);
}

function todayInZone_() {
  var tz = getTimezone_();
  return Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
}

function isAfterCutoff_(cutoffYmd) {
  if (!cutoffYmd) return false;
  return todayInZone_() > String(cutoffYmd).trim();
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function textOut_(msg) {
  return ContentService.createTextOutput(msg).setMimeType(ContentService.MimeType.TEXT);
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || '';
  if (action === 'invite') {
    return handleInviteGet_(e.parameter.code);
  }
  return textOut_('Wedding API. Use ?action=invite&code=...');
}

function handleInviteGet_(code) {
  code = String(code || '').trim();
  if (!code) return jsonOut_({ ok: false, error: 'missing_code' });

  var rowInfo = findGuestByCode_(code);
  if (!rowInfo) return jsonOut_({ ok: false, error: 'invalid_code' });

  var row = rowInfo.row;
  var sheet = rowInfo.sheet;
  var rsvpStatus = String(sheet.getRange(row, COL.RSVP).getValue() || 'Pending').trim();
  if (!rsvpStatus) rsvpStatus = 'Pending';

  var rsvpGuestCount = sheet.getRange(row, COL.RSVP_GUEST_COUNT).getValue();
  var rsvpNote = String(sheet.getRange(row, COL.RSVP_NOTE).getValue() || '');

  return jsonOut_({
    ok: true,
    guestName: String(sheet.getRange(row, COL.GUEST_NAME).getValue()).trim(),
    guestNumber: Math.min(6, Math.max(1, Number(sheet.getRange(row, COL.GUEST_NUMBER).getValue()) || 1)),
    rsvpStatus: rsvpStatus,
    rsvpGuestCount: rsvpGuestCount === '' ? null : Number(rsvpGuestCount),
    rsvpNote: rsvpNote,
    rsvpLocked: isAfterCutoff_(getConfigValue_('RSVP_EDIT_CUTOFF') || '2027-01-14'),
    wishLocked: isAfterCutoff_(getConfigValue_('WISH_UPLOAD_CUTOFF') || '2027-02-15'),
    photoCount: readPhotoCount_(sheet, row),
    photoLimit: getMaxGuestPhotos_(),
    photoUploaded: readPhotoCount_(sheet, row) > 0,
    noteImageUploaded: String(sheet.getRange(row, COL.NOTE_IMAGE_UPLOADED).getValue()).toLowerCase() === 'yes',
    venues: getVenues_(),
  });
}

/** Config keys EVENT_<n>_VENUE / EVENT_<n>_MAP_URL -> { event_<n>: { venue, mapUrl } } */
function getVenues_() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG_SHEET);
  var venues = {};
  if (!sheet) return venues;
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var match = String(data[i][0]).trim().match(/^EVENT_(\d+)_(VENUE|MAP_URL)$/);
    var value = String(data[i][1]).trim();
    if (!match || !value) continue;
    var id = 'event_' + match[1];
    if (!venues[id]) venues[id] = {};
    venues[id][match[2] === 'VENUE' ? 'venue' : 'mapUrl'] = value;
  }
  return venues;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var payload = {};
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (err) {
        return jsonOut_({ ok: false, error: 'bad_json' });
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    var action = String(payload.action || '').trim();
    if (action === 'rsvp') return handleRsvpPost_(payload);
    if (action === 'upload_photo') return handleGuestPhotoPost_(payload);
    if (action === 'upload_note_image') return handleUploadPost_(payload, 'note_image', COL.NOTE_IMAGE_UPLOADED, '_note.jpg');
    return jsonOut_({ ok: false, error: 'unknown_action' });
  } finally {
    lock.releaseLock();
  }
}

function handleRsvpPost_(p) {
  if (isAfterCutoff_(getConfigValue_('RSVP_EDIT_CUTOFF') || '2027-01-14')) {
    return jsonOut_({ ok: false, error: 'rsvp_locked' });
  }

  var code = String(p.inviteCode || '').trim();
  var attendance = String(p.attendance || '').trim();
  var guestCount = Number(p.guestCount || 1);
  var message = String(p.message || '').trim().slice(0, 500);

  var rowInfo = findGuestByCode_(code);
  if (!rowInfo) return jsonOut_({ ok: false, error: 'invalid_code' });

  if ([RSVP_ACCEPT, RSVP_DECLINE].indexOf(attendance) === -1) {
    return jsonOut_({ ok: false, error: 'invalid_attendance' });
  }

  var maxGuests = Number(rowInfo.sheet.getRange(rowInfo.row, COL.GUEST_NUMBER).getValue()) || 1;
  if (attendance === RSVP_DECLINE) guestCount = 1;
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > maxGuests) {
    return jsonOut_({ ok: false, error: 'invalid_guest_count' });
  }

  var rsvpValue = attendance === RSVP_ACCEPT ? 'Accepted' : 'Declined';
  var name = String(rowInfo.sheet.getRange(rowInfo.row, COL.GUEST_NAME).getValue()).trim();
  var now = new Date().toISOString();

  rowInfo.sheet.getRange(rowInfo.row, COL.RSVP).setValue(rsvpValue);
  rowInfo.sheet.getRange(rowInfo.row, COL.RSVP_AT).setValue(now);
  rowInfo.sheet.getRange(rowInfo.row, COL.RSVP_GUEST_COUNT).setValue(guestCount);
  rowInfo.sheet.getRange(rowInfo.row, COL.RSVP_NOTE).setValue(message);

  appendRsvpAudit_(code, name, attendance, guestCount, message, now);

  return jsonOut_({ ok: true });
}

function appendRsvpAudit_(code, name, attendance, guestCount, message, when) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(RSVP_AUDIT_SHEET);
  if (!sheet) {
    sheet = ensureSheetWithHeader_(ss, RSVP_AUDIT_SHEET, [
      'Submitted at', 'InviteCode', 'GuestName', 'Attendance', 'GuestCount', 'Message',
    ]);
  }
  sheet.appendRow([when, code, name, attendance, guestCount, message]);
}

/** Column PhotoUploaded: photo count (legacy "Yes" counts as 1). */
function readPhotoCount_(sheet, row) {
  var raw = sheet.getRange(row, COL.PHOTO_UPLOADED).getValue();
  if (raw === '' || raw === null) return 0;
  if (String(raw).trim().toLowerCase() === 'yes') return 1;
  var n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

function guestPhotoFileName_(index, stamp) {
  var n = index < 10 ? '0' + index : String(index);
  return stamp + '_guest_photo_' + n + '.jpg';
}

function handleGuestPhotoPost_(p) {
  if (isAfterCutoff_(getConfigValue_('WISH_UPLOAD_CUTOFF') || '2027-02-15')) {
    return jsonOut_({ ok: false, error: 'wish_locked' });
  }

  var code = String(p.inviteCode || '').trim();
  var b64 = String(p.imageBase64 || '').trim();
  var mime = String(p.mimeType || 'image/jpeg').trim();
  if (!code || !b64) return jsonOut_({ ok: false, error: 'missing_data' });

  var rowInfo = findGuestByCode_(code);
  if (!rowInfo) return jsonOut_({ ok: false, error: 'invalid_code' });

  var limit = getMaxGuestPhotos_();
  var count = readPhotoCount_(rowInfo.sheet, rowInfo.row);
  if (count >= limit) {
    return jsonOut_({ ok: false, error: 'photo_limit', photoCount: count, photoLimit: limit });
  }

  var bytes;
  try {
    bytes = Utilities.base64Decode(b64);
  } catch (e) {
    return jsonOut_({ ok: false, error: 'bad_image' });
  }
  if (bytes.length > 8 * 1024 * 1024) return jsonOut_({ ok: false, error: 'file_too_large' });

  var guestName = String(rowInfo.sheet.getRange(rowInfo.row, COL.GUEST_NAME).getValue()).trim();
  var folder = getOrCreateGuestFolder_(rowInfo.sheet, rowInfo.row, code, guestName);
  var stamp = Utilities.formatDate(new Date(), getTimezone_(), 'yyyy-MM-dd_HHmmss');
  var next = count + 1;
  var fileName = guestPhotoFileName_(next, stamp);
  var blob = Utilities.newBlob(bytes, mime, fileName);
  var file = folder.createFile(blob);

  rowInfo.sheet.getRange(rowInfo.row, COL.PHOTO_UPLOADED).setValue(next);
  appendUploadAudit_(code, guestName, 'guest_photo', file.getId(), fileName, bytes.length);

  return jsonOut_({ ok: true, photoCount: next, photoLimit: limit });
}

function handleUploadPost_(p, type, flagCol, nameSuffix) {
  if (isAfterCutoff_(getConfigValue_('WISH_UPLOAD_CUTOFF') || '2027-02-15')) {
    return jsonOut_({ ok: false, error: 'wish_locked' });
  }

  var code = String(p.inviteCode || '').trim();
  var b64 = String(p.imageBase64 || '').trim();
  var mime = String(p.mimeType || 'image/jpeg').trim();

  if (!code || !b64) return jsonOut_({ ok: false, error: 'missing_data' });

  var rowInfo = findGuestByCode_(code);
  if (!rowInfo) return jsonOut_({ ok: false, error: 'invalid_code' });

  var bytes;
  try {
    bytes = Utilities.base64Decode(b64);
  } catch (e) {
    return jsonOut_({ ok: false, error: 'bad_image' });
  }
  if (bytes.length > 8 * 1024 * 1024) return jsonOut_({ ok: false, error: 'file_too_large' });

  var guestName = String(rowInfo.sheet.getRange(rowInfo.row, COL.GUEST_NAME).getValue()).trim();
  var folder = getOrCreateGuestFolder_(rowInfo.sheet, rowInfo.row, code, guestName);
  var stamp = Utilities.formatDate(new Date(), getTimezone_(), "yyyy-MM-dd");
  var fileName = stamp + nameSuffix;

  var file = replaceFileInFolder_(folder, nameSuffix, bytes, mime, fileName);

  rowInfo.sheet.getRange(rowInfo.row, flagCol).setValue('Yes');

  appendUploadAudit_(code, guestName, type, file.getId(), fileName, bytes.length);

  return jsonOut_({ ok: true });
}

function replaceFileInFolder_(folder, suffix, bytes, mime, newName) {
  var iter = folder.getFiles();
  while (iter.hasNext()) {
    var f = iter.next();
    if (String(f.getName()).indexOf(suffix) !== -1) {
      f.setTrashed(true);
    }
  }
  var blob = Utilities.newBlob(bytes, mime, newName);
  return folder.createFile(blob);
}

function appendUploadAudit_(code, name, type, fileId, fileName, size) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(UPLOADS_SHEET);
  if (!sheet) {
    sheet = ensureSheetWithHeader_(ss, UPLOADS_SHEET, [
      'Submitted at', 'InviteCode', 'GuestName', 'Type', 'DriveFileId', 'FileName', 'SizeBytes',
    ]);
  }
  sheet.appendRow([new Date().toISOString(), code, name, type, fileId, fileName, size]);
}

function findGuestByCode_(code) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(GUEST_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return null;
  var lastRow = sheet.getLastRow();
  var codes = sheet.getRange(2, COL.INVITE_CODE, lastRow, 1).getValues();
  for (var i = 0; i < codes.length; i++) {
    if (String(codes[i][0]).trim() === code) {
      return { sheet: sheet, row: i + 2 };
    }
  }
  return null;
}

function getWishesRootFolder_() {
  var folderName = getConfigValue_('WISHES_DRIVE_FOLDER') || 'Wedding-Wishes';
  var propKey = 'WISHES_ROOT_FOLDER_ID_' + folderName.replace(/[^A-Za-z0-9_-]/g, '_');
  var prop = PropertiesService.getScriptProperties().getProperty(propKey);
  if (prop) {
    try {
      return DriveApp.getFolderById(prop);
    } catch (e) {}
  }
  var iter = DriveApp.getFoldersByName(folderName);
  if (iter.hasNext()) {
    var folder = iter.next();
    PropertiesService.getScriptProperties().setProperty(propKey, folder.getId());
    return folder;
  }
  var created = DriveApp.createFolder(folderName);
  PropertiesService.getScriptProperties().setProperty(propKey, created.getId());
  return created;
}

function safeFolderName_(code, guestName) {
  var slug = guestName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 40);
  return code + (slug ? '_' + slug : '');
}

function getOrCreateGuestFolder_(sheet, row, code, guestName) {
  var existingId = String(sheet.getRange(row, COL.DRIVE_FOLDER_ID).getValue() || '').trim();
  if (existingId) {
    try {
      return DriveApp.getFolderById(existingId);
    } catch (e) {}
  }
  var root = getWishesRootFolder_();
  var folderName = safeFolderName_(code, guestName);
  var iter = root.getFoldersByName(folderName);
  var folder = iter.hasNext() ? iter.next() : root.createFolder(folderName);
  sheet.getRange(row, COL.DRIVE_FOLDER_ID).setValue(folder.getId());
  return folder;
}

function randomCodeSegment_() {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var out = '';
  for (var i = 0; i < 8; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return 'PS-' + out;
}

function menuGenerateInviteCodes() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GUEST_SHEET);
  if (!sheet) {
    SpreadsheetApp.getUi().alert('Run Setup sheet headers first.');
    return;
  }
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    SpreadsheetApp.getUi().alert('Add guest names on Guest list first (column B).');
    return;
  }
  var codes = sheet.getRange(2, COL.INVITE_CODE, lastRow, 1).getValues();
  var used = {};
  for (var r = 2; r <= lastRow; r++) {
    var existing = String(sheet.getRange(r, COL.INVITE_CODE).getValue()).trim();
    if (existing) {
      used[existing] = true;
      continue;
    }
    var c;
    do {
      c = randomCodeSegment_();
    } while (used[c]);
    used[c] = true;
    sheet.getRange(r, COL.INVITE_CODE).setValue(c);
  }
  SpreadsheetApp.getUi().alert('Invite codes filled for empty rows.');
}

function menuGenerateCustomLinks() {
  var base = getConfigValue_('SITE_BASE_URL');
  if (!base || base.indexOf('YOUR-USERNAME') !== -1) {
    SpreadsheetApp.getUi().alert('Set SITE_BASE_URL on the Config tab first.');
    return;
  }
  if (base.slice(-1) !== '/') base += '/';
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GUEST_SHEET);
  var lastRow = sheet.getLastRow();
  for (var r = 2; r <= lastRow; r++) {
    var code = String(sheet.getRange(r, COL.INVITE_CODE).getValue()).trim();
    if (!code) continue;
    var link = base + '?code=' + encodeURIComponent(code);
    sheet.getRange(r, COL.CUSTOM_LINK).setValue(link);
  }
  SpreadsheetApp.getUi().alert('Custom links updated in column E.');
}