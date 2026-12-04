# Demo script: 7 minutes to full marks

Two roles: the **Driver** clicks, the **Speaker** talks. Swap halfway if the examiner wants to hear both of you. The same script is built into the app: open **Demo Tour** and press **Start** on the timer.

## 10 minutes before you present

1. Close everything else. Open a terminal in `Samaya_DBMS_Project` and run `node server.js`.
2. Open `http://localhost:4000` in Chrome or Edge, full screen (F11). Zoom to 90% if the projector is small.
3. Click **Reset demo data** (sidebar, bottom). This restores the story the script relies on.
4. Check that **Acting as** says **Aarav Nair · CSE**.
5. Pick light or dark mode (moon button, top right). Light mode reads better on projectors.
6. Keep `db/schema.sql` open in an editor in a second window, in case they ask to see code.

## The script

| Time | Page | Driver does | Speaker says |
|---|---|---|---|
| 0:00 | Dashboard | Nothing yet. Point at the time card. | "Students help each other every day, but nobody keeps score. **Samaya** is a campus time bank: one hour of help earns one time credit. Everyone starts with 3 hours. Every credit is a row in a **double-entry ledger**, and every rule of the bank lives **inside the database**." |
| 0:45 | Schema | Scroll the ER diagram. Click `ledger_entry`, then the **Normalisation** tab. | "11 tables in BCNF. A money movement is one `txn` with exactly two `ledger_entry` legs, minus for the payer and plus for the receiver. We **never store a balance**: a view derives it, so it can never drift. 10 triggers, 8 views, 6 indexes." |
| 1:45 | Marketplace | Change **Acting as** to someone else and back. Pick 2 hours in **Ask for help** and point at the wallet preview. Post a request. Then **Offer help** on Yash's "Pandas groupby" request and confirm. | "It is multi-user. Watch the wallet: you cannot promise more time than you own. A trigger checks that again inside the database. Now I'll offer help…" Open the X-ray: "…here is the exact INSERT, the validation trigger that checked it, and the trigger that marked the request MATCHED." |
| 2:45 | Sessions | Click **Confirm & pay 2 h** on "Figma basics". Confetti. The X-ray opens. | "This is the key moment. **One UPDATE statement.** The trigger `trg_session_complete_pay` writes a transaction, two ledger legs and closes the request, and the overdraft trigger checks each leg. Five writes, all atomic. Balance went from 16.5 to 14.5." |
| 3:45 | Ledger | Point at the running balance. Type **50** in Gift hours, **Send gift**: refused. Then type **1**: sent. | "Running balance is a window function, `SUM() OVER (ORDER BY …)`. A 50-hour gift is refused by `trg_ledger_overdraft`, and the whole transaction rolls back: the `txn` row inserted first disappears too. That is **atomicity**. The audit shows the sum of every leg in the bank is exactly 0." |
| 4:45 | SQL Lab → Break it | Click **Gift more hours**, **Two helpers grab the same request**, **Delete a department**, **6-star review**. | "We tried to break our own bank. Every attack runs for real, is refused by a named rule (trigger, CHECK, FOREIGN KEY, UNIQUE) and is rolled back. Two helpers can't book the same request: that is **isolation**." |
| 5:45 | Kindness Chain, then SQL Lab | Show the graph. In SQL Lab run **11 Members who can teach in every category** and **05 Unmet demand**. | "Your help travels: Aarav helped 9 people who helped others. That is a **recursive CTE** with a cycle guard. Relational division finds who can teach in **every** category (double NOT EXISTS), and EXCEPT finds skills people want but nobody teaches." |
| 6:30 | SQL Lab | Run **13 Is my index used?**. Open **Console**, choose "Try to delete the ledger". | "`EXPLAIN QUERY PLAN` shows `SEARCH … USING INDEX`, not a full scan. And the console runs on a **read-only connection**: even DELETE is refused. Thank you. Ask us to break it!" |

## If something goes wrong

- **Wrong data or a step already done**: click **Reset demo data**. Everything is regenerated in about a second.
- **"Cannot reach the server"**: the terminal was closed. Run `node server.js` again and refresh.
- **Port already in use**: in PowerShell, `$env:PORT=5000; node server.js`, then open `http://localhost:5000`.
- **Node too old** (the server prints a message): install Node 22 LTS or newer.

## Rubric map (25 marks)

| Typical criterion | Show this | Proof on screen |
|---|---|---|
| Problem statement and originality | Dashboard + the time-bank idea | Time card, live activity |
| ER diagram, relational schema | Schema page | Interactive ER, live columns from `sqlite_master` |
| Normalisation | Schema → Normalisation | FDs, 1NF→BCNF, "why no balance column" |
| DDL and constraints | Break it: 6 stars, FK, hours | Refused with the constraint's own error |
| DML, transactions, ACID | Confirm & pay, Gift 50 h | X-ray shows BEGIN … COMMIT / ROLLBACK |
| Triggers | Every action | X-ray: checked ✓, fired ⚡, refused ✗ |
| Views | Schema → Views | 8 views drive the dashboard and ledger |
| Complex queries | SQL Lab 1–14 | Joins, subqueries, EXCEPT, window functions, recursive CTE, division |
| Indexing and optimisation | SQL Lab 13 | `SEARCH … USING INDEX ix_ledger_member` |
| Front end and connectivity | The whole app | 9 pages, every one backed by live SQL |
| Presentation and viva | This script + `VIVA.md` | 7 minutes, then questions |

## One-line answers to keep ready

- **Why SQLite?** Real ACID database with triggers, views, CTEs and window functions, built into Node, so it needs zero setup and cannot fail in the lab. The SQL is standard and ports to MySQL or PostgreSQL.
- **Where are the stored procedures?** SQLite has none, so our business logic lives in **triggers**, which are stored programs that run inside the database. The MySQL equivalent is shown in `VIVA.md`.
- **What happens if two people accept the same request at the same moment?** SQLite serialises writers, the first insert marks the request MATCHED, and the second is refused by `trg_session_validate`. The partial unique index `ux_live_session` is a second safety net.
