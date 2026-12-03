// Student Exam Fee Records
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

// C - POST /students : semester and examFee are numbers; an empty or missing examFee is stored as null
app.post('/students', async (req, res) => {
  const fee = req.body.examFee;
  const student = {
    usn: req.body.usn,
    name: req.body.name,
    semester: Number(req.body.semester),
    examFee: (fee === undefined || fee === '') ? null : Number(fee)
  };
  await students.insertOne(student);
  res.status(201).json(student);
});

// R - GET /students : every record
app.get('/students', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all);
});

// R - GET /students/unpaid : the RULE (fee is 0 or empty)
app.get('/students/unpaid', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all.filter(s => s.examFee === 0 || s.examFee === null));
});

// D - DELETE /students/unpaid : remove ALL unpaid students at once (deleteMany), say how many
app.delete('/students/unpaid', async (req, res) => {
  const result = await students.deleteMany({ examFee: { $in: [0, null] } });
  res.json({ deletedCount: result.deletedCount });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
