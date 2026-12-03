// check.js -- SELF-CHECK for Drill B1 (you do NOT need to understand this file).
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
const find = (list, id) => Array.isArray(list) ? list.find(b => b.bookId === id) : undefined;

(async () => {
  console.log('Drill B1 Library Books - self check against ' + BASE + '\n');
  try { await fetch(BASE + '/'); } catch (e) {
    console.log('Could not reach your app at ' + BASE + '. Is it running? Start it with: node server.js');
    process.exit(1);
  }

  const page = await send('GET', '/');
  result('Page at / has a form posting to /books',
    /<form[^>]*action="\/books"/i.test(page.text) && /method="post"/i.test(page.text) &&
    ['bookId', 'title', 'author', 'copies'].every(f => page.text.includes('name="' + f + '"')),
    'Need <form method="post" action="/books"> with fields bookId, title, author, copies');

  const two = 'B' + tag + 'T', none = 'B' + tag + 'N', gone = 'B' + tag + 'G';
  const r = [];
  r.push(await send('POST', '/books', { bookId: two,  title: 'Wings of Fire', author: 'A P J Abdul Kalam', copies: '2' }));
  r.push(await send('POST', '/books', { bookId: none, title: 'Malgudi Days',  author: 'R K Narayan',       copies: '0' }));
  r.push(await send('POST', '/books', { bookId: gone, title: 'Old Book',      author: 'Someone',           copies: '5' }));
  result('POST /books stores books', r.every(x => ok2xx(x.status)), 'POST /books answered ' + r[0].status + ': ' + r[0].text.slice(0, 120));

  const all = await send('GET', '/books');
  const b = find(all.json, two);
  result('copies is stored as a number', b && b.copies === 2, 'Got: ' + JSON.stringify(b) + '  (use Number(...))');

  const av = await send('GET', '/books/available');
  result('GET /books/available lists books with copies > 0 and leaves out 0',
    Array.isArray(av.json) && find(av.json, two) && !find(av.json, none),
    'Got ' + av.status + ': ' + av.text.slice(0, 200));

  const i1 = await send('PUT', '/books/' + two + '/issue');
  const after = await send('GET', '/books');
  result('PUT /books/:bookId/issue takes 1 copy away', ok2xx(i1.status) && find(after.json, two).copies === 1,
    'Answered ' + i1.status + ', copies now: ' + JSON.stringify(find(after.json, two)));

  const i0 = await send('PUT', '/books/' + none + '/issue');
  result('Issuing a book with 0 copies is refused (400)', i0.status === 400, 'Answered ' + i0.status);

  const missing = await send('PUT', '/books/NO_SUCH_' + tag + '/issue');
  result('Issuing an unknown book answers 404', missing.status === 404, 'Answered ' + missing.status);

  const d = await send('DELETE', '/books/' + gone);
  const after2 = await send('GET', '/books');
  result('DELETE /books/:bookId removes only that book',
    ok2xx(d.status) && !find(after2.json, gone) && find(after2.json, two),
    'Answered ' + d.status + '; still there? ' + !!find(after2.json, gone));

  console.log('\n  ' + passed + ' passed, ' + failed + ' failed' + (failed === 0 ? '  -- everything works!' : ''));
})();
