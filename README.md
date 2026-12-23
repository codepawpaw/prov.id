# prov.id

Simple prediction market (Polymarket-style) built with Next.js (App Router), plain CSS and PostgreSQL. Users vote with tokens.

## Rules
- New accounts get **10 tokens** (`INITIAL_TOKENS`).
- **Casino** (`/casino`): one roll per account, prizes 2 / 4 / 6 / 10 / 12 tokens (35 / 30 / 20 / 10 / 5 %). The prize is drawn on the server.
- **Voting**: 1 vote costs **2 tokens**; one vote per market (pick one option, or Yes/No for a single question); votes are final.
- Percentages are vote shares.
- **Resolve** (admin): users who voted correctly become winners; the leaderboard ranks users by correct votes.

## Admin (`/admin`)
Winners list, create/edit/delete markets and options, resolve or undo resolution, edit user tokens, reset a user's casino roll, delete users.

All tables are prefixed `prov_` so they don't collide with other apps in the same database.

## Local
```bash
cp .env.example .env.local   # fill in values
npm install
npm run migrate              # create / update tables
npm run dev
```

## Admin login
Default credentials: `admin` / `provadmin123` (override with `ADMIN_USERNAME` / `ADMIN_PASSWORD`).

## Deploy to Vercel
Set these environment variables in the Vercel project:
- `DATABASE_URL`
- `SESSION_SECRET` (long random string)
- `ADMIN_USERNAME`, `ADMIN_PASSWORD` (optional)
- `INITIAL_TOKENS` (optional, default 10): starting tokens for every new user
