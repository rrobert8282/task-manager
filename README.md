# Task Manager

Tasks with coins, a theme store and a buddy to share with. Works offline on the web and on Android, and syncs when it can.

**Live:** https://task-manager-ten-umber.vercel.app

**Stack:** Next.js on Vercel (pages + API) · Postgres on Neon · Capacitor for Android

## How it works

- **Offline first.** Edits go into an outbox in `localStorage` and show at once. `POST /api/sync` sends the outbox and returns everything the app shows (your tasks, your buddy's, coins, store) in one round trip.
- **Sync triggers.** The app syncs on start, on Android resume, when the network comes back, half a second after an edit, and every 30 s while it is visible.
- **No sleeping server.** Vercel functions wake in well under a second, so there is no warm-up.
- **Idempotent ops.** Tasks are named by a `client_id` made on the device, so replaying the outbox is always safe.
- **Coins.** Completing a task pays 10 coins once per period (per day for daily repeats, per week for weekly ones), so re-checking a task does not pay again.
- **Scenes.** Behind the HUD plays an ASCII animation (`.asca`, the asciiwall format) or a live gtfo-engine vector scene (brain, cluster; grid mixes both) that shows your day. It grows brighter and livelier as today's tasks get done, flares up for a moment when you finish one, shifts to the alert colour when something is overdue, and turns grey (with one jitter) when the link drops.
- **Store.** It sells palettes and scenes (`shared/catalog.ts`). Coins come from completed tasks.
- **Settings.** Per device, in `localStorage`: language, dark or light (every palette has both, `client/look.ts`), and UI and scene brightness (0 to 100, 50 is the original look; scene 0 turns it off). Changes apply at once, without a reload.
- **Accounts.** New passwords need 12+ characters and are checked against known leaks (Have I Been Pwned, which only sees part of a hash). A forgotten password is reset through an emailed link that works once, for 30 minutes. Login tokens carry the user's `token_version`, so a reset signs out every device. Users can delete their account in settings.
- **Languages.** English and Spanish, one dictionary each in `client/i18n/`. The API answers with error codes (`shared/types.ts`) that the app shows in the user's language. To add a language, copy `en.ts`, translate it and list it in `client/i18n/index.ts`; a test checks that it has every key.
- **Light on CPU.** Nothing animates when nothing changes: the brand mark blinks on the clock's one-second tick, not an endless CSS animation. ASCII scenes copy only the changed cells from pre-drawn glyph pixels into an opaque canvas no bigger than the scene.

```
app/            page, layout, global styles, and app/api/* route handlers
server/         db (plain SQL), auth, password rules, mail, sync, store
client/         api (fetch + timeout), outbox, store (state + sync loop), settings, look (colours), i18n,
                asca (scene decoder), ascii (scene player), vector (live scenes)
components/     App (layout), Scene (ASCII and vector player), Login, small shared pieces
components/hud/ the HUD modules, each with its own CSS
shared/         types and the store catalog
db/             SQL migrations + migrate.mjs
scripts/        scene generators, delete-user
tests/, e2e/    unit and API tests (vitest), browser tests (Playwright)
android/        Capacitor project
vendor/         gtfo-engine: charts and the vector scenes
```

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # in-memory Postgres, no setup
```

Without `DATABASE_URL`, dev runs on a local Postgres saved in `.pglite/` (delete it to start over). To work against a Neon branch, put `DATABASE_URL` and `SECRET_KEY` in `.env.local` and migrate it with `node --env-file=.env.local db/migrate.mjs`.

Keep production's URL out of `.env.local` and `.env.production.local`: Next.js loads those files by itself.

## Deploy

On Vercel, set the root directory to the repo root and add these env vars:
- `DATABASE_URL`
- `SECRET_KEY`
- `GMAIL_USER` and `GMAIL_APP_PASSWORD`, which send the password reset emails (in development without them, the email is printed in the terminal)
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (optional)

Before deploying a version that adds a migration, run it on the database: try it on a Neon branch first, then `DATABASE_URL=... npm run migrate`.

## Demo

The public demo is a second Vercel project from this repo, with its own Neon database: never point it at production's. With `NEXT_PUBLIC_DEMO=1` the sign-in screen offers only "Try the demo", which makes each visitor a throwaway account with sample tasks, coins and a buddy (`server/demo.ts`). Sign-up and Google are off. Accounts are deleted a day later, when the next visitor starts one.

Its env vars: `NEXT_PUBLIC_DEMO=1`, its own `SECRET_KEY`, and the `DATABASE_URL` the Neon integration adds. No Google client ID. Its build command, `npm run migrate && npm run build`, keeps its database migrated on every deploy.

## Android

You need Node 22+, JDK 21 and the Android SDK.

```bash
NEXT_PUBLIC_API_URL=https://task-manager-ten-umber.vercel.app npm run build:android
cd android && ./gradlew assembleDebug   # app/build/outputs/apk/debug/app-debug.apk
```

The icon is drawn in `public/icon.svg`. Android uses the same art as a vector (`res/drawable/ic_launcher_foreground.xml`) with PNGs for older phones.

## Releases & updates

The web version updates with each deploy. The Android app asks `GET /api/updates` on start and on resume (at most every 10 minutes), downloads a newer web bundle and runs it from the next launch. A bundle that fails to start is rolled back.

**Ship a web update.** Deploy the API first if it changed, then tag:

```bash
git tag web-v1.2.3 && git push origin web-v1.2.3
```

`release-web.yml` builds the bundle and publishes it as a GitHub Release; the API picks it up within 5 minutes. The repo needs the Actions variable `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, or the bundle has no Google button.

**When to bump `minNative`** (`release.json`). It is the lowest APK `versionCode` that can run the bundle. Raise it when the web code starts to need something native: a new or upgraded Capacitor plugin, or changes in `android/`. Older APKs then keep the bundle they have.

The outbox in `localStorage` outlives updates: never rename or reshape an `Op` or the saved state, only add.

## Tests

```
npm test                        # unit and API tests (vitest, embedded Postgres)
npx playwright install chromium # once
npm run e2e                     # browser tests: tasks, offline, buddies, store, settings, on desktop and phone
```

The browser tests build the app and serve it over HTTPS on port 3100 (`e2e/https.mjs`, with a throwaway self-signed certificate made by `openssl` in `.e2e-cert/`) and a throwaway database in `.pglite-e2e/`, so a dev server on 3000 keeps running. To run them against a Neon branch instead, set `E2E_DATABASE_URL`.

## Scenes

Each scene is a small generator in `scripts/scenes/list/` (shared drawing helpers live in `lib.mjs`). They are baked into `public/scenes/` with `asca_convert` from asciiwall (the ASCII-Converter project). Pass names to bake only some:

```bash
ASCA_CONVERT=~/Chambing/ASCII-Converter/core/build/asca_convert scripts/scenes/bake.sh
```

Any video also works: `core/tools/video2asca.sh clip.mp4 public/scenes/x.asca 800x672 1 12`. Then add an entry to `shared/catalog.ts`.

## Admin

```bash
DATABASE_URL=... node scripts/delete-user.mjs <email>
```

Font files are from Fontsource (OFL).
