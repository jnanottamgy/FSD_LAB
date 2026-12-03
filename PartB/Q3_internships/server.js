// Part B Q3: Internship Tracking System  (Node.js + Express + MongoDB)
// Fields (exactly as in the question): Student_ID, Name, Company, Duration, Status

const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labdb');
const internships = client.db().collection('internships');

// POST /internships  -> store one internship from the web form
app.post('/internships', async (req, res) => {
  const internship = {
    Student_ID: req.body.Student_ID,
    Name: req.body.Name,
    Company: req.body.Company,
    Duration: req.body.Duration,
    Status: req.body.Status || 'Ongoing'       // new internships start as "Ongoing"
  };
  await internships.insertOne(internship);
  res.status(201).json(internship);
});

// GET /internships  -> every internship
app.get('/internships', async (req, res) => {
  const all = await internships.find({}).toArray();
  res.json(all);
});

// GET /internships/infosys  -> only students interning at "Infosys"
app.get('/internships/infosys', async (req, res) => {
  const list = await internships.find({ Company: 'Infosys' }).toArray();
  res.json(list);
});

// PUT /internships/:Student_ID  -> mark that student's internship as Completed
app.put('/internships/:Student_ID', async (req, res) => {
  const id = req.params.Student_ID;
  const result = await internships.updateOne(
    { Student_ID: id },
    { $set: { Status: 'Completed' } }
  );
  if (result.matchedCount === 0) {
    return res.status(404).json({ error: 'Internship not found' });
  }
  res.json({ Student_ID: id, Status: 'Completed' });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
