// Library Book Request Tracker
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
const requests = client.db().collection('requests');

// C - POST /requests : save the form as one record (every request starts Pending)
app.post('/requests', async (req, res) => {
  const request = {
    requestId: req.body.requestId,
    studentName: req.body.studentName,
    bookTitle: req.body.bookTitle,
    status: 'Pending'
  };
  await requests.insertOne(request);
  res.status(201).json(request);
});

// R - GET /requests : every record
app.get('/requests', async (req, res) => {
  const all = await requests.find({}).toArray();
  res.json(all);
});

// R - GET /requests/pending : the RULE, written as plain JavaScript
app.get('/requests/pending', async (req, res) => {
  const all = await requests.find({}).toArray();
  res.json(all.filter(r => r.status === 'Pending'));
});

// U - PUT /requests/:requestId/approve : find it -> 404 if missing -> change it -> send it back
app.put('/requests/:requestId/approve', async (req, res) => {
  const request = await requests.findOne({ requestId: req.params.requestId });
  if (!request) return res.status(404).json({ error: 'Request not found' });
  await requests.updateOne({ requestId: req.params.requestId }, { $set: { status: 'Approved' } });
  request.status = 'Approved';
  res.json(request);
});

// D - DELETE /requests/:requestId : remove one -> 404 if it was not there
app.delete('/requests/:requestId', async (req, res) => {
  const result = await requests.deleteOne({ requestId: req.params.requestId });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Request not found' });
  res.json({ deleted: req.params.requestId });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
