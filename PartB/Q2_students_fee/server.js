// Part B Q2: Students + exam fee  (Node.js + Express + MongoDB)
// Fields (exactly as in the question): Student_name, USN, Semester, Exam_fee

const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labdb');
const students = client.db().collection('students');

// POST /students  -> store one student sent by the web form
app.post('/students', async (req, res) => {
  const student = {
    Student_name: req.body.Student_name,
    USN: req.body.USN,
    Semester: Number(req.body.Semester),
    // empty fee box -> null (means NOT paid). Otherwise turn the text into a number.
    Exam_fee: req.body.Exam_fee ? Number(req.body.Exam_fee) : null
  };
  await students.insertOne(student);
  res.status(201).json(student);
});

// GET /students  -> every student
app.get('/students', async (req, res) => {
  const all = await students.find({}).toArray();
  res.json(all);
});

// delete every student who has NOT paid: Exam_fee is 0 or null
// ($in: [0, null] means "Exam_fee is 0 OR null"; null also matches a missing Exam_fee)
async function deleteUnpaid(req, res) {
  const result = await students.deleteMany({ Exam_fee: { $in: [0, null] } });
  res.json({ deletedCount: result.deletedCount });
}
app.delete('/students/unpaid', deleteUnpaid);          // proper REST way (curl / fetch)
app.post('/students/delete-unpaid', deleteUnpaid);     // same thing, for the button on the page

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
