// check.js -- SELF-CHECK for Q4 (you do NOT need to understand this file).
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
const find = (list, id) => Array.isArray(list) ? list.find(h => h.Hospital_ID === id) : undefined;

(async () => {
  console.log('Q4 Hospital Beds - self check against ' + BASE + '\n');
  try { await fetch(BASE + '/'); } catch (e) {
    console.log('Could not reach your app at ' + BASE + '. Is it running? Start it with: node server.js');
    process.exit(1);
  }

  const page = await send('GET', '/');
  result('Page at / has a form posting to /hospitals',
    /<form[^>]*action="\/hospitals"/i.test(page.text) && /method="post"/i.test(page.text) &&
    ['Hospital_ID', 'Name', 'Location', 'Total_Beds', 'Occupied_Beds'].every(f => page.text.includes('name="' + f + '"')),
    'Need <form method="post" action="/hospitals"> with fields Hospital_ID, Name, Location, Total_Beds, Occupied_Beds');

  const low = 'H' + tag + 'L', many = 'H' + tag + 'M', ten = 'H' + tag + 'T', full = 'H' + tag + 'F';
  const r = [];
  r.push(await send('POST', '/hospitals', { Hospital_ID: low,  Name: 'City Care',  Location: 'Bengaluru', Total_Beds: '50',  Occupied_Beds: '45' }));
  r.push(await send('POST', '/hospitals', { Hospital_ID: many, Name: 'Big Health', Location: 'Mysuru',    Total_Beds: '100', Occupied_Beds: '20' }));
  r.push(await send('POST', '/hospitals', { Hospital_ID: ten,  Name: 'Exactly Ten', Location: 'Hubli',    Total_Beds: '20',  Occupied_Beds: '10' }));
  r.push(await send('POST', '/hospitals', { Hospital_ID: full, Name: 'Full House', Location: 'Mangaluru', Total_Beds: '5',   Occupied_Beds: '5' }));
  result('POST /hospitals stores hospitals', r.every(x => ok2xx(x.status)),
    'POST /hospitals answered ' + r[0].status + ': ' + r[0].text.slice(0, 120));

  const all = await send('GET', '/hospitals');
  const h = find(all.json, low);
  result('Total_Beds and Occupied_Beds are stored as numbers',
    h && h.Total_Beds === 50 && h.Occupied_Beds === 45,
    'Got: ' + JSON.stringify(h) + '  (use Number(...) on the form values)');

  const lb = await send('GET', '/hospitals/low-beds');
  result('GET /hospitals/low-beds lists hospitals with fewer than 10 free beds',
    Array.isArray(lb.json) && find(lb.json, low) && find(lb.json, full),
    'Got ' + lb.status + ': ' + lb.text.slice(0, 200));
  result('...and leaves out hospitals with 10 or more free beds',
    Array.isArray(lb.json) && !find(lb.json, many) && !find(lb.json, ten),
    'Got: ' + lb.text.slice(0, 200));

  const a = await send('POST', '/admit', { Hospital_ID: many });
  const after = await send('GET', '/hospitals');
  const m = find(after.json, many);
  result('POST /admit adds 1 to Occupied_Beds', ok2xx(a.status) && m && m.Occupied_Beds === 21,
    'Answered ' + a.status + ', Occupied_Beds now: ' + (m && m.Occupied_Beds));

  const f = await send('POST', '/admit', { Hospital_ID: full });
  result('Admitting to a full hospital is refused (400)', f.status === 400, 'Answered ' + f.status + ': ' + f.text.slice(0, 120));

  console.log('\n  ' + passed + ' passed, ' + failed + ' failed' + (failed === 0 ? '  -- everything works!' : ''));
})();
