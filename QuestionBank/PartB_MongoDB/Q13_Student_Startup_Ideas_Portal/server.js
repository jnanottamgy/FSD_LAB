// Student Startup Ideas Portal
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
const ideas = client.db().collection('ideas');

// C - POST /ideas : votes start at 0
app.post('/ideas', async (req, res) => {
  const idea = {
    ideaId: req.body.ideaId,
    studentName: req.body.studentName,
    title: req.body.title,
    domain: req.body.domain,
    votes: 0
  };
  await ideas.insertOne(idea);
  res.status(201).json(idea);
});

// R - GET /ideas : every record
app.get('/ideas', async (req, res) => {
  const all = await ideas.find({}).toArray();
  res.json(all);
});

// R - GET /ideas/domain/:domain : the RULE (any letter case, whole word: AIR is not AI)
app.get('/ideas/domain/:domain', async (req, res) => {
  const all = await ideas.find({}).toArray();
  const wanted = req.params.domain.toLowerCase();
  res.json(all.filter(i => i.domain.toLowerCase() === wanted));
});

// R - GET /ideas/top : the 3 with the most votes, most first
app.get('/ideas/top', async (req, res) => {
  const all = await ideas.find({}).toArray();
  all.sort((a, b) => b.votes - a.votes);
  res.json(all.slice(0, 3));
});

// U - POST /ideas/:ideaId/vote : +1 vote
app.post('/ideas/:ideaId/vote', async (req, res) => {
  const idea = await ideas.findOne({ ideaId: req.params.ideaId });
  if (!idea) return res.status(404).json({ error: 'Idea not found' });
  await ideas.updateOne({ ideaId: req.params.ideaId }, { $inc: { votes: 1 } });
  idea.votes = idea.votes + 1;
  res.json(idea);
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
