// Samaya: the campus time bank. One file, no npm install: Node's built-in http + node:sqlite.
// Run:  node server.js     then open  http://localhost:4000
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');

let DatabaseSync;
try { ({ DatabaseSync } = require('node:sqlite')); } catch (e) {
  console.error('\n  This project needs Node.js 22.13 or newer (it uses the built-in SQLite).');
  console.error('  Your version: ' + process.version + '. Install the LTS from https://nodejs.org and run again.\n');
  process.exit(1);
}
const { seed } = require('./db/seed');

const PORT = Number(process.env.PORT) || 4000;
const HOST = process.env.HOST || '127.0.0.1';                       // only this computer; HOST=0.0.0.0 to share on a LAN
const DB_FILE = path.join(__dirname, 'db', 'samaya.db');
const SCHEMA = fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8');
const PUBLIC = path.join(__dirname, 'public');

let db, ro;
function openDb(fresh) {
  if (db) { db.close(); ro.close(); }
  if (fresh && fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
  const isNew = !fs.existsSync(DB_FILE);
  db = new DatabaseSync(DB_FILE);
  db.exec('PRAGMA foreign_keys = ON;');
  if (isNew) {
    db.exec(SCHEMA);
    seed(db);
    console.log('  Created db/samaya.db with demo data.');
  }
  ro = new DatabaseSync(DB_FILE, { readOnly: true });   // the SQL console can only read
}
openDb(false);

// ------------------------------------------------------------------ helpers
const clean = sql => sql.replace(/^\s*--.*$/gm, '').replace(/\s+/g, ' ').trim();
const pick = (sql, p) => {                               // node:sqlite refuses unused named params
  const out = {};
  for (const m of sql.matchAll(/:(\w+)/g)) if (p && m[1] in p) out[m[1]] = p[m[1]] === undefined ? null : p[m[1]];
  return out;
};
function tracer() {
  const log = [];
  const exec = (kind, sql, p, conn = db) => {
    const t = performance.now();
    let r;
    try { r = conn.prepare(sql)[kind](pick(sql, p)); }
    catch (e) { log.push({ sql: clean(sql), ms: +(performance.now() - t).toFixed(2), error: e.message, rule: blame(e.message) }); throw e; }
    log.push({ sql: clean(sql), ms: +(performance.now() - t).toFixed(2), rows: Array.isArray(r) ? r.length : (r && r.changes !== undefined ? r.changes : 1) });
    return r;
  };
  return {
    log,
    all: (s, p) => exec('all', s, p),
    get: (s, p) => exec('get', s, p),
    run: (s, p) => exec('run', s, p),
    raw: s => { const t = performance.now(); db.exec(s); log.push({ sql: s, ms: +(performance.now() - t).toFixed(2), rows: 0 }); }
  };
}
const lastLog = () => db.prepare('SELECT COALESCE(MAX(log_id), 0) AS id FROM audit_log').get().id;
const firedSince = id => db.prepare('SELECT trigger_name, table_name, action, detail FROM audit_log WHERE log_id > :id ORDER BY log_id').all({ id });
class Refused extends Error { constructor(m, s = 400) { super(m); this.status = s; } }
const columnsOf = (st, rows) => typeof st.columns === 'function' ? st.columns().map(c => c.name) : Object.keys(rows[0] || {});

// ---- X-ray: which rules did a statement touch?  Parsed from the triggers stored in sqlite_master.
function writesOf(sql) {                                  // tables (and columns) a statement or trigger body writes
  const out = [];
  for (const m of sql.matchAll(/\bINSERT\s+INTO\s+(\w+)/gi)) out.push({ event: 'INSERT', table: m[1].toLowerCase() });
  for (const m of sql.matchAll(/\bUPDATE\s+(\w+)\s+SET\s+([\s\S]+?)(?=\bWHERE\b|;|$)/gi))
    out.push({ event: 'UPDATE', table: m[1].toLowerCase(), cols: [...m[2].matchAll(/(\w+)\s*=/g)].map(c => c[1].toLowerCase()) });
  for (const m of sql.matchAll(/\bDELETE\s+FROM\s+(\w+)/gi)) out.push({ event: 'DELETE', table: m[1].toLowerCase() });
  return out;
}
let TRIGGERS = null;
function triggerMeta() {
  if (TRIGGERS) return TRIGGERS;
  TRIGGERS = db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'trigger'").all().map(t => {
    const h = /(BEFORE|AFTER)\s+(INSERT|UPDATE|DELETE)(?:\s+OF\s+([\w\s,]+?))?\s+ON\s+(\w+)/i.exec(t.sql);
    const body = t.sql.slice(t.sql.search(/\bBEGIN\b/i));
    return { name: t.name, timing: h[1].toUpperCase(), event: h[2].toUpperCase(), table: h[4].toLowerCase(),
      cols: h[3] ? h[3].split(',').map(c => c.trim().toLowerCase()) : null,
      guards: /RAISE\s*\(/i.test(body), messages: [...body.matchAll(/RAISE\s*\(\s*ABORT\s*,\s*'([^']+)'/gi)].map(m => m[1]),
      writes: writesOf(body) };
  });
  return TRIGGERS;
}
function blame(msg) {                                     // which rule produced this error?
  const t = triggerMeta().find(t => t.messages.some(m => msg.includes(m)));
  if (t) return t.name;
  const m = /(CHECK|UNIQUE|FOREIGN KEY|NOT NULL|PRIMARY KEY) constraint failed/i.exec(msg);
  if (m) return m[1].toUpperCase() + ' constraint';
  if (/readonly/i.test(msg)) return 'read-only connection';
  return null;
}
function explainRules(statements, fired) {
  const meta = triggerMeta(), firedBy = {}, out = [], seen = new Set();
  fired.forEach(f => (firedBy[f.trigger_name] = firedBy[f.trigger_name] || []).push(f.detail));
  const visit = (op, depth) => {
    for (const t of meta) {
      if (t.table !== op.table || t.event !== op.event || seen.has(t.name)) continue;
      if (t.cols && op.cols && !t.cols.some(c => op.cols.includes(c))) continue;
      const on = t.timing + ' ' + t.event + (t.cols ? ' OF ' + t.cols.join(', ') : '') + ' ON ' + t.table;
      if (t.timing === 'BEFORE' && t.guards) { seen.add(t.name); out.push({ name: t.name, on, depth, state: 'checked' }); }
      else if (firedBy[t.name]) {
        seen.add(t.name);
        out.push({ name: t.name, on, depth, state: 'fired', detail: firedBy[t.name] });
        t.writes.filter(w => w.table !== 'audit_log').forEach(w => visit(w, depth + 1));
      }
    }
  };
  statements.forEach(sql => writesOf(sql).forEach(op => visit(op, 0)));
  return out;
}

// ------------------------------------------------------------ SQL Lab queries
const LAB = [
  { id: 'join', title: 'Who helped whom', tags: ['6-table JOIN', 'aliases'],
    why: 'One row per finished session, stitched together from six tables. The same member table is joined twice: once as the helper, once as the learner.',
    sql: `SELECT s.session_id AS id, hp.full_name AS helper, rq.full_name AS learner,
       sk.name AS skill, c.name AS category, r.hours, date(s.completed_at) AS completed_on
FROM session s
JOIN help_request r ON r.request_id = s.request_id
JOIN skill sk       ON sk.skill_id = r.skill_id
JOIN category c     ON c.category_id = sk.category_id
JOIN member hp      ON hp.member_id = s.helper_id
JOIN member rq      ON rq.member_id = r.requester_id
WHERE s.status = 'COMPLETED'
ORDER BY s.completed_at DESC
LIMIT 15;` },
  { id: 'group', title: 'Department scoreboard', tags: ['GROUP BY', 'HAVING', 'LEFT JOIN', 'aggregates'],
    why: 'Hours given and average rating per department, keeping only departments with at least 3 sessions (HAVING filters groups, WHERE filters rows).',
    sql: `SELECT d.code AS dept, COUNT(*) AS sessions_given, SUM(r.hours) AS hours_given,
       ROUND(AVG(rv.stars), 2) AS avg_stars
FROM session s
JOIN help_request r ON r.request_id = s.request_id
JOIN member m       ON m.member_id = s.helper_id
JOIN department d   ON d.dept_id = m.dept_id
LEFT JOIN review rv ON rv.session_id = s.session_id AND rv.reviewee_id = s.helper_id
WHERE s.status = 'COMPLETED'
GROUP BY d.code
HAVING COUNT(*) >= 3
ORDER BY hours_given DESC;` },
  { id: 'nested', title: 'Helpers above the average', tags: ['nested subquery', 'VIEW'],
    why: 'The inner SELECT computes one number (the average); the outer query keeps members above it.',
    sql: `SELECT full_name, dept, hours_given
FROM v_member_stats
WHERE hours_given > (SELECT AVG(hours_given) FROM v_member_stats)
ORDER BY hours_given DESC;` },
  { id: 'exists', title: 'Skills taught but never asked for', tags: ['correlated subquery', 'EXISTS', 'NOT EXISTS'],
    why: 'For each skill, the inner queries look at that same skill (correlated). Supply with zero demand: a hint for what to promote.',
    sql: `SELECT s.name AS skill, c.name AS category,
       (SELECT COUNT(*) FROM member_skill ms WHERE ms.skill_id = s.skill_id) AS teachers
FROM skill s JOIN category c ON c.category_id = s.category_id
WHERE EXISTS     (SELECT 1 FROM member_skill ms WHERE ms.skill_id = s.skill_id)
  AND NOT EXISTS (SELECT 1 FROM help_request r WHERE r.skill_id = s.skill_id);` },
  { id: 'except', title: 'Unmet demand', tags: ['EXCEPT', 'set operations'],
    why: 'Skills people are waiting for, MINUS skills anyone can teach. What is left is a gap in the community.',
    sql: `SELECT s.name AS skill_nobody_teaches
FROM help_request r JOIN skill s ON s.skill_id = r.skill_id
WHERE r.status = 'OPEN'
EXCEPT
SELECT s.name FROM member_skill ms JOIN skill s ON s.skill_id = ms.skill_id;` },
  { id: 'window', title: 'My bank statement', tags: ['window function', 'SUM() OVER', 'running total'],
    why: 'SUM() OVER (ORDER BY ...) keeps every row and adds a running balance, like a passbook. GROUP BY would have collapsed the rows.',
    sql: `SELECT date(l.created_at) AS day, t.kind, t.memo, l.amount,
       SUM(l.amount) OVER (ORDER BY l.created_at, l.entry_id) AS running_balance
FROM ledger_entry l JOIN txn t ON t.txn_id = l.txn_id
WHERE l.member_id = :me
ORDER BY l.created_at, l.entry_id;` },
  { id: 'rank', title: 'Rank inside each department', tags: ['RANK()', 'PARTITION BY'],
    why: 'PARTITION BY restarts the ranking for every department; ties share a rank.',
    sql: `SELECT dept, full_name, hours_given,
       RANK() OVER (PARTITION BY dept ORDER BY hours_given DESC) AS rank_in_dept
FROM v_member_stats
ORDER BY dept, rank_in_dept;` },
  { id: 'chain', title: 'Kindness chain', tags: ['recursive CTE', 'WITH RECURSIVE', 'graph'],
    why: 'Starts from you and follows "helped" edges: people you helped, people THEY helped, and so on. The path stops cycles.',
    sql: `WITH RECURSIVE helped(helper, helpee) AS (
  SELECT DISTINCT s.helper_id, r.requester_id
  FROM session s JOIN help_request r ON r.request_id = s.request_id
  WHERE s.status = 'COMPLETED'
),
chain(member_id, depth, path, names) AS (
  SELECT :me, 0, '/' || :me || '/', (SELECT full_name FROM member WHERE member_id = :me)
  UNION ALL
  SELECT h.helpee, c.depth + 1, c.path || h.helpee || '/', c.names || ' → ' || m.full_name
  FROM chain c
  JOIN helped h ON h.helper = c.member_id
  JOIN member m ON m.member_id = h.helpee
  WHERE c.depth < 3 AND instr(c.path, '/' || h.helpee || '/') = 0
)
SELECT depth, names AS chain FROM chain WHERE depth > 0 ORDER BY depth, chain LIMIT 40;` },
  { id: 'match', title: 'Best helper for the newest request', tags: ['CTE', 'CASE', 'scoring', 'ORDER BY + LIMIT'],
    why: 'The matchmaking engine: skill level, rating, experience, current workload and same-department bonus, combined into one score.',
    sql: `WITH target AS (
  SELECT * FROM help_request
  WHERE status = 'OPEN' AND skill_id IN (SELECT skill_id FROM member_skill)
  ORDER BY created_at DESC LIMIT 1
)
SELECT t.title AS request, m.full_name AS candidate, ms.level, st.avg_rating, st.hours_given,
       ROUND(CASE ms.level WHEN 'Expert' THEN 30 WHEN 'Intermediate' THEN 20 ELSE 10 END
             + COALESCE(st.avg_rating, 3) * 4
             + MIN(st.hours_given, 20) * 0.5
             - (SELECT COUNT(*) FROM session s WHERE s.helper_id = m.member_id AND s.status = 'SCHEDULED') * 5
             + CASE WHEN m.dept_id = rq.dept_id THEN 2 ELSE 0 END, 1) AS match_score
FROM target t
JOIN member rq        ON rq.member_id = t.requester_id
JOIN member_skill ms  ON ms.skill_id = t.skill_id
JOIN member m         ON m.member_id = ms.member_id
JOIN v_member_stats st ON st.member_id = m.member_id
WHERE m.member_id <> t.requester_id
ORDER BY match_score DESC
LIMIT 5;` },
  { id: 'trend', title: 'Hours exchanged per week', tags: ['date functions', 'GROUP BY'],
    why: 'strftime turns each timestamp into a week label; grouping by it gives the trend drawn on the dashboard.',
    sql: `SELECT strftime('%Y-W%W', s.completed_at) AS week, COUNT(*) AS sessions, SUM(r.hours) AS hours
FROM session s JOIN help_request r ON r.request_id = s.request_id
WHERE s.status = 'COMPLETED'
GROUP BY week
ORDER BY week;` },
  { id: 'division', title: 'Members who can teach in every category', tags: ['relational division', 'double NOT EXISTS'],
    why: '"For all" in SQL: keep a member if there is NO category for which they have NO skill.',
    sql: `SELECT m.full_name, d.code AS dept
FROM member m JOIN department d ON d.dept_id = m.dept_id
WHERE m.is_system = 0 AND NOT EXISTS (
  SELECT 1 FROM category c
  WHERE NOT EXISTS (
    SELECT 1 FROM member_skill ms JOIN skill s ON s.skill_id = ms.skill_id
    WHERE ms.member_id = m.member_id AND s.category_id = c.category_id));` },
  { id: 'integrity', title: 'Integrity audit of the whole bank', tags: ['double-entry', 'scalar subqueries', 'VIEW'],
    why: 'Every transaction must have exactly two legs that cancel out, so all the money in the system adds up to zero.',
    sql: `SELECT (SELECT COUNT(*) FROM txn)                      AS transactions,
       (SELECT COUNT(*) FROM ledger_entry)             AS ledger_legs,
       (SELECT ROUND(SUM(amount), 6) FROM ledger_entry) AS sum_of_all_credits,
       (SELECT COUNT(*) FROM v_integrity_problems)     AS broken_transactions,
       (SELECT balance FROM v_balance
         WHERE member_id = (SELECT member_id FROM member WHERE is_system = 1)) AS reserve_balance;` },
  { id: 'index', title: 'Is my index used?', tags: ['INDEX', 'EXPLAIN QUERY PLAN'],
    why: 'SQLite shows its plan: SEARCH ... USING INDEX means it jumps straight to your rows instead of scanning the whole ledger.',
    sql: `EXPLAIN QUERY PLAN
SELECT SUM(amount) FROM ledger_entry WHERE member_id = :me;` },
  { id: 'upsert', title: 'Leaderboard view', tags: ['VIEW', 'RANK() OVER', 'derived table'],
    why: 'v_leaderboard is a stored query: karma is computed from other views, and RANK() orders everyone.',
    sql: `SELECT rank, full_name, dept, hours_given, avg_rating, karma
FROM v_leaderboard
LIMIT 10;` }
];

// "Break it": each one tries something the database must refuse. Always rolled back.
const BREAK = [
  { id: 'overdraft', title: 'Gift more hours than you have', rule: 'trg_ledger_overdraft (trigger) + transaction ROLLBACK', kind: 'Atomicity + Consistency' },
  { id: 'promise', title: 'Keep asking for 4 h until the bank says no', rule: 'trg_request_affordable (trigger with aggregates)', kind: 'Consistency' },
  { id: 'self', title: 'Accept your own request', rule: 'trg_session_validate (BEFORE INSERT trigger)', kind: 'Business rule' },
  { id: 'race', title: 'Two helpers grab the same request', rule: 'trg_session_validate + partial UNIQUE index ux_live_session', kind: 'Isolation: no double booking' },
  { id: 'stars', title: 'Give a 6-star review', rule: 'CHECK (stars BETWEEN 1 AND 5)', kind: 'Domain constraint' },
  { id: 'dupreview', title: 'Review the same session twice', rule: 'UNIQUE (session_id, reviewer_id)', kind: 'Key constraint' },
  { id: 'fk', title: 'Delete a department that has members', rule: 'FOREIGN KEY ... ON DELETE RESTRICT', kind: 'Referential integrity' },
  { id: 'hours', title: 'Ask for 5 hours, or 1.25 hours', rule: 'CHECK (hours <= 4 AND half-hour steps)', kind: 'Domain constraint' },
  { id: 'final', title: 'Un-complete a finished session', rule: 'trg_session_final (BEFORE UPDATE trigger)', kind: 'Business rule' },
  { id: 'tamper', title: 'Sneak +50 hours into the ledger', rule: 'v_integrity_problems (audit view)', kind: 'Detection, not prevention' }
];

function runBreak(id, me) {
  const T = tracer();
  const steps = [];
  const attempt = (sql, p) => {
    try { const r = T.run(sql, p); steps.push({ sql: clean(sql), ok: true, note: r.changes + ' row(s) changed' }); return true; }
    catch (e) { steps.push({ sql: clean(sql), ok: false, error: e.message, rule: blame(e.message) }); return false; }
  };
  const one = (sql, p) => db.prepare(sql).get(pick(sql, p));
  let extra = '';
  T.raw('BEGIN');
  try {
    if (id === 'overdraft') {
      const bal = one('SELECT balance FROM v_balance WHERE member_id = :me', { me }).balance;
      const to = one('SELECT member_id FROM member WHERE is_system = 0 AND member_id <> :me LIMIT 1', { me }).member_id;
      const before = one('SELECT COUNT(*) AS n FROM txn').n;
      const amt = Math.ceil(bal + 3);
      const ok1 = attempt(`INSERT INTO txn (kind, memo) VALUES ('GIFT', 'Gift of ${amt} h')`);
      if (ok1) {
        const tid = one('SELECT MAX(txn_id) AS t FROM txn').t;
        attempt(`INSERT INTO ledger_entry (txn_id, member_id, amount, created_at) VALUES (${tid}, :me, -${amt}, datetime('now'))`, { me }) &&
          attempt(`INSERT INTO ledger_entry (txn_id, member_id, amount, created_at) VALUES (${tid}, ${to}, ${amt}, datetime('now'))`);
      }
      T.raw('ROLLBACK');
      const after = one('SELECT COUNT(*) AS n FROM txn').n;
      extra = `Your balance is ${bal} h, so a ${amt} h gift would take you below -2 h. The txn row WAS inserted first, but ROLLBACK undid it: transactions before ${before}, after ${after}. All or nothing.`;
      return { steps, extra, sql: T.log };
    }
    if (id === 'self') {
      const r = one("SELECT request_id, requester_id FROM help_request WHERE status = 'OPEN' ORDER BY requester_id = :me DESC LIMIT 1", { me });
      attempt(`INSERT INTO session (request_id, helper_id, scheduled_at) VALUES (${r.request_id}, ${r.requester_id}, datetime('now', '+1 day'))`);
    } else if (id === 'race') {
      const r = one(`SELECT r.request_id, r.skill_id, r.requester_id FROM help_request r
                     WHERE r.status = 'OPEN' AND (SELECT COUNT(*) FROM member_skill ms WHERE ms.skill_id = r.skill_id AND ms.member_id <> r.requester_id) >= 2 LIMIT 1`);
      if (!r) throw new Refused('No open request with two possible helpers right now. Reset the demo data.');
      const hs = db.prepare('SELECT member_id FROM member_skill WHERE skill_id = :s AND member_id <> :q LIMIT 2').all({ s: r.skill_id, q: r.requester_id });
      attempt(`INSERT INTO session (request_id, helper_id, scheduled_at) VALUES (${r.request_id}, ${hs[0].member_id}, datetime('now', '+1 day'))`);
      attempt(`INSERT INTO session (request_id, helper_id, scheduled_at) VALUES (${r.request_id}, ${hs[1].member_id}, datetime('now', '+1 day'))`);
      extra = 'The first helper wins; the second is refused because the request is already MATCHED. Rolled back afterwards, so nothing changed.';
    } else if (id === 'stars' || id === 'dupreview') {
      const v = one(`SELECT rv.session_id, rv.reviewer_id, rv.reviewee_id FROM review rv LIMIT 1`);
      if (id === 'stars') {
        const s = one(`SELECT v.session_id, v.requester_id, v.helper_id FROM v_session_detail v WHERE v.status = 'COMPLETED'
                       AND NOT EXISTS (SELECT 1 FROM review r WHERE r.session_id = v.session_id AND r.reviewer_id = v.requester_id) LIMIT 1`) ||
                  { session_id: v.session_id, requester_id: v.reviewer_id, helper_id: v.reviewee_id };
        attempt(`INSERT INTO review (session_id, reviewer_id, reviewee_id, stars, comment) VALUES (${s.session_id}, ${s.requester_id}, ${s.helper_id}, 6, 'Too good!')`);
      } else {
        attempt(`INSERT INTO review (session_id, reviewer_id, reviewee_id, stars, comment) VALUES (${v.session_id}, ${v.reviewer_id}, ${v.reviewee_id}, 5, 'Again!')`);
      }
    } else if (id === 'fk') {
      attempt("DELETE FROM department WHERE code = 'CSE'");
    } else if (id === 'hours') {
      const rich = one('SELECT member_id, full_name FROM v_wallet WHERE member_id IN (SELECT member_id FROM member WHERE is_system = 0) ORDER BY available DESC LIMIT 1');
      attempt(`INSERT INTO help_request (requester_id, skill_id, title, hours) VALUES (${rich.member_id}, 1, 'Teach me everything', 5)`);
      attempt(`INSERT INTO help_request (requester_id, skill_id, title, hours) VALUES (${rich.member_id}, 1, 'Quick doubt in loops', 1.25)`);
      extra = `Posted as ${rich.full_name}, the member with the most free credit, so the affordability trigger passes and only the CHECK constraint can stop it.`;
    } else if (id === 'promise') {
      const w0 = one('SELECT available FROM v_wallet WHERE member_id = :me', { me }).available;
      for (let i = 1; i <= 8; i++) {
        const ok = attempt(`INSERT INTO help_request (requester_id, skill_id, title, hours) VALUES (:me, 1, 'Big favour number ${i}', 4)`, { me });
        if (!ok) break;
        const w = one('SELECT available FROM v_wallet WHERE member_id = :me', { me });
        steps[steps.length - 1].note = 'accepted: you now have ' + w.available + ' h left to promise';
      }
      extra = `You started with ${w0} h free. Each 4 h request is promised money; the trigger adds up uncommitted rows inside this same transaction, so it says no the moment you would pass -2 h. Rolled back afterwards.`;
    } else if (id === 'final') {
      const s = one("SELECT session_id FROM session WHERE status = 'COMPLETED' LIMIT 1");
      attempt(`UPDATE session SET status = 'CANCELLED', completed_at = NULL WHERE session_id = ${s.session_id}`);
    } else if (id === 'tamper') {
      const tid = one('SELECT MAX(txn_id) AS t FROM txn').t;
      attempt(`INSERT INTO ledger_entry (txn_id, member_id, amount, created_at) VALUES (${tid}, :me, 50, datetime('now'))`, { me });
      const probs = db.prepare('SELECT * FROM v_integrity_problems').all();
      steps.push({ sql: 'SELECT * FROM v_integrity_problems;', ok: true, note: probs.length + ' broken transaction(s) found: txn #' + probs.map(p => p.txn_id + ' has ' + p.legs + ' legs, net ' + p.net).join(', ') });
      extra = 'A single positive row breaks no single-row rule, so it gets in. But double-entry catches it: the audit view flags the transaction immediately. Rolled back.';
    } else throw new Refused('Unknown demo', 404);
  } finally {
    try { T.raw('ROLLBACK'); } catch (e) { /* already rolled back */ }
  }
  return { steps, extra, sql: T.log };
}

// --------------------------------------------------------------------- API
const routes = [];
const on = (method, pattern, fn) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });
const num = (v, name) => { const n = Number(v); if (v === '' || v === null || v === undefined || isNaN(n)) throw new Refused(name + ' must be a number'); return n; };

