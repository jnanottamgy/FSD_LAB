// Canteen Order Tracker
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
const orders = client.db().collection('orders');

// C - POST /orders : quantity and price are numbers, status starts Placed
app.post('/orders', async (req, res) => {
  const order = {
    orderId: req.body.orderId,
    studentName: req.body.studentName,
    item: req.body.item,
    quantity: Number(req.body.quantity),
    price: Number(req.body.price),
    status: 'Placed'
  };
  await orders.insertOne(order);
  res.status(201).json(order);
});

// R - GET /orders : every record
app.get('/orders', async (req, res) => {
  const all = await orders.find({}).toArray();
  res.json(all);
});

// R - GET /orders/pending : the RULE (not delivered yet)
app.get('/orders/pending', async (req, res) => {
  const all = await orders.find({}).toArray();
  res.json(all.filter(o => o.status === 'Placed'));
});

// R - GET /orders/total : add up quantity x price over ALL orders (0 when there are none)
app.get('/orders/total', async (req, res) => {
  const all = await orders.find({}).toArray();
  let total = 0;
  for (const o of all) total += o.quantity * o.price;
  res.json({ totalAmount: total });
});

// U - PUT /orders/:orderId/deliver
app.put('/orders/:orderId/deliver', async (req, res) => {
  const order = await orders.findOne({ orderId: req.params.orderId });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  await orders.updateOne({ orderId: req.params.orderId }, { $set: { status: 'Delivered' } });
  order.status = 'Delivered';
  res.json(order);
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
