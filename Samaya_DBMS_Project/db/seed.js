// Demo data for Samaya. Every person here is fictional.
// The data is produced by a small event simulation run in time order (joins, requests, matches,
// completions, reviews, gifts), and every write goes through the real triggers, so balances,
// running totals and the audit trail are exactly what the live app would have produced.
'use strict';
const HOUR = 3600e3, DAY = 24 * HOUR;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const DEPTS = [
  ['CSE', 'Computer Science & Engineering'], ['ISE', 'Information Science & Engineering'],
  ['ECE', 'Electronics & Communication'], ['AIML', 'Artificial Intelligence & ML'],
  ['EEE', 'Electrical & Electronics'], ['ME', 'Mechanical Engineering'],
  ['CV', 'Civil Engineering'], ['BT', 'Biotechnology']
];
const CATS = [['Coding', '#ff6a13', 3], ['Academics', '#2563eb', 2.4], ['Design & Media', '#db2777', 1.4],
  ['Music & Arts', '#7c3aed', 1], ['Languages', '#0d9488', 1], ['Life Skills', '#ca8a04', 1.4]];

// [skill, category index, request titles]. Empty titles = offered but never asked for.
const SKILLS = [
  ['Python', 0, ['Python list comprehensions, slowly', 'Debug my Python file-handling program', 'Pandas groupby is confusing me']],
  ['Java', 0, ['Java OOP: inheritance vs interfaces', 'Exception handling for the Java lab', 'Java collections before the lab exam']],
  ['C Programming', 0, ['Pointers and arrays in C', 'Segmentation fault in my linked list', 'Structures and file I/O in C']],
  ['Web Development', 0, ['My CSS grid breaks on mobile', 'HTML form validation for my project', 'Deploy my portfolio site']],
  ['React', 0, ['useEffect keeps running in a loop', 'React state vs props, slowly please', 'Routing in my React mini-project']],
  ['SQL & Databases', 0, ['Normalization: 2NF vs 3NF vs BCNF', 'ER diagram for my mini-project', 'Writing JOIN queries without panic']],
  ['Data Structures & Algorithms', 0, ['Recursion and backtracking basics', 'Graphs: BFS vs DFS walkthrough', 'Dynamic programming for placements']],
  ['Git & GitHub', 0, ['Merge conflicts keep scaring me', 'Git branching for our team project']],
  ['Machine Learning', 0, ['Linear regression from scratch', 'My model overfits: what now?', 'Intro to scikit-learn pipelines']],
  ['Engineering Mathematics', 1, ['Laplace transforms before the internal', 'Eigenvalues without memorising', 'Probability distributions revision']],
  ['Physics', 1, ['Quantum mechanics numericals', 'Lasers and optical fibres revision']],
  ['Digital Electronics', 1, ['K-maps and minimisation', 'Flip-flops and counters explained']],
  ['Signals & Systems', 1, ['Fourier series intuition', 'Convolution step by step']],
  ['Engineering Drawing', 1, ['Isometric projections practice', 'Sections of solids doubts']],
  ['Thermodynamics', 1, ['Entropy problems before the test', 'Rankine cycle numericals']],
  ['Figma / UI Design', 2, ['Figma basics for my app mockups', 'Make my mini-project UI look clean', 'Design a club poster in Figma']],
  ['Video Editing', 2, ['Edit our fest aftermovie', 'Cuts and transitions in Premiere', 'Colour grading for a reel']],
  ['Photography', 2, []],
  ['Poster Design', 2, ['Poster for the coding club event', 'Typography tips for posters']],
  ['Blender 3D', 2, []],
  ['Guitar', 3, ['Strumming patterns for beginners', 'Barre chords without pain', 'Learn one song for the farewell']],
  ['Keyboard', 3, ['Chords for a band jam', 'Sheet music basics']],
  ['Carnatic Vocals', 3, []],
  ['Sketching', 3, ['Portrait sketching basics', 'Shading techniques with pencils']],
  ['Kannada', 4, ['Everyday Kannada for hostel life', 'Kannada for the auto ride home']],
  ['Hindi', 4, ['Spoken Hindi basics', 'Hindi for group discussions']],
  ['German', 4, ['German pronunciation practice', 'German numbers and dates']],
  ['Japanese', 4, []],
  ['English Speaking', 4, ['Practice for group discussions', 'Fluency for interviews']],
  ['Resume & Interviews', 5, ['Review my resume for internships', 'Mock HR interview', 'LinkedIn profile makeover']],
  ['Public Speaking', 5, ['Stage fear before my seminar', 'Practise my paper presentation']],
  ['Cooking Basics', 5, ['Three hostel-friendly dishes', 'Meal prep on a student budget']],
  ['Fitness Coaching', 5, []],
  ['Personal Finance', 5, ['Budgeting my monthly allowance', 'SIP vs FD, explained simply']]
];

