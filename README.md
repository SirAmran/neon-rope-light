# Neon Rope Light by Yoyos Devices

A fast, mobile-first landing page for the smart RGBIC Neon Rope Light. It uses real footage of the kit, an interactive colour studio, clear pricing and a checkout form that saves each order to a Google Sheet, emails it to the store and shows a confirmation popup. Instagram stays available as an alternative order route.

- **Live site:** https://neon.yoyosdevices.com.ng/ (GitHub Pages custom domain, set in `CNAME`)
- **Default Pages URL:** https://siramran.github.io/neon-rope-light/ (redirects to the custom domain once DNS is live)
- **Repo:** https://github.com/SirAmran/neon-rope-light
- **Seller:** Yoyos Devices, Computer Village, Ikeja, Lagos
- **Price:** 1 kit for ₦20,000, 3 kits for ₦55,000
- **Delivery:** free within Kano with pay on delivery. A flat ₦5,000 delivery fee applies to other states, paid by bank transfer.
- **Main order channel:** the **Place order** button, which saves to the orders sheet, emails both store addresses and opens the confirmation popup
- **Alternative:** **Order on Instagram instead** (@yoyosdevices), with email (yoyosdevices@gmail.com) as backup
- **Orders sheet:** https://docs.google.com/spreadsheets/d/10dFpwFXAGC-wVmVpSpgG9dnPhTmnfAz6UvDccBabvT4/edit
- **Backend:** Google Apps Script web app, see `google-apps-script/README.md`

## What is on the page

1. **Hero** with an actual frame from the product video, the offer, and two calls to action.
2. **Colour Studio**: an interactive SVG wall preview with five palettes and a Music mode toggle. It is clearly labelled as a preview, not footage.
3. **Feature cards**: music reactive modes, app and remote control, flexible shaping and one-tap scenes.
4. **Real footage**: two click-to-play clips from the real kit. Videos only load when tapped, so the first load stays light.
5. **What's inside**: the five items visible in the unboxing: rope light, Bluetooth controller, remote, power adapter and manual.
6. **Packs and order form**: two bundle cards (1 kit and 3 kits), a live order summary with subtotal, delivery fee and total, and a validated form with a regular **Place order** submit button plus a secondary **Order on Instagram instead** button.
7. **Confirmation popup**: opens after the order is saved, showing the buyer's name and phone, order reference, pack, delivery, payment, total and the next step. Closes with Done, the X, the backdrop or Escape, resets the form and returns focus to **Place order**.
8. **Trust band, FAQ, final call to action, footer**, a floating Instagram button on desktop and a sticky order bar on mobile.
9. **Privacy note** at `privacy.html` explaining the orders sheet, Apps Script, notification emails, Instagram alternative and Meta Pixel.

## Tech

Plain HTML, CSS and JavaScript on the page, plus one Google Apps Script web app for orders. No frameworks, no build step, no external fonts.

- `index.html`: markup, SEO meta, Open Graph, JSON-LD (Organization, WebSite, Product, FAQPage), Meta Pixel base code and the confirmation popup.
- `styles.css`: all styling, self-hosted fonts, responsive rules and reduced-motion support.
- `app.js`: colour studio, click-to-play videos, FAQ accordion, pack and delivery sync, form validation, webhook submit, confirmation popup, order builder for the Instagram alternative, copy order, email fallback, mobile order bar and pixel event tracking.
- `privacy.html`: privacy note.
- `google-apps-script/Code.gs`: Apps Script backend (webhook, validation, server-side pricing, sheet table, email notifications, admin actions).
- `google-apps-script/appsscript.json`: Apps Script manifest.
- `google-apps-script/README.md`: backend setup, update steps, table columns, admin URLs and test notes.
- `assets/`: fonts (`woff2`), images (`webp`, `png`, `jpg`, `svg`) and two short `mp4` clips.
- `robots.txt`, `sitemap.xml`, `site.webmanifest`, `netlify.toml`, `CNAME`, `.nojekyll`.

Fonts are subset and self-hosted: Sora for headings, Manrope for body text, plus a small extra subset for the Naira sign (₦). Total first load is roughly 350 KB including fonts, CSS, JS and images. Videos add about 1.4 MB only after a visitor taps play.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```powershell
npx serve .
# or
npx http-server . -p 8080
```

