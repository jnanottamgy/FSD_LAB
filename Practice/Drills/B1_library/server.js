// Drill B1: Library Books  (Node.js + Express + MongoDB)
// Fields: bookId, title, author, copies (a number)

const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labdb');
const books = client.db().collection('books');

// POST /books  -> store one book from the form (copies as a number)
app.post('/books', async (req, res) => {
  const book = {
    bookId: req.body.bookId,
    title: req.body.title,
    author: req.body.author,
    copies: Number(req.body.copies)
  };
  await books.insertOne(book);
  res.status(201).json(book);
});

// GET /books  -> every book
app.get('/books', async (req, res) => {
  const all = await books.find({}).toArray();
  res.json(all);
});

// GET /books/available  -> only books with at least one copy ($gt = greater than)
app.get('/books/available', async (req, res) => {
  const list = await books.find({ copies: { $gt: 0 } }).toArray();
  res.json(list);
});

// PUT /books/:bookId/issue  -> one copy goes out: copies goes DOWN by 1
app.put('/books/:bookId/issue', async (req, res) => {
  const id = req.params.bookId;
  const book = await books.findOne({ bookId: id });

  if (!book) {
    return res.status(404).json({ error: 'Book not found' });
  }
  if (book.copies <= 0) {
    return res.status(400).json({ error: 'No copies left' });
  }

  await books.updateOne({ bookId: id }, { $inc: { copies: -1 } });   // $inc with -1 = subtract 1
  res.json({ bookId: id, copies: book.copies - 1 });
});

// DELETE /books/:bookId  -> remove that one book
app.delete('/books/:bookId', async (req, res) => {
  const result = await books.deleteOne({ bookId: req.params.bookId });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: 'Book not found' });
  }
  res.json({ deleted: req.params.bookId });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