on('GET', '/api/bootstrap', () => ({
  departments: db.prepare('SELECT * FROM department ORDER BY code').all(),
  categories: db.prepare('SELECT * FROM category ORDER BY category_id').all(),
  skills: db.prepare('SELECT s.*, c.name AS category, c.color FROM skill s JOIN category c USING (category_id) ORDER BY c.category_id, s.name').all(),
  members: db.prepare(`SELECT m.member_id, m.full_name, m.roll_no, d.code AS dept, m.year, w.balance, w.promised, w.available
                       FROM member m JOIN department d USING (dept_id) JOIN v_wallet w USING (member_id)
                       WHERE m.is_system = 0 ORDER BY m.full_name`).all(),
  default_me: (db.prepare("SELECT member_id FROM member WHERE full_name = 'Aarav Nair'").get() || db.prepare('SELECT member_id FROM member WHERE is_system = 0').get() || {}).member_id,
  health: db.prepare(`SELECT (SELECT COUNT(*) FROM v_integrity_problems) AS problems, (SELECT ROUND(COALESCE(SUM(amount), 0), 6) FROM ledger_entry) AS total,
                        (SELECT COUNT(*) FROM help_request WHERE status = 'OPEN') AS open`).get(),
  lab: LAB.map(({ id, title, tags, why, sql }) => ({ id, title, tags, why, sql })),
  breaks: BREAK
}));

