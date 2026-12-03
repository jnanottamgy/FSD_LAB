// Event Registration Tracker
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
const events = client.db().collection('events');

// C - POST /events : capacity and registered are numbers; an empty registered becomes 0
app.post('/events', async (req, res) => {
  const event = {
    eventId: req.body.eventId,
    name: req.body.name,
    capacity: Number(req.body.capacity),
    registered: Number(req.body.registered) || 0      // "" -> 0, missing (NaN) -> 0
  };
  await events.insertOne(event);
  res.status(201).json(event);
});

// R - GET /events : every record
app.get('/events', async (req, res) => {
  const all = await events.find({}).toArray();
  res.json(all);
});

// R - GET /events/available : the RULE (a full event is NOT available)
app.get('/events/available', async (req, res) => {
  const all = await events.find({}).toArray();
  res.json(all.filter(e => e.registered < e.capacity));
});

// U - POST /events/:eventId/register : +1, but never over capacity (else 400)
app.post('/events/:eventId/register', async (req, res) => {
  const event = await events.findOne({ eventId: req.params.eventId });
  if (!event || event.registered >= event.capacity) {
    return res.status(400).json({ error: 'Event not found or full' });
  }
  await events.updateOne({ eventId: req.params.eventId }, { $inc: { registered: 1 } });
  event.registered = event.registered + 1;
  res.json(event);
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