// [name, dept, year, days since joining, bio, skills they teach]
const MEMBERS = [
  ['Aarav Nair', 'CSE', 3, 57, 'Databases nerd. Will explain BCNF with memes.', [['SQL & Databases', 'Expert'], ['Web Development', 'Expert'], ['Python', 'Intermediate'], ['Public Speaking', 'Beginner']]],
  ['Diya Rao', 'ISE', 2, 56, 'Figma first, code later.', [['Figma / UI Design', 'Expert'], ['Poster Design', 'Intermediate'], ['Hindi', 'Intermediate']]],
  ['Ishaan Kulkarni', 'ECE', 3, 56, 'Signals by day, guitar by night.', [['Signals & Systems', 'Expert'], ['Digital Electronics', 'Expert'], ['Guitar', 'Intermediate']]],
  ['Meera Iyer', 'AIML', 4, 55, 'Kaggle grinder. Ask me about overfitting.', [['Machine Learning', 'Expert'], ['Python', 'Expert'], ['Engineering Mathematics', 'Intermediate']]],
  ['Kabir Hegde', 'ME', 2, 55, 'Thermo topper, hostel chef.', [['Thermodynamics', 'Expert'], ['Engineering Drawing', 'Intermediate'], ['Cooking Basics', 'Expert']]],
  ['Ananya Bhat', 'CSE', 2, 54, 'Competitive programmer. Five stars on a good day.', [['Data Structures & Algorithms', 'Expert'], ['C Programming', 'Expert'], ['Java', 'Intermediate']]],
  ['Rohan Menon', 'ISE', 4, 54, 'Survived placement season. Happy to share notes.', [['Resume & Interviews', 'Expert'], ['Java', 'Expert'], ['English Speaking', 'Intermediate']]],
  ['Sneha Patil', 'EEE', 3, 53, 'Circuits and keyboard chords.', [['Keyboard', 'Expert'], ['Digital Electronics', 'Intermediate'], ['Physics', 'Intermediate']]],
  ['Vikram Joshi', 'CV', 3, 53, 'Drawing sheets? Done in an hour.', [['Engineering Drawing', 'Expert'], ['Sketching', 'Intermediate'], ['Kannada', 'Expert']]],
  ['Tara Shetty', 'AIML', 3, 52, 'Polymath in training: one skill in every category.', [['React', 'Intermediate'], ['Physics', 'Expert'], ['Video Editing', 'Intermediate'], ['Guitar', 'Expert'], ['German', 'Intermediate'], ['Personal Finance', 'Intermediate']]],
  ['Nisha Kamath', 'BT', 2, 52, 'Biotech by degree, languages by love.', [['German', 'Expert'], ['English Speaking', 'Expert'], ['Public Speaking', 'Intermediate']]],
  ['Pranav Desai', 'CSE', 4, 51, 'Ships a side project every weekend.', [['React', 'Expert'], ['Git & GitHub', 'Expert'], ['Web Development', 'Intermediate']]],
  ['Riya Prabhu', 'ISE', 3, 51, 'UI/UX intern. Pixel perfectionist.', [['Figma / UI Design', 'Expert'], ['Video Editing', 'Expert'], ['Photography', 'Intermediate']]],
  ['Siddharth Gowda', 'ECE', 2, 50, 'Local guide to Kannada and cricket.', [['Kannada', 'Expert'], ['Signals & Systems', 'Intermediate'], ['Fitness Coaching', 'Intermediate']]],
  ['Kavya Murthy', 'AIML', 2, 49, 'Maths is my comfort zone.', [['Engineering Mathematics', 'Expert'], ['Python', 'Intermediate'], ['Sketching', 'Expert']]],
  ['Aditya Pai', 'ME', 4, 48, 'Gym, finance and spreadsheets.', [['Personal Finance', 'Expert'], ['Fitness Coaching', 'Expert'], ['Thermodynamics', 'Intermediate']]],
  ['Sana Qureshi', 'CSE', 3, 47, 'Open-source contributor.', [['Git & GitHub', 'Expert'], ['C Programming', 'Intermediate'], ['Data Structures & Algorithms', 'Intermediate']]],
  ['Neel Banerjee', 'EEE', 2, 46, 'Debate club captain.', [['Public Speaking', 'Expert'], ['English Speaking', 'Expert'], ['Hindi', 'Expert']]],
  ['Lavanya Krishnan', 'ISE', 4, 44, 'Teaches SQL to her whole hostel floor.', [['SQL & Databases', 'Expert'], ['Java', 'Intermediate'], ['Resume & Interviews', 'Intermediate']]],
  ['Zoya Khan', 'CSE', 2, 40, 'Animator at heart.', [['Poster Design', 'Expert'], ['Video Editing', 'Intermediate'], ['Web Development', 'Beginner']]],
  ['Harsh Kapoor', 'ECE', 3, 33, 'Arduino all the way.', [['Digital Electronics', 'Expert'], ['C Programming', 'Intermediate'], ['Machine Learning', 'Beginner']]],
  ['Yash Agarwal', 'AIML', 1, 26, 'Wants to build a startup by second year.', [['Keyboard', 'Beginner'], ['Cooking Basics', 'Intermediate']]],
  ['Ira Sharma', 'BT', 1, 12, 'Fresher. Here to learn everything.', [['Hindi', 'Intermediate'], ['Sketching', 'Beginner']]],
  ['Dev Malhotra', 'CV', 1, 9, 'First year, first semester, first camera.', [['Photography', 'Expert']]]
];

