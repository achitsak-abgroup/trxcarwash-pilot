# T-REX Car Wash — Static Website

Static HTML/CSS/JS landing page for **www.trxcarwash.com** (domain pending).

Build for AB Group central hosting — just drop the folder on the web server as static files.

---

## File tree

```
trxcarwash/
├── index.html              # single-page landing (Thai copy)
├── css/
│   └── styles.css          # all styles (no build step)
├── js/
│   ├── config.js           # ← EDIT on deploy: LEADS_ENDPOINT URL
│   └── main.js             # nav, FAQ, scrollspy, form submit → Gateway API
└── images/
    ├── favicon.svg
    ├── logo-trex.svg               # primary wordmark (REX Orange on white)
    ├── logo-trex-white.svg         # wordmark for dark backgrounds
    ├── logo-wordmark.svg           # plain "T-REX" using currentColor
    ├── logo-tx.svg                 # tx submark (white on orange tile)
    ├── arrow.svg                   # supporting arrow symbol
    ├── trex-machine-front.jpg      # TX535 product shot
    └── trex-machine-diagram.jpg    # TX535 installation diagram
```

No dependencies, no build pipeline. Just upload and serve.

---

## Brand compliance

Based on **T-REX Brand Guidelines (Sep 2023)** with one amendment confirmed by the client:

- Primary palette: REX Orange `#F64919`, White `#FFFFFF`, Carbon `#1C1A1A`
- Special palette (used sparingly): Light Coral `#FAB096`, Sweet Cream `#FFFAD4`, Sunflower `#FFE733`
- Typefaces (all via Google Fonts):
  - **Figtree** — English headings
  - **Noto Sans Thai** — Thai + paragraph
  - **Itim** — handwritten accents, used ONLY on informal spots
    (NEW! badge, Hello! tag, Let's wash! headline) — *never* on technical
    labels, specs, pricing or package ribbons.
    *(Replaces sa-ard from the original CI per client's request.)*
- The mascot T-Rex character from the guidelines is intentionally not used —
  the client is refreshing that illustration, so the site relies on wordmark,
  submark, arrow symbol, and product photography only.

---

## Contact form → AB Gateway lead intake

The contact form POSTs to the **Web Service lead intake API** on AB Gateway
(spec: `docs/web-service-api.md` in ABBlueLane/AB_Gateway, PR #1022).

### What dev needs to do on deploy

Open `js/config.js` and fill in **one** value:

```js
window.TRX_CONFIG = {
  LEADS_ENDPOINT: "https://gateway.abgroup.co.th/api/web-service/leads",
  SITE: "trxcarwash.com",
  FALLBACK_EMAIL: "trx@abgroup.co.th"
};
```

The Gateway side separately needs a row in `ws_sites` for `trxcarwash.com`
(domain + allowed_origins + notification_targets) — added via the back office
UI at `/web-service/sites` or seeded in `WsSitesSeeder`.

### Payload shape sent to Gateway

Matches the spec exactly:

```json
{
  "site": "trxcarwash.com",
  "page": "/",
  "form": "contact-form",
  "fields": {
    "ชื่อ-นามสกุล": "สมชาย ใจดี",
    "E-mail": "somchai@example.com",
    "โทรศัพท์": "0812345678",
    "เรื่องที่สนใจ": "สอบถามแพ็กเกจลงทุน",
    "ข้อความ": "..."
  },
  "hp": "",
  "submittedAt": "2026-11-05T10:30:00Z"
}
```

Labels pass Gateway's `LeadFieldMapper` regexes so `name`, `phone`, `email`
columns populate automatically alongside the full `fields` JSONB.

### Failure modes

- **`LEADS_ENDPOINT` empty** (before Gateway integration lands) → form opens
  `mailto:trx@abgroup.co.th` with the filled details so leads never drop
- **Non-2xx or network error** → shows error banner, waits 1.5s, then opens
  `mailto:` fallback
- **Honeypot (`.cta__hp`)** — bots fill `name="hp"`, humans never see it
  (positioned off-screen). Gateway side silently drops any request with
  non-empty `hp`

---

## Running locally

Any static file server works:

```bash
npx --yes http-server . -p 5173
```

Then open http://127.0.0.1:5173/

---

## Deployment checklist

- [ ] Point `www.trxcarwash.com` DNS once the domain is registered
- [ ] Serve `index.html` as the default document
- [ ] Enable gzip/brotli for `.css`, `.js`, `.svg`
- [ ] Set long cache headers on `/images/*`, `/css/*` (bust via query string
      on updates). **Short/no cache for `js/config.js`** so changes to the
      Gateway endpoint take effect without waiting out the cache.
- [ ] Fill `js/config.js` → `LEADS_ENDPOINT` once the Gateway hostname is known
- [ ] Confirm `ws_sites` row for `trxcarwash.com` exists on Gateway side
- [ ] Set up analytics (Google Analytics / Plausible)

---

## Contact

Ping the AB Group design team for future updates to the brand or copy.
