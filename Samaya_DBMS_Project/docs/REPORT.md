# Samaya: A Campus Time Bank
### DBMS Mini-Project Report

| | |
|---|---|
| **Team** | *Name (USN)*, *Name (USN)* |
| **Guide** | *Name, Designation* |
| **Course** | Database Management Systems |
| **Stack** | SQLite 3 (via Node.js `node:sqlite`), Node.js HTTP server, HTML/CSS/JavaScript |

---

## 1. Abstract

Samaya ("time") is a peer-to-peer skill exchange for a college campus in which **one hour of help earns one time credit**. A student who needs help posts a request; a student who can teach that skill accepts it; when the learner confirms the session, the hours move from learner to helper. Every movement of time is recorded as a **double-entry ledger transaction**: exactly two legs that cancel out, so the sum of all credits in the system is always zero.

The project's central design decision is that **the rules of the bank are enforced by the database itself** through primary, foreign, unique and check constraints, ten triggers, eight views, a partial unique index and explicit transactions, not by application code. The web front end includes a **DB X-ray** panel that displays, for every user action, the SQL statements executed and the triggers and constraints the database applied. The system is demonstrated with about two months of simulated activity generated through the same triggers.

## 2. Introduction

### 2.1 Problem statement
Students constantly help each other with notes, debugging, interview preparation, music and languages, but this help is informal and invisible. A few generous students carry a disproportionate load, newcomers do not know whom to ask, and there is no record of who can teach what.

### 2.2 Objectives
1. Model members, skills, requests, sessions, reviews and a time-credit ledger as a normalised relational schema (BCNF).
2. Enforce every business rule inside the DBMS with constraints, triggers and views, so that no client can violate them.
3. Guarantee financial integrity with double-entry bookkeeping and ACID transactions.
4. Answer real questions with advanced SQL: joins, subqueries, set operations, window functions, recursive queries and relational division.
5. Provide a usable multi-user web interface that makes the database's work visible.

### 2.3 Scope
A single-campus web application for students. Out of scope: authentication (any member can be selected with *Acting as*, which keeps the demo multi-user on one screen), payments in real money, and notifications.

## 3. System design

### 3.1 Architecture

```
 Browser (single-page app: public/index.html, app.js, styles.css)
     │   JSON over HTTP
     ▼
 Node.js server (server.js)        ── read/write connection ──►  SQLite database (db/samaya.db)
     │  • one transaction per action                                 • 11 tables, 6 indexes
     │  • returns SQL log + rules applied (X-ray)                    • 10 triggers, 8 views
     └─ read-only connection (SQL console) ────────────────────►     • audit_log written by triggers
```

### 3.2 Entity–relationship diagram

![ER diagram](screenshots/schema.jpg)

```mermaid
erDiagram
  DEPARTMENT ||--o{ MEMBER : has
  CATEGORY ||--o{ SKILL : groups
  MEMBER ||--o{ MEMBER_SKILL : teaches
  SKILL ||--o{ MEMBER_SKILL : "is taught by"
  MEMBER ||--o{ HELP_REQUEST : asks
  SKILL ||--o{ HELP_REQUEST : "is about"
  HELP_REQUEST ||--o{ SESSION : "is fulfilled by"
  MEMBER ||--o{ SESSION : "helps in"
  SESSION ||--o| TXN : "is paid by"
  TXN ||--|{ LEDGER_ENTRY : "has exactly 2"
  MEMBER ||--o{ LEDGER_ENTRY : owns
  SESSION ||--o{ REVIEW : receives
  MEMBER ||--o{ REVIEW : "writes / receives"
  DEPARTMENT {
    int dept_id PK
    text code UK
    text name
  }
  MEMBER {
    int member_id PK
    text roll_no UK
    text full_name
    text email UK
    int dept_id FK
    int year
    int is_system
  }
  CATEGORY {
    int category_id PK
    text name UK
    text color
  }
  SKILL {
    int skill_id PK
    text name UK
    int category_id FK
  }
  MEMBER_SKILL {
    int member_id PK
    int skill_id PK
    text level
  }
  HELP_REQUEST {
    int request_id PK
    int requester_id FK
    int skill_id FK
    text title
    real hours
    text status
  }
  SESSION {
    int session_id PK
    int request_id FK
    int helper_id FK
    text scheduled_at
    text status
    text completed_at
  }
  TXN {
    int txn_id PK
    text kind
    int session_id FK
    text memo
  }
  LEDGER_ENTRY {
    int entry_id PK
    int txn_id FK
    int member_id FK
    real amount
  }
  REVIEW {
    int review_id PK
    int session_id FK
    int reviewer_id FK
    int reviewee_id FK
    int stars
  }
```

