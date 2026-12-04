// Samaya front end: plain JavaScript, no build step, no libraries.
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { boot: null, me: null, cache: {}, market: { cat: 0, q: '', mine: false }, sessTab: 'action', lab: { sel: 'join', tab: 'queries' }, schemaTab: 'tables', timer: { left: 420, running: false, id: null } };

// ---------------------------------------------------------------- icons
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  home: svg('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  market: svg('<path d="M3 9 5 4h14l2 5"/><path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/><path d="M5 13v7h14v-7"/>'),
  cal: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'),
  wallet: svg('<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 13.5h2"/>'),
  users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.2 2.3 3.6 5"/>'),
  chain: svg('<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="5" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="m7.3 10.9 9.4-4.8M7.3 13.1l9.4 4.8"/>'),
  flask: svg('<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/>'),
  db: svg('<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'),
  play: svg('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="m10 8 4 2.5-4 2.5Z"/><path d="M8 21h8M12 17v4"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: svg('<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5Z"/>'),
  bolt: svg('<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>'),
  check: svg('<path d="m5 12 5 5 9-10"/>'),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  gift: svg('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8C10 4 6.5 4 6.5 6.5S10 8 12 8c2 0 5.5 0 5.5-1.5S14 4 12 8Z"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  spark: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>'),
  shield: svg('<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
  star: svg('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>'),
  hand: svg('<path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-4.8-2.4L3.5 14a1.5 1.5 0 0 1 2.4-1.8L7 13.5"/>'),
  run: svg('<path d="m7 4 12 8-12 8Z"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
  join: svg('<circle cx="10" cy="8" r="4"/><path d="M3 21c1-4 3.6-6 7-6 1.5 0 2.8.3 3.9 1M18 14v6M15 17h6"/>'),
  hourglass: svg('<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 21c0-5-10-5-10-9"/>'),
  hammer: svg('<path d="m14 7 3-3 4 4-3 3M14 7l-9.5 9.5a2.1 2.1 0 0 0 3 3L17 10M14 7l3 3"/>')
};

const PAGES = [
  ['home', 'Dashboard', I.home, 'Your time card and the pulse of the community', 'Time bank'],
  ['market', 'Marketplace', I.market, 'Ask for help, or offer an hour of yours', 'Time bank'],
  ['sessions', 'Sessions', I.cal, 'Confirm a session to pay for it, then rate each other', 'Time bank'],
  ['wallet', 'Ledger', I.wallet, 'Double-entry statement, running balance, gifts and the audit', 'Time bank'],
  ['community', 'Community', I.users, 'Leaderboard, departments and new members', 'People'],
  ['chain', 'Kindness Chain', I.chain, 'How far your help travelled, found by a recursive query', 'People'],
  ['lab', 'SQL Lab', I.flask, '14 showcase queries, 10 ways to try to break the bank, and a live console', 'Database'],
  ['schema', 'Schema', I.db, 'ER diagram, tables, triggers, views, indexes and normalisation', 'Database'],
  ['tour', 'Demo Tour', I.play, 'A 7-minute presenter script with a timer, plus likely viva questions', 'Database']
];

// ---------------------------------------------------------------- formatting
const hue = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const avColor = n => `hsl(${hue(n)} 52% 45%)`;
const initials = n => String(n).split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const av = (n, cls = '') => `<span class="av ${cls}" style="background:${avColor(n)}" title="${esc(n)}">${esc(initials(n))}</span>`;
const num = v => { const n = Math.round(Number(v) * 100) / 100; return String(n).replace('-', '−'); };
const fmtH = (h, sign) => (sign && Number(h) > 0 ? '+' : '') + num(h) + ' h';
const toDate = ts => { const s = String(ts); return new Date(s.length === 10 ? s + 'T00:00:00Z' : s.replace(' ', 'T') + 'Z'); };
const ago = ts => {
  const s = (Date.now() - toDate(ts)) / 1000, a = Math.abs(s);
  const t = a < 60 ? '' : a < 3600 ? Math.round(a / 60) + ' min' : a < 86400 ? Math.round(a / 3600) + ' h' : Math.round(a / 86400) + ' d';
  return !t ? 'just now' : s < 0 ? 'in ' + t : t + ' ago';
};
const when = ts => toDate(ts).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const day = ts => toDate(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const starsTxt = v => v == null ? '<span class="muted">no ratings</span>' : `<span class="stars-static">${'★'.repeat(Math.round(v))}<span class="off">${'★'.repeat(5 - Math.round(v))}</span></span> <span class="mono small">${Number(v).toFixed(2)}</span>`;

const KW = new Set(`SELECT FROM WHERE JOIN LEFT INNER OUTER CROSS ON AND OR NOT IN EXISTS AS GROUP BY ORDER HAVING LIMIT OFFSET WITH RECURSIVE UNION ALL EXCEPT INTERSECT INSERT INTO VALUES UPDATE SET DELETE CASE WHEN THEN ELSE END DISTINCT OVER PARTITION IS NULL BEGIN COMMIT ROLLBACK EXPLAIN QUERY PLAN DESC ASC USING CREATE TABLE VIEW TRIGGER INDEX UNIQUE PRIMARY KEY REFERENCES FOREIGN CHECK DEFAULT BEFORE AFTER FOR EACH ROW RAISE ABORT CONFLICT DO NEW OLD INTEGER TEXT REAL BETWEEN LIKE CAST OF CASCADE RESTRICT PRAGMA EXCLUDED`.split(/\s+/));
const FN = new Set('SUM COUNT AVG MIN MAX ROUND COALESCE RANK DENSE_RANK ROW_NUMBER STRFTIME DATE DATETIME INSTR LENGTH NULLIF IFNULL'.split(' '));
const hl = sql => String(sql).replace(/(--[^\n]*)|('(?:[^']|'')*')|(:[A-Za-z_]\w*)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([&<>"])/g, (m, cm, str, prm, n, w, ch) => {
  if (cm) return `<span class="cm">${esc(cm)}</span>`;
  if (str) return `<span class="str">${esc(str)}</span>`;
  if (prm) return `<span class="prm">${esc(prm)}</span>`;
  if (n) return `<span class="num">${n}</span>`;
  if (w) { const u = w.toUpperCase(); return KW.has(u) ? `<span class="kw">${w}</span>` : FN.has(u) ? `<span class="fn">${w}</span>` : w; }
  return esc(ch);
});
const code = sql => `<pre class="code">${hl(sql)}</pre>`;

// ---------------------------------------------------------------- api + feedback
async function api(path, body) {
  const res = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let data;
  try { data = await res.json(); } catch (e) { data = { error: 'The server sent an unreadable answer' }; }
  if (!res.ok) { const err = new Error(data.error || res.statusText); err.xray = data.xray; throw err; }
  return data;
}
function toast(kind, title, msg, rule) {
  const el = document.createElement('div');
  el.className = 'toast' + (kind === 'bad' ? ' bad' : '');
  el.innerHTML = `<b>${esc(title)}</b>${msg ? `<span>${esc(msg)}</span>` : ''}${rule ? `<span class="rule">blocked by: ${esc(rule)}</span>` : ''}`;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .4s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 450); }, kind === 'bad' ? 7000 : 4500);
}
function confetti() {
  const box = document.createElement('div'); box.className = 'confetti';
  const colors = ['#f76707', '#f59f00', '#c2255c', '#16a34a', '#2563eb', '#7c3aed'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw'; p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * .35 + 's'; p.style.animationDuration = 1 + Math.random() * .9 + 's';
    box.appendChild(p);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 2600);
}
function showXray(label, x, error, open = true) {
  x = x || {};
  const sql = x.sql || [], rules = x.rules || [];
  $('#xraySql').innerHTML = sql.length ? sql.map((s, i) => `<div class="xstmt ${s.error ? 'fail' : ''}"><span class="i">${i + 1}</span>
      <div><div class="s">${hl(s.sql)}</div>${s.error ? `<div class="e">✗ ${esc(s.error)}</div>` : ''}</div>
      <span class="t">${s.error ? 'refused' : (s.rows !== undefined && !/^(BEGIN|COMMIT|ROLLBACK)/i.test(s.sql) ? s.rows + (s.rows === 1 ? ' row · ' : ' rows · ') : '') + s.ms + ' ms'}</span></div>`).join('')
    + (x.rolledBack ? '<div class="xstmt"><span class="i">↺</span><div class="s" style="color:#fca5a5">ROLLBACK: every statement above is undone. Nothing was saved.</div><span></span></div>' : '')
    : '<div class="xray-empty">No SQL recorded.</div>';
  $('#xrayRules').innerHTML = rules.length ? rules.map(r => `<div class="xrule" style="padding-left:${r.depth * 20}px">
      <span class="ic ${r.state}">${r.state === 'checked' ? '✓' : r.state === 'fired' ? '⚡' : '✗'}</span>
      <div><b>${esc(r.name)}</b> <span class="on">${esc(r.on || '')}</span>
      <div class="det ${r.state === 'refused' ? 'bad' : ''}">${r.state === 'checked' ? '<span style="color:#86efac">rule checked, passed</span>' : (r.detail || []).map(esc).join('<br>')}</div></div></div>`).join('')
    : `<div class="xray-empty">${sql.length ? 'No trigger or constraint was involved: this was a read.' : 'Triggers and constraints appear here.'}</div>`;
  const fired = rules.filter(r => r.state === 'fired').length, checked = rules.filter(r => r.state === 'checked').length;
  $('#xraySum').innerHTML = `<b>${esc(label)}</b> · ${error ? `<span style="color:#fca5a5">refused: ${esc(error)}</span>` : sql.some(s => /^COMMIT/i.test(s.sql)) ? 'committed' : 'done'}`;
  $('#xrayChips').innerHTML = `<span class="xchip">${sql.length} SQL</span>${fired ? `<span class="xchip fire">⚡ ${fired} fired</span>` : ''}${checked ? `<span class="xchip ok">✓ ${checked} checked</span>` : ''}`
    + (error || x.rolledBack ? '<span class="xchip bad">ROLLBACK</span>' : sql.some(s => /^COMMIT/i.test(s.sql)) ? '<span class="xchip ok">COMMIT</span>' : '');
  const bar = $('#xrayBar'); bar.classList.remove('xray-flash'); void bar.offsetWidth; bar.classList.add('xray-flash');
  if (open) setXray(true);
}
function setXray(v) { $('#xray').classList.toggle('open', v); document.body.classList.toggle('xopen', v); }
async function act(label, path, body, okTitle, after) {
  try {
    const r = await api(path, { me: S.me, ...(body || {}) });
    showXray(label, r.xray);
    const fired = (r.xray && r.xray.triggers || []).map(t => t.detail).join(' · ');
    toast('ok', okTitle || label, fired || 'Saved.');
    if (after) after(r);
    await refreshBoot();
    await render(true);
    return r;
  } catch (e) {
    showXray(label, e.xray, e.message);
    toast('bad', 'Refused by the database', e.message, e.xray && e.xray.rules && e.xray.rules[0] && e.xray.rules[0].name);
    return null;
  }
}