on('GET', '/api/dashboard', (q) => {
  const me = num(q.me, 'me');
  return {
    me: db.prepare(`SELECT l.*, m.bio, m.joined_at, m.email, w.promised, w.available, (SELECT COUNT(*) FROM member WHERE is_system = 0) AS of
                    FROM v_leaderboard l JOIN member m USING (member_id) JOIN v_wallet w USING (member_id) WHERE l.member_id = :me`).get({ me }),
    skills: db.prepare(`SELECT s.name, ms.level, c.color FROM member_skill ms JOIN skill s USING (skill_id) JOIN category c USING (category_id) WHERE ms.member_id = :me ORDER BY s.name`).all({ me }),
    history: db.prepare(`SELECT l.created_at AS at, SUM(l.amount) OVER (ORDER BY l.created_at, l.entry_id) AS bal FROM ledger_entry l WHERE l.member_id = :me ORDER BY l.created_at, l.entry_id`).all({ me }),
    community: db.prepare(`SELECT (SELECT COUNT(*) FROM member WHERE is_system = 0) AS members,
        (SELECT COALESCE(SUM(hours), 0) FROM v_session_detail WHERE status = 'COMPLETED') AS hours,
        (SELECT COUNT(*) FROM session WHERE status = 'COMPLETED') AS sessions,
        (SELECT ROUND(AVG(stars), 2) FROM review) AS rating,
        (SELECT COUNT(*) FROM help_request WHERE status = 'OPEN') AS open_requests,
        (SELECT COUNT(*) FROM v_integrity_problems) AS problems,
        (SELECT ROUND(SUM(amount), 6) FROM ledger_entry) AS money_sum`).get(),
    weekly: db.prepare(`SELECT strftime('%Y-W%W', s.completed_at) AS week, MIN(date(s.completed_at)) AS from_day, COUNT(*) AS sessions, SUM(r.hours) AS hours
        FROM session s JOIN help_request r USING (request_id) WHERE s.status = 'COMPLETED' GROUP BY week ORDER BY week DESC LIMIT 8`).all().reverse(),
    wanted: db.prepare(`SELECT * FROM v_skill_market WHERE open_demand > 0 ORDER BY open_demand * 1.0 / (supply + 1) DESC, open_demand DESC LIMIT 6`).all(),
    categories: db.prepare(`SELECT c.name, c.color, COALESCE(SUM(v.hours), 0) AS hours FROM category c
        LEFT JOIN v_session_detail v ON v.category = c.name AND v.status = 'COMPLETED' GROUP BY c.category_id ORDER BY hours DESC`).all(),
    feed: db.prepare(`SELECT * FROM (
        SELECT 'paid' AS type, t.created_at AS at, t.memo AS text,
               (SELECT MAX(amount) FROM ledger_entry WHERE txn_id = t.txn_id) AS hours FROM txn t WHERE t.kind IN ('SESSION', 'GIFT')
        UNION ALL
        SELECT 'asked', r.created_at, m.full_name || ' asked for help with ' || s.name, r.hours
        FROM help_request r JOIN member m ON m.member_id = r.requester_id JOIN skill s ON s.skill_id = r.skill_id
        UNION ALL
        SELECT 'joined', m.joined_at, m.full_name || ' joined Samaya', 3 FROM member m WHERE m.is_system = 0
      ) ORDER BY at DESC LIMIT 9`).all()
  };
});