`audit_log` has no foreign keys: it is written only by triggers and records which rule fired.

### 3.3 Relational schema

| Table | Primary key | Foreign keys | Other keys and checks |
|---|---|---|---|
| department | dept_id | | code UNIQUE, length 2–6 |
| member | member_id | dept_id → department (ON DELETE RESTRICT, ON UPDATE CASCADE) | roll_no UNIQUE, email UNIQUE + `LIKE '%_@_%._%'`, year 1–4; table CHECK: non-system members need roll_no, dept and year |
| category | category_id | | name UNIQUE, colour `LIKE '#%'` |
| skill | skill_id | category_id → category (RESTRICT) | name UNIQUE |
| member_skill | (member_id, skill_id) | both CASCADE on delete | level IN (Beginner, Intermediate, Expert) |
| help_request | request_id | requester_id → member, skill_id → skill | title 5–80 chars; hours > 0, ≤ 4, half-hour steps; status IN (OPEN, MATCHED, COMPLETED, CANCELLED) |
| session | session_id | request_id → help_request, helper_id → member | status IN (SCHEDULED, COMPLETED, CANCELLED); `(status = 'COMPLETED') = (completed_at IS NOT NULL)` |
| txn | txn_id | session_id → session (UNIQUE: a session is paid at most once) | kind IN (WELCOME, SESSION, GIFT); `(kind = 'SESSION') = (session_id IS NOT NULL)` |
| ledger_entry | entry_id | txn_id → txn (CASCADE), member_id → member | amount ≠ 0 |
| review | review_id | session_id, reviewer_id, reviewee_id | stars 1–5; UNIQUE (session_id, reviewer_id); reviewer ≠ reviewee |
| audit_log | log_id | | written only by triggers |

## 4. Normalisation

### 4.1 Functional dependencies
```
member_id   → roll_no, full_name, email, dept_id, year, is_system, bio, joined_at
roll_no     → member_id                 email → member_id        (candidate keys)
dept_id     → code, name                code  → dept_id
category_id → name, color               name  → category_id
skill_id    → name, category_id         name  → skill_id
(member_id, skill_id) → level
request_id  → requester_id, skill_id, title, details, hours, status, created_at
session_id  → request_id, helper_id, scheduled_at, status, completed_at
txn_id      → kind, session_id, memo, created_at          session_id → txn_id
entry_id    → txn_id, member_id, amount, created_at
review_id   → session_id, reviewer_id, reviewee_id, stars, comment
(session_id, reviewer_id) → review_id
```

### 4.2 Normal forms
- **1NF.** All attributes are atomic. A member's skills are not stored as a list; they are rows of `member_skill`.
- **2NF.** The only composite primary key is `member_skill(member_id, skill_id)`; its only non-key attribute `level` depends on the whole key.
- **3NF.** There are no transitive dependencies on the key: `member` stores `dept_id`, not the department name; `help_request` stores `skill_id`, not the category.
- **BCNF.** In every non-trivial FD above, the determinant is a candidate key (for example `roll_no`, `email` and `code` are declared UNIQUE). The schema is therefore in BCNF.

### 4.3 Derived data is never stored
A member's balance is a derived attribute. Storing it would create an **update anomaly**: every payment would have to change the ledger *and* the balance, and one missed update would corrupt the bank permanently. Samaya computes balances on demand with the view `v_balance` (SUM of ledger legs), and the composite index `ix_ledger_member(member_id, created_at)` keeps that fast. The same reasoning applies to ratings, hours given and ranks (views `v_member_stats`, `v_leaderboard`).

## 5. Implementation

### 5.1 Double-entry ledger
```sql
CREATE TABLE txn (
  txn_id     INTEGER PRIMARY KEY,
  kind       TEXT NOT NULL CHECK (kind IN ('WELCOME', 'SESSION', 'GIFT')),
  session_id INTEGER UNIQUE REFERENCES session(session_id),   -- a session is paid at most once
  memo       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK ((kind = 'SESSION') = (session_id IS NOT NULL))
);
CREATE TABLE ledger_entry (
  entry_id   INTEGER PRIMARY KEY,
  txn_id     INTEGER NOT NULL REFERENCES txn(txn_id) ON DELETE CASCADE,
  member_id  INTEGER NOT NULL REFERENCES member(member_id),
  amount     REAL NOT NULL CHECK (amount <> 0),
  created_at TEXT NOT NULL
);
```
Invariant: every `txn` has exactly two legs whose amounts sum to zero. It is checked by the view `v_integrity_problems`, which must always be empty.