// ---------------------------------------------------------------- shell
async function refreshBoot() {
  S.boot = await api('/api/bootstrap');
  if (!S.boot.members.some(m => m.member_id === S.me)) S.me = S.boot.default_me;
  localStorage.setItem('samaya-me', S.me);
  renderMe();
}
const meRow = () => S.boot.members.find(m => m.member_id === S.me);
function renderMe() {
  const m = meRow();
  $('#meSel').innerHTML = S.boot.members.map(x => `<option value="${x.member_id}" ${x.member_id === S.me ? 'selected' : ''}>${esc(x.full_name)} · ${esc(x.dept)}</option>`).join('');
  $('#meAv').textContent = initials(m.full_name); $('#meAv').style.background = avColor(m.full_name);
  const p = $('#mePill'); p.textContent = fmtH(m.balance); p.classList.toggle('neg', m.balance < 0);
  p.title = `Balance ${fmtH(m.balance)} · promised ${fmtH(m.promised)} · free to spend ${fmtH(m.available)}`;
  const h = S.boot.health, ok = !h.problems && Math.abs(h.total) < 1e-9;
  $('#health').innerHTML = `<span class="dot" style="${ok ? '' : 'background:#ef4444;box-shadow:0 0 0 4px rgba(239,68,68,.2)'}"></span><span>${ok ? 'Ledger balanced · Σ = 0' : h.problems + ' broken transactions!'}</span>`;
  $('#nav').innerHTML = PAGES.map((p, i) => (i === 0 || PAGES[i - 1][4] !== p[4] ? `<div class="nav-label">${p[4]}</div>` : '')
    + `<a href="#/${p[0]}" data-p="${p[0]}">${p[2]}<span>${p[1]}</span>${p[0] === 'market' ? `<span class="count">${h.open}</span>` : ''}</a>`).join('');
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.p === route().page));
}
function route() {
  const [p, q] = location.hash.replace(/^#\/?/, '').split('?');
  return { page: PAGES.some(x => x[0] === p) ? p : 'home', params: new URLSearchParams(q || '') };
}
async function render(still) {
  const { page, params } = route();
  const P = PAGES.find(x => x[0] === page);
  document.title = P[1] + ' · Samaya';
  $('#title').textContent = P[1]; $('#subtitle').textContent = P[3];
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.p === page));
  const y = window.scrollY;
  try {
    const html = await VIEWS[page](params);
    $('#page').innerHTML = `<div class="page" ${still ? 'style="animation:none"' : ''}>${html}</div>`;
    if (AFTER[page]) AFTER[page](params);
  } catch (e) {
    $('#page').innerHTML = `<div class="page"><div class="card"><b>Could not load this page.</b><p class="muted">${esc(e.message)}</p></div></div>`;
  }
  window.scrollTo(0, still ? y : 0);
}