on('GET', '/api/requests', (q) => {
  const me = num(q.me, 'me');
  return {
    open: db.prepare(`SELECT o.*, EXISTS (SELECT 1 FROM member_skill ms WHERE ms.member_id = :me AND ms.skill_id = o.skill_id) AS can_help,
                        (SELECT COUNT(*) FROM member_skill ms WHERE ms.skill_id = o.skill_id) AS helpers
                      FROM v_open_requests o ORDER BY o.created_at DESC`).all({ me }),
    mine: db.prepare(`SELECT r.request_id, r.title, r.hours, r.status, r.created_at, s.name AS skill, c.color
                      FROM help_request r JOIN skill s USING (skill_id) JOIN category c USING (category_id)
                      WHERE r.requester_id = :me ORDER BY r.created_at DESC LIMIT 12`).all({ me })
  };
});

on('GET', '/api/requests/:id/matches', (q, b, p) => ({
  matches: db.prepare(`SELECT m.member_id, m.full_name, d.code AS dept, ms.level, st.avg_rating, st.hours_given,
      (SELECT COUNT(*) FROM session s WHERE s.helper_id = m.member_id AND s.status = 'SCHEDULED') AS busy,
      ROUND(CASE ms.level WHEN 'Expert' THEN 30 WHEN 'Intermediate' THEN 20 ELSE 10 END + COALESCE(st.avg_rating, 3) * 4
        + MIN(st.hours_given, 20) * 0.5 - (SELECT COUNT(*) FROM session s WHERE s.helper_id = m.member_id AND s.status = 'SCHEDULED') * 5
        + CASE WHEN m.dept_id = rq.dept_id THEN 2 ELSE 0 END, 1) AS score
    FROM help_request r JOIN member rq ON rq.member_id = r.requester_id
    JOIN member_skill ms ON ms.skill_id = r.skill_id JOIN member m ON m.member_id = ms.member_id
    JOIN department d ON d.dept_id = m.dept_id JOIN v_member_stats st ON st.member_id = m.member_id
    WHERE r.request_id = :id AND m.member_id <> r.requester_id ORDER BY score DESC LIMIT 5`).all({ id: num(p.id, 'id') })
}));

