# Domain setup: neon.yoyosdevices.com.ng

Everything on the site already points at `https://neon.yoyosdevices.com.ng/` (commit `6faff4d`), and the `CNAME` file in this repo tells GitHub Pages to serve the site there. The only thing left is one DNS record for the subdomain.

## 1. Add this DNS record

Log in to the registrar or DNS panel for `yoyosdevices.com.ng` and add:

| Type | Name / Host | Value / Target / Points to | TTL |
| --- | --- | --- | --- |
| CNAME | `neon` | `siramran.github.io` | Default (or 300 / 1 hour) |

Notes for the DNS panel:

- Some panels want the full name `neon.yoyosdevices.com.ng` instead of `neon`. Either is usually accepted; if you type the full name and the panel appends the domain again, use just `neon`.
- Use **DNS only**. No proxy (Cloudflare orange cloud off), no URL forwarding, no redirect record.
- Do **not** edit, delete or add records for the root `@` / `yoyosdevices.com.ng`, `www`, or anything else. The main store stays where it is.
- If you do not have access to the DNS panel, send whoever does just the table above.

## 2. Wait for DNS to propagate

Usually a few minutes, sometimes up to an hour or two depending on TTL.

Check from any computer:

```powershell
nslookup neon.yoyosdevices.com.ng
```

or:

```powershell
Resolve-DnsName neon.yoyosdevices.com.ng -Type CNAME
```

The answer should be `siramran.github.io` (and then GitHub Pages IP addresses for the A lookup). If it says the name does not exist, the record has not been saved yet or is still propagating.

While DNS is missing, `https://siramran.github.io/neon-rope-light/` redirects to `neon.yoyosdevices.com.ng` and the page will not load. That is expected and fixes itself once the record is live.

## 3. Finish in GitHub

1. Open https://github.com/SirAmran/neon-rope-light/settings/pages
2. Confirm **Custom domain** shows `neon.yoyosdevices.com.ng` and the DNS check passes.
3. Tick **Enforce HTTPS** once it is available. The certificate can take up to an hour to issue.
4. Open https://neon.yoyosdevices.com.ng/ and check the page loads.

## 4. Final check: one real test order

1. On https://neon.yoyosdevices.com.ng/, order 1 Kit to Kano with your own details.
2. Confirm the confirmation popup appears with the reference.
3. Confirm the new row is in the orders sheet:
   https://docs.google.com/spreadsheets/d/10dFpwFXAGC-wVmVpSpgG9dnPhTmnfAz6UvDccBabvT4/edit
   - `Email status` should read `Sent to 2 of 2`.
   - `Source page` should start with `https://neon.yoyosdevices.com.ng/`.
4. Confirm both inboxes received the email: `yoyosdevices@gmail.com` and `imranaharuna551@gmail.com`.
5. Delete the test row in the sheet. (Deleting the row does not recall the emails.)

## What does NOT need changing

- **Apps Script webhook:** no change. It is already the value of `SETTINGS.orderWebhook` in `app.js` and works from any domain:
  `https://script.google.com/macros/s/AKfycbwsfkMfXuQ-J1Vhc_aFmpIEbHCbX9pdrQZ5yfNYMqEnr29tf3h_KzNPQtMwt11zvVfAvQ/exec`
- **Netlify:** not used. Netlify HTTP POST notifications are only for Netlify Forms; this form posts straight to Apps Script, so leave Netlify notifications empty.
- **Site files:** already updated for the custom domain (canonical, Open Graph, Twitter image, JSON-LD, `privacy.html` canonical, `robots.txt`, `sitemap.xml`, `CNAME`).
- **Main store:** `https://yoyosdevices.com.ng` and the "Visit the main store" link are untouched.

## If you later move to Netlify instead of GitHub Pages

1. Connect the repo (or drag the folder) into Netlify. No build command, publish directory `.`.
2. Add `neon.yoyosdevices.com.ng` as a custom domain in Netlify.
3. Point the same `neon` CNAME at the Netlify site address instead of `siramran.github.io`.
4. Remove the custom domain from GitHub Pages so the two hosts do not fight over the same name.

## If DNS check keeps failing

- `nslookup neon.yoyosdevices.com.ng` returns nothing: the record is not saved or not propagated yet. Wait and retry.
- There is an `A` or `AAAA` record on the host `neon`: delete it. A CNAME cannot coexist with other records on the same name.
- A wildcard `*` record exists: it can conflict with the custom domain check. Remove the wildcard or replace it with explicit records.
- The registrar is using URL forwarding on `neon`: turn it off and use a plain CNAME record.
- Certificate not issuing after HTTPS is enforced: give it up to an hour, then toggle the custom domain off and on again in **Settings > Pages**.