### 5.2 Triggers (business rules inside the database)

| # | Trigger | Event | Rule |
|---|---|---|---|
| T1 | `trg_ledger_overdraft` | BEFORE INSERT ON ledger_entry | No member (except the reserve) may go below −2 hours |
| T2 | `trg_member_welcome` | AFTER INSERT ON member | New member receives 3 h from the reserve: one WELCOME txn, two legs, audit row |
| T3 | `trg_session_validate` | BEFORE INSERT ON session | Request must be OPEN; helper ≠ requester; helper must teach the skill |
| T4 | `trg_session_matched` | AFTER INSERT ON session | Request becomes MATCHED; audit row |
| T5 | `trg_session_final` | BEFORE UPDATE OF status ON session | COMPLETED and CANCELLED sessions are final |
| T6 | `trg_session_complete_pay` | AFTER UPDATE OF status ON session | On completion: SESSION txn, learner −h, helper +h, request COMPLETED, audit row |
| T7 | `trg_session_cancel` | AFTER UPDATE OF status ON session | On cancellation the request is OPEN again |
| T8 | `trg_review_validate` | BEFORE INSERT ON review | Only completed sessions; only the two participants can review each other |
| T9 | `trg_request_lock` | BEFORE UPDATE OF hours, skill_id, title ON help_request | A matched request cannot be edited behind the helper's back |
| T10 | `trg_request_affordable` | BEFORE INSERT ON help_request | balance − hours already promised − new hours ≥ −2 |

T6 is the heart of the system: **a single `UPDATE session SET status = 'COMPLETED'` produces five writes** (txn, two ledger legs, request status, audit), and each ledger leg is itself checked by T1. Because a statement in SQLite is atomic, if T1 refuses either leg the whole UPDATE, including the txn row and the status change, is undone.

```sql
CREATE TRIGGER trg_session_complete_pay
AFTER UPDATE OF status ON session
WHEN NEW.status = 'COMPLETED' AND OLD.status = 'SCHEDULED'
BEGIN
  INSERT INTO txn (kind, session_id, memo, created_at)
  SELECT 'SESSION', NEW.session_id, 'Session #' || NEW.session_id || ': ' || r.title, NEW.completed_at
  FROM help_request r WHERE r.request_id = NEW.request_id;
  INSERT INTO ledger_entry (txn_id, member_id, amount, created_at)           -- learner pays
  SELECT t.txn_id, r.requester_id, -r.hours, NEW.completed_at
  FROM txn t JOIN help_request r ON r.request_id = NEW.request_id WHERE t.session_id = NEW.session_id;
  INSERT INTO ledger_entry (txn_id, member_id, amount, created_at)           -- helper earns
  SELECT t.txn_id, NEW.helper_id, r.hours, NEW.completed_at
  FROM txn t JOIN help_request r ON r.request_id = NEW.request_id WHERE t.session_id = NEW.session_id;
  UPDATE help_request SET status = 'COMPLETED' WHERE request_id = NEW.request_id;
  -- + one audit_log row
END;
```

### 5.3 Views

| View | Purpose |
|---|---|
| `v_balance` | Balance per member = SUM of ledger legs (LEFT JOIN keeps members with no legs) |
| `v_wallet` | Balance, hours promised to open/matched requests, and what is free to spend |
| `v_session_detail` | Session joined with request, skill, category, requester and helper |
| `v_member_stats` | Hours given/received, sessions, average rating, review count, balance |
| `v_leaderboard` | Karma score and `RANK() OVER (ORDER BY karma DESC)` |
| `v_skill_market` | Supply (teachers) vs open and total demand for each skill |
| `v_open_requests` | The marketplace feed |
| `v_integrity_problems` | Transactions whose legs ≠ 2 or do not sum to 0 (must be empty) |

### 5.4 Indexes

