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
- **Scenes.** Behind the HUD plays an ASCII animation (`.asca`, the asciiwall format) that shows your day. It grows brighter and livelier as today's tasks get done, flares up for a moment when you finish one, shifts to the alert colour when something is overdue, and desaturates and jitters while offline.
- **Store.** It sells palettes and scenes (`shared/catalog.ts`). Coins come from completed tasks.

```
app/          page, layout, styles, and app/api/* route handlers
server/       db (Neon, plain SQL), auth, sync, store
client/       api (fetch + timeout), outbox, store (state + sync loop)
components/   App (layout), Scene (ASCII player), hud/* modules, each with its own CSS
shared/       types and the store catalog
db/           SQL migrations + migrate.mjs
android/      Capacitor project
vendor/       gtfo-engine (canvas charts)
```

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # in-memory Postgres, no setup
```

Without `DATABASE_URL`, dev runs on a local Postgres saved in `.pglite/` (delete it to start over). To work against Neon, put `DATABASE_URL` and `SECRET_KEY` in `.env.local` and migrate with `export $(grep -v "^#" .env.local | xargs) && npm run migrate`.

## Deploy

On Vercel, set the root directory to the repo root and add these env vars:
- `DATABASE_URL`
- `SECRET_KEY`
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (optional)

Run `npm run migrate` against the database before deploying a version that adds a migration.

## Android

You need JDK 21 and the Android SDK.

```bash
NEXT_PUBLIC_API_URL=https://task-manager-ten-umber.vercel.app npm run build:android
cd android && ./gradlew assembleDebug   # app/build/outputs/apk/debug/app-debug.apk
```

Icon and splash source: `resources/icon.png` (`npx capacitor-assets generate --android`).

## Tests

```
npm test                        # unit and API tests (vitest, embedded Postgres)
npx playwright install chromium # once
npm run e2e                     # browser tests: tasks, offline, buddies, store, on desktop and phone
```

The browser tests build the app and run it on port 3100 with a throwaway database in `.pglite-e2e/`, so a dev server on 3000 keeps running. To run them against a Neon branch instead, set `E2E_DATABASE_URL`.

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
