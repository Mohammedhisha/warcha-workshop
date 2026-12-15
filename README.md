# Warcha Workshop

Website, courses API and virtual classroom for Warcha Workshop (Al Warsha), a languages and soft-skills training company. The site is in Arabic, French and English (RTL for Arabic).

Live site: https://warcha.touidjinemohamed13.workers.dev

## Layout

| Folder | What it is |
|---|---|
| `site/` | Static website (current design: v19, glassmorphic with a playful layer). Installable PWA. Includes `admin.html` for courses and testimonials. |
| `workers/courses/` | Cloudflare Worker `warcha-courses`: courses and testimonials API, stored in KV (`COURSES`). |
| `workers/classroom/` | Cloudflare Worker `warcha-classroom`: Jitsi as a Service classroom with class codes. |

## Secrets (never commit)

- `warcha-courses`: `ADMIN_PASSWORD`
- `warcha-classroom`: `JAAS_APP_ID`, `JAAS_KEY_ID`, `JAAS_PRIVATE_KEY`, `ROOMS`

Set them in Cloudflare (Settings > Variables and Secrets) or with `wrangler secret put`.

## Deploy

```bash
# site
cd site && npx wrangler deploy
# courses API (create a KV namespace first and paste its id in wrangler.toml)
cd workers/courses && npx wrangler kv namespace create COURSES && npx wrangler deploy
# classroom
cd workers/classroom && npx wrangler deploy
```

Tests for the courses Worker: `node workers/courses/test-courses.mjs` and `node workers/courses/test-testimonials.mjs`.

## Notes

- Prices are per 8-session course by country: AED 480, MAD 450, DZD 8000, USD 120, EUR 110. Every other country sees its own currency, converted from the USD price at the day's rate and rounded. 20% offer until 31 Dec 2026.
- Payment is arranged on WhatsApp: UAE via Ziina, Algeria via BaridiMob, Morocco, US and Europe by bank transfer.
- Keep students, classrooms and school identifiers out of photos.
- Bump the cache name in `site/sw.js` on every release.
