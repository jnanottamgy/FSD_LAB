// check.js -- SELF-CHECK for Q3 (you do NOT need to understand this file).
// 1) Start your app first  (node server.js   OR   .\test.cmd start)
// 2) In a SECOND terminal, in this folder, run:   node check.js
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
const find = (list, id) => Array.isArray(list) ? list.find(s => s.Student_ID === id) : undefined;

(async () => {
  console.log('Q3 Internship Tracking - self check against ' + BASE + '\n');
  try { await fetch(BASE + '/'); } catch (e) {
    console.log('Could not reach your app at ' + BASE + '. Is it running? Start it with: node server.js');
    process.exit(1);
  }

  const page = await send('GET', '/');
  result('Page at / has a form posting to /internships',
    /<form[^>]*action="\/internships"/i.test(page.text) && /method="post"/i.test(page.text) &&
    ['Student_ID', 'Name', 'Company', 'Duration'].every(f => page.text.includes('name="' + f + '"')),
    'Need <form method="post" action="/internships"> with fields Student_ID, Name, Company, Duration');

  const inf = 'S' + tag + 'I', tcs = 'S' + tag + 'T';
  const r1 = await send('POST', '/internships', { Student_ID: inf, Name: 'Kiran', Company: 'Infosys', Duration: '6 months' });
  const r2 = await send('POST', '/internships', { Student_ID: tcs, Name: 'Meera', Company: 'TCS', Duration: '3 months' });
  result('POST /internships stores internships', ok2xx(r1.status) && ok2xx(r2.status),
    'POST /internships answered ' + r1.status + ': ' + r1.text.slice(0, 120));

  const infy = await send('GET', '/internships/infosys');
  result('GET /internships/infosys lists the Infosys student',
    Array.isArray(infy.json) && find(infy.json, inf), 'Got ' + infy.status + ': ' + infy.text.slice(0, 200));
  result('GET /internships/infosys does NOT list other companies',
    Array.isArray(infy.json) && !find(infy.json, tcs) && infy.json.every(s => s.Company === 'Infosys'),
    'Got: ' + infy.text.slice(0, 200));

  const u = await send('PUT', '/internships/' + inf);
  result('PUT /internships/:Student_ID answers OK', ok2xx(u.status), 'Answered ' + u.status + ': ' + u.text.slice(0, 120));

  const all = await send('GET', '/internships');
  const s = find(all.json, inf), other = find(all.json, tcs);
  result('Status becomes "Completed" only for that student',
    s && s.Status === 'Completed' && other && other.Status !== 'Completed',
    'Got: ' + JSON.stringify(s) + ' and ' + JSON.stringify(other));

  const missing = await send('PUT', '/internships/NO_SUCH_ID_' + tag);
  result('PUT for an unknown Student_ID answers 404', missing.status === 404, 'Answered ' + missing.status);

  console.log('\n  ' + passed + ' passed, ' + failed + ' failed' + (failed === 0 ? '  -- everything works!' : ''));
})();
