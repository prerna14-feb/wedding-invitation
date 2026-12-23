# Implementation steps

Product: [design.md](design.md). Use **GitHub Codespaces** to commit and push.

---

## 1. Google Sheet (wedding Gmail)

1. Create spreadsheet (e.g. `wedding_guests`) in the **wedding Gmail** — not a standalone script at script.google.com.
2. **Extensions → Apps Script** → replace **Code.gs** with **`google-apps-script.gs`** only → **Save** → reload the spreadsheet.
3. **Wedding invites → Setup sheet headers** → approve permissions. Use the **Guest list** tab (ignore empty `Sheet1` if present).
4. **Guest list** — do **not** reorder columns A–L:
   - Column B: guest name  
   - Column C: `GuestNumber` (party size for that invite, **1–6** — guests do not see or change this on the site)  
   - Column D: `GiftRequired` exactly **`Yes`** or **`No`**  
   - Leave A (code) and E (link) empty until generated  
   - **No test codes** like `PS-LOCAL01` in production  
5. **Wedding invites → Generate invite codes (empty rows)** then fill guests if needed.
6. **Config** tab — set values, then **Format → Number → Plain text** on cutoff cells and **retype** dates:

   | Key | Example |
   |-----|---------|
   | `SITE_BASE_URL` | `https://shivam0376.github.io/custom-invite/` |
   | `RSVP_EDIT_CUTOFF` | `2027-01-14` (last day guests can RSVP) |
   | `WISH_UPLOAD_CUTOFF` | `2027-02-15` |
   | `GUEST_PHOTO_LIMIT` | `10` (max photos per guest; plain number, 1–50) |
   | `TIMEZONE` | `Asia/Kolkata` |
   | `WISHES_DRIVE_FOLDER` | `Wedding-Wishes` |
   | `EVENT_2_VENUE` | Shaadi venue name (`EVENT_1_VENUE` for Mehandi & Haldi) |
   | `EVENT_2_MAP_URL` | Google Maps link (`EVENT_1_MAP_URL` likewise) |

7. **Deploy → New deployment → Web app**  
   - Execute as **Me**  
   - Who has access: **Anyone** (not “Anyone with Google account”)  
   - Copy URL ending in **`/exec`** (not `/dev` test deployments)

   Smoke: open in incognito  
   `https://script.google.com/macros/s/…/exec?action=invite&code=YOUR_CODE`

8. Script updates: **Deploy → Manage deployments → pencil → Version → New version → Deploy** (same URL). A brand-new deployment creates a new URL — update `index.html` if you create one.

---

## 2. Front-end (this repo)

1. Edit **`config.json`** — `event_1`, `event_2`, … (title and date only). Venues and map links go on the Sheet **Config** tab.
2. In **`index.html`**, set:

   ```html
   window.GAS_WEB_APP_URL = "https://script.google.com/macros/s/…/exec";
   ```

3. Optional music: add **`asset/celebration_music.mp3`** (or `.ogg`) and set `window.WEDDING_MUSIC_URL = "asset/celebration_music.mp3"` in `index.html`.
4. Commit and push the **same branch** you use for Pages (see step 3).

---

## 3. GitHub Pages

1. **Settings → Pages** → deploy from **your branch that contains this site** → folder **`/ (root)`**.
2. Wait for the deployment to finish.
3. **Private / logged-out** test on phone:
   - `https://shivam0376.github.io/custom-invite/?code=REAL_CODE`
   - Submit RSVP and a test wish  
   - Check **Guest list** (`Accepted`/`Declined`) and Drive **Wedding-Wishes**
4. Remove test RSVP rows / test Drive files before go-live.

---

## 4. Guest links

Set `SITE_BASE_URL` on the sheet, then **Wedding invites → Generate custom links**. Share **CustomLink** column.

---

## Go-live checklist

- [ ] Dates in **`config.json`**; venues and map links on the Sheet **Config** tab  
- [ ] `GAS_WEB_APP_URL` set in `index.html`  
- [ ] Web App **Anyone**; incognito GET + **POST** RSVP from Pages URL  
- [ ] Config cutoffs **plain text** `YYYY-MM-DD`  
- [ ] Real opaque invite codes; no `PS-LOCAL*`  
- [ ] Pages branch matches pushed code  
- [ ] Sheet and **Wedding-Wishes** folder private to wedding Gmail