| Index | Columns | Used by |
|---|---|---|
| `ix_ledger_member` | ledger_entry(member_id, created_at) | Balances and statements (verified with EXPLAIN QUERY PLAN) |
| `ix_ledger_txn` | ledger_entry(txn_id) | Integrity audit, counterparty lookup |
| `ix_request_status_skill` | help_request(status, skill_id) | Marketplace and unmet-demand queries |
| `ix_session_helper` | session(helper_id, status) | Helper workload in matchmaking |
| `ix_review_reviewee` | review(reviewee_id) | Ratings |
| `ux_live_session` | session(request_id) **WHERE status <> 'CANCELLED'** | Partial unique index: many cancelled sessions per request, but only one live one |

### 5.5 Transactions and ACID

| Property | How Samaya provides it | Demonstration |
|---|---|---|
| Atomicity | Every API action runs in `BEGIN … COMMIT`; any error triggers `ROLLBACK`. Trigger bodies are part of their statement. | Gift 50 h: the txn row is inserted, the ledger leg is refused, ROLLBACK removes both |
| Consistency | CHECK, FK, UNIQUE, NOT NULL and 10 triggers | Every "Break it" card |
| Isolation | SQLite serialises writers; a second helper sees the request already MATCHED | "Two helpers grab the same request" |
| Durability | SQLite commits to disk before COMMIT returns | Restart the server: data is still there |

The SQL console uses a separate connection opened **read-only**, so even `DELETE` or `DROP` typed there fails with "attempt to write a readonly database".

## 6. Showcase queries (SQL Lab)

| # | Question answered | Concepts |
|---|---|---|
| 1 | Who helped whom, with skill and category | 6-table JOIN, the member table joined twice |
| 2 | Department scoreboard (≥ 3 sessions) | GROUP BY, HAVING, LEFT JOIN, AVG |
| 3 | Helpers above the average | Scalar nested subquery on a view |
| 4 | Skills taught but never requested | Correlated subqueries, EXISTS / NOT EXISTS |
| 5 | Skills people want that nobody teaches | EXCEPT |
| 6 | My bank statement with running balance | `SUM() OVER (ORDER BY …)` |
| 7 | Rank inside each department | `RANK() OVER (PARTITION BY …)` |
| 8 | Kindness chain: who your help reached in 3 hops | `WITH RECURSIVE`, cycle guard with a path string |
| 9 | Best helper for the newest request | CTE + CASE scoring (level, rating, experience, workload, same department) |
| 10 | Hours exchanged per week | `strftime` + GROUP BY |
| 11 | Members who can teach in every category | Relational division with double NOT EXISTS |
| 12 | Whole-bank integrity audit | Scalar subqueries over views |
| 13 | Is my index used? | `EXPLAIN QUERY PLAN` → `SEARCH ledger_entry USING INDEX ix_ledger_member` |
| 14 | Leaderboard | View with a window function |

Example (relational division, query 11):
```sql
SELECT m.full_name, d.code AS dept
FROM member m JOIN department d ON d.dept_id = m.dept_id
WHERE m.is_system = 0 AND NOT EXISTS (
  SELECT 1 FROM category c
  WHERE NOT EXISTS (
    SELECT 1 FROM member_skill ms JOIN skill s ON s.skill_id = ms.skill_id
    WHERE ms.member_id = m.member_id AND s.category_id = c.category_id));
```

Example (recursive CTE, query 8):
```sql
WITH RECURSIVE helped(helper, helpee) AS (
  SELECT DISTINCT s.helper_id, r.requester_id
  FROM session s JOIN help_request r ON r.request_id = s.request_id
  WHERE s.status = 'COMPLETED'
),
chain(member_id, depth, path, names) AS (
  SELECT :me, 0, '/' || :me || '/', (SELECT full_name FROM member WHERE member_id = :me)
  UNION ALL
  SELECT h.helpee, c.depth + 1, c.path || h.helpee || '/', c.names || ' → ' || m.full_name
  FROM chain c JOIN helped h ON h.helper = c.member_id JOIN member m ON m.member_id = h.helpee
  WHERE c.depth < 3 AND instr(c.path, '/' || h.helpee || '/') = 0
)
SELECT depth, names AS chain FROM chain WHERE depth > 0 ORDER BY depth, chain;
```

## 7. Front end

A single-page application in plain HTML, CSS and JavaScript with nine pages: Dashboard, Marketplace, Sessions, Ledger, Community, Kindness Chain, SQL Lab, Schema and Demo Tour. Charts and the ER diagram are hand-drawn SVG, so nothing is loaded from the internet.

