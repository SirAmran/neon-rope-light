# Neon Rope Light by Yoyos Devices

A fast, mobile-first landing page for the smart RGBIC Neon Rope Light. It uses real footage of the kit, an interactive colour studio, clear pricing and an Instagram-first order flow that works without a backend or payment gateway.

- **Live site:** https://siramran.github.io/neon-rope-light/
- **Repo:** https://github.com/SirAmran/neon-rope-light
- **Seller:** Yoyos Devices, Computer Village, Ikeja, Lagos
- **Price:** 1 kit for ₦20,000, 3 kits for ₦55,000
- **Delivery:** free within Kano with pay on delivery. A flat ₦5,000 delivery fee applies to other states.
- **Order channel:** Instagram (@yoyosdevices) first, email (yoyosdevices@gmail.com) as backup

## What is on the page

1. **Hero** with an actual frame from the product video, the offer, and two calls to action.
2. **Colour Studio**: an interactive SVG wall preview with five palettes and a Music mode toggle. It is clearly labelled as a preview, not footage.
3. **Feature cards**: music reactive modes, app and remote control, flexible shaping and one-tap scenes.
4. **Real footage**: two click-to-play clips from the real kit. Videos only load when tapped, so the first load stays light.
5. **What's inside**: the five items visible in the unboxing: rope light, Bluetooth controller, remote, power adapter and manual.
6. **Packs and order form**: two bundle cards (1 kit and 3 kits), a live order summary with subtotal, delivery fee and total, and a validated form that opens Instagram with the order copied and ready to paste.
7. **Trust band, FAQ, final call to action, footer**, a floating Instagram button on desktop and a sticky order bar on mobile.
8. **Privacy note** at `privacy.html` explaining the Instagram and email flow and the Meta Pixel.

## Tech

Plain HTML, CSS and JavaScript. No frameworks, no build step, no external fonts.

- `index.html`: markup, SEO meta, Open Graph, JSON-LD (Organization, WebSite, Product, FAQPage) and Meta Pixel base code.
- `styles.css`: all styling, self-hosted fonts, responsive rules and reduced-motion support.
- `app.js`: colour studio, click-to-play videos, FAQ accordion, pack and delivery sync, form validation, Instagram order builder, copy order, email fallback, mobile order bar and pixel event tracking.
- `privacy.html`: privacy note.
- `assets/`: fonts (`woff2`), images (`webp`, `png`, `jpg`, `svg`) and two short `mp4` clips.
- `robots.txt`, `sitemap.xml`, `site.webmanifest`, `netlify.toml`, `.nojekyll`.

Fonts are subset and self-hosted: Sora for headings, Manrope for body text, plus a small extra subset for the Naira sign (₦). Total first load is roughly 330 KB including fonts, CSS, JS and images. Videos add about 1.4 MB only after a visitor taps play.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```powershell
npx serve .
# or
npx http-server . -p 8080
```

On Windows, `python` may not be available, so a Node static server is the simplest option. Because all links are relative, the site works from a subfolder (as on GitHub Pages project sites) or from a custom domain.

## Deploy

### GitHub Pages (current setup)

The repository is public and Pages is served from the `main` branch root. Any push to `main` updates the live site within a minute or two. The `.nojekyll` file keeps folders such as `assets/` untouched.

### Netlify or another host

`netlify.toml` is included with long cache headers for assets, no cache for HTML and basic security headers. Drag the folder into Netlify or connect the repo; no build command is needed.

### Custom domain later

1. Add a `CNAME` file containing the domain, or set it in the host dashboard.
2. Replace `https://siramran.github.io/neon-rope-light/` with the new URL in `index.html` (canonical, `og:url`, `og:image`, Twitter image, JSON-LD), `privacy.html` (canonical), `robots.txt` (Sitemap line) and `sitemap.xml`.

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
  ...
};
```

`SETTINGS` drives the order summary, the totals, the button label, the WhatsApp-free order message and the Instagram and email links. The prices, fees and copy written in the HTML still have to be kept in sync by hand when you change them:

- **Pack cards, summary, FAQ answers, header, hero and final prices, footer line and mobile bar** in `index.html`.
- **JSON-LD** in the `<head>` of `index.html`: `lowPrice`, `highPrice`, `offerCount` and the FAQ answer text (keep the FAQ schema text identical to the visible FAQ answers, the QA driver compares them).
- **`<title>`, meta descriptions, Open Graph and Twitter descriptions** if the entry price or delivery rules change.
- **Instagram handle and links** in `index.html`: search for `yoyosdevices` and replace it in the chat links, footer, floating button, JSON-LD `sameAs` and the noscript note. In `app.js` change `SETTINGS.instagram`. The order submit uses `https://ig.me/m/yoyosdevices` on phones (opens the Instagram app chat) and `https://www.instagram.com/yoyosdevices/` on desktop (ig.me returns HTTP 400 for desktop browsers).
- **Email fallback** in `index.html` (`mailto:` links in the status panel, footer, privacy note and noscript) and `SETTINGS.email`.
- **Meta Pixel ID**: currently `1089814320052865`, reused from another Yoyos Devices page. It appears in the Meta Pixel block in `index.html`. Replace it with this product's own pixel if you create one. Pixel events are sent from `app.js`: `InitiateCheckout` when a visitor taps an order call to action, changes pack or starts the form (deduped per pack value), and `Contact` when they open a chat link (`Instagram Chat`, or `Bulk enquiry` for the bulk FAQ link) or submit the order (`Instagram Order`). Tracking is wrapped so a blocked pixel never breaks checkout.
- **Open Graph / social image**: `assets/img/og.jpg` (1200 x 630). Regenerate it if prices or copy change.
- **Bundle price and delivery rules come from the seller.** One kit is ₦20,000 and three kits are ₦55,000. Pay on delivery is offered within Kano only; other states pay by bank transfer. There is no 2-kit pack because no price was given for it.

