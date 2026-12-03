// Course Enrollment Tracker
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
const enrollments = client.db().collection('enrollments');

// C - POST /enrollments : credits is a number, courseCode stored in CAPITALS
app.post('/enrollments', async (req, res) => {
  const enrollment = {
    enrollmentId: req.body.enrollmentId,
    studentName: req.body.studentName,
    courseCode: String(req.body.courseCode).toUpperCase(),
    credits: Number(req.body.credits)
  };
  await enrollments.insertOne(enrollment);
  res.status(201).json(enrollment);
});

// R - GET /enrollments : every record
app.get('/enrollments', async (req, res) => {
  const all = await enrollments.find({}).toArray();
  res.json(all);
});

// R - GET /enrollments/course/:courseCode : the RULE (cs51 in the URL finds CS51)
app.get('/enrollments/course/:courseCode', async (req, res) => {
  const all = await enrollments.find({}).toArray();
  const code = req.params.courseCode.toUpperCase();
  res.json(all.filter(e => e.courseCode === code));
});

// D - DELETE /enrollments/:enrollmentId
app.delete('/enrollments/:enrollmentId', async (req, res) => {
  const result = await enrollments.deleteOne({ enrollmentId: req.params.enrollmentId });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Enrollment not found' });
  res.json({ deleted: req.params.enrollmentId });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
