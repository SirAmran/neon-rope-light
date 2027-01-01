# Neon Rope Light orders: Google Sheet + Apps Script webhook

Backend for the **Place order** button on the landing page. The form posts the
order to a Google Apps Script web app. The script checks the order, recalculates
the price on the server, adds a row to the orders sheet and emails a copy to
both notification addresses. The page then shows the confirmation popup with
the order reference.

Instagram stays available as an alternative through **Order on Instagram
instead**, which does not call this backend.

## Live backend

| Piece | Where |
| --- | --- |
| Orders sheet | https://docs.google.com/spreadsheets/d/10dFpwFXAGC-wVmVpSpgG9dnPhTmnfAz6UvDccBabvT4/edit |
| Script project | https://script.google.com/d/1kc2QfWxr3fgkEg1z6r7xO0G4vBe4PBCAkueC7VQxZPTlJg3Sgz8v6d_S/edit |
| Web app `/exec` URL | `https://script.google.com/macros/s/AKfycbwsfkMfXuQ-J1Vhc_aFmpIEbHCbX9pdrQZ5yfNYMqEnr29tf3h_KzNPQtMwt11zvVfAvQ/exec` |
| Deployment ID | `AKfycbwsfkMfXuQ-J1Vhc_aFmpIEbHCbX9pdrQZ5yfNYMqEnr29tf3h_KzNPQtMwt11zvVfAvQ` |
| Script project ID | `1kc2QfWxr3fgkEg1z6r7xO0G4vBe4PBCAkueC7VQxZPTlJg3Sgz8v6d_S` |

- **Owner account:** `yoyosdevices@gmail.com`
- **Sheet access:** private. Share the sheet only with the Google account that owns it.
- **Web app access:** execute as `yoyosdevices@gmail.com`, access `Anyone`. Visitors
  only reach the webhook; they cannot open the sheet or run admin actions without the key.
- **Timezone:** `Africa/Lagos`.

The `/exec` URL is public by design and is the value of `SETTINGS.orderWebhook`
in `app.js`. It is **not** meant to be changed after launch, because the page
already points at it. Updating the code keeps the same URL.

## Files

| File | Purpose |
| --- | --- |
| `Code.gs` | The whole backend: `doPost` order handler, `doGet` health check and admin actions, validation, server-side pricing, sheet setup, email notifications. |
| `appsscript.json` | Apps Script manifest: V8 runtime, `Africa/Lagos`, OAuth scopes for Sheets and sending mail, web app access `ANYONE_ANONYMOUS`. |

## Order flow

### `POST` (the landing page form)

The page sends a form-urlencoded body (no preflight request) to the `/exec` URL:

| Field | Notes |
| --- | --- |
| `action` | Always `order`. |
| `ref` | Order reference from the page, `NR-` plus 6 characters from `A-Z` and `2-9`. If the page value is invalid, the server generates a new one. |
| `name` | Customer full name, at least 2 characters. |
| `phone` | Nigerian mobile number. `+234` / `234` forms are normalised to local `0...` format. |
| `address` | Delivery address, at least 8 characters. |
| `city` | City or area, at least 2 characters. |
| `state` | One of the 36 states plus `FCT - Abuja`, exactly as listed in `CONFIG.states`. |
| `pack` | `1` (1 Kit) or `3` (3 Kits). |
| `payment` | Requested payment choice. Outside Kano the server always stores `Bank transfer`. |
| `notes` | Optional delivery notes. |
| `consent` | `yes` when the contact tick box is checked. |
| `page` | Source page URL (optional). |
| `website` | Hidden honeypot field. Filled in by bots only. |

The server never trusts prices from the page. It looks up the pack price and
delivery fee from `CONFIG`:

- 1 Kit: ₦20,000. 3 Kits: ₦55,000.
- Kano: free delivery, `Pay on delivery` or `Bank transfer`.
- Every other state: ₦5,000 delivery fee, `Bank transfer` only.

What `doPost` does, in order:

1. Reads the parameters (form-urlencoded, or JSON if sent that way).
2. If the honeypot `website` is filled, returns `{ success: true, skipped: true }`
   without saving or emailing anything. The page treats `skipped` as a failure
   and does not show the confirmation popup.
3. Rejects unknown actions and invalid fields with `{ success: false, error: "..." }`.
4. Takes a script lock, then checks whether the order reference already exists in
   the sheet. A retry with the same reference returns `duplicate: true` and the
   first result, with no new row and no second email.
5. Appends a row to the `Orders` tab with status `New`.
6. Emails the order to every address in `CONFIG.notifyEmails` and writes the
   result into the `Email status` column (`Sent to 2 of 2` when both succeed).
7. Returns JSON with the saved totals, payment and email status.

Success response:

