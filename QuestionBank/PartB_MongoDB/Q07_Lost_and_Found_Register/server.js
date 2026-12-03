// Lost and Found Register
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
const items = client.db().collection('items');

// C - POST /items : every item starts Unclaimed
app.post('/items', async (req, res) => {
  const item = {
    itemId: req.body.itemId,
    description: req.body.description,
    location: req.body.location,
    status: 'Unclaimed'
  };
  await items.insertOne(item);
  res.status(201).json(item);
});

// R - GET /items : every record
app.get('/items', async (req, res) => {
  const all = await items.find({}).toArray();
  res.json(all);
});

// R - GET /items/unclaimed : the RULE
app.get('/items/unclaimed', async (req, res) => {
  const all = await items.find({}).toArray();
  res.json(all.filter(i => i.status === 'Unclaimed'));
});

// U - PUT /items/:itemId/claim
app.put('/items/:itemId/claim', async (req, res) => {
  const item = await items.findOne({ itemId: req.params.itemId });
  if (!item) return res.status(404).json({ error: 'Item not found' });
  await items.updateOne({ itemId: req.params.itemId }, { $set: { status: 'Claimed' } });
  item.status = 'Claimed';
  res.json(item);
});

// D - DELETE /items/:itemId
app.delete('/items/:itemId', async (req, res) => {
  const result = await items.deleteOne({ itemId: req.params.itemId });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Item not found' });
  res.json({ deleted: req.params.itemId });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