function mutate(fn) {                         // run fn in a transaction and report SQL + triggers fired
  const T = tracer();
  const mark = lastLog();
  T.raw('BEGIN');
  try {
    const result = fn(T);
    const fired = firedSince(mark);
    T.raw('COMMIT');
    const writes = T.log.filter(l => !l.error && /^(INSERT|UPDATE|DELETE)/i.test(l.sql)).map(l => l.sql);
    return { ok: true, result, xray: { sql: T.log, triggers: fired, rules: explainRules(writes, fired) } };
  } catch (e) {
    try { T.raw('ROLLBACK'); } catch (x) { /* nothing to roll back */ }
    const err = new Refused(e.message, e.status || 400);
    const rule = blame(e.message);
    err.xray = { sql: T.log, triggers: [], rolledBack: true, rules: rule ? [{ name: rule, state: 'refused', depth: 0, detail: [e.message] }] : [] };
    throw err;
  }
}

on('POST', '/api/requests', (q, b) => mutate(T => {
  const r = T.run(`INSERT INTO help_request (requester_id, skill_id, title, details, hours) VALUES (:me, :skill, :title, :details, :hours)`,
    { me: num(b.me, 'me'), skill: num(b.skill_id, 'skill'), title: String(b.title || '').trim(), details: String(b.details || '').trim() || null, hours: num(b.hours, 'hours') });
  return { request_id: Number(r.lastInsertRowid) };
}));
on('POST', '/api/requests/:id/accept', (q, b, p) => mutate(T => {
  const when = String(b.when || '').replace('T', ' ');
  const r = T.run(`INSERT INTO session (request_id, helper_id, scheduled_at) VALUES (:id, :me, COALESCE(NULLIF(:when, ''), datetime('now', '+1 day')))`,
    { id: num(p.id, 'id'), me: num(b.me, 'me'), when: when.length === 16 ? when + ':00' : when });
  return { session_id: Number(r.lastInsertRowid) };
}));
on('POST', '/api/requests/:id/cancel', (q, b, p) => mutate(T => {
  const r = T.run(`UPDATE help_request SET status = 'CANCELLED' WHERE request_id = :id AND requester_id = :me AND status = 'OPEN'`, { id: num(p.id, 'id'), me: num(b.me, 'me') });
  if (!r.changes) throw new Refused('Only your own OPEN requests can be cancelled');
}));

