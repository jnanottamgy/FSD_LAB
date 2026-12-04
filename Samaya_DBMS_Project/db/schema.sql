-- =====================================================================
--  SAMAYA: the campus time bank            (schema for SQLite 3.40+)
--  11 tables, 6 indexes, 10 triggers, 8 views
--  One hour of help = one time credit. Every credit is a double-entry
--  ledger row, and the rules of the bank live INSIDE the database as
--  constraints, triggers and views, not in the app.
-- =====================================================================
PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------- TABLES
CREATE TABLE department (
  dept_id   INTEGER PRIMARY KEY,
  code      TEXT NOT NULL UNIQUE CHECK (length(code) BETWEEN 2 AND 6),
  name      TEXT NOT NULL
);

CREATE TABLE member (
  member_id  INTEGER PRIMARY KEY,
  roll_no    TEXT UNIQUE,                                   -- NULL only for the system reserve
  full_name  TEXT NOT NULL CHECK (length(full_name) >= 3),
  email      TEXT UNIQUE CHECK (email IS NULL OR email LIKE '%_@_%._%'),
  dept_id    INTEGER REFERENCES department(dept_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  year       INTEGER CHECK (year BETWEEN 1 AND 4),
  is_system  INTEGER NOT NULL DEFAULT 0 CHECK (is_system IN (0, 1)),
  bio        TEXT,
  joined_at  TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (is_system = 1 OR (roll_no IS NOT NULL AND dept_id IS NOT NULL AND year IS NOT NULL))
);

CREATE TABLE category (
  category_id INTEGER PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  color       TEXT NOT NULL CHECK (color LIKE '#%')
);

CREATE TABLE skill (
  skill_id    INTEGER PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  category_id INTEGER NOT NULL REFERENCES category(category_id) ON DELETE RESTRICT
);

-- M:N  member <-> skill  ("I can teach this")
CREATE TABLE member_skill (
  member_id INTEGER NOT NULL REFERENCES member(member_id) ON DELETE CASCADE,
  skill_id  INTEGER NOT NULL REFERENCES skill(skill_id)   ON DELETE CASCADE,
  level     TEXT NOT NULL CHECK (level IN ('Beginner', 'Intermediate', 'Expert')),
  PRIMARY KEY (member_id, skill_id)
);

CREATE TABLE help_request (
  request_id   INTEGER PRIMARY KEY,
  requester_id INTEGER NOT NULL REFERENCES member(member_id),
  skill_id     INTEGER NOT NULL REFERENCES skill(skill_id),
  title        TEXT NOT NULL CHECK (length(title) BETWEEN 5 AND 80),
  details      TEXT,
  hours        REAL NOT NULL CHECK (hours > 0 AND hours <= 4 AND hours * 2 = CAST(hours * 2 AS INTEGER)),
  status       TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'MATCHED', 'COMPLETED', 'CANCELLED')),
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE session (
  session_id   INTEGER PRIMARY KEY,
  request_id   INTEGER NOT NULL REFERENCES help_request(request_id),
  helper_id    INTEGER NOT NULL REFERENCES member(member_id),
  scheduled_at TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED')),
  completed_at TEXT,
  CHECK ((status = 'COMPLETED') = (completed_at IS NOT NULL))
);

-- one money movement = one txn row + exactly two ledger legs that sum to 0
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

CREATE TABLE review (
  review_id   INTEGER PRIMARY KEY,
  session_id  INTEGER NOT NULL REFERENCES session(session_id),
  reviewer_id INTEGER NOT NULL REFERENCES member(member_id),
  reviewee_id INTEGER NOT NULL REFERENCES member(member_id),
  stars       INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (session_id, reviewer_id),
  CHECK (reviewer_id <> reviewee_id)
);

-- written only by triggers, so the app can show which rule fired
CREATE TABLE audit_log (
  log_id       INTEGER PRIMARY KEY,
  trigger_name TEXT NOT NULL,
  table_name   TEXT NOT NULL,
  action       TEXT NOT NULL,
  detail       TEXT,
  at           TEXT NOT NULL DEFAULT (datetime('now'))
);