// ---------------------------------------------------------------- charts
function sparkline(h) {
  if (!h.length) return '';
  const W = 260, H = 64, xs = h.map(p => toDate(p.at).getTime()), ys = h.map(p => p.bal);
  const x0 = xs[0], x1 = Math.max(Date.now(), xs[xs.length - 1]), lo = Math.min(-2, ...ys), hi = Math.max(1, ...ys);
  const X = t => 3 + (W - 6) * (t - x0) / Math.max(1, x1 - x0), Y = v => H - 4 - (H - 8) * (v - lo) / Math.max(.01, hi - lo);
  let d = `M${X(xs[0]).toFixed(1)},${Y(ys[0]).toFixed(1)}`;
  for (let i = 1; i < h.length; i++) d += `H${X(xs[i]).toFixed(1)}V${Y(ys[i]).toFixed(1)}`;
  d += `H${X(x1).toFixed(1)}`;
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Balance over time">
    <defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#fff" stroke-opacity=".45" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>
    <line x1="0" x2="${W}" y1="${Y(-2)}" y2="${Y(-2)}" stroke="#fff" stroke-opacity=".25" vector-effect="non-scaling-stroke"/>
    <path d="${d}V${H}H${X(xs[0])}Z" fill="url(#sg)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>`;
}
function weeklyChart(weeks) {
  const W = 660, H = 220, L = 34, B = 30, T = 18, n = Math.max(1, weeks.length), bw = (W - L - 8) / n;
  const max = Math.max(4, ...weeks.map(w => w.hours)), step = max > 20 ? 10 : 5, top = Math.ceil(max / step) * step;
  const Y = v => T + (H - T - B) * (1 - v / top);
  let g = '';
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${v ? 'stroke-dasharray="3 5"' : ''}/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--ink-3)">${v}</text>`;
  const bars = weeks.map((w, i) => {
    const x = L + 4 + i * bw + bw * .17, bwid = bw * .66, y = Y(w.hours), last = i === weeks.length - 1;
    return `<g><rect x="${x}" y="${y}" width="${bwid}" height="${H - B - y}" rx="7" fill="${last ? 'url(#wg2)' : 'url(#wg)'}"><title>${w.week}: ${w.sessions} sessions, ${w.hours} h</title></rect>
      <text x="${x + bwid / 2}" y="${y - 6}" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">${num(w.hours)}</text>
      <text x="${x + bwid / 2}" y="${H - 10}" text-anchor="middle" font-size="11" fill="var(--ink-3)">${esc(day(w.from_day))}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="Hours exchanged per week">
    <defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff922b"/><stop offset="1" stop-color="#e8590c"/></linearGradient>
    <linearGradient id="wg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f783ac"/><stop offset="1" stop-color="#c2255c"/></linearGradient></defs>${g}${bars}</svg>`;
}
const stat = (icon, k, v, d) => `<div class="card stat"><span class="k">${icon}${k}</span><span class="v">${v}</span><span class="d">${d}</span></div>`;

// ---------------------------------------------------------------- views
const VIEWS = {}, AFTER = {};

VIEWS.home = async () => {
  const d = await api('/api/dashboard?me=' + S.me);
  const m = d.me, c = d.community, maxC = Math.max(1, ...d.categories.map(x => x.hours));
  const feedIco = { paid: ['var(--brand-soft)', 'var(--brand-ink)', I.bolt], asked: ['var(--info-soft)', 'var(--info)', I.hand], joined: ['var(--ok-soft)', 'var(--ok)', I.user] };
  const okLedger = !c.problems && Math.abs(c.money_sum) < 1e-9;
  return `<div class="grid">
    <div class="s5"><div class="timecard">
      <div class="tc-top">${I.hourglass} Samaya time card <span class="tc-chip"></span></div>
      <div class="tc-bal"><span class="flash-num">${num(m.balance)}</span><small>hours</small></div>
      <div class="tc-meta">Free to spend <b>${fmtH(m.available)}</b> · promised ${fmtH(m.promised)} · limit −2 h</div>
      <div class="tc-meta" style="margin-top:3px">Rank <b>#${m.rank}</b> of ${m.of} · gave <b>${num(m.hours_given)} h</b> · received ${num(m.hours_received)} h · ★ ${m.avg_rating ?? '–'}</div>
      <div class="skills-row" style="margin-top:12px">${d.skills.map(s => `<span class="tag" style="background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.28);color:#fff">${esc(s.name)}<span class="lvl">${esc(s.level)}</span></span>`).join('')}</div>
      <div class="tc-foot" style="margin-top:14px"><div><div class="tc-name">${esc(m.full_name)}</div><div class="tc-roll">${esc(m.roll_no)} · ${esc(m.dept)} · YEAR ${m.year}</div></div>${sparkline(d.history)}</div>
    </div></div>
    <div class="s7"><div class="stats4">
      ${stat(I.clock, 'Hours exchanged', `${num(c.hours)}<small> h</small>`, `${c.sessions} sessions completed and paid`)}
      ${stat(I.users, 'Members', c.members, 'each started with 3 welcome hours')}
      ${stat(I.star, 'Average rating', `${c.rating ?? '–'}<small> / 5</small>`, 'from peer reviews after sessions')}
      ${stat(I.market, 'Open requests', c.open_requests, 'waiting for someone to help')}
    </div></div>
    <div class="s7 card"><div class="card-h"><h3>Hours exchanged per week</h3><span class="sub">GROUP BY strftime('%Y-W%W')</span><a class="right btn sm ghost" href="#/lab?q=trend">See the SQL</a></div>${weeklyChart(d.weekly)}</div>
    <div class="s5 card health-card"><div class="card-h"><h3>Ledger health</h3><span class="sub">double-entry audit, live</span>
        <span class="right tag ${okLedger ? 'ok' : 'bad'}">${okLedger ? 'Balanced' : 'Broken'}</span></div>
      <div class="health-big"><div class="shield" style="${okLedger ? '' : 'background:var(--bad-soft);color:var(--bad)'}">${I.shield}</div>
        <div><div style="font:700 22px/1.2 var(--mono)">Σ credits = ${Number(c.money_sum).toFixed(6)}</div>
        <div class="muted small">Every transaction is 2 ledger legs that cancel out, so all the time in the bank always adds up to exactly zero.</div></div></div>
      <div class="kv"><span>Broken transactions (v_integrity_problems)</span><b>${c.problems}</b><span>Overdraft limit (trigger)</span><b>−2 h</b><span>Balance column stored anywhere?</span><b>No: derived by a VIEW</b></div>
      <div class="row"><a class="btn sm" href="#/lab?q=integrity">${I.run} Run the audit query</a><a class="btn sm ghost" href="#/lab?tab=break">${I.hammer} Try to break it</a></div>
    </div>
    <div class="s4 card"><div class="card-h"><h3>Most wanted skills</h3><span class="sub">demand ÷ supply</span></div>
      ${d.wanted.map(w => `<div class="want"><i style="background:${w.color}"></i><div class="ellipsis"><b>${esc(w.skill)}</b> <span class="muted small">${esc(w.category)}</span></div>
        <div class="small">${w.open_demand} waiting · ${w.supply ? `<span class="muted">${w.supply} can teach</span>` : '<span class="nobody">nobody teaches this</span>'}</div></div>`).join('') || '<div class="empty">No open requests.</div>'}
      <a class="btn sm ghost" style="margin-top:8px" href="#/lab?q=except">Found with EXCEPT →</a></div>
    <div class="s4 card"><div class="card-h"><h3>Hours by category</h3><span class="sub">LEFT JOIN keeps empty ones</span></div>
      ${d.categories.map(x => `<div class="bar-row"><span class="ellipsis">${esc(x.name)}</span><span class="bar"><i style="width:${100 * x.hours / maxC}%;background:${x.color}"></i></span><span class="num">${num(x.hours)} h</span></div>`).join('')}</div>
    <div class="s4 card"><div class="card-h"><h3>Live activity</h3><span class="sub">UNION ALL of 3 tables</span></div><div class="feed">
      ${d.feed.map(f => { const [bg, fg, ic] = feedIco[f.type]; return `<div class="feed-item"><span class="feed-ico" style="background:${bg};color:${fg}">${ic}</span>
        <div class="ellipsis" title="${esc(f.text)}">${f.type === 'paid' ? `<b>${fmtH(f.hours)}</b> · ${esc(f.text.replace(/^Session #\d+: /, ''))}` : esc(f.text)}</div><span class="t">${ago(f.at)}</span></div>`; }).join('')}</div></div>
  </div>`;
};

// ---- marketplace
VIEWS.market = async () => {
  const d = await api('/api/requests?me=' + S.me);
  S.cache.req = d;
  const cats = S.boot.categories;
  const groups = cats.map(c => `<optgroup label="${esc(c.name)}">${S.boot.skills.filter(s => s.category_id === c.category_id).map(s => `<option value="${s.skill_id}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
  return `<div class="grid">
    <div class="s8">
      <div class="toolbar">
        <label class="search"><span>${I.search}</span><input class="input" id="mq" placeholder="Search requests, skills, people" value="${esc(S.market.q)}"></label>
        <div class="chips"><button class="chip ${S.market.cat ? '' : 'on'}" data-act="cat" data-id="0">All</button>${cats.map(c => `<button class="chip ${S.market.cat === c.category_id ? 'on' : ''}" data-act="cat" data-id="${c.category_id}"><i style="background:${c.color}"></i>${esc(c.name)}</button>`).join('')}</div>
        <label class="switch"><input type="checkbox" id="mmine" ${S.market.mine ? 'checked' : ''}>Only what I can teach</label>
      </div>
      <div class="reqs" id="reqs"></div>
    </div>
    <div class="s4" style="display:grid;gap:18px;align-content:start">
      <form class="card" data-form="ask">
        <div class="card-h"><h3>Ask for help</h3><span class="sub">you pay only when it's done</span></div>
        <label class="field"><span>Skill</span><select class="input" name="skill_id" required>${groups}</select></label>
        <label class="field"><span>What do you need?</span><input class="input" name="title" maxlength="120" placeholder="e.g. Normalization before the internal" required></label>
        <label class="field"><span>Details (optional)</span><textarea class="input" name="details" rows="2" placeholder="When, where, what you already tried"></textarea></label>
        <div class="field"><span>Hours</span><div class="seg">${[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map(h => `<button type="button" data-act="askHrs" data-h="${h}" class="${h === 1 ? 'on' : ''}">${h}</button>`).join('')}</div><input type="hidden" name="hours" value="1"></div>
        <div class="preview" id="askPreview"></div>
        <button class="btn primary" style="width:100%">${I.hand} Post request</button>
      </form>
      <div class="card"><div class="card-h"><h3>My requests</h3><span class="sub">${d.mine.length} recent</span></div><div class="mini-list">
        ${d.mine.map(r => `<div class="mini"><span class="status st-${r.status}">${r.status}</span><div class="grow ellipsis" title="${esc(r.title)}">${esc(r.title)}</div><b class="mono">${num(r.hours)}h</b>
          ${r.status === 'OPEN' ? `<button class="btn sm ghost danger" data-act="withdraw" data-id="${r.request_id}">Withdraw</button>` : ''}</div>`).join('') || '<div class="empty">You have not asked for anything yet.</div>'}
      </div></div>
    </div></div>`;
};
function reqCard(r) {
  const mine = r.requester_id === S.me;
  return `<div class="card req ${mine ? 'mine' : ''}" style="--c:${r.color}">
    <div class="row"><span class="tag" style="color:${r.color}"><i style="width:7px;height:7px;border-radius:50%;background:${r.color};display:inline-block"></i>${esc(r.skill)}</span>${mine ? '<span class="tag brand">yours</span>' : ''}<span class="hrs">${num(r.hours)}<small> h</small></span></div>
    <h4>${esc(r.title)}</h4>${r.details ? `<p class="details">${esc(r.details)}</p>` : ''}
    <div class="row small muted">${av(r.requester, 'sm')}<span class="ellipsis">${esc(r.requester)} · ${esc(r.dept)}</span><span style="margin-left:auto;white-space:nowrap">${ago(r.created_at)}</span></div>
    <div class="small">${r.helpers ? `<span class="muted">${r.helpers} member${r.helpers > 1 ? 's' : ''} can teach this</span>` : `<span class="nobody">${I.info.replace('<svg', '<svg width="14" height="14"')} Nobody on campus teaches this yet</span>`}</div>
    <div class="acts">${mine ? `<button class="btn sm" data-act="matches" data-id="${r.request_id}">${I.spark} Best matches</button><button class="btn sm ghost danger" data-act="withdraw" data-id="${r.request_id}">Withdraw</button>`
      : r.can_help ? `<button class="btn sm primary" data-act="offer" data-id="${r.request_id}">${I.hand} Offer help</button>`
      : `<button class="btn sm ghost" data-act="offer" data-id="${r.request_id}" title="The database checks whether you teach this skill">Offer anyway</button><span class="muted small">you don't teach this</span>`}</div>
    <div id="slot-${r.request_id}"></div></div>`;
}
function renderReqs() {
  const q = S.market.q.toLowerCase();
  const list = S.cache.req.open.filter(r => (!S.market.cat || r.category_id === S.market.cat) && (!S.market.mine || r.can_help)
    && (!q || (r.title + ' ' + r.skill + ' ' + r.requester + ' ' + (r.details || '')).toLowerCase().includes(q)));
  $('#reqs').innerHTML = list.map(reqCard).join('') || '<div class="card empty" style="grid-column:1/-1">No open requests match. Try another filter, or ask for help yourself.</div>';
}
function askPreview() {
  const f = $('form[data-form="ask"]'); if (!f) return;
  const m = meRow(), h = Number(f.hours.value), after = m.available - h;
  const lo = -2, hi = Math.max(10, m.balance + 1), pos = Math.min(100, Math.max(0, (after - lo) / (hi - lo) * 100));
  $('#askPreview').innerHTML = `<div class="line"><span>Balance</span><b>${fmtH(m.balance)}</b></div><div class="line"><span>Already promised (open + matched)</span><b>${fmtH(-m.promised, true)}</b></div>
    <div class="line"><span>This request</span><b>${fmtH(-h, true)}</b></div><div class="line total"><span>Free after posting</span><b style="color:${after < -2 ? 'var(--bad)' : 'var(--ok)'}">${fmtH(after)}</b></div>
    <div class="meter"><i style="left:calc(${pos}% - 2px)"></i></div><div class="meter-scale"><span>−2 h limit</span><span>${hi} h</span></div>
    ${after < -2 ? `<div class="err small">${I.info.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} The database will refuse this (trigger trg_request_affordable). Press post anyway to watch it happen.</div>` : '<div class="muted small">Checked again inside the database by a trigger, not just here.</div>'}`;
}
AFTER.market = () => {
  renderReqs(); askPreview();
  $('#mq').addEventListener('input', e => { S.market.q = e.target.value; renderReqs(); });
  $('#mmine').addEventListener('change', e => { S.market.mine = e.target.checked; renderReqs(); });
};

// ---- sessions
VIEWS.sessions = async () => {
  const d = await api('/api/sessions?me=' + S.me);
  const groups = {
    action: d.sessions.filter(s => s.status === 'SCHEDULED' || (s.status === 'COMPLETED' && !s.reviewed)),
    done: d.sessions.filter(s => s.status === 'COMPLETED'),
    cancelled: d.sessions.filter(s => s.status === 'CANCELLED')
  };
  const list = groups[S.sessTab];
  const tab = (k, l) => `<button class="${S.sessTab === k ? 'on' : ''}" data-act="sessTab" data-id="${k}">${l}<span class="n">${groups[k].length}</span></button>`;
  return `<div class="tabs">${tab('action', 'Needs you')}${tab('done', 'Completed')}${tab('cancelled', 'Cancelled')}</div>
    <div style="display:grid;gap:12px">${list.map(sessCard).join('') || '<div class="card empty">Nothing here. Offer help in the Marketplace to get a session going.</div>'}</div>`;
};
function sessCard(s) {
  const other = s.i_help ? s.requester : s.helper, past = toDate(s.scheduled_at) < new Date();
  let acts = '';
  if (s.status === 'SCHEDULED') {
    acts = (s.i_help ? `<span class="muted small" style="max-width:190px;text-align:right">Waiting for ${esc(s.requester.split(' ')[0])} to confirm. The learner pays, so only they can.</span>`
      : `<button class="btn primary" data-act="complete" data-id="${s.session_id}">${I.check} Confirm &amp; pay ${fmtH(s.hours)}</button>`)
      + `<button class="btn sm ghost danger" data-act="cancelSession" data-id="${s.session_id}">Cancel</button>`;
  } else if (s.status === 'COMPLETED' && !s.reviewed) {
    acts = `<form class="row" data-form="review" data-id="${s.session_id}"><span class="stars">${[1, 2, 3, 4, 5].map(v => `<button type="button" data-act="star" data-v="${v}" class="${v <= 5 ? 'on' : ''}">★</button>`).join('')}</span>
      <input type="hidden" name="stars" value="5"><input class="input" name="comment" placeholder="Say thanks (optional)" style="width:190px;padding:6px 9px"><button class="btn sm dark">Rate</button></form>`;
  } else if (s.status === 'COMPLETED') acts = '<span class="tag ok">Reviewed</span>';
  return `<div class="card sess" style="--c:${s.color}"><span class="stripe"></span><div class="grow">
    <h4>${esc(s.title)}</h4>
    <div class="meta">${s.i_help ? `<span>You teach</span>${av(other, 'sm')}<b>${esc(other)}</b>` : `${av(other, 'sm')}<b>${esc(other)}</b><span>teaches you</span>`}
      <span class="tag">${esc(s.skill)}</span><span>${when(s.scheduled_at)}</span><b class="mono">${num(s.hours)} h</b><span class="status st-${s.status}">${s.status}</span></div>
    ${s.status === 'SCHEDULED' && past && !s.i_help ? `<div class="awaiting" style="margin-top:6px"><span class="pulse"></span>The session time has passed. Confirm it to pay ${esc(other.split(' ')[0])}: a trigger moves the hours.</div>` : ''}
    ${s.status === 'COMPLETED' ? `<div class="meta" style="margin-top:4px">Completed ${ago(s.completed_at)} · ${s.i_help ? `you earned <b class="plus">${fmtH(s.hours, true)}</b>` : `you paid <b class="minus">${fmtH(-s.hours)}</b>`}${s.their_stars ? ` · they rated you <span class="stars-static">${'★'.repeat(s.their_stars)}</span>` : ''}</div>` : ''}
  </div><div class="acts">${acts}</div></div>`;
}

// ---- ledger
VIEWS.wallet = async () => {
  const d = await api('/api/ledger?me=' + S.me);
  const m = meRow(), a = d.audit, ok = !a.problems && Math.abs(a.total) < 1e-9;
  return `<div class="grid">
    <div class="s8 card"><div class="card-h"><h3>Statement for ${esc(m.full_name)}</h3><span class="sub">running balance = SUM(amount) OVER (ORDER BY created_at)</span><a class="right btn sm ghost" href="#/lab?q=window">See the SQL</a></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Type</th><th>Transaction</th><th>With</th><th class="num">Amount</th><th class="num">Balance</th></tr></thead><tbody>
      ${d.rows.map(r => `<tr><td class="muted small" style="white-space:nowrap">${day(r.created_at)}</td><td><span class="kind k-${r.kind}">${r.kind}</span></td>
        <td>${esc(r.memo)}</td><td class="small">${r.other ? `<span class="row" style="gap:6px">${av(r.other, 'sm')}${esc(r.other)}</span>` : ''}</td>
        <td class="num ${r.amount > 0 ? 'plus' : 'minus'}">${fmtH(r.amount, true)}</td><td class="num"><b>${num(r.running)}</b></td></tr>`).join('')}
      </tbody></table></div></div>
    <div class="s4" style="display:grid;gap:18px;align-content:start">
      <form class="card" data-form="gift"><div class="card-h"><h3>Gift hours</h3><span class="sub">an explicit transaction</span></div>
        <label class="field"><span>To</span><select class="input" name="to">${S.boot.members.filter(x => x.member_id !== S.me).map(x => `<option value="${x.member_id}">${esc(x.full_name)} · ${esc(x.dept)}</option>`).join('')}</select></label>
        <label class="field"><span>Hours (try a big number)</span><input class="input mono" name="hours" type="number" step="0.5" min="0.5" value="1"></label>
        <label class="field"><span>Note</span><input class="input" name="memo" placeholder="Thanks for the notes!"></label>
        <pre class="code wrap">${hl("BEGIN;\nINSERT INTO txn (kind, memo) VALUES ('GIFT', :memo);\nINSERT INTO ledger_entry VALUES (.., :me, -:hours);\nINSERT INTO ledger_entry VALUES (.., :to, +:hours);\nCOMMIT;  -- ROLLBACK if any step fails")}</pre>
        <button class="btn primary" style="width:100%;margin-top:12px">${I.gift} Send gift</button></form>
      <div class="card"><div class="card-h"><h3>Bank-wide audit</h3><span class="right tag ${ok ? 'ok' : 'bad'}">${ok ? 'All good' : 'Problem'}</span></div>
        <div class="kv"><span>Transactions</span><b>${a.txns}</b><span>Ledger legs</span><b>${a.legs}</b><span>Legs ÷ transactions</span><b>${(a.legs / a.txns).toFixed(2)}</b><span>Sum of every leg</span><b>${Number(a.total).toFixed(6)}</b><span>Broken transactions</span><b>${a.problems}</b></div>
        <p class="muted small" style="margin:10px 0 0">The bank never stores a balance. It is always derived from the ledger by the view <span class="mono">v_balance</span>, so it can never drift out of sync.</p></div>
    </div></div>`;
};

// ---- community
VIEWS.community = async () => {
  const d = await api('/api/people');
  const maxK = Math.max(1, ...d.board.map(b => b.karma)), maxD = Math.max(1, ...d.depts.map(x => x.hours_given));
  const groups = S.boot.categories.map(c => `<optgroup label="${esc(c.name)}">${S.boot.skills.filter(s => s.category_id === c.category_id).map(s => `<option value="${s.skill_id}">${esc(s.name)}</option>`).join('')}</optgroup>`).join('');
  return `<div class="grid">
    <div class="s8 card"><div class="card-h"><h3>Leaderboard</h3><span class="sub">view v_leaderboard · RANK() OVER (ORDER BY karma DESC)</span><a class="right btn sm ghost" href="#/lab?q=rank">Rank per department →</a></div>
      <div class="tbl-wrap" style="max-height:680px"><table class="tbl"><thead><tr><th>#</th><th>Member</th><th>Dept</th><th class="num">Given</th><th class="num">Received</th><th>Rating</th><th>Karma</th></tr></thead><tbody>
      ${d.board.map(b => `<tr class="${b.member_id === S.me ? 'me-row' : ''}"><td>${b.rank <= 3 ? `<span class="medal m${b.rank}">${b.rank}</span>` : `<span class="mono muted">${b.rank}</span>`}</td>
        <td><div class="row" style="gap:9px">${av(b.full_name)}<div><b>${esc(b.full_name)}</b><div class="muted small mono">${esc(b.roll_no)}</div></div></div></td>
        <td><span class="tag">${esc(b.dept)}</span></td><td class="num">${num(b.hours_given)} h</td><td class="num muted">${num(b.hours_received)} h</td>
        <td style="white-space:nowrap">${starsTxt(b.avg_rating)}</td><td><div class="karma"><span class="bar"><i style="width:${100 * b.karma / maxK}%"></i></span><b class="mono small">${num(b.karma)}</b></div></td></tr>`).join('')}
      </tbody></table></div></div>
    <div class="s4" style="display:grid;gap:18px;align-content:start">
      <div class="card"><div class="card-h"><h3>Departments</h3><span class="sub">hours given</span></div>
        ${d.depts.map(x => `<div class="bar-row" style="grid-template-columns:52px 1fr 64px"><b>${esc(x.dept)}</b><span class="bar"><i style="width:${100 * x.hours_given / maxD}%;background:linear-gradient(90deg,#f59f00,#e8590c)"></i></span><span class="num">${num(x.hours_given)} h</span></div>`).join('')}</div>
      <form class="card" data-form="join"><div class="card-h"><h3>Join Samaya</h3><span class="sub">a trigger pays 3 welcome hours</span></div>
        <label class="field"><span>Full name</span><input class="input" name="full_name" placeholder="Your name" required></label>
        <div class="row"><label class="field grow"><span>Department</span><select class="input" name="dept_id">${S.boot.departments.map(x => `<option value="${x.dept_id}">${esc(x.code)}</option>`).join('')}</select></label>
          <label class="field grow"><span>Year</span><select class="input" name="year">${[1, 2, 3, 4].map(y => `<option>${y}</option>`).join('')}</select></label></div>
        <label class="field"><span>Email (optional, checked by a LIKE pattern)</span><input class="input" name="email" placeholder="name@campus.example"></label>
        <div class="row"><label class="field grow"><span>I can teach</span><select class="input" name="skill_id">${groups}</select></label>
          <label class="field"><span>Level</span><select class="input" name="level"><option>Beginner</option><option selected>Intermediate</option><option>Expert</option></select></label></div>
        <button class="btn primary" style="width:100%">${I.join} Join and get 3 hours</button></form>
      <form class="card" data-form="teach"><div class="card-h"><h3>Teach a skill</h3><span class="sub">INSERT … ON CONFLICT DO UPDATE</span></div>
        <div class="row"><label class="field grow"><span>Skill</span><select class="input" name="skill_id">${groups}</select></label>
          <label class="field"><span>Level</span><select class="input" name="level"><option>Beginner</option><option selected>Intermediate</option><option>Expert</option></select></label></div>
        <button class="btn" style="width:100%">Save (adds it, or updates the level)</button></form>
    </div></div>`;
};

// ---- kindness chain
VIEWS.chain = async () => {
  const d = await api('/api/chain?me=' + S.me);
  const kids = {}, depth = { [S.me]: 0 }, info = {}, hours = {}, order = [S.me];
  d.rows.forEach(r => { info[r.member_id] = r; });
  const edges = d.rows.filter(r => r.parent != null);
  for (let i = 0; i < order.length; i++) {                        // breadth-first: each person once, at their shortest distance
    const p = order[i];
    edges.filter(e => e.parent === p && depth[p] < 3).forEach(e => {
      if (depth[e.member_id] !== undefined) return;
      depth[e.member_id] = depth[p] + 1; (kids[p] = kids[p] || []).push(e.member_id); hours[e.member_id] = e.hours; order.push(e.member_id);
    });
  }
  const me = meRow(), byDepth = [1, 2, 3].map(k => order.filter(id => depth[id] === k).length);
  if (order.length === 1) return `<div class="card empty" style="padding:50px">${I.chain.replace('<svg', '<svg width="40" height="40"')}<h3>No chain yet</h3><p>${esc(me.full_name)} has not completed a session as a helper. Offer help in the Marketplace and come back.</p><a class="btn primary" href="#/market">Go to the Marketplace</a></div>`;
  const leaves = n => (kids[n] || []).length ? kids[n].reduce((s, c) => s + leaves(c), 0) : 1;
  const weight = n => Math.sqrt(leaves(n));                         // big subtrees get more room, small ones still get some
  const pos = {}, R = [0, 125, 225, 315];
  const place = (n, a0, a1) => {
    const a = (a0 + a1) / 2; pos[n] = [R[depth[n]] * Math.cos(a), R[depth[n]] * Math.sin(a)];
    const ks = kids[n] || [], tot = ks.reduce((s, c) => s + weight(c), 0); let cur = a0;
    ks.forEach(c => { const span = (a1 - a0) * weight(c) / tot; place(c, cur, cur + span); cur += span; });
  };
  place(S.me, -Math.PI / 2, Math.PI * 1.5);
  const col = ['#e8590c', '#f59f00', '#d6336c', '#7048e8'], rad = [30, 21, 16, 13];
  const edgesSvg = order.slice(1).map(id => { const p = Object.keys(kids).find(k => kids[k].includes(id)); const [x1, y1] = pos[p], [x2, y2] = pos[id];
    return `<path class="edge d${depth[id]}" d="M${x1},${y1} Q${(x1 + x2) / 2 * 1.05},${(y1 + y2) / 2 * 1.05} ${x2},${y2}"><title>${esc(info[p].full_name)} helped ${esc(info[id].full_name)}: ${num(hours[id])} h</title></path>`; }).join('');
  const nodes = order.map(id => { const [x, y] = pos[id], k = depth[id], n = info[id].full_name;
    return `<g class="node" transform="translate(${x},${y})"><circle r="${rad[k]}" fill="${col[k]}"><title>${esc(n)} · ${esc(info[id].dept)}${k ? ' · ' + num(hours[id]) + ' h' : ''}</title></circle>
      <text class="init" text-anchor="middle" dy="4" ${k === 0 ? 'font-size="14"' : ''}>${esc(initials(n))}</text>
      <text text-anchor="middle" dy="${rad[k] + 14}">${esc(k === 0 ? n : n.split(' ')[0])}</text></g>`; }).join('');
  const lab = S.boot.lab.find(l => l.id === 'chain');
  return `<div class="grid">
    <div class="s7 card chain-wrap"><div class="card-h"><h3>Who your help reached</h3><span class="sub">you → people you helped → people they helped → …</span></div>
      <svg class="chain-svg" viewBox="-360 -360 720 720">${[1, 2, 3].map(k => `<circle class="ring" r="${R[k]}"/>`).join('')}${edgesSvg}${nodes}</svg>
      <div class="legend"><span><i style="background:${col[0]}"></i>You</span><span><i style="background:${col[1]}"></i>Helped by you</span><span><i style="background:${col[2]}"></i>2 hops</span><span><i style="background:${col[3]}"></i>3 hops</span></div></div>
    <div class="s5" style="display:grid;gap:18px;align-content:start">
      <div class="stats4" style="grid-template-columns:repeat(3,1fr)">${stat(I.hand, 'Helped directly', byDepth[0], 'depth 1')}${stat(I.chain, 'Two hops away', byDepth[1], 'depth 2')}${stat(I.spark, 'Three hops', byDepth[2], 'depth 3')}</div>
      <div class="card"><div class="card-h"><h3>How the database finds this</h3><span class="tag sql">WITH RECURSIVE</span></div>
        <p class="small muted" style="margin-top:0">A recursive CTE starts from you (the anchor) and repeatedly joins the "helped" relation onto the rows it found last time. The <span class="mono">path</span> column stops it from walking in circles, and <span class="mono">depth &lt; 3</span> stops it after three hops. ${order.length - 1} people reached.</p>
        <pre class="code wrap">${hl(lab.sql)}</pre><a class="btn sm" style="margin-top:10px" href="#/lab?q=chain">${I.run} Run it in the SQL Lab</a></div>
    </div></div>`;
};

// ---- SQL lab
VIEWS.lab = async params => {
  if (params.get('q')) { S.lab.sel = params.get('q'); S.lab.tab = 'queries'; }
  if (params.get('tab')) S.lab.tab = params.get('tab');
  const t = (k, l, n) => `<button class="${S.lab.tab === k ? 'on' : ''}" data-act="labTab" data-id="${k}">${l}<span class="n">${n}</span></button>`;
  let body = '';
  if (S.lab.tab === 'queries') {
    const L = S.boot.lab.find(l => l.id === S.lab.sel) || S.boot.lab[0];
    body = `<div class="lab"><div class="qlist">${S.boot.lab.map((l, i) => `<button class="q ${l.id === L.id ? 'on' : ''}" data-act="pickQ" data-id="${l.id}"><b><span class="n">${String(i + 1).padStart(2, '0')}</span>${esc(l.title)}</b><span class="tags">${l.tags.map(x => `<span>${esc(x)}</span>`).join(' · ')}</span></button>`).join('')}</div>
      <div class="card"><div class="card-h"><h3>${esc(L.title)}</h3><div class="chips">${L.tags.map(x => `<span class="tag sql">${esc(x)}</span>`).join('')}</div>
        <button class="right btn primary" data-act="runQ" data-id="${L.id}">${I.run} Run</button></div>
        <div class="why">${I.info}<span>${esc(L.why)}</span></div><div style="height:12px"></div>${code(L.sql)}<div id="qres"></div></div></div>`;
  } else if (S.lab.tab === 'break') {
    body = `<div class="why" style="margin-bottom:14px">${I.shield}<span>Each card tries something the bank must never allow. The attempt runs for real inside a transaction, the database refuses it with the rule named below, and everything is rolled back. Watch the X-ray.</span></div>
      <div class="breaks">${S.boot.breaks.map(b => `<button class="card brk" data-act="brk" data-id="${b.id}" id="brk-${b.id}"><span class="tag bad">${esc(b.kind)}</span><h4>${esc(b.title)}</h4><span class="rule">${esc(b.rule)}</span><span class="small" style="color:var(--bad);font-weight:700;margin-top:auto">${I.hammer.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} Try it</span></button>`).join('')}</div>
      <div id="brkres" style="margin-top:16px"></div>`;
  } else {
    body = `<div class="grid"><div class="s12 card console"><div class="card-h"><h3>SQL console</h3><span class="sub">runs on a separate read-only connection: SELECT anything, change nothing</span>
        <select class="input right" style="width:auto" id="ex"><option value="">Examples…</option>${EXAMPLES.map((e, i) => `<option value="${i}">${esc(e[0])}</option>`).join('')}</select></div>
      <textarea class="input" id="sqlbox" spellcheck="false">${esc(S.lab.sql || EXAMPLES[0][1])}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn primary" data-act="runSql">${I.run} Run</button><span class="muted small">Ctrl + Enter</span></div><div id="sqlres"></div></div></div>`;
  }
  return `<div class="tabs">${t('queries', 'Showcase queries', S.boot.lab.length)}${t('break', 'Break it', S.boot.breaks.length)}${t('console', 'Console', 'read-only')}</div>${body}`;
};
const EXAMPLES = [
  ['Top 5 helpers', 'SELECT full_name, dept, hours_given, avg_rating\nFROM v_member_stats\nORDER BY hours_given DESC\nLIMIT 5;'],
  ['Who is closest to the overdraft limit', 'SELECT full_name, balance, promised, available\nFROM v_wallet\nWHERE member_id <> 1\nORDER BY available\nLIMIT 5;'],
  ['Skill market', 'SELECT skill, category, supply, open_demand, total_demand\nFROM v_skill_market\nORDER BY open_demand DESC, supply;'],
  ['Trigger audit trail', 'SELECT log_id, trigger_name, action, detail, at\nFROM audit_log\nORDER BY log_id DESC;'],
  ['Every trigger in the schema', "SELECT name, tbl_name FROM sqlite_master WHERE type = 'trigger';"],
  ['Try to delete the ledger (blocked)', 'DELETE FROM ledger_entry;']
];
function table(cols, rows) {
  if (!rows.length) return '<div class="empty">0 rows.</div>';
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 300).map(r => `<tr>${cols.map(c => {
    const v = r[c]; return v === null ? '<td class="muted mono">NULL</td>' : typeof v === 'number' ? `<td class="num">${num(v)}</td>` : `<td>${esc(v)}</td>`;
  }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
async function runQ(id) {
  const L = S.boot.lab.find(l => l.id === id);
  try {
    const r = await api('/api/lab/' + id, { me: S.me });
    $('#qres').innerHTML = `<div class="res-meta"><span class="tag ok">${r.rows.length} rows</span><span>${r.ms} ms</span><span>run as member #${S.me} (${esc(meRow().full_name)})</span></div>${table(r.columns, r.rows)}`;
    showXray('SQL Lab · ' + L.title, { sql: [{ sql: L.sql.replace(/\s+/g, ' '), ms: r.ms, rows: r.rows.length }] }, null, false);
  } catch (e) { $('#qres').innerHTML = `<div class="err" style="margin-top:12px">${esc(e.message)}</div>`; }
}
async function runSql() {
  const sql = $('#sqlbox').value; S.lab.sql = sql;
  try {
    const r = await api('/api/sql', { sql });
    $('#sqlres').innerHTML = `<div class="res-meta"><span class="tag ok">${r.total} rows</span><span>${r.ms} ms</span>${r.total > 300 ? '<span>showing first 300</span>' : ''}</div>${table(r.columns, r.rows)}`;
    showXray('Console', { sql: [{ sql, ms: r.ms, rows: r.total }] }, null, false);
  } catch (e) {
    $('#sqlres').innerHTML = `<div class="verdict" style="background:var(--bad-soft)"><span style="color:var(--bad)">${I.x.replace('<svg', '<svg width="20" height="20"')}</span><div><b class="err">${esc(e.message)}</b>${e.xray && e.xray.rule ? `<div class="small muted">Blocked by: ${esc(e.xray.rule)}. The console connection is opened read-only, so even DELETE or DROP cannot change anything.</div>` : ''}</div></div>`;
    showXray('Console', { sql: [{ sql, ms: 0, error: e.message }], rules: e.xray && e.xray.rule ? [{ name: e.xray.rule, state: 'refused', depth: 0, detail: [e.message] }] : [] }, e.message, false);
  }
}
async function runBreak(id) {
  const b = S.boot.breaks.find(x => x.id === id);
  $$('.brk').forEach(x => x.classList.toggle('on', x.id === 'brk-' + id));
  try {
    const r = await api('/api/break/' + id, { me: S.me });
    const refused = r.steps.filter(s => !s.ok);
    $('#brkres').innerHTML = `<div class="card"><div class="card-h"><h3>${esc(b.title)}</h3><span class="tag bad">${esc(b.kind)}</span><span class="right muted small">ran as ${esc(meRow().full_name)}</span></div>
      ${r.steps.map(s => `<div class="step"><span class="ico ${s.ok ? 'ok' : 'bad'}">${s.ok ? '✓' : '✗'}</span><div>${code(s.sql)}${s.ok ? `<div class="small muted">${esc(s.note || 'accepted')}</div>` : `<div class="err">${esc(s.error)}</div><div class="small muted">blocked by <b class="mono">${esc(s.rule || 'the database')}</b></div>`}</div></div>`).join('')}
      <div class="verdict good">${I.shield}<div><b>${refused.length ? 'The database refused it, and the transaction was rolled back.' : 'Allowed in, then caught by the audit.'}</b><div class="small">${esc(r.extra || 'Nothing was saved: your data is exactly as it was before you clicked.')}</div></div></div></div>`;
    showXray('Break it · ' + b.title, { sql: r.sql, rolledBack: true, rules: refused.map(s => ({ name: s.rule || 'constraint', state: 'refused', depth: 0, detail: [s.error] })) }, refused.length ? refused[refused.length - 1].error : null);
    $('#brkres').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (e) { toast('bad', 'Could not run the demo', e.message); }
}
AFTER.lab = () => {
  if (S.lab.tab === 'queries') runQ((S.boot.lab.find(l => l.id === S.lab.sel) || S.boot.lab[0]).id);
  if (S.lab.tab === 'console') {
    $('#sqlbox').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runSql(); } });
    $('#ex').addEventListener('change', e => { if (e.target.value !== '') { $('#sqlbox').value = EXAMPLES[e.target.value][1]; runSql(); } });
  }
};