const DETAILS = [null, null, null, 'Internal is on Monday 😅', 'I have the lab manual, just need someone to walk me through it.',
  'Library, canteen or Google Meet, anything works.', 'Even 30 minutes would help!', 'Stuck on this for two days now.', 'Will bring snacks.'];
const PRAISE = [[5, 'Super clear explanation, thank you!'], [5, 'Patient and fun. Would learn again.'], [5, 'Solved in 20 minutes what I was stuck on for two days.'],
  [5, 'Explained it three different ways until it clicked.'], [4, 'Great examples, shared notes afterwards.'], [4, 'Very helpful, a bit rushed at the end.'],
  [5, 'Legend. Saved my internal.'], [4, 'Good session, we started a little late.'], [3, 'Okay session, I still need more practice.'], [4, 'Knows the topic really well.']];
const LEARNER = [[5, 'Came prepared with questions.'], [5, 'Quick learner!'], [4, 'Fun session.'], [4, 'On time and focused.'], [3, 'Was a bit distracted, but good.']];
const GIFT_MEMOS = ['Thanks for the notes!', 'For carrying my lab record', 'Birthday hour 🎂', 'Pay it forward', 'For the late-night debugging'];

function seed(db) {
  const rnd = mulberry32(20261204);
  const r = (a, b) => a + (b - a) * rnd();
  const one = arr => arr[Math.floor(rnd() * arr.length)];
  const weighted = (items, w) => {
    const ws = items.map(w), total = ws.reduce((a, b) => a + b, 0);
    let k = rnd() * total;
    for (let i = 0; i < items.length; i++) { k -= ws[i]; if (k <= 0) return items[i]; }
    return items[items.length - 1];
  };
  const now = Date.now();
  const iso = ms => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
  const ist = (ms, hour) => { const d = new Date(ms + 5.5 * HOUR); d.setUTCHours(0, 0, 0, 0); return d.getTime() - 5.5 * HOUR + hour * HOUR; };
  const slot = ms => ist(ms, 10 + Math.floor(r(0, 21)) / 2);          // a half-hour slot between 10:00 and 20:00 IST
  const P = sql => db.prepare(sql);

  P("INSERT INTO member (full_name, is_system, bio, joined_at) VALUES ('Samaya Reserve', 1, 'System account: issues welcome credits', :at)").run({ at: iso(now - 60 * DAY) });
  const insDept = P('INSERT INTO department (code, name) VALUES (:code, :name)');
  DEPTS.forEach(([code, name]) => insDept.run({ code, name }));
  const deptId = Object.fromEntries(P('SELECT code, dept_id FROM department').all().map(d => [d.code, d.dept_id]));
  const insCat = P('INSERT INTO category (name, color) VALUES (:name, :color)');
  CATS.forEach(([name, color]) => insCat.run({ name, color }));
  const insSkill = P('INSERT INTO skill (name, category_id) VALUES (:name, :cat)');
  const skills = SKILLS.map(([name, cat, titles]) => ({ id: Number(insSkill.run({ name, cat: cat + 1 }).lastInsertRowid), name, titles, weight: CATS[cat][2] }));
  const skillBy = Object.fromEntries(skills.map(s => [s.name, s]));

  const insMember = P(`INSERT INTO member (roll_no, full_name, email, dept_id, year, bio, joined_at)
                       VALUES (:roll, :name, :email, :dept, :year, :bio, :at)`);
  const insTeach = P('INSERT INTO member_skill (member_id, skill_id, level) VALUES (:m, :s, :lvl)');
  const insReq = P(`INSERT INTO help_request (requester_id, skill_id, title, details, hours, created_at)
                    VALUES (:by, :skill, :title, :details, :hours, :at)`);
  const insSession = P('INSERT INTO session (request_id, helper_id, scheduled_at) VALUES (:req, :helper, :at)');
  const complete = P("UPDATE session SET status = 'COMPLETED', completed_at = :at WHERE session_id = :id");
  const cancelSession = P("UPDATE session SET status = 'CANCELLED' WHERE session_id = :id");
  const withdraw = P("UPDATE help_request SET status = 'CANCELLED' WHERE request_id = :id AND status = 'OPEN'");
  const insReview = P(`INSERT INTO review (session_id, reviewer_id, reviewee_id, stars, comment, created_at)
                       VALUES (:sid, :by, :to, :stars, :comment, :at)`);
  const wallet = id => P('SELECT balance, available FROM v_wallet WHERE member_id = :id').get({ id });
  const reqStatus = id => P('SELECT status FROM help_request WHERE request_id = :id').get({ id }).status;

  const members = [];
  const teaches = {};                                                 // skill id -> [{member, weight}]
  const queue = [];
  let seq = 0;
  const at = (t, fn) => queue.push({ t, fn, n: seq++ });

  const counters = {};
  MEMBERS.forEach(([name, dept, year, days, bio, list]) => at(now - days * DAY - r(1, 10) * HOUR, t => {
    counters[dept] = (counters[dept] || 0) + 1;
    const roll = dept + (27 - year) + '-' + String(counters[dept] * 7 + 3).padStart(3, '0');
    const email = name.toLowerCase().replace(/[^a-z ]/g, '').replace(' ', '.') + '@campus.example';
    const id = Number(insMember.run({ roll, name, email, dept: deptId[dept], year, bio, at: iso(t) }).lastInsertRowid);
    const m = { id, name, joined: t };
    members.push(m);
    list.forEach(([skill, lvl]) => {
      insTeach.run({ m: id, s: skillBy[skill].id, lvl });
      (teaches[skillBy[skill].id] = teaches[skillBy[skill].id] || []).push({ m, w: { Expert: 3, Intermediate: 2, Beginner: 1 }[lvl] });
    });
  }));
  const who = name => members.find(m => m.name === name);

  // ---- the request lifecycle
  function request(t, o) {
    const skill = o.skill;
    let by = o.by;
    if (!by) {
      const pool = members.filter(m => m.joined < t - DAY && !(teaches[skill.id] || []).some(x => x.m === m) && wallet(m.id).available - o.hours >= -1);
      if (!pool.length) return;
      by = weighted(pool, m => 1 + Math.max(0, wallet(m.id).available));
    }
    let id;
    try {
      const used = new Set(P('SELECT title FROM help_request WHERE requester_id = :id').all({ id: by.id }).map(x => x.title));
      const fresh = skill.titles.filter(x => !used.has(x));
      id = Number(insReq.run({ by: by.id, skill: skill.id, title: o.title || one(fresh.length ? fresh : skill.titles), details: o.details === undefined ? one(DETAILS) : o.details, hours: o.hours, at: iso(t) }).lastInsertRowid);
    } catch (e) { return; }                                          // the affordability trigger said no: fine, it just never happened
    const req = { id, by, skill, hours: o.hours };
    if (o.fate === 'withdrawn') at(t + r(6, 40) * HOUR, () => withdraw.run({ id }));
    else if (o.fate !== 'open') at(o.acceptAt || t + r(0.5, 14) * HOUR, tt => match(tt, req, o));
    return req;
  }
  function match(t, req, o) {
    if (reqStatus(req.id) !== 'OPEN') return;
    const helpers = (teaches[req.skill.id] || []).filter(x => x.m !== req.by && x.m.joined < t && x.m !== o.skip);
    const helper = o.helper || (helpers.length && weighted(helpers, x => x.w).m);
    if (!helper) { if ((o.tries || 0) < 8) at(t + DAY, tt => match(tt, req, { ...o, tries: (o.tries || 0) + 1 })); return; }
    let when = o.when || (o.fate === 'scheduled' ? slot(now + r(1, 4) * DAY) : slot(t + r(0.3, 2.5) * DAY));
    while (!o.when && when < t + 2 * HOUR) when += DAY;               // never scheduled before it was accepted
    const sid = Number(insSession.run({ req: req.id, helper: helper.id, at: iso(when) }).lastInsertRowid);
    if (o.fate === 'flaky') {
      at(Math.max(t + HOUR, when - r(2, 8) * HOUR), tt => {
        cancelSession.run({ id: sid });                              // the partial unique index allows a NEW live session after this
        at(tt + r(1, 6) * HOUR, t2 => match(t2, req, { fate: 'complete', skip: helper }));
      });
    } else if (o.fate === 'complete' || o.fate === 'story') {
      if (o.fate === 'complete' || o.finish) at(when + req.hours * HOUR, tt => finish(tt, sid, req, helper, o));
    }
  }
  function finish(t, sid, req, helper, o) {
    try { complete.run({ id: sid, at: iso(t) }); } catch (e) {      // overdraft trigger refused the payment
      cancelSession.run({ id: sid }); withdraw.run({ id: req.id }); return;
    }
    const praise = o.praise || one(PRAISE);
    if (o.praise || rnd() < 0.9) at(t + r(0.5, 20) * HOUR, tt => insReview.run({ sid, by: req.by.id, to: helper.id, stars: praise[0], comment: praise[1], at: iso(tt) }));
    if (!o.noHelperReview && rnd() < 0.5) { const p = one(LEARNER); at(t + r(1, 30) * HOUR, tt => insReview.run({ sid, by: helper.id, to: req.by.id, stars: p[0], comment: p[1], at: iso(tt) })); }
  }

  // ---- 72 random requests over the last 55 days
  const askable = skills.filter(s => s.titles.length);
  for (let i = 0; i < 72; i++) {
    const t = ist(now - r(1.2, 55) * DAY, 8 + r(0, 15));
    const age = (now - t) / DAY, p = rnd();
    const fate = age > 6 ? (p < 0.86 ? 'complete' : p < 0.93 ? 'flaky' : 'withdrawn')
                         : (p < 0.4 ? 'complete' : p < 0.75 ? 'scheduled' : 'open');
    at(t, tt => request(tt, { skill: weighted(askable, s => s.weight), hours: one([0.5, 1, 1, 1, 1.5, 1.5, 2, 2, 3]), fate }));
  }
  // ---- a few gifts
  for (let i = 0; i < 5; i++) at(now - r(3, 45) * DAY, t => {
    const rich = members.filter(m => m.joined < t && wallet(m.id).balance >= 3);
    if (rich.length < 2) return;
    const from = one(rich), to = one(members.filter(m => m !== from && m.joined < t));
    const hours = one([0.5, 1, 1]);
    const txn = Number(P("INSERT INTO txn (kind, memo, created_at) VALUES ('GIFT', :memo, :at)").run({ memo: 'Gift: ' + one(GIFT_MEMOS), at: iso(t) }).lastInsertRowid);
    P('INSERT INTO ledger_entry (txn_id, member_id, amount, created_at) VALUES (:txn, :m, :amt, :at)').run({ txn, m: from.id, amt: -hours, at: iso(t) });
    P('INSERT INTO ledger_entry (txn_id, member_id, amount, created_at) VALUES (:txn, :m, :amt, :at)').run({ txn, m: to.id, amt: hours, at: iso(t) });
  });

  // ---- the story the demo is built around (Aarav is the default user)
  const story = (days, fn) => at(now - days * DAY, fn);
  story(3.2, t => request(t, { by: who('Diya Rao'), skill: skillBy['SQL & Databases'], title: 'Normalization: 2NF vs 3NF vs BCNF', hours: 1.5, details: 'DBMS internal on Friday. Functional dependencies make no sense to me yet.',
    fate: 'story', helper: who('Aarav Nair'), when: slot(now - 2.2 * DAY), finish: true, noHelperReview: true, praise: [5, 'Explained BCNF using our own hostel mess tables. Legend.'] }));
  story(2.1, t => request(t, { by: who('Aarav Nair'), skill: skillBy['Figma / UI Design'], title: 'Figma basics for my DBMS project UI', hours: 2, details: 'Need a clean dashboard layout before the project review.',
    fate: 'story', helper: who('Riya Prabhu'), when: slot(now - DAY) }));          // happened yesterday, waiting for Aarav to confirm
  story(2.0, t => request(t, { by: who('Zoya Khan'), skill: skillBy['Blender 3D'], title: 'Blender donut: my lighting looks flat', hours: 2, fate: 'open' }));
  story(1.4, t => request(t, { by: who('Kabir Hegde'), skill: skillBy['Web Development'], title: 'My CSS grid breaks on mobile', hours: 1, details: undefined,
    fate: 'story', helper: who('Aarav Nair'), when: slot(now + 1.2 * DAY) }));
  story(3.6, t => request(t, { by: who('Kavya Murthy'), skill: skillBy['Carnatic Vocals'], title: 'Sarali varisai practice partner', hours: 1, fate: 'open' }));
  story(1.0, t => request(t, { by: who('Nisha Kamath'), skill: skillBy['Japanese'], title: 'Hiragana in two weeks: is it possible?', hours: 1, fate: 'open' }));
  story(0.8, t => request(t, { by: who('Aarav Nair'), skill: skillBy['German'], title: 'German A1: articles and cases', hours: 1, details: 'der, die, das... why?', fate: 'open' }));
  story(0.5, t => request(t, { by: who('Sneha Patil'), skill: skillBy['SQL & Databases'], title: 'ER diagram for my library mini-project', hours: 1, fate: 'open' }));
  story(0.3, t => request(t, { by: who('Yash Agarwal'), skill: skillBy['Python'], title: 'Pandas groupby is confusing me', hours: 1.5, details: 'Have a CSV of our canteen sales, want totals per day.', fate: 'open' }));
  story(0.2, t => request(t, { by: who('Ira Sharma'), skill: skillBy['Data Structures & Algorithms'], title: 'Recursion and backtracking basics', hours: 1, fate: 'open' }));
  story(0.1, t => request(t, { by: who('Dev Malhotra'), skill: skillBy['C Programming'], title: 'Pointers and arrays in C', hours: 1.5, details: 'First lab test next week.', fate: 'open' }));

  // ---- run the simulation in time order
  while (queue.length) {
    queue.sort((a, b) => a.t - b.t || a.n - b.n);
    const e = queue.shift();
    if (e.t <= now) e.fn(e.t);
  }
  db.exec('DELETE FROM audit_log');                                   // the live trigger feed starts empty
}

module.exports = { seed };
