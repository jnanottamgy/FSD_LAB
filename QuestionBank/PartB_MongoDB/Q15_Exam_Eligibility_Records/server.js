// Exam Eligibility Records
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

// C - POST /students : attendance and cieMarks are numbers (else 400)
app.post('/students', async (req, res) => {
  const attendance = Number(req.body.attendance);
  const cieMarks = Number(req.body.cieMarks);
  if (isNaN(attendance) || isNaN(cieMarks)) {
    return res.status(400).json({ error: 'attendance and cieMarks must be numbers' });
  }
  const student = { usn: req.body.usn, name: req.body.name, attendance: attendance, cieMarks: cieMarks };
  await students.insertOne(student);
  res.status(201).json(student);
});

// R - GET /students : every record
app.get('/students', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all);
});

// R - GET /students/eligible : the RULE (attendance at least 75 AND cieMarks at least 20)
app.get('/students/eligible', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all.filter(s => s.attendance >= 75 && s.cieMarks >= 20));
});

// R - GET /students/not-eligible : the opposite (attendance below 75 OR cieMarks below 20)
app.get('/students/not-eligible', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all.filter(s => s.attendance < 75 || s.cieMarks < 20));
});

// U - PUT /students/:usn : change attendance and/or cieMarks (only the ones sent)
app.put('/students/:usn', async (req, res) => {
  const changes = {};
  if (req.body.attendance !== undefined) {
    changes.attendance = Number(req.body.attendance);
    if (isNaN(changes.attendance)) return res.status(400).json({ error: 'attendance must be a number' });
  }
  if (req.body.cieMarks !== undefined) {
    changes.cieMarks = Number(req.body.cieMarks);
    if (isNaN(changes.cieMarks)) return res.status(400).json({ error: 'cieMarks must be a number' });
  }
  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ error: 'send attendance and/or cieMarks' });
  }
  const student = await students.findOne({ usn: req.params.usn });
  if (!student) return res.status(404).json({ error: 'Student not found' });
  await students.updateOne({ usn: req.params.usn }, { $set: changes });
  Object.assign(student, changes);
  res.json(student);
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
