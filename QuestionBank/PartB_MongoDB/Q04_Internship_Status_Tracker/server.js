// Internship Status Tracker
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
const internships = client.db().collection('internships');

// C - POST /internships : every internship starts Ongoing
app.post('/internships', async (req, res) => {
  const internship = {
    studentId: req.body.studentId,
    name: req.body.name,
    company: req.body.company,
    status: 'Ongoing'
  };
  await internships.insertOne(internship);
  res.status(201).json(internship);
});

// R - GET /internships : every record
app.get('/internships', async (req, res) => {
  const all = await internships.find({}).toArray();
  res.json(all);
});

// R - GET /internships/company/:company : the RULE: whole name, ignoring capital letters
app.get('/internships/company/:company', async (req, res) => {
  const all = await internships.find({}).toArray();
  const wanted = req.params.company.toLowerCase();
  res.json(all.filter(i => i.company.toLowerCase() === wanted));
});

// U - PUT /internships/:studentId/complete
app.put('/internships/:studentId/complete', async (req, res) => {
  const internship = await internships.findOne({ studentId: req.params.studentId });
  if (!internship) return res.status(404).json({ error: 'Student not found' });
  await internships.updateOne({ studentId: req.params.studentId }, { $set: { status: 'Completed' } });
  internship.status = 'Completed';
  res.json(internship);
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
