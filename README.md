# AIS Booking

A simpler way for families at Altea International School (La Nucía) to book appointments with teachers. An early, parent-led prototype, not an official school service.

**Status:** foundations only. The booking screens and rules wait for Zoe's design. See [docs/meeting-with-zoe.md](docs/meeting-with-zoe.md).

## What's here

| Piece | Where | Notes |
|---|---|---|
| Web app (Next.js 16, React, Tailwind) | `src/app/` | One page for now |
| AI assistant (Claude) | `src/lib/ai.ts`, `src/app/api/chat/route.ts` | Chat only. It replies in the parent's language. No booking tools yet |
| Database connection | `src/lib/db.ts` | MySQL on Hostinger, a SQLite file locally. No tables yet |
| Health check | `/api/health` | Shows whether the database and the AI key are working |

## Run it on your computer

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then paste your Claude API key into .env.local
npm run dev
```

Open http://localhost:3000. Get a Claude API key at https://platform.claude.com (Settings, API keys).

## Live site

**https://aisbooking.montgomedia.es** (once its DNS record is added in Cloudflare). It runs on Hostinger, on the same Business plan as victoriawhitehead.com. Every push to `main` rebuilds and republishes it automatically.

DNS for montgomedia.es is on Cloudflare: `A` record, name `aisbooking`, value `82.25.83.12`, set to DNS only (grey cloud) so Hostinger can issue the SSL certificate.

## Setting up Hostinger from scratch

Node.js apps need a **Business** or **Cloud** Hostinger plan. If the build fails with "could not connect to Turbopack", keep `turbopackPluginRuntimeStrategy: "workerThreads"` in `next.config.ts`: Hostinger's build servers block local network connections.

1. In hPanel, add a website as a **Node.js app** and choose an **EU data centre**, since the app will hold families' data.
2. Connect this GitHub repository (hPanel: Websites, Manage, Advanced, Git) so every push to `main` redeploys.
3. The build settings should be detected automatically: framework Next.js, build `npm run build`, start `npm start`, Node 22.
4. Add the environment variable `ANTHROPIC_API_KEY`.
5. Create a MySQL database for the website. Hostinger fills in `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` and `DATABASE_URL` for you.
6. Open `https://YOUR-DOMAIN/api/health`. It should say `"ok": true`.

Claude can do steps 1–6 itself once the Hostinger connector is authorised in claude.ai.

## Before real families use it

- The school should agree to it: it is the data controller for pupils' and parents' details under GDPR.
- Keep all data in the EU, collect only what a booking needs, and delete it after the appointment date has passed.
- The prototype tells search engines not to index it. Keep it that way until it's approved.