// ---- schema
const ER = {
  department: [20, 20, [['dept_id', 'pk'], ['code', ''], ['name', '']]],
  member: [250, 20, [['member_id', 'pk'], ['roll_no', ''], ['full_name', ''], ['email', ''], ['dept_id', 'fk'], ['year', ''], ['is_system', '']]],
  member_skill: [490, 20, [['member_id', 'pk fk'], ['skill_id', 'pk fk'], ['level', '']]],
  skill: [730, 20, [['skill_id', 'pk'], ['name', ''], ['category_id', 'fk']]],
  category: [730, 250, [['category_id', 'pk'], ['name', ''], ['color', '']]],
  help_request: [490, 250, [['request_id', 'pk'], ['requester_id', 'fk'], ['skill_id', 'fk'], ['title', ''], ['hours', ''], ['status', '']]],
  session: [250, 290, [['session_id', 'pk'], ['request_id', 'fk'], ['helper_id', 'fk'], ['scheduled_at', ''], ['status', ''], ['completed_at', '']]],
  review: [20, 250, [['review_id', 'pk'], ['session_id', 'fk'], ['reviewer_id', 'fk'], ['reviewee_id', 'fk'], ['stars', '']]],
  txn: [250, 520, [['txn_id', 'pk'], ['kind', ''], ['session_id', 'fk'], ['memo', '']]],
  ledger_entry: [490, 520, [['entry_id', 'pk'], ['txn_id', 'fk'], ['member_id', 'fk'], ['amount', '']]],
  audit_log: [20, 520, [['log_id', 'pk'], ['trigger_name', ''], ['detail', '']]]
};
const REL = [ // polyline points: first = the "many" side (FK), last = the "one" side (PK)
  [[250, 104], [230, 104], [230, 65], [210, 65], 'N', '1'], [[490, 65], [440, 65], 'N', '1'], [[680, 65], [730, 65], 'N', '1'], [[825, 111], [825, 250], 'N', '1'],
  [[680, 300], [705, 300], [705, 90], [730, 90], 'N', '1'], [[490, 270], [460, 270], [460, 150], [440, 150], 'N', '1'], [[440, 330], [490, 330], 'N', '1'],
  [[345, 290], [345, 187], 'N', '1'], [[210, 330], [250, 330], 'N', '1'], [[115, 250], [115, 215], [300, 215], [300, 187], 'N ×2', '1'],
  [[345, 520], [345, 438], '0..1', '1'], [[490, 575], [440, 575], '2', '1'], [[585, 520], [585, 470], [470, 470], [470, 170], [440, 170], 'N', '1']
];
function erDiagram(counts) {
  const boxes = Object.entries(ER).map(([name, [x, y, cols]]) => {
    const h = 26 + cols.length * 19 + 8;
    return `<g class="tbox" data-act="schemaTable" data-id="${name}"><rect class="body" x="${x}" y="${y}" width="190" height="${h}" rx="9"/><rect class="head" x="${x}" y="${y}" width="190" height="26" rx="9"/><rect class="head" x="${x}" y="${y + 16}" width="190" height="10"/>
      <text class="tn" x="${x + 10}" y="${y + 18}">${name}</text><text x="${x + 180}" y="${y + 18}" text-anchor="end" style="fill:#c9c0b6;font-size:10.5px">${counts[name] ?? ''} rows</text>
      ${cols.map(([c, k], i) => `<text class="${k.includes('pk') ? 'pk' : k.includes('fk') ? 'fk' : ''}" x="${x + 10}" y="${y + 44 + i * 19}">${k.includes('pk') ? '🔑 ' : k.includes('fk') ? '↗ ' : '   '}${c}</text>`).join('')}</g>`;
  }).join('');
  const rels = REL.map(r => {
    const pts = r.slice(0, -2), [a, b] = r.slice(-2), [p0, p1] = [pts[0], pts[pts.length - 1]];
    const off = (p, q) => [p[0] + (q[0] - p[0] ? Math.sign(q[0] - p[0]) * 4 : 6), p[1] + (q[1] - p[1] ? Math.sign(q[1] - p[1]) * 12 : -5)];
    const la = off(p0, pts[1]), lb = off(p1, pts[pts.length - 2]);
    return `<polyline class="rel" points="${pts.map(p => p.join(',')).join(' ')}"/><circle cx="${p1[0]}" cy="${p1[1]}" r="3" fill="var(--ink-3)"/>
      <text class="card-lbl" x="${la[0]}" y="${la[1]}">${a}</text><text class="card-lbl" x="${lb[0]}" y="${lb[1]}">${b}</text>`;
  }).join('');
  return `<svg class="er" viewBox="0 0 940 650" role="img" aria-label="ER diagram">${rels}${boxes}
    <text x="115" y="630" text-anchor="middle" style="font:italic 11.5px var(--font);fill:var(--ink-3)">written only by triggers</text></svg>`;
}
VIEWS.schema = async () => {
  const d = await api('/api/schema');
  S.cache.schema = d;
  const counts = Object.fromEntries(d.tables.map(t => [t.name, t.rows]));
  const tab = (k, l, n) => `<button class="${S.schemaTab === k ? 'on' : ''}" data-act="schemaTab" data-id="${k}">${l}${n !== undefined ? `<span class="n">${n}</span>` : ''}</button>`;
  let body = '';
  if (S.schemaTab === 'tables') body = `<div class="grid">${d.tables.map(t => `<div class="s4 card" id="tbl-${t.name}"><div class="card-h"><h3 class="mono">${t.name}</h3><span class="right tag">${t.rows} rows</span></div>
      <div class="cols">${t.columns.map(c => `<div>${c.pk ? '<span class="badge-k pk">PK</span>' : ''}${t.fks.some(f => f.from === c.name) ? '<span class="badge-k fk">FK</span>' : ''}<span>${c.name}</span><span class="t">${esc(c.type)}${c.nn ? ' NOT NULL' : ''}</span></div>`).join('')}</div>
      ${t.fks.length ? `<div class="small muted" style="margin-top:8px">${t.fks.map(f => `<span class="mono">${f.from}</span> → ${f.table}(${f.to})${f.on_delete !== 'NO ACTION' ? ` · ON DELETE ${f.on_delete}` : ''}`).join('<br>')}</div>` : ''}</div>`).join('')}</div>`;
  else if (S.schemaTab === 'norm') body = NORMAL;
  else {
    const list = d[S.schemaTab];
    body = `<div class="grid">${list.map(o => `<div class="s6 card"><div class="card-h"><h3 class="mono">${o.name}</h3><span class="right tag">${o.tbl_name}</span></div>${code(o.sql)}</div>`).join('')}</div>`;
  }
  return `<div class="grid" style="margin-bottom:18px">
      <div class="s8 card"><div class="card-h"><h3>Entity–relationship diagram</h3><span class="sub">click a table · 🔑 primary key · ↗ foreign key</span></div>${erDiagram(counts)}</div>
      <div class="s4" style="display:grid;gap:18px;align-content:start">
        <div class="stats4">${stat(I.db, 'Tables', d.tables.length, 'normalised to BCNF')}${stat(I.bolt, 'Triggers', d.triggers.length, 'business rules in the DB')}${stat(I.flask, 'Views', d.views.length, 'derived data, never stored')}${stat(I.search, 'Indexes', d.indexes.length, '1 partial unique index')}</div>
        <div class="card"><div class="card-h"><h3>Design in one breath</h3></div><p class="small" style="margin:0;color:var(--ink-2)">A member asks for help (<b>help_request</b>), another member accepts (<b>session</b>). When the learner confirms, a trigger writes one <b>txn</b> with exactly two <b>ledger_entry</b> legs (−h for the learner, +h for the helper). Balances are never stored: <b>v_balance</b> sums the ledger. Reviews hang off sessions, skills off categories, and <b>member_skill</b> resolves the many-to-many between members and skills.</p></div>
      </div></div>
    <div class="tabs">${tab('tables', 'Tables', d.tables.length)}${tab('triggers', 'Triggers', d.triggers.length)}${tab('views', 'Views', d.views.length)}${tab('indexes', 'Indexes', d.indexes.length)}${tab('norm', 'Normalisation')}</div>${body}`;
};
const NORMAL = `<div class="nf">
  <div class="card"><h4>1NF</h4><p>Every column holds one atomic value. A member's skills are not a comma list: they live in <span class="mono">member_skill</span>, one row per (member, skill).</p></div>
  <div class="card"><h4>2NF</h4><p>The only composite key is <span class="mono">member_skill(member_id, skill_id)</span>, and its one non-key column, <span class="mono">level</span>, depends on the whole key. No partial dependencies.</p></div>
  <div class="card"><h4>3NF</h4><p>No transitive dependencies: a member stores <span class="mono">dept_id</span>, not the department name; a request stores <span class="mono">skill_id</span>, not the category. Names live once, in their own table.</p></div>
  <div class="card"><h4>BCNF</h4><p>In every table each determinant is a candidate key: <span class="mono">roll_no</span>, <span class="mono">email</span> and <span class="mono">code</span> are UNIQUE, so the dependencies they create are on keys too.</p></div>
</div>
<div class="grid" style="margin-top:18px">
  <div class="s6 card"><div class="card-h"><h3>Functional dependencies</h3></div>${code(`member_id   → roll_no, full_name, email, dept_id, year