```json
{
  "success": true,
  "ref": "NR-K7M2QX",
  "duplicate": false,
  "pack": "3 Kits",
  "quantity": 3,
  "state": "Lagos",
  "payment": "Bank transfer",
  "subtotal": 55000,
  "deliveryFee": 5000,
  "total": 60000,
  "totals": { "subtotal": 55000, "deliveryFee": 5000, "total": 60000 },
  "emailed": true,
  "emailStatus": "Sent to 2 of 2",
  "receivedAt": "2026-01-01T10:00:00.000Z"
}
```

### `GET` (health check and admin)

| URL | Who | What it does |
| --- | --- | --- |
| `/exec` or `/exec?action=ping` | Anyone | Returns `{ ok: true, service: "Yoyos Devices Neon Rope Light orders", accepting: true }`. |
| `/exec?action=setup&key=SETUP_KEY` | Admin | Creates the `Orders` tab with the header row, formatting, filters and status dropdown if it is missing. Safe to repeat. |
| `/exec?action=status&key=SETUP_KEY` | Admin | Returns the sheet name, the number of orders and how many notification emails are configured. |
| `/exec?action=delete&key=SETUP_KEY&ref=NR-XXXXXX` | Admin | Deletes every row with that order reference. Used to remove test orders. |

`SETUP_KEY` is the private value in `CONFIG.setupKey`. Wrong or missing keys
return `{ ok: false, error: "unauthorised" }`. The key is stored only in the
deployed script (and never in this repository: `Code.gs` here keeps the
placeholder below).

## Orders table

One tab named `Orders` in the **Neon Rope Light Orders** spreadsheet. Header row
is frozen, the first two columns stay visible when scrolling, prices are shown
as `₦#,##0`, timestamps as `dd mmm yyyy, hh:mm`, and `Status` has a dropdown.

| # | Column | Notes |
| --- | --- | --- |
| 1 | Timestamp | When the order was saved (West Africa Time). |
| 2 | Order ref | `NR-XXXXXX`. Used for dedupe, admin delete and matching the confirmation popup. |
| 3 | Status | `New`, `Confirmed`, `Dispatched`, `Delivered`, `Cancelled`. Starts at `New`. |
| 4 | Name | Customer name. |
| 5 | Phone | Normalised local number, for example `08031234567`. |
| 6 | Delivery address | Full address. |
| 7 | City / Area | City or area. |
| 8 | State | State name as selected. |
| 9 | Pack | `1 Kit` or `3 Kits`. |
| 10 | Quantity | 1 or 3. |
| 11 | Subtotal (₦) | Recalculated on the server. |
| 12 | Delivery fee (₦) | 0 for Kano, 5,000 for other states. |
| 13 | Total (₦) | Subtotal plus delivery fee. |
| 14 | Payment | `Pay on delivery` (Kano) or `Bank transfer`. |
| 15 | Notes | Customer notes, or empty. |
| 16 | Email status | `Sending` while the email runs, then `Sent to 2 of 2` or the failure text. |
| 17 | Source page | Page URL that placed the order. |

Text cells that start with `=`, `+`, `-`, `@` are prefixed with an apostrophe so
a customer cannot inject a formula into the sheet.

## Emails

Every new order sends one email to each address in `CONFIG.notifyEmails`:

- `yoyosdevices@gmail.com`
- `imranaharuna551@gmail.com`

Subject: `New order NR-XXXXXX: 3 Kits to Lagos (₦60,000)`.

Each email has a plain text version and an HTML version with the order
reference, pack, subtotal, delivery line, total, payment, customer details,
notes, a **Next step** note (send bank details for transfer, or confirm the
order and delivery time for pay on delivery), and a button that opens the orders
sheet. Only the owner account (`yoyosdevices@gmail.com`) can open that sheet.

The function returns `Sent to 2 of 2` in the row and in the webhook response
when both emails go out. Retries with the same reference do not resend emails.

## Setup from scratch (only needed for a new sheet or account)

The live backend is already deployed and tested. These steps are for records or
for moving to a different Google account.

1. Create a Google Sheet named **Neon Rope Light Orders**.
2. Open **Extensions > Apps Script**. This creates a script bound to the sheet.
   The live script is standalone and opens the sheet by ID, so either style
   works.
3. Delete the sample code and paste `Code.gs` from this folder.
4. In **Project Settings**, tick **Show "appsscript.json" manifest file in
   editor**, then open `appsscript.json` and paste the file from this folder.
5. Copy the sheet ID from the sheet URL
   (`docs.google.com/spreadsheets/d/THIS_PART/edit`) into
   `CONFIG.spreadsheetId`. Check `CONFIG.notifyEmails`, then set
   `CONFIG.setupKey` to a private random string of letters and numbers, 20 or
   more characters. Never commit the real key.