-- --------------------------------------------------------------- INDEXES
CREATE INDEX ix_ledger_member         ON ledger_entry (member_id, created_at);
CREATE INDEX ix_ledger_txn            ON ledger_entry (txn_id);
CREATE INDEX ix_request_status_skill  ON help_request (status, skill_id);
CREATE INDEX ix_session_helper        ON session (helper_id, status);
CREATE INDEX ix_review_reviewee       ON review (reviewee_id);
-- partial unique index: a request can have many cancelled sessions but only ONE live one
CREATE UNIQUE INDEX ux_live_session   ON session (request_id) WHERE status <> 'CANCELLED';

-- -------------------------------------------------------------- TRIGGERS
-- T1  Consistency: nobody (except the reserve) may go below -2 hours
CREATE TRIGGER trg_ledger_overdraft
BEFORE INSERT ON ledger_entry
WHEN NEW.amount < 0
 AND (SELECT is_system FROM member WHERE member_id = NEW.member_id) = 0
 AND (SELECT COALESCE(SUM(amount), 0) FROM ledger_entry WHERE member_id = NEW.member_id) + NEW.amount < -2
BEGIN
  SELECT RAISE(ABORT, 'Overdraft refused: a member cannot go below -2 hours');
END;

-- T2  New member gets 3 welcome hours, paid by the reserve (double entry)
CREATE TRIGGER trg_member_welcome
AFTER INSERT ON member
WHEN NEW.is_system = 0
BEGIN
  INSERT INTO txn (kind, memo, created_at)
  VALUES ('WELCOME', 'Welcome credits for ' || NEW.full_name, NEW.joined_at);
  INSERT INTO ledger_entry (txn_id, member_id, amount, created_at)
  VALUES ((SELECT MAX(txn_id) FROM txn), (SELECT member_id FROM member WHERE is_system = 1), -3, NEW.joined_at);
  INSERT INTO ledger_entry (txn_id, member_id, amount, created_at)
  VALUES ((SELECT MAX(txn_id) FROM txn), NEW.member_id, 3, NEW.joined_at);
  INSERT INTO audit_log (trigger_name, table_name, action, detail, at)
  VALUES ('trg_member_welcome', 'ledger_entry', 'INSERT', '+3 h welcome credits for ' || NEW.full_name, NEW.joined_at);
END;

-- T3  Business rules for accepting a request
CREATE TRIGGER trg_session_validate
BEFORE INSERT ON session
BEGIN
  SELECT CASE
    WHEN (SELECT status FROM help_request WHERE request_id = NEW.request_id) IS NOT 'OPEN'
      THEN RAISE(ABORT, 'This request is no longer open')
    WHEN NEW.helper_id = (SELECT requester_id FROM help_request WHERE request_id = NEW.request_id)
      THEN RAISE(ABORT, 'You cannot accept your own request')
    WHEN NOT EXISTS (SELECT 1 FROM member_skill ms JOIN help_request r ON r.skill_id = ms.skill_id
                     WHERE r.request_id = NEW.request_id AND ms.member_id = NEW.helper_id)
      THEN RAISE(ABORT, 'The helper does not teach this skill')
  END;
END;

-- T4  Accepting a request marks it MATCHED
CREATE TRIGGER trg_session_matched
AFTER INSERT ON session
BEGIN
  UPDATE help_request SET status = 'MATCHED' WHERE request_id = NEW.request_id;
  INSERT INTO audit_log (trigger_name, table_name, action, detail, at)
  VALUES ('trg_session_matched', 'help_request', 'UPDATE',
          'Request #' || NEW.request_id || ' is now MATCHED with ' ||
          (SELECT full_name FROM member WHERE member_id = NEW.helper_id), datetime('now'));
END;

-- T5  Finished sessions are final
CREATE TRIGGER trg_session_final
BEFORE UPDATE OF status ON session
WHEN OLD.status <> 'SCHEDULED'
BEGIN
  SELECT RAISE(ABORT, 'Completed or cancelled sessions cannot be changed');
END;

