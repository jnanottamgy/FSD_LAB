// Hostel Maintenance Tickets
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
const tickets = client.db().collection('tickets');

// C - POST /tickets : every ticket starts Open
app.post('/tickets', async (req, res) => {
  const ticket = {
    ticketId: req.body.ticketId,
    roomNo: req.body.roomNo,
    issue: req.body.issue,
    status: 'Open'
  };
  await tickets.insertOne(ticket);
  res.status(201).json(ticket);
});

// R - GET /tickets : every record
app.get('/tickets', async (req, res) => {
  const all = await tickets.find({}).toArray();
  res.json(all);
});

// R - GET /tickets/open : the RULE
app.get('/tickets/open', async (req, res) => {
  const all = await tickets.find({}).toArray();
  res.json(all.filter(t => t.status === 'Open'));
});

// U - PUT /tickets/:ticketId/resolve
app.put('/tickets/:ticketId/resolve', async (req, res) => {
  const ticket = await tickets.findOne({ ticketId: req.params.ticketId });
  if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
  await tickets.updateOne({ ticketId: req.params.ticketId }, { $set: { status: 'Resolved' } });
  ticket.status = 'Resolved';
  res.json(ticket);
});

// D - DELETE /tickets/resolved : remove EVERY resolved ticket (deleteMany), say how many
app.delete('/tickets/resolved', async (req, res) => {
  const result = await tickets.deleteMany({ status: 'Resolved' });
  res.json({ deletedCount: result.deletedCount });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