on('GET', '/api/sessions', (q) => {
  const me = num(q.me, 'me');
  return { sessions: db.prepare(`SELECT v.*, (v.helper_id = :me) AS i_help,
      EXISTS (SELECT 1 FROM review r WHERE r.session_id = v.session_id AND r.reviewer_id = :me) AS reviewed,
      (SELECT stars FROM review r WHERE r.session_id = v.session_id AND r.reviewer_id <> :me) AS their_stars
    FROM v_session_detail v WHERE :me IN (v.requester_id, v.helper_id)
    ORDER BY CASE v.status WHEN 'SCHEDULED' THEN 0 ELSE 1 END, COALESCE(v.completed_at, v.scheduled_at) DESC`).all({ me }) };
});
on('POST', '/api/sessions/:id/complete', (q, b, p) => mutate(T => {
  const r = T.run(`UPDATE session SET status = 'COMPLETED', completed_at = datetime('now')
                   WHERE session_id = :id AND status = 'SCHEDULED'
                     AND request_id IN (SELECT request_id FROM help_request WHERE requester_id = :me)`, { id: num(p.id, 'id'), me: num(b.me, 'me') });
  if (!r.changes) throw new Refused('Only the learner can confirm a scheduled session');
}));
on('POST', '/api/sessions/:id/cancel', (q, b, p) => mutate(T => {
  const r = T.run(`UPDATE session SET status = 'CANCELLED' WHERE session_id = :id AND status = 'SCHEDULED'
                   AND :me IN (helper_id, (SELECT requester_id FROM help_request h WHERE h.request_id = session.request_id))`, { id: num(p.id, 'id'), me: num(b.me, 'me') });
  if (!r.changes) throw new Refused('Only the two people in a scheduled session can cancel it');
}));
on('POST', '/api/sessions/:id/review', (q, b, p) => mutate(T => {
  T.run(`INSERT INTO review (session_id, reviewer_id, reviewee_id, stars, comment)
         SELECT v.session_id, :me, CASE WHEN v.helper_id = :me THEN v.requester_id ELSE v.helper_id END, :stars, :comment
         FROM v_session_detail v WHERE v.session_id = :id`,
    { id: num(p.id, 'id'), me: num(b.me, 'me'), stars: num(b.stars, 'stars'), comment: String(b.comment || '').trim() || null });
}));

