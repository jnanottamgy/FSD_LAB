// Attendance Shortage List
const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));   // form fields -> req.body
app.use(express.json());                            // JSON body   -> req.body
app.use(express.static(path.join(__dirname, 'public')));   // GET / -> public/index.html (the form)

// MongoDB: the lab gives the address in MONGODB_URI; db() with NO name = your lab database
const client = new MongoClient(process.env.MONGODB_URI);
const students = client.db().collection('students');

// the counts must make sense: 0 <= attended <= total, and total > 0
function badCounts(attended, total) {
  return isNaN(attended) || isNaN(total) || attended < 0 || total <= 0 || attended > total;
}

// C - POST /students : attended and total are numbers (bad counts -> 400)
app.post('/students', async (req, res) => {
  const attended = Number(req.body.attended);
  const total = Number(req.body.total);
  if (badCounts(attended, total)) {
    return res.status(400).json({ error: 'need 0 <= attended <= total and total > 0' });
  }
  const student = { usn: req.body.usn, name: req.body.name, attended: attended, total: total };
  await students.insertOne(student);
  res.status(201).json(student);
});

// R - GET /students : every record
app.get('/students', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all);
});

// R - GET /students/shortage : the RULE (below 75%; exactly 75% is fine)
app.get('/students/shortage', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all.filter(s => s.attended / s.total * 100 < 75));
});

// U - PUT /students/:usn/attendance : set both counts (same checks -> 400; unknown usn -> 404)
app.put('/students/:usn/attendance', async (req, res) => {
  const attended = Number(req.body.attended);
  const total = Number(req.body.total);
  if (badCounts(attended, total)) {
    return res.status(400).json({ error: 'need 0 <= attended <= total and total > 0' });
  }
  const student = await students.findOne({ usn: req.params.usn });
  if (!student) return res.status(404).json({ error: 'Student not found' });
  await students.updateOne({ usn: req.params.usn }, { $set: { attended: attended, total: total } });
  student.attended = attended;
  student.total = total;
  res.json(student);
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
