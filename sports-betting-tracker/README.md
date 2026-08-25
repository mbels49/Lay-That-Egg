# Sports Betting Tracker

Daily NBA/NFL/MLB slate dashboard (live schedules, scores, MLB probable pitchers,
game-time weather) plus a "roulette history" view of team win/loss streaks,
head-to-head records, and your own pick performance.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No accounts or API keys
needed for local dev — data is stored in a SQLite file at `data/tracker.db`.

## Deploying so you can use it from your phone

A hosted deployment needs a database that survives serverless restarts (a
local SQLite file does not persist on Vercel), so this uses
[Turso](https://turso.tech) — a free, hosted SQLite-compatible database — with
[Vercel](https://vercel.com) for hosting. Both have free tiers and only take
a couple of minutes to set up. These steps require your own accounts, so
they're not something that can be done for you:

### 1. Create a free Turso database

```bash
# install the CLI (or see https://docs.turso.tech/cli/installation)
curl -sSfL https://get.tur.so/install.sh | bash

turso auth signup   # or: turso auth login
turso db create sports-betting-tracker
turso db show sports-betting-tracker --url          # -> TURSO_DATABASE_URL
turso db tokens create sports-betting-tracker        # -> TURSO_AUTH_TOKEN
```

### 2. Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Import the `mbels49/Lay-That-Egg` repo, and set **Root Directory** to
   `sports-betting-tracker` (this app lives in a subfolder of the repo).
3. Under **Environment Variables**, add the two values from step 1:
   - `TURSO_DATABASE_URL`
   - `TURSO_AUTH_TOKEN`
4. Click **Deploy**. Vercel gives you a URL like
   `https://sports-betting-tracker-yourname.vercel.app` — open that on your
   phone and add it to your home screen for an app-like experience.

Every push to this branch (or `main`, once merged) will auto-redeploy.