-- T6  Completing a session PAYS for it: one txn, two ledger legs, request closed.
--     All inside the same statement: if the overdraft trigger refuses, nothing happens.
CREATE TRIGGER trg_session_complete_pay
AFTER UPDATE OF status ON session
WHEN NEW.status = 'COMPLETED' AND OLD.status = 'SCHEDULED'
BEGIN
  INSERT INTO txn (kind, session_id, memo, created_at)
  SELECT 'SESSION', NEW.session_id, 'Session #' || NEW.session_id || ': ' || r.title, NEW.completed_at
  FROM help_request r WHERE r.request_id = NEW.request_id;

  INSERT INTO ledger_entry (txn_id, member_id, amount, created_at)
  SELECT t.txn_id, r.requester_id, -r.hours, NEW.completed_at
  FROM txn t JOIN help_request r ON r.request_id = NEW.request_id
  WHERE t.session_id = NEW.session_id;

  INSERT INTO ledger_entry (txn_id, member_id, amount, created_at)
  SELECT t.txn_id, NEW.helper_id, r.hours, NEW.completed_at
  FROM txn t JOIN help_request r ON r.request_id = NEW.request_id
  WHERE t.session_id = NEW.session_id;

  UPDATE help_request SET status = 'COMPLETED' WHERE request_id = NEW.request_id;

  INSERT INTO audit_log (trigger_name, table_name, action, detail, at)
  SELECT 'trg_session_complete_pay', 'ledger_entry', 'INSERT',
         r.hours || ' h moved from ' || rq.full_name || ' to ' || hp.full_name || ' (txn + 2 ledger legs)', NEW.completed_at
  FROM help_request r JOIN member rq ON rq.member_id = r.requester_id
  JOIN member hp ON hp.member_id = NEW.helper_id
  WHERE r.request_id = NEW.request_id;
END;

-- T7  Cancelling a session puts the request back on the market
CREATE TRIGGER trg_session_cancel
AFTER UPDATE OF status ON session
WHEN NEW.status = 'CANCELLED' AND OLD.status = 'SCHEDULED'
BEGIN
  UPDATE help_request SET status = 'OPEN' WHERE request_id = NEW.request_id;
  INSERT INTO audit_log (trigger_name, table_name, action, detail, at)
  VALUES ('trg_session_cancel', 'help_request', 'UPDATE', 'Request #' || NEW.request_id || ' is OPEN again', datetime('now'));
END;

-- T8  Only the two people in a completed session may review each other
CREATE TRIGGER trg_review_validate
BEFORE INSERT ON review
BEGIN
  SELECT CASE
    WHEN (SELECT status FROM session WHERE session_id = NEW.session_id) IS NOT 'COMPLETED'
      THEN RAISE(ABORT, 'Only completed sessions can be reviewed')
    WHEN NEW.reviewer_id NOT IN (SELECT r.requester_id FROM session s JOIN help_request r USING (request_id) WHERE s.session_id = NEW.session_id
                                 UNION SELECT helper_id FROM session WHERE session_id = NEW.session_id)
      THEN RAISE(ABORT, 'Only the two people in this session can review it')
    WHEN NEW.reviewee_id NOT IN (SELECT r.requester_id FROM session s JOIN help_request r USING (request_id) WHERE s.session_id = NEW.session_id
                                 UNION SELECT helper_id FROM session WHERE session_id = NEW.session_id)
      THEN RAISE(ABORT, 'You can only review the other person in this session')
  END;
END;

-- T9  A matched request can't be edited behind the helper's back
CREATE TRIGGER trg_request_lock
BEFORE UPDATE OF hours, skill_id, title ON help_request
WHEN OLD.status <> 'OPEN'
BEGIN
  SELECT RAISE(ABORT, 'A matched request cannot be edited');
END;

-- T10  Consistency at request time: you cannot promise more time than you own.
--      balance - hours already promised (OPEN/MATCHED requests) - this request >= -2
CREATE TRIGGER trg_request_affordable
BEFORE INSERT ON help_request
WHEN (SELECT COALESCE(SUM(amount), 0) FROM ledger_entry WHERE member_id = NEW.requester_id)
   - (SELECT COALESCE(SUM(hours), 0) FROM help_request
      WHERE requester_id = NEW.requester_id AND status IN ('OPEN', 'MATCHED'))
   - NEW.hours < -2
BEGIN
  SELECT RAISE(ABORT, 'Not enough time credit: balance minus hours already promised would go below -2 h. Help someone first!');
END;

-- ----------------------------------------------------------------- VIEWS
CREATE VIEW v_balance AS
SELECT m.member_id, m.full_name, ROUND(COALESCE(SUM(l.amount), 0), 2) AS balance
FROM member m LEFT JOIN ledger_entry l ON l.member_id = m.member_id
GROUP BY m.member_id, m.full_name;