The **DB X-ray** drawer is the project's signature feature. After every action it lists the SQL statements in order with row counts and timings, and the rules the database applied: ✓ validation triggers that were checked and passed, ⚡ triggers that fired (with what they wrote) including nested ones, and ✗ the trigger or constraint that refused the action. The server derives this from the trigger definitions in `sqlite_master` and from the rows the triggers wrote to `audit_log`.

## 8. Testing

Each row was executed against the live database (most are one click in **SQL Lab → Break it**, which runs inside a transaction and always rolls back).

| # | Test | Expected | Actual result |
|---|---|---|---|
| 1 | Gift more hours than you own | Refused, nothing saved | `Overdraft refused: a member cannot go below -2 hours` (T1); txn count unchanged after ROLLBACK |
| 2 | Post 4 h requests repeatedly | Refused once promises pass −2 h | `Not enough time credit: …` (T10) |
| 3 | Accept your own request | Refused | `You cannot accept your own request` (T3) |
| 4 | Two helpers accept the same request | Second refused | `This request is no longer open` (T3); `ux_live_session` as a second guard |
| 5 | Offer help for a skill you don't teach | Refused | `The helper does not teach this skill` (T3) |
| 6 | 6-star review | Refused | `CHECK constraint failed: stars BETWEEN 1 AND 5` |
| 7 | Review the same session twice | Refused | `UNIQUE constraint failed: review.session_id, review.reviewer_id` |
| 8 | Delete a department that has members | Refused | `FOREIGN KEY constraint failed` (ON DELETE RESTRICT) |
| 9 | Request 5 h or 1.25 h | Refused | `CHECK constraint failed: hours > 0 AND hours <= 4 AND hours * 2 = CAST(hours * 2 AS INTEGER)` |
| 10 | Title "Hi" | Refused | `CHECK constraint failed: length(title) BETWEEN 5 AND 80` |
| 11 | Change a completed session back | Refused | `Completed or cancelled sessions cannot be changed` (T5) |
| 12 | Insert an unbalanced +50 h ledger leg | Detected | `v_integrity_problems` reports the txn with 3 legs and net 50 |
| 13 | `DELETE FROM ledger_entry` in the console | Refused | `attempt to write a readonly database` |
| 14 | Confirm a session | Paid atomically | 1 txn + 2 legs; learner −2 h, helper +2 h; request COMPLETED; Σ still 0 |
| 15 | Join as a new member | 3 h credited | WELCOME txn written by T2; reserve −3, member +3 |

Data invariants verified after seeding and after every test: Σ(ledger amounts) = 0; `v_integrity_problems` is empty; no member's running balance ever dips below −2; no session completes before it is scheduled; no review precedes its session.

## 9. Screenshots

| | |
|---|---|
| ![Dashboard](screenshots/dashboard.jpg) Dashboard | ![Marketplace](screenshots/marketplace.jpg) Marketplace |
| ![Payment trigger](screenshots/pay_trigger_xray.jpg) Confirm & pay with the X-ray open | ![Break it](screenshots/break_it.jpg) Break it: overdraft refused and rolled back |
| ![Ledger](screenshots/ledger.jpg) Ledger with running balance | ![Kindness chain](screenshots/kindness_chain.jpg) Kindness chain (recursive CTE) |
| ![SQL Lab](screenshots/sql_lab.jpg) SQL Lab | ![Dark mode](screenshots/dashboard_dark.jpg) Dark mode |

## 10. Conclusion and future work

Samaya shows that a database can be the guardian of an application's rules rather than a passive store. Double-entry bookkeeping, trigger cascades and derived views keep the bank provably consistent, and advanced SQL answers questions that matter to students: who can help me, what is missing on campus, and how far kindness travels.

Future work: student login with per-role privileges (GRANT/REVOKE on a server DBMS such as PostgreSQL), session reminders, a mobile layout for the marketplace, and full-text search over requests.

## 11. References

1. R. Elmasri, S. B. Navathe, *Fundamentals of Database Systems*, 7th ed., Pearson.
2. A. Silberschatz, H. F. Korth, S. Sudarshan, *Database System Concepts*, 7th ed., McGraw-Hill.
3. SQLite documentation: CREATE TRIGGER, WITH clause, window functions, partial indexes (sqlite.org/docs.html).
4. Node.js documentation: `node:sqlite` module (nodejs.org/api/sqlite.html).