6. Run the `setup` function once from the editor and approve the permissions
   prompt. This creates the `Orders` tab and its header row.
7. **Deploy > New deployment > Web app**:
   - Execute as: **Me** (the owner account).
   - Who has access: **Anyone**.
8. Copy the `/exec` URL and paste it into `SETTINGS.orderWebhook` in `app.js`.
9. Open the `/exec` URL once in a browser while signed in as the owner and
   approve the prompt. It should return the `ping` JSON with `"ok": true`.
10. Send one real-looking test order through the page and confirm the row and
    both emails arrive. Remove the test row afterwards (see below).

### Why the live script is standalone

The Apps Script API (`scripts.run`) was tried for pushing code and running
`setup` remotely, but it returned `NOT_FOUND` even for trivial functions on this
account, so the project is managed in the Apps Script editor (or pushed with a
standalone project that uses `SpreadsheetApp.openById(CONFIG.spreadsheetId)`).
None of this affects the landing page or the live webhook.

## Updating the deployed code

1. Open the script project:
   https://script.google.com/d/1kc2QfWxr3fgkEg1z6r7xO0G4vBe4PBCAkueC7VQxZPTlJg3Sgz8v6d_S/edit
2. Paste the new `Code.gs` (and `appsscript.json` if it changed). Keep the real
   `CONFIG.setupKey` in the deployed copy. In this repository it stays
   `PASTE_A_PRIVATE_SETUP_KEY`.
3. **Deploy > Manage deployments > edit the existing deployment > Version: New
   version > Deploy.** The `/exec` URL and deployment ID stay the same, so
   `app.js` does not need to change.
4. Check `GET /exec?action=ping` returns `ok: true`, then place one test order
   and delete it.

Do not use **New deployment** for routine updates: it creates a new URL and the
page would keep posting to the old version.

## Removing test orders

Use the admin delete action (replace `SETUP_KEY` with the real value):

```text
https://script.google.com/macros/s/AKfycbwsfkMfXuQ-J1Vhc_aFmpIEbHCbX9pdrQZ5yfNYMqEnr29tf3h_KzNPQtMwt11zvVfAvQ/exec?action=delete&key=SETUP_KEY&ref=NR-XXXXXX
```

It returns `{ ok: true, ref: "NR-XXXXXX", deleted: 1 }`. Deleting a row does not
recall the emails already sent.

To check the current order count:

```text
https://script.google.com/macros/s/AKfycbwsfkMfXuQ-J1Vhc_aFmpIEbHCbX9pdrQZ5yfNYMqEnr29tf3h_KzNPQtMwt11zvVfAvQ/exec?action=status&key=SETUP_KEY
```

## Changing prices, fees or emails later

Update two places and keep them in sync:

- `google-apps-script/Code.gs`: `CONFIG.packs`, `CONFIG.homeState`, `CONFIG.homeFee`,
  `CONFIG.otherFee`, `CONFIG.notifyEmails`, `CONFIG.states`. Redeploy a new
  version after editing.
- `app.js`: `SETTINGS.packs`, `SETTINGS.delivery`, `SETTINGS.email`. Also update
  the visible prices and any copy in `index.html` (pack cards, summary, FAQ,
  hero, final call to action, mobile bar, JSON-LD) and `privacy.html` if the
  contact details change.

The server recalculates the price, so if the two copies ever disagree the sheet
keeps the server price. The page and the sheet are also compared in QA.

## Security notes

- The sheet is private and only the script and the owner account can open it.
- Orders cannot be read through the webhook. `doPost` only writes; `doGet` only
  returns the admin data when the private key is supplied.
- The honeypot field drops bot submissions silently.
- Duplicate and repeat submissions with the same reference are ignored, and a
  script lock prevents two simultaneous requests from adding two rows.
- A Google Sheet and Apps Script web app have daily quotas on free accounts.
  Order volumes for this product are far below them, but if a burst of email
  failures happens the `Email status` column shows it and the orders are still
  saved.
- Keep this repository public only if you are comfortable with the `/exec` URL
  and sheet ID being visible. Neither grants access to orders.

## Verified end to end

Tested against the live webhook with the real sheet and email delivery:

- `ping`, `status`, wrong admin key.
- 1 Kit to Kano with pay on delivery (free delivery).
- 3 Kits to Lagos (fee added, payment forced to bank transfer, total ₦60,000).
- 3 Kits to Kano with bank transfer.
- Invalid phone, invalid pack, missing consent rejected with clear messages.
- Honeypot submission returns `skipped` and is not saved or emailed.
- Sending the same reference twice stores one row and sends one set of emails.
- Emails delivered to both addresses (`Sent to 2 of 2`).
- Test rows removed from the sheet afterwards. The sheet currently holds 0 orders.
