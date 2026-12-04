# Samaya · Campus Time Bank

> **One hour of help = one time credit.** Students trade skills instead of money. Every credit is a row in a double-entry ledger, and every rule of the bank lives **inside the database** as constraints, triggers and views, so the app cannot cheat even if it wanted to.

*Samaya* (ಸಮಯ / समय) means **time**.

![Dashboard](docs/screenshots/dashboard.jpg)

---

## Run it in 30 seconds

You only need **Node.js 22.13 or newer** (the LTS from [nodejs.org](https://nodejs.org)). No `npm install`, no MySQL, no internet: the database engine (SQLite) is built into Node.

```bash
node server.js
```

Then open **http://localhost:4000**.

- The first run creates `db/samaya.db` with the schema and about two months of simulated campus activity. Every simulated row went through the real triggers.
- **Reset demo data** (bottom of the sidebar) deletes the database and rebuilds it. Do this right before you present.
- If port 4000 is busy, pick another port. In PowerShell: `$env:PORT=5000; node server.js`. In bash: `PORT=5000 node server.js`.
- To look inside the database file itself, open `db/samaya.db` in [DB Browser for SQLite](https://sqlitebrowser.org/).

## The problem and the idea

Students help each other all the time: notes before an internal, a bug at 2 am, a guitar chord, a resume review. None of it is recorded, so the same few generous people get drained and nobody knows who can teach what.

Samaya turns that help into a fair, auditable economy:

| Step | What happens | Where the database does the work |
|---|---|---|
| Join | You get **3 welcome hours** | `trg_member_welcome` writes a WELCOME transaction from the reserve |
| Ask | Post a request: skill, title, 0.5 to 4 hours | `CHECK` on hours and title, `trg_request_affordable` stops you promising more time than you own |
| Offer | Someone who teaches that skill accepts | `trg_session_validate` (open, not yours, helper teaches it), `trg_session_matched`, partial unique index |
| Confirm | The learner confirms the session happened | **One UPDATE** fires `trg_session_complete_pay`: 1 txn + 2 ledger legs + request closed |
| Rate | Both people review each other | `CHECK (stars 1–5)`, `UNIQUE (session, reviewer)`, `trg_review_validate` |
| Audit | Σ of every ledger leg is always exactly **0** | `v_integrity_problems` must always be empty |

Nobody can go below **−2 hours** (`trg_ledger_overdraft`). Balances are **never stored**; the view `v_balance` derives them from the ledger.

## Why this scores as a DBMS project, not a CRUD app

| DBMS concept | Where to see it live |
|---|---|
| ER model, 11 tables, BCNF, functional dependencies | **Schema** page (interactive ER diagram + Normalisation tab) |
| PK, FK (`RESTRICT` / `CASCADE`), `UNIQUE`, `CHECK`, `NOT NULL`, defaults | Schema → Tables; SQL Lab → **Break it** |
| **10 triggers**, including cascades (trigger → insert → trigger) | **DB X-ray** drawer after any action |
| **8 views** (derived data, never stored) | Schema → Views; Dashboard; Ledger |
| Transactions: `BEGIN` / `COMMIT` / `ROLLBACK`, atomicity | Ledger → Gift 50 h (refused, rolled back); Break it → Overdraft |
| Isolation (no double booking) | Break it → "Two helpers grab the same request" |
| Joins (6-table, self-join), GROUP BY / HAVING | SQL Lab 1–2 |
| Nested + correlated subqueries, EXISTS / NOT EXISTS | SQL Lab 3–4 |
| Set operations (`EXCEPT`), `UNION ALL` | SQL Lab 5; Dashboard activity feed |
| Window functions: `SUM() OVER`, `RANK() OVER (PARTITION BY)` | SQL Lab 6–7; Ledger running balance; Leaderboard |
| Recursive CTE (graph traversal with cycle guard) | **Kindness Chain** page; SQL Lab 8 |
| Relational division (double `NOT EXISTS`) | SQL Lab 11 |
| UPSERT (`INSERT … ON CONFLICT DO UPDATE`) | Community → Teach a skill |
| Indexes + `EXPLAIN QUERY PLAN`, partial unique index | SQL Lab 13; Schema → Indexes |
| Read-only connection (privileges) | SQL Lab → Console: try `DELETE FROM ledger_entry;` |

## The signature feature: DB X-ray

Every action you take opens a drawer at the bottom of the screen that shows **the exact SQL statements that ran, in order, with timings**, plus **every rule the database applied**: which triggers were checked, which fired (and what they wrote), and which one refused the action. Database theory becomes something the examiner can watch.

![X-ray after confirming a session](docs/screenshots/pay_trigger_xray.jpg)

## Pages

| Page | What it shows |
|---|---|
| **Dashboard** | Your time card with balance sparkline, community stats, weekly hours chart, ledger health, most-wanted skills, live activity |
| **Marketplace** | Open requests with filters; ask for help with a live wallet preview; offer help; best-match ranking |
| **Sessions** | Confirm and pay (the trigger moment), cancel, rate with stars |
| **Ledger** | Bank statement with running balance, gift form (explicit transaction), bank-wide audit |
| **Community** | Leaderboard (`RANK()`), departments, join as a new member, teach a skill (UPSERT) |
| **Kindness Chain** | Radial graph of who your help reached, up to 3 hops (recursive CTE) |
| **SQL Lab** | 14 showcase queries, 10 "Break it" attacks, read-only SQL console |
| **Schema** | ER diagram, live table / trigger / view / index definitions from `sqlite_master`, normalisation |
| **Demo Tour** | 7-minute presenter script with a countdown timer, likely viva questions, rubric map |

Switch **Acting as** (top right) to become any member: it is a multi-user system on one screen.

## Files

```
Samaya_DBMS_Project/
├── server.js            HTTP server + JSON API + SQL Lab + Break-it + X-ray (Node built-ins only)
├── db/
│   ├── schema.sql       11 tables, 6 indexes, 10 triggers, 8 views: the heart of the project
│   ├── seed.js          event simulation that fills 2 months of activity through the real triggers
│   └── samaya.db        created on first run (git-ignored)
├── public/
│   ├── index.html       app shell
│   ├── styles.css       design system, light + dark
│   └── app.js           single-page app (no frameworks)
└── docs/
    ├── REPORT.md        project report: ER, schema, normalisation, triggers, queries, testing
    ├── DEMO_SCRIPT.md   7-minute demo, who says what, rubric map, backup plan
    ├── VIVA.md          45 likely viva questions with answers
    └── screenshots/
```

## Tech choices (and why)

- **SQLite through Node's built-in `node:sqlite`**: a real ACID relational database with triggers, views, CTEs and window functions, and zero installation, so the demo cannot fail because a database server didn't start.
- **No npm packages and no CDN**: the whole project is about 2,400 lines you can read, and it runs offline in a lab.
- **All business rules in SQL**: the JavaScript only sends statements; the database decides what is allowed.

All people in the demo data are fictional.