on('GET', '/api/ledger', (q) => {
  const me = num(q.me, 'me');
  return {
    rows: db.prepare(`SELECT l.entry_id, l.txn_id, l.created_at, l.amount, t.kind, t.memo,
        (SELECT m.full_name FROM ledger_entry o JOIN member m ON m.member_id = o.member_id WHERE o.txn_id = l.txn_id AND o.entry_id <> l.entry_id) AS other,
        SUM(l.amount) OVER (ORDER BY l.created_at, l.entry_id) AS running
      FROM ledger_entry l JOIN txn t ON t.txn_id = l.txn_id WHERE l.member_id = :me ORDER BY l.created_at DESC, l.entry_id DESC`).all({ me }),
    audit: db.prepare(`SELECT (SELECT COUNT(*) FROM txn) AS txns, (SELECT COUNT(*) FROM ledger_entry) AS legs,
        (SELECT ROUND(SUM(amount), 6) FROM ledger_entry) AS total, (SELECT COUNT(*) FROM v_integrity_problems) AS problems`).get()
  };
});
on('POST', '/api/gift', (q, b) => mutate(T => {
  const me = num(b.me, 'me'), to = num(b.to, 'to'), hours = num(b.hours, 'hours');
  if (me === to) throw new Refused('Pick someone else to gift to');
  if (!(hours > 0) || hours * 2 !== Math.round(hours * 2)) throw new Refused('Gift in half-hour steps, more than 0');
  const t = T.run(`INSERT INTO txn (kind, memo) VALUES ('GIFT', :memo)`, { memo: 'Gift: ' + (String(b.memo || '').trim() || 'thank you') });
  T.run(`INSERT INTO ledger_entry (txn_id, member_id, amount, created_at) VALUES (:t, :me, :amt, datetime('now'))`, { t: Number(t.lastInsertRowid), me, amt: -hours });
  T.run(`INSERT INTO ledger_entry (txn_id, member_id, amount, created_at) VALUES (:t, :to, :amt, datetime('now'))`, { t: Number(t.lastInsertRowid), to, amt: hours });
}));

