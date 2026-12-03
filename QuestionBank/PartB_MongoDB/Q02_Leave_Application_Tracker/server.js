// Leave Application Tracker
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
const leaves = client.db().collection('leaves');

// C - POST /leaves : days is a number, status starts Pending
app.post('/leaves', async (req, res) => {
  const leave = {
    leaveId: req.body.leaveId,
    employeeName: req.body.employeeName,
    leaveType: req.body.leaveType,
    days: Number(req.body.days),
    status: 'Pending'
  };
  await leaves.insertOne(leave);
  res.status(201).json(leave);
});

// R - GET /leaves : every record
app.get('/leaves', async (req, res) => {
  const all = await leaves.find({}).toArray();
  res.json(all);
});

// R - GET /leaves/pending : the RULE
app.get('/leaves/pending', async (req, res) => {
  const all = await leaves.find({}).toArray();
  res.json(all.filter(l => l.status === 'Pending'));
});

// U - PUT /leaves/:leaveId/status : only Approved or Rejected are allowed (else 400)
app.put('/leaves/:leaveId/status', async (req, res) => {
  const status = req.body.status;
  if (status !== 'Approved' && status !== 'Rejected') {
    return res.status(400).json({ error: 'status must be Approved or Rejected' });
  }
  const leave = await leaves.findOne({ leaveId: req.params.leaveId });
  if (!leave) return res.status(404).json({ error: 'Leave not found' });
  await leaves.updateOne({ leaveId: req.params.leaveId }, { $set: { status: status } });
  leave.status = status;
  res.json(leave);
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
