# Prerna & Shivam — Digital Invitation & RSVP (Design)

**Deploy:** [implement.md](implement.md)  
**Last updated:** 23 November 2026

**Requirements (what the product must do):** **§1 Goals**, **§2 Non-goals**, **§3 Locked decisions**.  
Everything after §3 is architecture, sheet/API detail, and how to edit the site — not new product rules unless we add rows to §3.

---

## 1. Goals

| Goal | Detail |
|------|--------|
| Personal invitation | One URL per guest: `?code=PS-xxxx` only. **Name** loads from the **sheet** after lookup — not from the URL. |
| RSVP | **Accept or decline only** on the site — no guest-count control. **GuestNumber** on the sheet is set by you; on accept the script saves that as **RSVPGuestCount**. |
| Events | Mehendi/Haldi, Shaadi, etc. — titles and dates in **`config.json`**; venues and map links in the Sheet **Config** tab, sent only for a valid code. |
| Atmosphere | Swipeable photo gallery (`gallery` in `config.json`); music on seal open from **`bride.musicUrl` / `groom.musicUrl`** in `config.json` (by invite `guestSide`), with `WEDDING_MUSIC_URL` in `index.html` as fallback. |
| Wishes | Photo + note card image → Drive. |
| Privacy | No guest login; couple admin = Sheet + Drive. |

---

## 2. Non-goals (v1)

Guest accounts, public gallery, chat, payments/UPI, `GiftRequired` on site, in-site admin.

---

## 3. Locked decisions

| Topic | Decision |
|-------|----------|
| Links | `PJ-` (bride) / `SM-` (groom) + 8 chars; legacy `PS-` still valid if kept in sheet. |
| GuestSide | Column E: `Bride` or `Groom` (was GiftRequired). |
| RSVP vs wish | Separate; wish optional without RSVP. |
| Party size | **Not on the guest UI.** You set **GuestNumber** per row in the sheet (1–6); accept RSVP uses that value for **RSVPGuestCount**. |
| RSVP deadline | **14 Jan 2027** (IST); cutoff date = **last open day** (lock starts next calendar day). |
| Wish uploads | Until **15 Feb 2027** (IST). |
| Uploads | Up to **`GUEST_PHOTO_LIMIT`** photos (Config tab, default 10) + **1 note card** per code; **PhotoUploaded** column = count sent; client shrinks photos over 5 MB; server rejects decode **> 8 MB**. |
| API POST | JSON body with `action`; client uses **`Content-Type: text/plain;charset=utf-8`** (not `application/json` preflight). |
| Cutoff cells (Sheet) | **Plain text** `YYYY-MM-DD` — formatted date cells break locks. |

Guest-facing RSVP **deadline text** is in **`index.html`** (display only). Sheet **Config** cutoffs **enforce** locks on the server (must match your messaging).

---

## 4. Admin columns (sheet only)

**Remark** (C) never sent to the website. **GuestNumber** (D) used on RSVP accept only on the server. **AllowPhoto** / **AllowWish** (N/O): empty = Yes; `No` hides that UI (Option A).

---

## 5. Architecture

```mermaid
flowchart LR
  Guest[Guest browser] --> Pages[GitHub Pages]
  Pages -->|config.json| Config[config.json]
  Pages --> GAS[Apps Script]
  GAS --> Sheet[(Google Sheet)]
  GAS --> Drive[(Drive)]
```

| Layer | Files |
|-------|--------|
| Static site | `index.html`, `style.css`, `script.js`, `config.json`, `asset/` |
| Secrets / API | `GAS_WEB_APP_URL` in `index.html` only |
| Backend | `google-apps-script.gs` bound to spreadsheet |

---

## 6. Guest journey

Envelope → open (music if configured) → **Ganesha blessing with mantra** (about 8 s, tap to skip) → **Dear {name}** → schedule from `config.json` → **accept / decline** RSVP → optional wish.

Edge cases: no code, bad code, empty API URL or failed lookup (error shown, envelope stays sealed); locked RSVP/wish from API flags.

---

## 7. API (Apps Script)

**Deploy:** Me · **Anyone** (not “Anyone with Google account”). Use deployment URL ending in **`/exec`**.

