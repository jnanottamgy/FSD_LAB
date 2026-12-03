// check.js -- SELF-CHECK for Q1 (you do NOT need to understand this file).
// 1) Start your app first  (node server.js   OR   .\test.cmd start)
// 2) In a SECOND terminal, in this folder, run:   node check.js
//    (if your app uses another port:  node check.js 5000)
const BASE = 'http://localhost:' + (process.argv[2] || 3000);
const tag = String(Date.now()).slice(-6);
let passed = 0, failed = 0;

async function send(method, path, form) {
  const opts = { method: method };
  if (form) {
    opts.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
    opts.body = new URLSearchParams(form).toString();
  }
  const res = await fetch(BASE + path, opts);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) {}
  return { status: res.status, text: text, json: json };
}
function result(name, ok, why) {
  if (ok) { passed++; console.log('  PASS  ' + name); }
  else { failed++; console.log('  FAIL  ' + name + '\n        ' + why); }
}
const ok2xx = s => s >= 200 && s < 300;
const find = (list, id) => Array.isArray(list) ? list.find(c => c.complaintId === id) : undefined;

(async () => {
  console.log('Q1 Complaint Management - self check against ' + BASE + '\n');
  try { await fetch(BASE + '/'); } catch (e) {
    console.log('Could not reach your app at ' + BASE + '. Is it running? Start it with: node server.js');
    process.exit(1);
  }

  const page = await send('GET', '/');
  result('Page at / has a form posting to /complaints',
    /<form[^>]*action="\/complaints"/i.test(page.text) && /method="post"/i.test(page.text) &&
    ['complaintId', 'userName', 'issue'].every(f => page.text.includes('name="' + f + '"')),
    'Need <form method="post" action="/complaints"> with fields complaintId, userName, issue');

  const a = 'C' + tag + 'a', b = 'C' + tag + 'b';
  const p1 = await send('POST', '/complaints', { complaintId: a, userName: 'Ravi', issue: 'WiFi not working' });
  const p2 = await send('POST', '/complaints', { complaintId: b, userName: 'Asha', issue: 'Fan broken' });
  result('POST /complaints stores a complaint', ok2xx(p1.status) && ok2xx(p2.status),
    'POST /complaints answered ' + p1.status + ': ' + p1.text.slice(0, 120));

  const all = await send('GET', '/complaints');
  const stored = find(all.json, a);
  result('New complaint is stored with status "Pending"', stored && stored.status === 'Pending',
    'GET /complaints did not show ' + a + ' with status "Pending". Got: ' + all.text.slice(0, 200));

  let pend = await send('GET', '/complaints/pending');
  result('GET /complaints/pending is a JSON array containing the new complaints',
    Array.isArray(pend.json) && find(pend.json, a) && find(pend.json, b),
    'Got status ' + pend.status + ': ' + pend.text.slice(0, 200));

  const u1 = await send('PUT', '/complaints/' + a, { status: 'Resolved' });
  const u2 = await send('PUT', '/complaints/' + b, { status: 'In Progress' });
  result('PUT /complaints/:complaintId updates the status', ok2xx(u1.status) && ok2xx(u2.status),
    'PUT answered ' + u1.status + ': ' + u1.text.slice(0, 150));

  const all2 = await send('GET', '/complaints');
  const s = find(all2.json, a);
  result('Status really changed in MongoDB', s && s.status === 'Resolved',
    'Expected status "Resolved" for ' + a + ', got: ' + JSON.stringify(s));

  pend = await send('GET', '/complaints/pending');
  result('Updated complaints are no longer in /complaints/pending',
    Array.isArray(pend.json) && !find(pend.json, a) && !find(pend.json, b),
    'Still listed: ' + pend.text.slice(0, 200));

  console.log('\n  ' + passed + ' passed, ' + failed + ' failed' + (failed === 0 ? '  -- everything works!' : ''));
})();