roll_no     → member_id            (candidate key)
dept_id     → code, name;   code → dept_id
skill_id    → name, category_id
(member_id, skill_id) → level
request_id  → requester_id, skill_id, title, hours, status
session_id  → request_id, helper_id, scheduled_at, status
txn_id      → kind, session_id, memo;   session_id → txn_id
entry_id    → txn_id, member_id, amount`)}</div>
  <div class="s6 card"><div class="card-h"><h3>Why there is no balance column</h3></div><p style="margin-top:0;color:var(--ink-2)">A stored balance is a derived attribute: it would duplicate what the ledger already says, and every payment would have to update two places. One missed update and the bank is wrong forever (an <b>update anomaly</b>).</p>
    <p style="color:var(--ink-2)">Samaya derives it with a view instead: <span class="mono">v_balance = SUM(ledger_entry.amount) GROUP BY member</span>. The index <span class="mono">ix_ledger_member(member_id, created_at)</span> keeps that fast, and the audit view proves the ledger itself is consistent.</p>
    <a class="btn sm" href="#/lab?q=index">${I.run} See the index being used</a></div>
</div>`;

// ---- tour
const TOUR = [
  ['0:00', 'home', 'The idea', 'Students help each other all the time, but nobody keeps score. Samaya is a time bank: 1 hour of help = 1 time credit. Everyone starts with 3 hours.', '"Every credit you see is a row in a double-entry ledger, and the rules of the bank live inside the database."'],
  ['0:45', 'schema', 'The design', 'ER diagram: 11 tables, BCNF. Point at the two-legged ledger and say that the balance is never stored (a VIEW derives it).', '"10 triggers, 8 views and 6 indexes. The app cannot cheat because the database enforces the rules."'],
  ['1:45', 'market', 'Ask and offer', 'Switch "Acting as" to show it is multi-user. Post a request and watch the wallet preview. Then offer help on someone else\'s request.', '"Open the X-ray: it shows the exact SQL and the trigger that marked the request MATCHED."'],
  ['2:45', 'sessions', 'Confirm and pay', 'As Aarav, confirm the Figma session. One UPDATE fires trg_session_complete_pay, which writes a txn and 2 ledger legs and closes the request.', '"One statement, five writes, all atomic. If the overdraft rule had failed, none of it would exist."'],
  ['3:45', 'wallet', 'The ledger', 'Running balance with SUM() OVER. Gift 50 hours: refused by the overdraft trigger and rolled back. Gift 1 hour: committed.', '"Σ of all credits is exactly 0. That is our integrity proof."'],
  ['4:45', 'lab?tab=break', 'Break it', 'Run Overdraft (atomicity), Two helpers (isolation), Delete department (FK RESTRICT), 6 stars (CHECK).', '"Every attack is refused by a named rule, and the data is untouched."'],
  ['5:45', 'chain', 'Advanced SQL', 'Kindness chain from a recursive CTE. Then SQL Lab: relational division (who teaches every category), EXCEPT, RANK() PARTITION BY.', '"These are textbook queries answering real questions."'],
  ['6:30', 'lab?q=index', 'Performance + wrap-up', 'EXPLAIN QUERY PLAN shows SEARCH USING INDEX. Close with the read-only console: even DELETE is refused.', '"Thank you. Ask us to break it."']
];
const VIVA = [
  ['Why SQLite and not MySQL?', 'Zero setup and ACID like any server DB; it ships inside Node, so the demo runs offline anywhere. The SQL is standard: the schema ports to MySQL with minor syntax changes (AUTO_INCREMENT, SIGNAL instead of RAISE).'],
  ['Where is ACID in this project?', 'Atomicity: a gift is BEGIN…COMMIT, and a failed leg rolls everything back. Consistency: CHECKs, FKs and triggers. Isolation: a second helper cannot grab a matched request. Durability: SQLite commits to disk before returning.'],
  ['Why a separate txn table?', 'Double entry: one money movement = one txn with exactly two legs that cancel. The audit view proves Σ = 0, which is how real banks detect errors.'],
  ['Trigger vs CHECK constraint?', 'A CHECK sees only the current row (stars 1–5). A trigger can query other tables (balance from the ledger), so cross-table rules need triggers.'],
  ['What does the partial index do?', 'ux_live_session is UNIQUE on request_id but only WHERE status <> \'CANCELLED\': a request can have many cancelled sessions but only one live one.'],
  ['How is the balance kept correct?', 'It is not stored. v_balance derives it from the ledger every time, so there is nothing to keep in sync.'],
  ['What normal form is it in?', 'BCNF: every determinant is a candidate key. See the Normalisation tab for the functional dependencies.'],
  ['What is relational division?', '"Members who teach in EVERY category": no category exists for which they have no skill. Written with a double NOT EXISTS.']
];
VIEWS.tour = async () => `<div class="grid">
  <div class="s8" style="display:grid;gap:12px;align-content:start">
    <div class="card tour-hero"><div><h3 style="margin:0;font:700 20px var(--display)">7-minute demo script</h3><p class="muted" style="margin:4px 0 0">Two presenters: one drives, one talks. Press Go on each step; the timer keeps you honest.</p></div>
      <div style="text-align:right"><div class="timer" id="timer">7:00</div><div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn sm primary" data-act="timer">Start</button><button class="btn sm ghost" data-act="timerReset">Reset</button></div></div></div>
    ${TOUR.map((t, i) => `<div class="card tstep"><span class="no">${i + 1}</span><div><h4><span class="mins">${t[0]}</span>${t[2]}</h4><p>${esc(t[3])}</p><div class="say">${esc(t[4])}</div></div><a class="btn" href="#/${t[1]}">Go ${I.run.replace('<svg', '<svg width="12" height="12"')}</a></div>`).join('')}
  </div>
  <div class="s4" style="display:grid;gap:12px;align-content:start">
    <div class="card"><div class="card-h"><h3>Likely viva questions</h3></div>${VIVA.map(q => `<details style="border-bottom:1px dashed var(--line);padding:8px 0"><summary style="cursor:pointer;font-weight:650">${esc(q[0])}</summary><p class="small" style="margin:6px 0 0;color:var(--ink-2)">${esc(q[1])}</p></details>`).join('')}</div>
    <div class="card"><div class="card-h"><h3>Rubric map</h3></div><div class="kv small">
      <span>ER model + normalisation</span><b>Schema</b><span>DDL + constraints</span><b>Schema</b><span>DML + transactions</span><b>Marketplace, Ledger</b>
      <span>Joins, subqueries, sets</span><b>SQL Lab 1–5</b><span>Aggregates + window functions</span><b>SQL Lab 2, 6, 7</b><span>Views</span><b>8 views</b>
      <span>Triggers</span><b>10, live in X-ray</b><span>Indexes + query plan</span><b>SQL Lab 13</b><span>Front end + working app</span><b>All pages</b></div></div>
  </div></div>`;