-- what a member owns, what they have promised to pay, and what is left to spend
CREATE VIEW v_wallet AS
SELECT b.member_id, b.full_name, b.balance,
       COALESCE((SELECT SUM(r.hours) FROM help_request r
                 WHERE r.requester_id = b.member_id AND r.status IN ('OPEN', 'MATCHED')), 0) AS promised,
       ROUND(b.balance - COALESCE((SELECT SUM(r.hours) FROM help_request r
                 WHERE r.requester_id = b.member_id AND r.status IN ('OPEN', 'MATCHED')), 0), 2) AS available
FROM v_balance b;

CREATE VIEW v_session_detail AS
SELECT s.session_id, s.status, s.scheduled_at, s.completed_at,
       r.request_id, r.title, r.hours, sk.skill_id, sk.name AS skill, c.name AS category, c.color,
       rq.member_id AS requester_id, rq.full_name AS requester,
       hp.member_id AS helper_id, hp.full_name AS helper
FROM session s
JOIN help_request r ON r.request_id = s.request_id
JOIN skill sk       ON sk.skill_id = r.skill_id
JOIN category c     ON c.category_id = sk.category_id
JOIN member rq      ON rq.member_id = r.requester_id
JOIN member hp      ON hp.member_id = s.helper_id;

CREATE VIEW v_member_stats AS
SELECT m.member_id, m.full_name, m.roll_no, d.code AS dept, m.year,
       COALESCE((SELECT SUM(hours) FROM v_session_detail v WHERE v.helper_id = m.member_id AND v.status = 'COMPLETED'), 0)    AS hours_given,
       COALESCE((SELECT SUM(hours) FROM v_session_detail v WHERE v.requester_id = m.member_id AND v.status = 'COMPLETED'), 0) AS hours_received,
       (SELECT COUNT(*) FROM v_session_detail v WHERE v.helper_id = m.member_id AND v.status = 'COMPLETED') AS sessions_given,
       (SELECT ROUND(AVG(stars), 2) FROM review WHERE reviewee_id = m.member_id) AS avg_rating,
       (SELECT COUNT(*) FROM review WHERE reviewee_id = m.member_id)            AS reviews,
       b.balance
FROM member m
JOIN department d ON d.dept_id = m.dept_id
JOIN v_balance b  ON b.member_id = m.member_id
WHERE m.is_system = 0;

-- karma = 10 per hour given + rating weight; RANK() leaves gaps on ties
CREATE VIEW v_leaderboard AS
SELECT RANK() OVER (ORDER BY karma DESC) AS rank, x.*
FROM (SELECT s.*, ROUND(s.hours_given * 10 + COALESCE(s.avg_rating, 0) * s.reviews, 1) AS karma
      FROM v_member_stats s) x;

CREATE VIEW v_skill_market AS
SELECT s.skill_id, s.name AS skill, c.name AS category, c.color,
       (SELECT COUNT(*) FROM member_skill ms WHERE ms.skill_id = s.skill_id)                      AS supply,
       (SELECT COUNT(*) FROM help_request r WHERE r.skill_id = s.skill_id AND r.status = 'OPEN')  AS open_demand,
       (SELECT COUNT(*) FROM help_request r WHERE r.skill_id = s.skill_id)                        AS total_demand
FROM skill s JOIN category c ON c.category_id = s.category_id;

CREATE VIEW v_open_requests AS
SELECT r.request_id, r.title, r.details, r.hours, r.created_at,
       s.skill_id, s.name AS skill, c.category_id, c.name AS category, c.color,
       m.member_id AS requester_id, m.full_name AS requester, d.code AS dept
FROM help_request r
JOIN skill s      ON s.skill_id = r.skill_id
JOIN category c   ON c.category_id = s.category_id
JOIN member m     ON m.member_id = r.requester_id
JOIN department d ON d.dept_id = m.dept_id
WHERE r.status = 'OPEN';

-- integrity audit: must ALWAYS be empty (every txn has 2 legs summing to 0)
CREATE VIEW v_integrity_problems AS
SELECT t.txn_id, t.kind, ROUND(COALESCE(SUM(l.amount), 0), 6) AS net, COUNT(l.entry_id) AS legs
FROM txn t LEFT JOIN ledger_entry l ON l.txn_id = t.txn_id
GROUP BY t.txn_id, t.kind
HAVING net <> 0 OR legs <> 2;