On Windows, `python` may not be available, so a Node static server is the simplest option. Because all links are relative, the site works from a subfolder (as on GitHub Pages project sites) or from a custom domain.

`SETTINGS.orderWebhook` in `app.js` points at the live Apps Script deployment, so a local copy of the page can place real orders too. Remove or blank that URL if you want a local build that cannot send orders.

## Deploy

### GitHub Pages with the custom domain (current setup)

The repository is public and Pages is served from the `main` branch root at **https://neon.yoyosdevices.com.ng/**. Any push to `main` updates the live site within a minute or two. The `.nojekyll` file keeps folders such as `assets/` untouched.

The `CNAME` file in the repo root contains `neon.yoyosdevices.com.ng`, which tells GitHub Pages to serve the site on that subdomain. All hard-coded URLs (canonical, Open Graph, Twitter image, JSON-LD, `privacy.html` canonical, `robots.txt`, `sitemap.xml`) already use `https://neon.yoyosdevices.com.ng/`. A printable step-by-step version of the DNS setup is in [`DOMAIN-SETUP.md`](DOMAIN-SETUP.md).

**DNS to set at the registrar for `yoyosdevices.com.ng`:**

| Type | Name | Value |
| --- | --- | --- |
| CNAME | `neon` | `siramran.github.io` |

Use DNS only, not a proxy or URL redirect (no Cloudflare orange cloud, no forwarding). Leave every other record for `yoyosdevices.com.ng` alone so the main store keeps working. After DNS has propagated:

1. In the GitHub repo, open **Settings > Pages** and confirm the custom domain shows `neon.yoyosdevices.com.ng` and the DNS check passes.
2. Tick **Enforce HTTPS** once it is available. Certificates can take up to an hour to issue.
3. Open https://neon.yoyosdevices.com.ng/ and place one test order, then remove that test row from the sheet.

If DNS check fails, run `nslookup neon.yoyosdevices.com.ng` or check the DNS panel for a duplicate A/AAAA record on the `neon` host, or a wildcard record that conflicts.

### Netlify or another host

`netlify.toml` is included with long cache headers for assets, no cache for HTML and basic security headers. Drag the folder into Netlify or connect the repo; no build command is needed. To use Netlify with the same subdomain instead of GitHub Pages, add `neon.yoyosdevices.com.ng` in Netlify's domain settings and point the `neon` CNAME at the Netlify site address. Do not run both hosts on the same hostname. Netlify's form notifications are not used: the page posts straight to the Apps Script webhook, which keeps working on any domain.

### Moving to a different domain later

1. Replace the domain in the `CNAME` file.
2. Replace `https://neon.yoyosdevices.com.ng/` with the new URL in `index.html` (canonical, `og:url`, `og:image`, Twitter image, JSON-LD), `privacy.html` (canonical), `robots.txt` (Sitemap line) and `sitemap.xml`.
3. Point DNS at the host and update the custom domain in the host dashboard.

## Backend: orders sheet and webhook

The full backend guide is in [`google-apps-script/README.md`](google-apps-script/README.md). Short version:

- **Sheet:** "Neon Rope Light Orders", tab `Orders`, 17 columns (timestamp, order ref, status, customer details, pack, quantity, subtotal, delivery fee, total, payment, notes, email status, source page).
- **Script:** `google-apps-script/Code.gs`, deployed as a web app that executes as `yoyosdevices@gmail.com` with access `Anyone`. The `/exec` URL is the value of `SETTINGS.orderWebhook` in `app.js`.
- **Emails:** every new order is emailed to `yoyosdevices@gmail.com` and `imranaharuna551@gmail.com`, with a plain text and an HTML copy.
- **Owner account:** `yoyosdevices@gmail.com`. The sheet is private.
- **Server rules:** the script recalculates prices (`1` = ₦20,000, `3` = ₦55,000; Kano delivery free, other states ₦5,000), forces bank transfer outside Kano, validates the phone number and state, ignores bot submissions through the hidden `website` field, and de-duplicates retries by order reference.
- **Admin actions:** `GET /exec?action=ping` is public; `setup`, `status` and `delete&ref=...` need `&key=CONFIG.setupKey`.
- **Secret:** the real `setupKey` exists only in the deployed script. The copy in this repository keeps the placeholder `PASTE_A_PRIVATE_SETUP_KEY`.