function tickTimer() {
  const t = S.timer, el = $('#timer'); if (!el) return;
  const s = Math.abs(t.left), txt = (t.left < 0 ? '−' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  el.textContent = txt; el.className = 'timer' + (t.left < 0 ? ' over' : t.left <= 60 ? ' warn' : '');
  const b = $('[data-act="timer"]'); if (b) b.textContent = t.running ? 'Pause' : 'Start';
}
AFTER.tour = tickTimer;

// ---------------------------------------------------------------- actions
const ACTIONS = {
  cat: d => { S.market.cat = Number(d.id); $$('.chip').forEach(c => c.classList.toggle('on', c.dataset.id === d.id)); renderReqs(); },
  askHrs: (d, el) => { $$('[data-act="askHrs"]').forEach(b => b.classList.toggle('on', b === el)); $('form[data-form="ask"]').hours.value = d.h; askPreview(); },
  offer: d => {
    const slot = $('#slot-' + d.id), t = new Date(Date.now() + 86400e3); t.setHours(17, 0, 0, 0);
    const local = new Date(t.getTime() - t.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
    slot.innerHTML = `<div class="offer"><input class="input" type="datetime-local" value="${local}" id="when-${d.id}"><button class="btn sm primary" data-act="accept" data-id="${d.id}">Confirm</button><button class="btn sm ghost" data-act="closeSlot" data-id="${d.id}">✕</button></div>`;
  },
  closeSlot: d => { $('#slot-' + d.id).innerHTML = ''; },
  accept: d => {
    const v = $('#when-' + d.id).value, when = v ? new Date(v).toISOString().slice(0, 16) : '';
    act('Offer help', `/api/requests/${d.id}/accept`, { when }, 'You are helping! Session scheduled');
  },
  withdraw: d => act('Withdraw request', `/api/requests/${d.id}/cancel`, {}, 'Request withdrawn'),
  matches: async d => {
    const r = await api(`/api/requests/${d.id}/matches`);
    $('#slot-' + d.id).innerHTML = `<div class="matchbox"><div class="small muted">Ranked by the matchmaking query: level + rating + experience − workload + same department</div>${r.matches.map(m => `<div class="match">${av(m.full_name, 'sm')}<div><b>${esc(m.full_name)}</b> <span class="muted">${esc(m.dept)} · ${esc(m.level)} · ★ ${m.avg_rating ?? '–'} · ${num(m.hours_given)} h given${m.busy ? ` · ${m.busy} booked` : ''}</span></div><span class="score">${m.score}</span></div>`).join('') || '<div class="err small">Nobody on campus teaches this skill yet. That is the EXCEPT query in the SQL Lab.</div>'}</div>`;
  },
  complete: d => act('Confirm & pay', `/api/sessions/${d.id}/complete`, {}, 'Paid! The session is complete', () => confetti()),
  cancelSession: d => { if (confirm('Cancel this session? The request goes back on the market.')) act('Cancel session', `/api/sessions/${d.id}/cancel`, {}, 'Session cancelled'); },
  star: (d, el) => { const f = el.closest('form'); f.stars.value = d.v; $$('.stars button', f).forEach(b => b.classList.toggle('on', Number(b.dataset.v) <= Number(d.v))); },
  sessTab: d => { S.sessTab = d.id; render(true); },
  labTab: d => { S.lab.tab = d.id; history.replaceState(null, '', '#/lab'); render(true); },
  pickQ: d => { S.lab.sel = d.id; history.replaceState(null, '', '#/lab?q=' + d.id); render(true); },
  runQ: d => runQ(d.id),
  runSql: () => runSql(),
  brk: d => runBreak(d.id),
  schemaTab: d => { S.schemaTab = d.id; render(true); },
  schemaTable: d => { S.schemaTab = 'tables'; render(true).then(() => { const el = $('#tbl-' + d.id); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.style.boxShadow = '0 0 0 3px var(--brand)'; setTimeout(() => (el.style.boxShadow = ''), 1600); } }); },
  timer: () => {
    const t = S.timer; t.running = !t.running;
    clearInterval(t.id);
    if (t.running) t.id = setInterval(() => { t.left--; tickTimer(); }, 1000);
    tickTimer();
  },
  timerReset: () => { const t = S.timer; clearInterval(t.id); t.running = false; t.left = 420; tickTimer(); }
};
const FORMS = {
  ask: v => act('Ask for help', '/api/requests', { skill_id: Number(v.skill_id), title: v.title, details: v.details, hours: Number(v.hours) }, 'Request posted to the marketplace'),
  review: (v, f) => act('Rate session', `/api/sessions/${f.dataset.id}/review`, { stars: Number(v.stars), comment: v.comment }, 'Thanks for the review'),
  gift: v => act('Gift hours', '/api/gift', { to: Number(v.to), hours: Number(v.hours), memo: v.memo }, 'Gift sent', () => confetti()),
  join: v => act('Join Samaya', '/api/members', { full_name: v.full_name, dept_id: Number(v.dept_id), year: Number(v.year), email: v.email, skill_id: Number(v.skill_id), level: v.level },
    'Welcome to Samaya!', r => { S.me = r.result.member_id; }),
  teach: v => act('Teach a skill', `/api/members/${S.me}/skills`, { skill_id: Number(v.skill_id), level: v.level }, 'Skill saved')
};

// ---------------------------------------------------------------- boot
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || !ACTIONS[el.dataset.act]) return;
  e.preventDefault();
  ACTIONS[el.dataset.act](el.dataset, el, e);
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  FORMS[f.dataset.form](Object.fromEntries(new FormData(f)), f);
});
$('#xrayBar').addEventListener('click', () => setXray(!$('#xray').classList.contains('open')));
$('#meSel').addEventListener('change', e => { S.me = Number(e.target.value); localStorage.setItem('samaya-me', S.me); renderMe(); render(true); });
const setThemeIcon = () => { $('#themeBtn').innerHTML = document.documentElement.dataset.theme === 'dark' ? I.sun : I.moon; };
$('#themeBtn').addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t; localStorage.setItem('samaya-theme', t); setThemeIcon();
});
$('#resetBtn').addEventListener('click', async () => {
  if (!confirm('Delete samaya.db and rebuild it with fresh demo data?')) return;
  await api('/api/reset', {}); S.me = null; await refreshBoot(); await render();
  toast('ok', 'Fresh demo data', 'Schema re-created and the simulation re-run through every trigger.');
});
window.addEventListener('hashchange', () => { setXray(false); render(); });
(async () => {
  setThemeIcon();
  S.me = Number(localStorage.getItem('samaya-me')) || null;
  try { await refreshBoot(); } catch (e) { $('#page').innerHTML = `<div class="page"><div class="card"><b>Cannot reach the server.</b><p class="muted">Start it with <span class="mono">node server.js</span> and reload.</p></div></div>`; return; }
  await render();
})();
