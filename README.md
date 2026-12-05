# AIS Booking

A simpler way for families at Altea International School (La Nucía) to book appointments with teachers. An early, parent-led prototype, not an official school service.

**Status:** first working version of Zoe's design, filled with a made-up school. No real pupils, parents or teachers yet. See [docs/meeting-with-zoe.md](docs/meeting-with-zoe.md).

## How it works

1. **The school uploads one spreadsheet** (CSV) at `/office`: one row per pupil per subject, giving the pupil, their class, up to two parents' emails, the subject, the teacher and the teacher's room. The template is at `/office/template.csv`.
2. **Every parent gets a personal link** (`/book/<code>`). There is nothing to log in to or type: the page already knows their children and those children's teachers. Parents in two households each get their own link and can see what the other has booked.
3. **The parent ticks the teachers** they want to see and says when they can arrive and when they must leave.
4. **Everything is booked in one go.** The planner finds a time with each teacher, never two at once, as close together as possible, and shows each room. Anything that can't fit is listed so the parent can widen their time. Nothing is saved until they press "Book".
5. **Each teacher has a link** (`/teacher/<code>`) listing who is coming and when, so they can have each child's work ready. On the evening it highlights who is with them now and who is next, and warns when the next family is due. Add `?at=16:15` to the link to preview that.
6. **The office has a master list** of every meeting (`/office/meetings`): search by teacher, pupil, parent or room, print it, or download it as a spreadsheet.
7. **The office chooses who each evening is for** (just Year 9, Years 9 to 11, or the whole school) and opens bookings. Every parent with a child in those years is emailed their personal link. In the demo the emails are shown at `/office/emails` rather than sent.

## Pupil records

Staff sign in (`/signin`; in the demo you pick who to be) and get:

- **A file for every pupil** (`/pupils/<id>`): photo (initials in the demo), class, year group, school email, subjects and teachers, parents, allergies, dietary needs, and their parents' evening meetings.
- **Notes**: a teacher can add a **shared** note, which every member of staff who works with that pupil can read, or a **private** note that only they can see.
- **Who sees what**: teachers only see the pupils they teach. The school office sees every pupil and is the only one who can change a pupil's details. Nobody but the author sees a private note, the office included.

Before any real pupil goes in, this needs proper sign-in (the school's Google Workspace accounts are the obvious choice), the school's agreement as data controller, and a data protection impact assessment: allergies are health data, and photos of children need care.

Try it: [a parent](https://aisbooking.montgomedia.es/book/demo-emma), [a parent with two children](https://aisbooking.montgomedia.es/book/demo-ana), [a teacher](https://aisbooking.montgomedia.es/teacher/demo-hart) ([on the night](https://aisbooking.montgomedia.es/teacher/demo-hart?at=15:49)), [the master list](https://aisbooking.montgomedia.es/office/meetings), [the school office](https://aisbooking.montgomedia.es/office).

**Not built yet:** really sending emails, real sign-in (until then, made-up data only), back-to-back "double" slots for siblings with the same teacher, and more than one evening at a time. While the database is SQLite on the server, the demo resets to its starting state on every deploy.

## What's here

| Piece | Where | Notes |
|---|---|---|
| Web app (Next.js 16, React, Tailwind) | `src/app/` | Home, `/book/[token]`, `/teacher/[token]`, `/signin`, `/staff`, `/pupils`, `/office` and its pages |
| Booking rules | `src/lib/store.ts`, `src/lib/schedule.ts` | Spreadsheet import, the planner, booking and cancelling, opening bookings by year group |
| Pupil records | `src/lib/records.ts`, `src/app/pupils/` | Pupil files, shared and private notes, who can see what |
| Demo sign-in | `src/lib/session.ts`, `src/app/signin/` | A cookie saying who you picked. To be replaced by Google sign-in |
| Demo school | `src/lib/demo.ts` | Invented names; emails at example.com |
| Database | `src/lib/db.ts` | MySQL on Hostinger once one is created, otherwise a SQLite file. Tables are created automatically |
| AI assistant (Claude) | `src/lib/ai.ts`, `src/app/api/chat/route.ts` | Chat only. It replies in the parent's language. It can't book |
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

**https://aisbooking.montgomedia.es**. It runs on Hostinger, on the same Business plan as victoriawhitehead.com. Every push to `main` rebuilds and republishes it automatically.

DNS for montgomedia.es is on Cloudflare: `A` record, name `aisbooking`, value `82.25.83.12`. Hostinger's SSL certificate is active.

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
