# Zero-cost audit

Checked on 30 December 2026. **Total cost: ₹0.** The running app contacts no outside service.

## Used now

| Item | Price | Billing details needed? |
|---|---|---|
| Browser features (storage, workers, canvas, service worker) | Free | No |
| Node.js, for the local server and tests | Free, open source | No |
| Edge or Chrome already on this PC, for tests | Free | No |
| Git, and a public GitHub repository | Free, open source | No |
| Fonts, icons, pictures | System fonts and our own drawings | No |
| Sounds | Calculated on the device, no recordings | No |
| npm packages | None | No |

## Options for later

| Service | Free limits | Risk of a charge |
|---|---|---|
| Cloudflare Pages (hosting) | 500 builds a month, unlimited static traffic ([limits](https://developers.cloudflare.com/pages/platform/limits)) | None found for static files. Whether signup asks for a card was not confirmed |
| GitHub Pages (hosting) | Free for public repositories, 1 GB site, 100 GB a month soft limit ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)) | None found |
| Firebase, Spark plan (Google sign-in) | Email links are limited to 5 a day without billing ([limits](https://firebase.google.com/docs/auth/limits)) | None while billing stays off |
| Supabase, free plan (sign-in and database) | 50,000 monthly users. Projects pause after a week without use ([pricing](https://supabase.com/pricing)) | None found. Whether signup asks for a card was not confirmed |

## Rejected

| Service | Why |
|---|---|
| Firebase phone sign-in | Needs billing. Each SMS to India costs about $0.07 ([pricing](https://cloud.google.com/identity-platform/pricing)) |
| Paid OCR and AI services | They cost money or need billing, and would receive private data |
| Indian SMS providers | Trial credits only, and sender registration is needed |

## Sign-in today

| Option | Status | What is missing |
|---|---|---|
| Google | Not set up | A hosted address and your own free project |
| Verified email | Not set up | The same |
| Passkeys | Not set up | A small server that checks them |
| Phone code | Unavailable | A free SMS service, which doesn't exist |

`site/js/auth/providers.js` holds this list, and Profile shows it. It refuses every sign-in that isn't connected. `tools/otp-simulator.mjs` stands in for SMS codes in tests. It sends nothing, is not part of the site, and a test checks both that and its safety rules.