Routine backend updates go through **Deploy > Manage deployments > edit the existing deployment > New version > Deploy**, so the `/exec` URL stays the same.

## Edit before or after launch

Open `app.js` and look at `SETTINGS` at the top:

```js
var SETTINGS = {
  instagram: 'yoyosdevices',
  email: 'yoyosdevices@gmail.com',
  currency: '₦',
  packs: {
    1: { qty: 1, name: '1 Kit', desc: 'One room glow-up', price: 20000 },
    3: { qty: 3, name: '3 Kits', desc: 'Whole-house glow', price: 55000 }
  },
  // Delivery is free in Kano (pay on delivery). Other states pay this flat fee.
  delivery: {
    homeState: 'Kano',
    homeFee: 0,
    otherFee: 5000
  },
  orderWebhook: 'https://script.google.com/macros/s/.../exec',
  orderTimeoutMs: 15000,
  ...
};
```

`SETTINGS` drives the order summary, the totals, the button label, the order message and payload, the webhook timeout and the Instagram and email links. The prices, fees and copy written in the HTML still have to be kept in sync by hand when you change them:

- **Pack cards, summary, FAQ answers, header, hero and final prices, footer line and mobile bar** in `index.html`.
- **JSON-LD** in the `<head>` of `index.html`: `lowPrice`, `highPrice`, `offerCount` and the FAQ answer text (keep the FAQ schema text identical to the visible FAQ answers, the QA driver compares them).
- **`<title>`, meta descriptions, Open Graph and Twitter descriptions** if the entry price or delivery rules change.
- **Instagram handle and links** in `index.html`: search for `yoyosdevices` and replace it in the chat links, footer, floating button, JSON-LD `sameAs` and the noscript note. In `app.js` change `SETTINGS.instagram`. The Instagram alternative uses `https://ig.me/m/yoyosdevices` on phones (opens the Instagram app chat) and `https://www.instagram.com/yoyosdevices/` on desktop (ig.me returns HTTP 400 for desktop browsers).
- **Email fallback** in `index.html` (`mailto:` links in the status panel, footer, privacy note and noscript) and `SETTINGS.email`.
- **Webhook URL and timeout:** `SETTINGS.orderWebhook` and `SETTINGS.orderTimeoutMs` (15 seconds). Change the URL only if you create a new Apps Script deployment; a new deployment gives a new URL.
- **Backend prices, fees and notification emails:** `CONFIG` in `google-apps-script/Code.gs`, then redeploy a new version. Keep it in sync with `SETTINGS` in `app.js`.
- **Meta Pixel ID**: currently `1089814320052865`, reused from another Yoyos Devices page. It appears in the Meta Pixel block in `index.html`. Replace it with this product's own pixel if you create one. Pixel events are sent from `app.js`: `InitiateCheckout` when a visitor taps an order call to action, changes pack or starts the form (deduped per pack value); `Purchase` when the webhook confirms the order was saved (value = total, currency NGN, order id = reference, items = quantity); and `Contact` when they open a chat link (`Instagram Chat`, or `Bulk enquiry` for the bulk FAQ link) or use the Instagram alternative (`Instagram Order`). A regular **Place order** does not fire `Contact`. Tracking is wrapped so a blocked pixel never breaks checkout.
- **Open Graph / social image**: `assets/img/og.jpg` (1200 x 630). Regenerate it if prices or copy change.
- **Bundle price and delivery rules come from the seller.** One kit is ₦20,000 and three kits are ₦55,000. Pay on delivery is offered within Kano only; other states pay by bank transfer. There is no 2-kit pack because no price was given for it.

## Order flow

The page is static and takes no payment. There are two ways to order.

### Main flow: Place order

