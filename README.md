# Neon Rope Light by Yoyos Devices

A fast, mobile-first landing page for the smart RGBIC Neon Rope Light. It uses real footage of the kit, an interactive colour studio, clear pricing and a WhatsApp order flow that works without a backend or payment gateway.

- **Live site:** https://siramran.github.io/neon-rope-light/
- **Repo:** https://github.com/SirAmran/neon-rope-light
- **Seller:** Yoyos Devices, Computer Village, Ikeja, Lagos
- **Price:** 1 kit for ₦16,000, 2 kits for ₦30,000, 3 kits for ₦43,000

## What is on the page

1. **Hero** with an actual frame from the product video, the offer, and two calls to action.
2. **Colour Studio**: an interactive SVG wall preview with five palettes and a Music mode toggle. It is clearly labelled as a preview, not footage.
3. **Feature cards**: music reactive modes, app and remote control, flexible shaping and one-tap scenes.
4. **Real footage**: two click-to-play clips from the real kit. Videos only load when tapped, so the first load stays light.
5. **What's inside**: the five items visible in the unboxing: rope light, Bluetooth controller, remote, power adapter and manual.
6. **Packs and order form**: three bundle cards, an order summary and a validated form that opens WhatsApp with the order written out.
7. **Trust band, FAQ, final call to action, footer** and a sticky order bar on mobile.
8. **Privacy note** at `privacy.html` explaining the WhatsApp flow and the Meta Pixel.

## Tech

Plain HTML, CSS and JavaScript. No frameworks, no build step, no external fonts.

- `index.html`: markup, SEO meta, Open Graph, JSON-LD (Organization, WebSite, Product, FAQPage) and Meta Pixel base code.
- `styles.css`: all styling, self-hosted fonts, responsive rules and reduced-motion support.
- `app.js`: colour studio, click-to-play videos, FAQ accordion, pack and summary sync, form validation, WhatsApp order builder, copy order, mobile order bar and pixel event tracking.
- `privacy.html`: privacy note.
- `assets/`: fonts (`woff2`), images (`webp`, `png`, `jpg`, `svg`) and two short `mp4` clips.
- `robots.txt`, `sitemap.xml`, `site.webmanifest`, `netlify.toml`, `.nojekyll`.

Fonts are subset and self-hosted: Sora for headings, Manrope for body text, plus a small extra subset for the Naira sign (₦). Total first load is roughly 320 KB including fonts, CSS, JS and images. Videos add about 1.4 MB only after a visitor taps play.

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
  whatsappNumber: '2348036726862',
  currency: '₦',
  packs: {
    1: { qty: 1, name: '1 Kit', desc: 'One room glow-up', price: 16000 },
    2: { qty: 2, name: '2 Kits', desc: 'Two rooms. Double the vibe.', price: 30000 },
    3: { qty: 3, name: '3 Kits', desc: 'Whole-house glow', price: 43000 }
  },
  ...
};
```

`SETTINGS` drives the order summary, the button label and the WhatsApp message. The prices written in the HTML still have to be kept in sync by hand when you change them:

- **Pack cards, FAQ answer, header and hero prices, footer line** in `index.html`.
- **JSON-LD** in the `<head>` of `index.html`: `lowPrice`, `highPrice` and the FAQ answer text.
- **`<title>` and meta descriptions** if the entry price changes.
- **WhatsApp links** in `index.html`: search and replace `2348036726862` everywhere (form settings, chat links, footer, JSON-LD `telephone`).
- **Meta Pixel ID**: currently `1089814320052865`, reused from another Yoyos Devices page. It appears in the Meta Pixel block in `index.html`. Replace it with this product's own pixel if you create one. Pixel events are sent from `app.js`: `InitiateCheckout` when a visitor taps an order call to action, changes pack or starts the form (deduped per pack), and `Contact` when they open a chat link or submit the order. Tracking is wrapped so a blocked pixel never breaks checkout.
- **Open Graph / social image**: `assets/img/og.jpg` (1200 x 630). Regenerate it if prices or copy change.
- **Bundle prices are editable assumptions.** The source footage only shows "16k" for one kit. Two kits for ₦30,000 and three kits for ₦43,000 are sensible discounts created for this page so there is a reason to buy more than one. Confirm or change them before running paid traffic.

## Order flow

The page is static and takes no payment.

1. The visitor picks a pack. The summary and button price update immediately.
2. They fill in name, WhatsApp number, delivery address, city, state, payment preference and optional notes, then tick consent.
3. `app.js` validates the fields in the browser, including a Nigerian mobile number check (`0` plus 10 digits, or `+234` / `234` forms, which are normalised to local format in the message).
4. On success it builds an order reference (`NR-XXXXXX`, random, not stored), a plain-text order and a `https://wa.me/2348036726862?text=...` link, then opens that link in a new tab. If the popup is blocked, the status panel shows an **Open WhatsApp** button and a **Copy order** button.
5. Nothing is saved by the page. The order only reaches Yoyos Devices when the visitor taps send inside WhatsApp.
6. Delivery fee and delivery time are confirmed on WhatsApp before dispatch. No fake delivery promises are made.