## Order flow

The page is static and takes no payment.

1. The visitor picks a pack. The summary, button price and mobile bar price update immediately.
2. They fill in name, phone number, delivery address, city, state, payment choice and optional notes, then tick consent.
3. Choosing a state updates the summary straight away. **Kano** shows `Free` delivery and keeps both payment options. **Every other state** adds the ₦5,000 delivery fee to the total and the button, hides pay on delivery, switches payment to bank transfer and shows a short note explaining why. Before a state is chosen, delivery reads `Select your state` and no fee is added.
4. `app.js` validates the fields in the browser, including a Nigerian mobile number check (`0` plus 10 digits, or `+234` / `234` forms, which are normalised to local format in the message).
5. On success it builds an order reference (`NR-XXXXXX`, random, not stored), a plain-text order including the delivery fee and total, an Instagram link (`ig.me/m/...` on phones, the profile on desktop) and a prefilled `mailto:` link as backup.
6. It opens Instagram in a new tab and copies the order text to the clipboard. If the copy fails, the status panel reveals the order text in a box ready to select and copy, and the order message is selected in the box. The panel also offers **Open Instagram**, **Copy order** and **Email instead**.
7. Nothing is saved by the page. The order only reaches Yoyos Devices when the visitor pastes it into the Instagram chat and taps send, or sends the email.
8. Combined with step 3: outside Kano the message ends by asking for the bank account details, while Kano orders using pay on delivery ask for confirmation of the order and delivery time.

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
| Delivery is free within Kano | **Assumption** flagged to the seller: no Kano delivery fee was mentioned, so it is shown as free. Change `SETTINGS.delivery.homeFee` and the copy if Kano delivery costs extra. |
| Other states pay by bank transfer | **Assumption** flagged to the seller: the original store offered pay on delivery nationwide, but pay on delivery is now offered in Kano only and other states are asked to pay by bank transfer after the ₦5,000 delivery fee was introduced. Confirm before running paid traffic. |
| Instagram @yoyosdevices | Found through the Yoyos Devices Facebook page link and checked to exist. Confirm it is the right account. |
| Email yoyosdevices@gmail.com, phone +234 803 672 6862, Computer Village address | Existing Yoyos Devices store details |
| Smart RGBIC neon rope light, bendable and shapeable | Footage shows the coiled flexible rope and shaped wall run; "RGBIC" matches the multi-colour display |
| Bluetooth controller pairs with the app | Footage of the controller and the app on the phone |
| App control: colours, preset scenes, speed, timer, Music mode | App screens and manual shown in the footage |
| Over 1 million colours, several colours at once | App screens in the footage |
| Music mode, preset scenes, speed, timer | App screens in the footage |
| Remote, power adapter and manual included | Unboxing footage |
| Plug and play, no electrician needed | Plug-in adapter shown and setup shown in the footage |
| Nationwide delivery | Existing Yoyos Devices store details and the seller's state-by-state delivery fee |

Intentionally **not** claimed because they were not confirmed: rope length, voltage or wattage, waterproof rating or outdoor use, app name or voice assistant support, warranty length, delivery time, customer reviews or order counts, and a 2-kit bundle price.

Worth confirming with the supplier or store owner and then adding if true: whether Kano delivery is free and whether other states really pay by bank transfer only, rope length, warranty terms, typical delivery time by state, the app name (for the manual or FAQ), and current stock.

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

Tested in headless Edge at desktop (1440 x 900) and mobile (390 x 844, with a phone user agent for the Instagram DM link). Last run: 117/117 desktop checks and 36/36 mobile checks passed.

- No console errors, no horizontal overflow from 320 px to 1920 px.
- Colour palettes and beat toggle update the preview and ARIA state.
- Tapping a video loads and plays it; playing the second pauses the first.
- Pack cards: only 1 Kit (₦20,000) and 3 Kits (₦55,000) exist, in a two-column grid on desktop and one column on phones. Switching packs updates the summary, order button, mobile bar price and accessible label.
- Delivery: choosing Lagos adds ₦5,000 (3 kits = ₦60,000, 1 kit = ₦25,000), hides pay on delivery, switches to bank transfer and shows the hint. Choosing Kano shows free delivery, brings pay on delivery back and keeps the total at the pack price. Clearing the state reads `Select your state`.
- Empty and invalid submissions are blocked in the page. A valid Lagos submission opens the Instagram profile once on desktop (and the ig.me DM link once on mobile), fills the fallback links, builds the correct order reference, delivery line, total and closing line, auto-copies the order or reveals it for manual copy, and fires the expected Meta Pixel events.
- No WhatsApp text, links, classes or helper functions remain anywhere in the site.
- FAQ opens one item at a time and the visible answers match the FAQ schema.
- Mobile order bar appears after the hero, hides while the order form is on screen and always shows the pack price.
- Privacy page renders with no overflow and describes the Instagram and email flow.
- Reduced-motion mode shows all sections immediately.
- OG image, icons, manifest, fonts and every linked asset return 200.

## Files

```text
index.html            landing page
privacy.html          privacy note
styles.css            styles
app.js                interactions and order builder
robots.txt            crawl rules + sitemap
sitemap.xml           sitemap
site.webmanifest      PWA metadata
netlify.toml          optional Netlify config
.nojekyll             keep assets untouched on GitHub Pages
assets/fonts/         Sora + Manrope + Naira subsets
assets/img/           product stills, posters, icons, OG image
assets/video/         two muted demo clips
```