1. The visitor picks a pack. The summary, button price and mobile bar price update immediately.
2. They fill in name, phone number, delivery address, city, state, payment choice and optional notes, then tick consent. A hidden `website` honeypot field sits off-screen for bots.
3. Choosing a state updates the summary straight away. **Kano** shows `Free` delivery and keeps both payment options. **Every other state** adds the ₦5,000 delivery fee to the total and the button, hides pay on delivery, switches payment to bank transfer and shows a short note explaining why. Before a state is chosen, delivery reads `Select your state` and no fee is added.
4. `app.js` validates the fields in the browser, including a Nigerian mobile number check (`0` plus 10 digits, or `+234` / `234` forms, which are normalised to local format).
5. On a valid form, the page makes a fresh order reference (`NR-XXXXXX`, random) and posts the order to the Apps Script webhook as form-urlencoded data. The button shows a loading state and is disabled while the request runs, with a 15 second timeout.
6. The backend validates the order again, recalculates the price on the server, appends a row to the `Orders` sheet and emails both notification addresses. Retrying with the same reference returns the first result without adding a second row or a second email.
7. When the webhook returns `success: true`, the page opens the confirmation popup with the buyer's first name, phone number, reference, pack, delivery, payment, total and next step. `Purchase` fires once for that order. The form is not cleared until the popup is closed.
8. Closing the popup (Done, the X, the backdrop or Escape) unlocks the page, resets the form and summary to the defaults and returns focus to **Place order**. The order stays saved in the sheet.
9. If the request fails (network error, timeout, server rejection or a `skipped` honeypot reply), no popup opens and no `Purchase` fires. The status panel shows `We could not place order NR-XXXXXX online` with the reason, keeps every form value and offers **Email instead**, **Open Instagram** and **Copy order** under the same reference. Retrying from the button reuses that reference so the sheet still gets only one row. Editing the form clears the reused reference.

The payload posted to the webhook (3 kits to Lagos, bank transfer):

```text
action=order
ref=NR-K7M2QX
name=Amina Yusuf
phone=08031234567
address=12 Adeola Street, Off Allen Avenue
city=Ikeja
state=Lagos
pack=3
payment=Bank transfer
notes=Please call before delivery
consent=yes
page=https://neon.yoyosdevices.com.ng/
website=
```

### Alternative: Order on Instagram instead

The secondary **Order on Instagram instead** button validates the form the same way but does **not** call the webhook. It builds the same plain-text order with a fresh reference, opens Instagram in a new tab (`ig.me/m/yoyosdevices` on phones, the profile on desktop) and copies the order text to the clipboard. If the copy fails, the status panel reveals the order text in a box ready to select and copy. The panel also offers **Open Instagram**, **Copy order** and **Email instead**, and `Contact:Instagram Order` fires once. The order only reaches Yoyos Devices when the visitor pastes it into the Instagram chat and sends it, or sends the email.

The order message looks like this (3 kits to Lagos, bank transfer):

```text
Hello Yoyos Devices, I want to order the Neon Rope Light.

Order ref: NR-K7M2QX
Pack: 3 Kits (₦55,000)
Quantity: 3 kits
Subtotal: ₦55,000
Delivery (Lagos): ₦5,000
Total: ₦60,000

Name: Amina Yusuf
Phone: 0803 123 4567
Delivery address: 12 Adeola Street, Off Allen Avenue
City / Area: Ikeja
State: Lagos
Payment: Bank transfer
Notes: Please call before delivery

Please send the bank account details so I can pay. Thank you.
```

For Kano the delivery line reads `Delivery (Kano): Free`, the total is the pack price, payment can be `Pay on delivery` or `Bank transfer`, and a pay on delivery order ends with `Please confirm my order and delivery time. Thank you.`

## Claims: confirmed vs not invented

Only claims supported by the product footage, the included manual, the existing Yoyos Devices store details or the seller's instructions are used. No reviews, ratings, stock counters, countdowns or fake discounts were added.