The order message looks like this:

```text
Hello Yoyos Devices, I want to order the Neon Rope Light.

Order ref: NR-K7M2QX
Pack: 2 Kits (₦30,000)
Quantity: 2 kits
Subtotal: ₦30,000

Name: Amina Yusuf
WhatsApp: 0803 123 4567
Delivery address: 12 Adeola Street, Off Allen Avenue
City / Area: Ikeja
State: Lagos
Payment: Pay on delivery
Notes: Please call before delivery

Please confirm the delivery fee and delivery time to my location. Thank you.
```

## Claims: confirmed vs not invented

Only claims supported by the product footage, the included manual or the existing Yoyos Devices store details are used. No reviews, ratings, stock counters, countdowns or fake discounts were added.

| Claim on the page | Where it comes from |
| --- | --- |
| ₦16,000 | "16k" overlay burned into the newest product video |
| Smart RGBIC neon rope light, bendable and shapeable | Footage shows the coiled flexible rope and shaped wall run; "RGBIC" matches the multi-colour display |
| Bluetooth controller pairs with the app | Footage of the controller and the app on the phone |
| App control: colours, preset scenes, speed, timer, Music mode | App screens and manual shown in the footage |
| Over 1 million colours, several colours at once | App screens in the footage |
| Music mode, preset scenes, speed, timer | App screens in the footage |
| Remote, power adapter and manual included | Unboxing footage |
| Plug and play, no electrician needed | Plug-in adapter shown and setup shown in the footage |
| Pay on delivery, bank transfer, nationwide delivery | Existing Yoyos Devices store details |
| WhatsApp number, email, Computer Village address | Existing Yoyos Devices store details |

Intentionally **not** claimed because they were not confirmed: rope length, voltage or wattage, waterproof rating or outdoor use, app name or voice assistant support, warranty length, delivery fee or delivery time, customer reviews or order counts.

Worth confirming with the supplier or store owner and then adding if true: rope length, warranty terms, delivery fee and typical delivery time by state, the app name (for the manual or FAQ), and current stock.

## Assets

All images and clips were produced from the newest product video supplied (the unboxing and wall demo). The second video was used for reference only and none of its footage or third-party watermarks were used.

- `assets/img/hero-wall.webp`: wall demo still.
- `assets/img/demo-poster.webp`, `unboxing-poster.webp`: video posters.
- `assets/img/kit.webp`, `remote.webp`: product close-ups.
- `assets/video/demo-action.mp4`: wall demo, about 8 seconds, muted, 720 x 1010, H.264.
- `assets/video/demo-unboxing.mp4`: unboxing, about 5 seconds, muted, 720 x 1010, H.264.
- `assets/img/og.jpg`, `icon-512.png`, `apple-touch-icon.png`, `favicon.svg`: brand images.

The burned-in "16k" overlay at the top of the source video was cropped out of the hero still and both clips. No third-party watermark is visible in the used footage.

## QA checklist

Tested in headless Edge at desktop and mobile widths:

- No console errors, no horizontal overflow from 320 px to 1920 px.
- Colour palettes and beat toggle update the preview and ARIA state.
- Tapping a video loads and plays it; playing the second pauses the first.
- Pack switching updates the summary, order button, mobile order bar price and accessible label.
- Empty and invalid submissions are blocked in the page; a valid submission builds the correct WhatsApp link, order reference, status panel and copy button.
- FAQ opens one item at a time.
- Mobile order bar appears after the hero, hides while the order form is on screen.
- Privacy page renders with no overflow.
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
