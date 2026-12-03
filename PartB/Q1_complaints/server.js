// Part B Q1: Complaint Management API  (Node.js + Express + MongoDB)
// Each complaint: complaintId, userName, issue, status

// ---------- 1. load the tools ----------
const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

// ---------- 2. create the app and choose the port ----------
const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

// ---------- 3. middleware: read form data + JSON into req.body, serve public/ folder ----------
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));   // public/index.html shows at /

// ---------- 4. connect to MongoDB and pick the collection ----------
const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labdb');
const complaints = client.db().collection('complaints');

// ---------- 5. routes ----------

// POST /complaints  -> submit a new complaint (status starts as "Pending")
app.post('/complaints', async (req, res) => {
  const complaint = {
    complaintId: req.body.complaintId,
    userName: req.body.userName,
    issue: req.body.issue,
    status: req.body.status || 'Pending'
  };
  await complaints.insertOne(complaint);
  res.status(201).json(complaint);
});

// PUT /complaints/:complaintId  -> update the status ("In Progress", "Resolved")
app.put('/complaints/:complaintId', async (req, res) => {
  const id = req.params.complaintId;          // from the URL
  const newStatus = req.body.status;          // from the body

  const result = await complaints.updateOne(
    { complaintId: id },                      // which document
    { $set: { status: newStatus } }           // what to change
  );

  if (result.matchedCount === 0) {
    return res.status(404).json({ error: 'Complaint not found' });
  }
  res.json({ complaintId: id, status: newStatus });
});

// GET /complaints/pending  -> only complaints whose status is "Pending"
app.get('/complaints/pending', async (req, res) => {
  const pending = await complaints.find({ status: 'Pending' }).toArray();
  res.json(pending);
});

// GET /complaints  -> every complaint (handy for checking)
app.get('/complaints', async (req, res) => {
  const all = await complaints.find({}).toArray();
  res.json(all);
});

// ---------- 6. start the server ----------
app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