| Action | HTTP | Notes |
|--------|------|--------|
| `invite` | GET `?action=invite&code=` | |
| `rsvp` | POST | `inviteCode`, `attendance`, `guestCount`, `message?` |
| `upload_photo` | POST | base64 image |
| `upload_note_image` | POST | base64 card |

Invite JSON: `guestName`, `guestSide`, `contactPhone`, `photoUploadAllowed`, `wishCardAllowed`, `venues`, `rsvpStatus`, `rsvpNote`, `rsvpLocked`, `wishLocked`, `photoCount`, `photoLimit`, `photoUploaded`, `noteImageUploaded`. Never Remark, GuestNumber, or CustomLink.

Attendance POST values: **`Joyfully accepting`** / **`Regretfully declining`**. Guest list stores **Accepted** / **Declined**; **RSVPs** audit tab stores the long phrases.

---

## 8. Sheet tabs

**Guest list:** see [SHEET_SETUP.md](SHEET_SETUP.md) — columns A–O; run **Upgrade guest list layout** once.

**Config:** above plus `CONTACT_PHONE_BRIDE`, `CONTACT_PHONE_GROOM`.

Menu: **Setup**, **Upgrade guest list layout**, **Generate codes — Bride/Groom**, **Generate custom links**.

---

## 9. `config.json` (ceremony schedule and gallery)

`gallery` is a list of image paths, shown in order (photos live in `asset/gallery/`, e.g. `["asset/gallery/photo1.jpg", "asset/gallery/photo2.jpg"]`). All other keys are one object per celebration:

| Field | Meaning |
|-------|---------|
| `title` | e.g. Mehandi & Haldi, Shaadi |
| `date` | Free text shown to guests |

Venues and map links are **not** in this file (it is public). Set `EVENT_1_VENUE`, `EVENT_1_MAP_URL`, `EVENT_2_VENUE`, … on the Sheet **Config** tab; numbers match `event_1`, `event_2`.

```json
{
  "event_1": {
    "title": "Mehandi & Haldi",
    "date": "…"
  },
  "event_2": {
    "title": "Shaadi",
    "date": "14 February 2027"
  }
}
```

Add `event_3`, `event_4`, … the same way; they appear in numeric order.  
The heart shows the couple and parents (`bride` / `groom` in `config.json`). An event can also have `time` (shown on its card). `event_2.startsAt` (e.g. `2027-02-14T18:00:00+05:30`) drives the countdown; change it together with `date` and `time`. `contact.phone` shows Call / WhatsApp buttons once it holds a full number.

**English / Hindi:** English by default; the button at the top switches, and `?lang=hi` opens in Hindi. Page text for both languages is in `i18n.js`. Hindi names and event details are the `…Hi` keys in `config.json` (`nameHi`, `fatherHi`, `titleHi`, `dateHi`, `timeHi`, …). Guest names and venues come from the Sheet as typed. The link preview is English only. RSVP values sent to the Sheet stay in English.

---

## 10. Repo files

| File | Role |
|------|------|
| `config.json` | Ceremony schedule and gallery photos |
| `index.html` | Markup + `GAS_WEB_APP_URL`, assets |
| `script.js` | Loads `config.json`, API, envelope |
| `i18n.js` | English and Hindi page text |
| `google-apps-script.gs` | Paste into Google Code.gs |
| `asset/gallery/` | Gallery photos (each one also listed in `config.json`) |
| `asset/gallery/note_backgroud.jpg` | Also the faded wish card background |
| `asset/*.mp3` | Optional; paths in `config.json` `bride.musicUrl` / `groom.musicUrl` |

---

## 11. GitHub Codespaces & Pages

Edit in Codespaces; **push the branch GitHub Pages builds** (Settings → Pages). Guests use the **Pages URL**, not the Codespace. Test RSVP from a **logged-out / private** window on Pages — GET smoke test alone is not enough.

---

## 12. Risks

Empty `GAS_WEB_APP_URL`; wrong Pages branch; guessable test codes in prod sheet; public sheet/Drive sharing; cutoff cells as dates; invite code = write credential until cutoff.

---

## Summary

Sheet-backed invites, static Pages site, **`config.json`** for ceremonies and guest copy. Backend locks from Sheet **Config**. See [implement.md](implement.md).