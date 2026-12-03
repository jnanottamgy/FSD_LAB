// CSE Sixth Semester Students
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

// C - POST /students : branch in CAPITALS, semester a whole number 1 to 8 (else 400)
app.post('/students', async (req, res) => {
  const semester = Number(req.body.semester);
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    return res.status(400).json({ error: 'semester must be 1 to 8' });
  }
  const student = {
    usn: req.body.usn,
    name: req.body.name,
    branch: String(req.body.branch).toUpperCase(),
    semester: semester
  };
  await students.insertOne(student);
  res.status(201).json(student);
});

// R - GET /students : every record
app.get('/students', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all);
});

// R - GET /students/cse-sixth : the RULE (branch CSE AND semester 6)
app.get('/students/cse-sixth', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all.filter(s => s.branch === 'CSE' && s.semester === 6));
});

// R - GET /students/branch/:branch?semester=N : any letter case; ?semester narrows it down
app.get('/students/branch/:branch', async (req, res) => {
  const all = await students.find({}).toArray();
  const branch = req.params.branch.toUpperCase();
  let list = all.filter(s => s.branch === branch);
  if (req.query.semester !== undefined) {
    list = list.filter(s => s.semester === Number(req.query.semester));
  }
  res.json(list);
});

// D - DELETE /students/:usn
app.delete('/students/:usn', async (req, res) => {
  const result = await students.deleteOne({ usn: req.params.usn });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Student not found' });
  res.json({ deleted: req.params.usn });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
