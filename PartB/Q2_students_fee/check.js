// check.js -- SELF-CHECK for Q2 (you do NOT need to understand this file).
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
const find = (list, usn) => Array.isArray(list) ? list.find(s => s.USN === usn) : undefined;

(async () => {
  console.log('Q2 Students + Exam Fee - self check against ' + BASE + '\n');
  try { await fetch(BASE + '/'); } catch (e) {
    console.log('Could not reach your app at ' + BASE + '. Is it running? Start it with: node server.js');
    process.exit(1);
  }

  const page = await send('GET', '/');
  result('Page at / has a form posting to /students',
    /<form[^>]*action="\/students"/i.test(page.text) && /method="post"/i.test(page.text) &&
    ['Student_name', 'USN', 'Semester', 'Exam_fee'].every(f => page.text.includes('name="' + f + '"')),
    'Need <form method="post" action="/students"> with fields Student_name, USN, Semester, Exam_fee');

  const paid = '1MS' + tag + 'P', zero = '1MS' + tag + 'Z', empty = '1MS' + tag + 'E';
  const r1 = await send('POST', '/students', { Student_name: 'Paid Student', USN: paid, Semester: '5', Exam_fee: '1500' });
  const r2 = await send('POST', '/students', { Student_name: 'Zero Fee', USN: zero, Semester: '5', Exam_fee: '0' });
  const r3 = await send('POST', '/students', { Student_name: 'Empty Fee', USN: empty, Semester: '5', Exam_fee: '' });
  result('POST /students stores students', ok2xx(r1.status) && ok2xx(r2.status) && ok2xx(r3.status),
    'POST /students answered ' + r1.status + ': ' + r1.text.slice(0, 120));

  const all = await send('GET', '/students');
  const p = find(all.json, paid);
  result('Semester and Exam_fee are stored as numbers',
    p && p.Semester === 5 && p.Exam_fee === 1500,
    'Got: ' + JSON.stringify(p) + '  (use Number(...) on the form values)');

  const z = find(all.json, zero), e = find(all.json, empty);
  result('Unpaid students are stored with Exam_fee 0 / null',
    z && z.Exam_fee === 0 && e && (e.Exam_fee === null || e.Exam_fee === 0 || e.Exam_fee === undefined),
    'Got: ' + JSON.stringify(z) + ' and ' + JSON.stringify(e));

  const d = await send('DELETE', '/students/unpaid');
  result('DELETE /students/unpaid answers OK', ok2xx(d.status), 'Answered ' + d.status + ': ' + d.text.slice(0, 120));

  const after = await send('GET', '/students');
  result('Unpaid students are deleted, paid student stays',
    find(after.json, paid) && !find(after.json, zero) && !find(after.json, empty),
    'After delete: ' + after.text.slice(0, 250));

  const again = '1MS' + tag + 'Q';
  await send('POST', '/students', { Student_name: 'Another Unpaid', USN: again, Semester: '3', Exam_fee: '0' });
  const b = await send('POST', '/students/delete-unpaid');
  const after2 = await send('GET', '/students');
  result('Page button route (POST /students/delete-unpaid) also deletes unpaid',
    ok2xx(b.status) && !find(after2.json, again),
    'Answered ' + b.status + '; student still there? ' + !!find(after2.json, again));

  console.log('\n  ' + passed + ' passed, ' + failed + ' failed' + (failed === 0 ? '  -- everything works!' : ''));
})();
