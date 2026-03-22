# GreenLite Risk Desk

## Latest Release

The **`main`** branch carries the most up-to-date code and is tagged **`Release-4_2`**.

| Branch | Status | Notes |
|--------|--------|-------|
| `main` | ✅ Latest | Current release (`Release-4_2`). All feature branches are merged here. |
| `greenlite-coverwhale-api-integration` | Behind `main` | Intake-flow stabilisation work. Fully merged into `main`. |
| `greenlite-cw-api` | Behind `main` | VS Code launch/task config and GitHub Skills. Merged via PR #6. |
| `codex/hook-up-coverwhale-apis` | Experimental | Exploratory CoverWhale API wiring — not yet merged. |

Always pull from `main` for the latest stable version.

## Overview

A small dependency-free intake app that:

- looks up carrier details from FMCSA by DOT number
- enriches sparse FMCSA results with the logged-in CoverWhale app session when available
- lets a consumer fill in the insurance data FMCSA does not provide
- saves and reloads working drafts with PostgreSQL in production or a local file fallback during development
- builds CoverWhale-compatible quote and indication payloads
- loads live MVRNow state/report metadata and can order driver MVRs
- can submit to CoverWhale when credentials are configured
- can be installed as a browser app on supported browsers through the included web manifest + service worker shell
- falls back to sample responses locally so the flow is usable offline

## Quick start

1. Copy `.env.example` to `.env`
2. Fill in your `COVERWHALE_*`, `FMCSA_*`, and optional `DATABASE_*` values
3. Run `npm start`
4. Open `http://localhost:3000`

## Scripts

- `npm start` starts the local server
- `npm test` runs the payload and validation tests
- `npm run playwright:intake` runs the browser automation for the sample happy path

## Environment

`DATABASE_URL` enables PostgreSQL-backed draft storage.
If it is empty, the app falls back to `DATABASE_FILE_PATH`, which defaults to:

- `tmp/greenlite-cw-api-1-storage.json`

Optional database flags:

- `DATABASE_SSL`
- `DATABASE_MAX_CONNECTIONS`

`COVERWHALE_BIND_METHOD` defaults to `PUT`, matching the Postman collection and bind workbook.
If your tenant expects a different verb, you can override it in `.env`.

`COVERWHALE_BASE_URL` defaults to `https://api.coverwhale.com`, and `COVERWHALE_TOKEN_URL`
defaults to `https://api.coverwhale.com/authentication` to match the working production integration values.
If CoverWhale gives you a tenant-specific API host, override `COVERWHALE_BASE_URL` in `.env`.

If Postman already has a working `AccessToken`, you can place it in `COVERWHALE_ACCESS_TOKEN`.
The backend will use that token directly and only fall back to the `/authentication` username/password flow when no usable manual token is configured.

`COVERWHALE_BIND_PATH_TEMPLATE` supports both documented bind styles:

- `/bind`
- `/api/v1/bind/{submissionNumber}`

If the template contains `{submissionNumber}`, the backend inserts the submission number automatically.

`MVRNOW_BASE_URL` defaults to `https://mvrnow.com`.

The current live MVRNow integration is session-backed because the metadata and order endpoints under `/usd/...`
redirect to the login screen when called with the API key alone. Configure:

- `MVRNOW_USERNAME`
- `MVRNOW_ACCOUNT_CODE`
- `MVRNOW_PASSWORD`
- `MVRNOW_API_KEY` (optional but supported and sent as a header when present)

The default live MVRNow routes are:

- `/usd/UserDetails/GetEmployee/?agencyCode={accountCode}`
- `/usd/GetAllInfo/GetAgencyDppaCode/?userCode={accountCode}`
- `/usd/GetAllInfo/OrderMVR/`

`FMCSA_LOOKUP_URL_TEMPLATE` defaults to:

- `https://mobile.fmcsa.dot.gov/qc/services/carriers/{dotNumber}?webKey={webKey}&format=json`

Use the current live `FMCSA_WEB_KEY` from `.env`. The FMCSA PDF/DOCX reference files in this workspace include older example keys that are no longer valid and are only useful for endpoint documentation.

The portal-backed carrier enrichment can use a separate web-app login from the machine API login. Configure:

- `COVERWHALE_APP_BASE_URL`
- `COVERWHALE_APP_USERNAME`
- `COVERWHALE_APP_PASSWORD`

If the dedicated `COVERWHALE_APP_*` values are empty, the app falls back to `COVERWHALE_USERNAME` and `COVERWHALE_PASSWORD`.
Set `COVERWHALE_APP_USE_SAMPLE_RESPONSES=false` when you want the live portal lookup.

When those values are configured, the FMCSA lookup route also tries the authenticated CoverWhale web-app lookup to fill in fields the public FMCSA response omits, such as phone, email, mailing address, and fleet counts.

## Sample mode

If credentials are missing, the app uses local sample data so you can still:

- test the FMCSA prefill flow
- build CoverWhale payloads
- test the MVRNow driver-order flow
- exercise quote and indication actions end to end

Set `COVERWHALE_USE_SAMPLE_RESPONSES=false`, `COVERWHALE_APP_USE_SAMPLE_RESPONSES=false`, or `FMCSA_USE_SAMPLE_RESPONSES=false` when you want hard failures instead of mock behavior.

## Browser automation

The repo includes a standalone Playwright runner at `scripts/playwright/consumer-intake-workflow.mjs`.
It drives the browser through:

- FMCSA lookup for the sample DOT number
- filling the remaining required underwriting fields
- building the payload
- requesting an indication
- requesting a quote

Run it with:

1. `npm install`
2. `npm run playwright:intake`

By default, when the script auto-starts the local app, it forces FMCSA and CoverWhale into sample-response mode so the run is reproducible even if your `.env` is configured for live services.

Helpful options:

- `npm run playwright:intake -- --headed` opens the flow visibly instead of headless
- `npm run playwright:intake -- --base-url=http://127.0.0.1:3000` targets an already running app
- `npm run playwright:intake -- --channel=chromium` uses Playwright's bundled Chromium instead of the default system Edge channel
- `npm run playwright:intake -- --live` keeps the auto-started server on the `.env` live/sample settings instead of forcing sample mode

Each run writes screenshots, traces, API payloads, and server logs under `output/playwright/consumer-intake/<timestamp>/`.
If the machine does not have Edge or Chrome available, install Chromium once with `npx playwright install chromium` and rerun with `--channel=chromium`.

## Notes

- The consumer UI intentionally hides agent-only data. The backend injects `retailAgent` from environment settings.
- FMCSA data is treated as editable because carrier records can be stale or incomplete.
- Saved drafts now keep a recent-drafts desk and activity trail, so you can resume work after a browser close or server restart.
- MVRNow orders are driver-specific and are initiated from the Drivers section after the app loads live report options.
- MVRNow metadata is cached in-process so repeat driver orders do not keep re-authenticating upstream, and the UI now includes a reload button if you want to refresh the live report list manually.
- State-specific MVRNow requirements are enforced before ordering, including requestor-code states such as California.
- After a successful quote, the UI automatically surfaces the submission number, quote PDF link, status refresh/polling controls, and a bind button when the submission is still in `Quoted` status.
- Validation currently enforces the most important rules surfaced in the docs: at least one requested coverage, unique VINs, and commodity percentages totaling 100.

## Deployment

The repo is set up for a Render-style deployment:

- one Node web service
- one managed PostgreSQL database
- secrets supplied as environment variables in the host dashboard

The deployment blueprint lives in `render.yaml`. Once the repo is pushed, you can deploy it from Git and let Render provision the web service and Postgres together.
