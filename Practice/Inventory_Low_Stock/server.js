const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));   // form data  -> req.body
app.use(express.json());                            // JSON data  -> req.body
app.use(express.static(path.join(__dirname, 'public')));  // serves public/index.html at /

// connect to MongoDB (the lab gives the address in MONGODB_URI)
const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labdb');
const items = client.db().collection('items');

// POST /items  -> save one item from the form
app.post('/items', async (req, res) => {
  const item = {
    itemId: req.body.itemId,
    name: req.body.name,
    price: Number(req.body.price),        // form sends text, store a number
    quantity: Number(req.body.quantity)
  };
  await items.insertOne(item);
  res.status(201).json(item);
});

// GET /items  -> every item as a JSON array
app.get('/items', async (req, res) => {
  const all = await items.find({}).toArray();
  res.json(all);
});

// GET /items/low-stock  -> only items with quantity < 10
app.get('/items/low-stock', async (req, res) => {
  const low = await items.find({ quantity: { $lt: 10 } }).toArray();
  res.json(low);
});

// DELETE /items/:itemId  -> remove one item
app.delete('/items/:itemId', async (req, res) => {
  await items.deleteOne({ itemId: req.params.itemId });
  res.json({ deleted: req.params.itemId });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
