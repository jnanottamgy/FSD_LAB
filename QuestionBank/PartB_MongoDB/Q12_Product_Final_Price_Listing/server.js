// Product Final Price Listing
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
const products = client.db().collection('products');

// finalPrice = price - price x discount / 100, rounded to 2 decimals
function withFinalPrice(list) {
  for (const p of list) {
    p.finalPrice = Math.round((p.price - p.price * p.discount / 100) * 100) / 100;
  }
  return list;
}

// C - POST /products : price >= 0 and discount 0-100 (else 400)
app.post('/products', async (req, res) => {
  const price = Number(req.body.price);
  const discount = Number(req.body.discount);
  if (isNaN(price) || isNaN(discount) || price < 0 || discount < 0 || discount > 100) {
    return res.status(400).json({ error: 'price must be >= 0 and discount between 0 and 100' });
  }
  const product = { productId: req.body.productId, name: req.body.name, price: price, discount: discount };
  await products.insertOne(product);
  res.status(201).json(product);
});

// R - GET /products : every record (no finalPrice here)
app.get('/products', async (req, res) => {
  const all = await products.find({}).toArray();
  res.json(all);
});

// R - GET /products/final-price : every product + finalPrice
app.get('/products/final-price', async (req, res) => {
  const all = await products.find({}).toArray();
  res.json(withFinalPrice(all));
});

// R - GET /products/under/:amount : the RULE (finalPrice LESS than amount)
app.get('/products/under/:amount', async (req, res) => {
  const amount = Number(req.params.amount);
  if (isNaN(amount)) return res.status(400).json({ error: 'amount must be a number' });
  const all = withFinalPrice(await products.find({}).toArray());
  res.json(all.filter(p => p.finalPrice < amount));
});

// D - DELETE /products/:productId
app.delete('/products/:productId', async (req, res) => {
  const result = await products.deleteOne({ productId: req.params.productId });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Product not found' });
  res.json({ deleted: req.params.productId });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
