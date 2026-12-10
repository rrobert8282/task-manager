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
- **Scenes.** Behind the HUD plays an ASCII animation (`.asca`, the asciiwall format) or a live gtfo-engine vector scene (brain, cluster; grid mixes both) that shows your day. It grows brighter and livelier as today's tasks get done, flares up for a moment when you finish one, shifts to the alert colour when something is overdue, and desaturates and jitters while offline.
- **Store.** It sells palettes and scenes (`shared/catalog.ts`). Coins come from completed tasks.

```
app/            page, layout, global styles, and app/api/* route handlers
server/         db (plain SQL), auth, sync, store
client/         api (fetch + timeout), outbox, store (state + sync loop), asca (scene decoder), vector (live scenes)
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
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (optional)

Before deploying a version that adds a migration, run it on the database: try it on a Neon branch first, then `DATABASE_URL=... npm run migrate`.

## Android

You need JDK 21 and the Android SDK.

```bash
NEXT_PUBLIC_API_URL=https://task-manager-ten-umber.vercel.app npm run build:android
cd android && ./gradlew assembleDebug   # app/build/outputs/apk/debug/app-debug.apk
```

The icon is drawn in `public/icon.svg`. Android uses the same art as a vector (`res/drawable/ic_launcher_foreground.xml`) with PNGs for older phones.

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