| Claim on the page | Where it comes from |
| --- | --- |
| ₦20,000 for 1 kit, ₦55,000 for 3 kits | Seller's instructions ("selling 1 unit for 20k and 55k for 3"). The "Save ₦5,000" badge is the difference against three single kits at ₦20,000. |
| Pay on delivery in Kano | Seller's instructions ("across kano and its pay on delivery") |
| ₦5,000 delivery fee to other states | Seller's instructions ("for other states lets start at 5k delivery fee") |
| Delivery is free within Kano | **Assumption** flagged to the seller: no Kano delivery fee was mentioned, so it is shown as free. Change `SETTINGS.delivery.homeFee`, `CONFIG.homeFee` and the copy if Kano delivery costs extra. |
| Other states pay by bank transfer | **Assumption** flagged to the seller: the original store offered pay on delivery nationwide, but pay on delivery is now offered in Kano only and other states are asked to pay by bank transfer after the ₦5,000 delivery fee was introduced. Confirm before running paid traffic. |
| Orders are saved in a private sheet and emailed to `yoyosdevices@gmail.com` and `imranaharuna551@gmail.com` | Built for this launch. **Assumption** flagged to the seller: the second inbox is the store's chosen extra notification address, and it is named in `privacy.html`. |
| Instagram @yoyosdevices is an alternative order route | Found through the Yoyos Devices Facebook page link and checked to exist. Confirm it is the right account. |
| Email yoyosdevices@gmail.com, phone +234 803 672 6862, Computer Village address | Existing Yoyos Devices store details |
| Smart RGBIC neon rope light, bendable and shapeable | Footage shows the coiled flexible rope and shaped wall run; "RGBIC" matches the multi-colour display |
| Bluetooth controller pairs with the app | Footage of the controller and the app on the phone |
| App control: colours, preset scenes, speed, timer, Music mode | App screens and manual shown in the footage |
| Over 1 million colours, several colours at once | App screens in the footage |
| Music mode, preset scenes, speed, timer | App screens in the footage |
| Remote, power adapter and manual included | Unboxing footage |
| Plug and play, no electrician needed | Plug-in adapter shown and setup shown in the footage |
| Nationwide delivery | Existing Yoyos Devices store details and the seller's state-by-state delivery fee |

Intentionally **not** claimed because they were not confirmed: rope length, voltage or wattage, waterproof rating or outdoor use, app name or voice assistant support, warranty length, delivery time, customer reviews or order counts, and a 2-kit bundle price. The page also does not promise a payment link or instant card payment: the next step after a bank transfer order is the store sending account details.

Worth confirming with the supplier or store owner and then adding if true: whether Kano delivery is free and whether other states really pay by bank transfer only, that `imranaharuna551@gmail.com` should receive order emails and be listed in the privacy note, rope length, warranty terms, typical delivery time by state, the app name (for the manual or FAQ), and current stock.

## Privacy

`privacy.html` explains what happens to an order: the name, phone number, delivery address, city, state, pack, payment choice, notes and source page are sent to the Google Apps Script webhook, stored in the private Google Sheet "Neon Rope Light Orders" and emailed to Yoyos Devices at `yoyosdevices@gmail.com` and `imranaharuna551@gmail.com`; the hidden anti-spam field is checked but never stored; the Instagram alternative sends the order only if the visitor pastes and sends it; and the page uses the Meta Pixel. It also gives the contact email for data requests.

## Assets

All images and clips were produced from the newest product video supplied (the unboxing and wall demo). The second video was used for reference only and none of its footage or third-party watermarks were used.

- `assets/img/hero-wall.webp`: wall demo still.
- `assets/img/demo-poster.webp`, `unboxing-poster.webp`: video posters.
- `assets/img/kit.webp`, `remote.webp`: product close-ups.
- `assets/video/demo-action.mp4`: wall demo, about 8 seconds, muted, 720 x 1010, H.264.
- `assets/video/demo-unboxing.mp4`: unboxing, about 5 seconds, muted, 720 x 1010, H.264.
- `assets/img/og.jpg`, `icon-512.png`, `apple-touch-icon.png`, `favicon.svg`: brand images. The OG image shows the ₦20,000 price and the pay on delivery in Kano message.

The burned-in "16k" overlay at the top of the source video was cropped out of the hero still and both clips. No third-party watermark is visible in the used footage.

## QA checklist

Tested in headless Edge at desktop (1440 x 900) and mobile (390 x 844, with a phone user agent for the Instagram DM link). Last run: 148/148 desktop checks and 46/46 mobile checks passed. The check driver mocks only the Apps Script webhook, so the automated runs never create real orders.