on('POST', '/api/members', (q, b) => mutate(T => {
  const dept = T.get('SELECT dept_id, code FROM department WHERE dept_id = :d', { d: num(b.dept_id, 'department') });
  if (!dept) throw new Refused('Pick a department');
  const year = num(b.year, 'year');
  const n = T.get('SELECT COUNT(*) + 1 AS n FROM member WHERE dept_id = :d', { d: dept.dept_id }).n;
  const roll = dept.code + (27 - year) + '-' + String(100 + n).padStart(3, '0');
  const r = T.run(`INSERT INTO member (roll_no, full_name, email, dept_id, year, bio) VALUES (:roll, :name, :email, :d, :year, :bio)`,
    { roll, name: String(b.full_name || '').trim(), email: String(b.email || '').trim() || null, d: dept.dept_id, year, bio: String(b.bio || '').trim() || null });
  const id = Number(r.lastInsertRowid);
  if (b.skill_id) T.run(`INSERT INTO member_skill (member_id, skill_id, level) VALUES (:id, :s, :lvl)`, { id, s: num(b.skill_id, 'skill'), lvl: b.level || 'Intermediate' });
  return { member_id: id };
}));
on('POST', '/api/members/:id/skills', (q, b, p) => mutate(T => {
  T.run(`INSERT INTO member_skill (member_id, skill_id, level) VALUES (:id, :s, :lvl)
         ON CONFLICT (member_id, skill_id) DO UPDATE SET level = excluded.level`,
    { id: num(p.id, 'id'), s: num(b.skill_id, 'skill'), lvl: b.level || 'Intermediate' });
}));

on('GET', '/api/people', () => ({
  board: db.prepare('SELECT * FROM v_leaderboard ORDER BY rank, full_name').all(),
  depts: db.prepare(`SELECT dept, COUNT(*) AS members, SUM(hours_given) AS hours_given, ROUND(AVG(avg_rating), 2) AS rating
                     FROM v_member_stats GROUP BY dept ORDER BY hours_given DESC`).all()
}));

on('GET', '/api/chain', (q) => {
  const me = num(q.me, 'me');
  const rows = db.prepare(`WITH RECURSIVE helped(helper, helpee, hours) AS (
      SELECT s.helper_id, r.requester_id, SUM(r.hours) FROM session s JOIN help_request r ON r.request_id = s.request_id
      WHERE s.status = 'COMPLETED' GROUP BY s.helper_id, r.requester_id
    ),
    chain(member_id, parent, depth, path, hours) AS (
      SELECT :me, NULL, 0, '/' || :me || '/', 0
      UNION ALL
      SELECT h.helpee, c.member_id, c.depth + 1, c.path || h.helpee || '/', h.hours
      FROM chain c JOIN helped h ON h.helper = c.member_id
      WHERE c.depth < 3 AND instr(c.path, '/' || h.helpee || '/') = 0
    )
    SELECT c.member_id, c.parent, c.depth, c.hours, m.full_name, d.code AS dept
    FROM chain c JOIN member m ON m.member_id = c.member_id JOIN department d ON d.dept_id = m.dept_id`).all({ me });
  return { rows };
});

on('POST', '/api/lab/:id', (q, b, p) => {
  const L = LAB.find(x => x.id === p.id);
  if (!L) throw new Refused('Unknown query', 404);
  const t = performance.now();
  const st = ro.prepare(L.sql);
  const rows = st.all(pick(L.sql, { me: num(b.me, 'me') }));
  return { columns: columnsOf(st, rows), rows, ms: +(performance.now() - t).toFixed(2) };
});
on('POST', '/api/break/:id', (q, b, p) => runBreak(p.id, num(b.me, 'me')));
on('POST', '/api/sql', (q, b) => {
  const sql = String(b.sql || '').trim();
  if (!sql) throw new Refused('Type a query first');
  if (/^\s*(ATTACH|DETACH)\b/i.test(sql)) throw new Refused('ATTACH is disabled in the console');
  const t = performance.now();
  let st;
  try { st = ro.prepare(sql); } catch (e) { const x = new Refused(e.message); x.xray = { rule: blame(e.message) }; throw x; }
  let rows;
  try { rows = st.all(); } catch (e) { const x = new Refused(e.message); x.xray = { rule: blame(e.message) }; throw x; }
  return { columns: columnsOf(st, rows), rows: rows.slice(0, 300), total: rows.length, ms: +(performance.now() - t).toFixed(2) };
});
on('GET', '/api/schema', () => {
  const objs = db.prepare(`SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name`).all();
  const tables = objs.filter(o => o.type === 'table').map(t => ({
    name: t.name,
    rows: db.prepare(`SELECT COUNT(*) AS n FROM "${t.name}"`).get().n,
    columns: db.prepare(`SELECT name, type, "notnull" AS nn, pk, dflt_value AS def FROM pragma_table_info('${t.name}')`).all(),
    fks: db.prepare(`SELECT "from", "table", "to", on_delete FROM pragma_foreign_key_list('${t.name}')`).all(),
    sql: t.sql
  }));
  return { tables, views: objs.filter(o => o.type === 'view'), triggers: objs.filter(o => o.type === 'trigger'), indexes: objs.filter(o => o.type === 'index' && o.sql) };
});
on('POST', '/api/reset', () => { openDb(true); TRIGGERS = null; return { ok: true }; });

// ------------------------------------------------------------------ server
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const send = (res, status, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => {
      try {
        const body = raw ? JSON.parse(raw) : {};
        const query = Object.fromEntries(url.searchParams);
        for (const r of routes) {
          if (r.method !== req.method) continue;
          const m = r.re.exec(url.pathname);
          if (m) return send(res, 200, r.fn(query, body, m.groups || {}));
        }
        send(res, 404, { error: 'No such route' });
      } catch (e) {
        send(res, e.status || 500, { error: e.message, xray: e.xray });
      }
    });
    return;
  }
  const file = path.normalize(path.join(PUBLIC, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, 'Not found', 'text/plain');
  send(res, 200, fs.readFileSync(file), TYPES[path.extname(file)] || 'application/octet-stream');
}).listen(PORT, HOST, () => {
  console.log('\n  Samaya is running:  http://localhost:' + PORT + '\n  (Ctrl+C to stop)\n');
});