- No console errors, no horizontal overflow from 320 px to 1920 px.
- Colour palettes and beat toggle update the preview and ARIA state.
- Tapping a video loads and plays it; playing the second pauses the first.
- Pack cards: only 1 Kit (₦20,000) and 3 Kits (₦55,000) exist, in a two-column grid on desktop and one column on phones. Switching packs updates the summary, order button, mobile bar price and accessible label.
- Delivery: choosing Lagos adds ₦5,000 (3 kits = ₦60,000, 1 kit = ₦25,000), hides pay on delivery, switches to bank transfer and shows the hint. Choosing Kano shows free delivery, brings pay on delivery back and keeps the total at the pack price. Clearing the state reads `Select your state`.
- Checkout markup: the main button is a regular `type="submit"` **Place order** button with the price and an accessible label; **Order on Instagram instead** is a separate secondary button. The honeypot is off-screen and skipped by keyboard. The confirmation popup is hidden on load, sits after the checkout section and has `role="dialog"`, `aria-modal="true"`, labelled and described ids, and three close triggers.
- Empty and invalid submissions are blocked in the page before any request is sent, with focus moved to the first invalid field.
- Valid desktop submission (3 kits to Lagos): one form-urlencoded POST to the `/exec` URL with the full order payload, popup opens with the buyer, phone, reference, pack, delivery, payment, total and next step, focus moves to Done, the page behind is locked, Tab and Shift+Tab stay inside the popup, `Purchase` fires once with the right value, currency and reference. Escape closes the popup, unlocks the page, resets the form and summary and returns focus to **Place order**.
- Instagram alternative (desktop, 1 kit to Kano): no webhook call, profile opened exactly once, fresh reference, correct order text, auto-copy or manual copy box, `Contact:Instagram Order` exactly once, copy order button works.
- Failure paths: network error shows the error panel with the reference, keeps the form values and re-enables the button; retrying reuses the same reference and opens the popup on success; backdrop click closes and resets; a server rejection shows the webhook message; a hung request times out with a clear message. `Purchase` only fires for successful attempts.
- Mobile regular order (3 kits to Lagos): one POST, popup opens and fits the 390 px screen, Done closes and resets with focus on **Place order**, `Purchase` carries ₦60,000, NGN and the reference, no Instagram tab opened.
- Mobile Instagram alternative: `ig.me` DM short link opened exactly once, no second webhook call, `Contact:Instagram Order` fires.
- No WhatsApp text, links, classes or helper functions remain anywhere in the site.
- FAQ opens one item at a time and the visible answers match the FAQ schema.
- Mobile order bar appears after the hero, hides while the order form is on screen and always shows the pack price.
- Canonical, Open Graph, Twitter image and JSON-LD URLs use the custom domain; `robots.txt`, `sitemap.xml` and `CNAME` match `neon.yoyosdevices.com.ng` and no old Pages URL remains in the site files.
- Privacy page renders with no overflow and describes the sheet, Apps Script, both notification emails and the Instagram alternative.
- Reduced-motion mode shows all sections immediately.
- OG image, icons, manifest, fonts and every linked asset return 200.

The live backend was also tested end to end once, outside the mock: setup, ping, wrong admin key, Kano pay on delivery, Lagos bank transfer, Kano bank transfer, invalid inputs, honeypot, duplicate reference, real emails to both addresses and admin delete of every test row. Details are in `google-apps-script/README.md`.

## Files

```text
index.html                    landing page
privacy.html                  privacy note
styles.css                    styles
app.js                        interactions, order flow, popup and order builder
robots.txt                    crawl rules + sitemap
sitemap.xml                   sitemap
site.webmanifest              PWA metadata
netlify.toml                  optional Netlify config
.nojekyll                     keep assets untouched on GitHub Pages
CNAME                         GitHub Pages custom domain: neon.yoyosdevices.com.ng
DOMAIN-SETUP.md               DNS record and post-DNS checklist for the custom domain
assets/fonts/                 Sora + Manrope + Naira subsets
assets/img/                   product stills, posters, icons, OG image
assets/video/                 two muted demo clips
google-apps-script/Code.gs    orders webhook, table and emails
google-apps-script/appsscript.json  Apps Script manifest
google-apps-script/README.md  backend setup, update steps and admin actions
```
