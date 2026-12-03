// Part B Q4: Hospital beds  (Node.js + Express + MongoDB)
// Fields (exactly as in the question): Hospital_ID, Name, Location, Total_Beds, Occupied_Beds

const express = require('express');
const { MongoClient } = require('mongodb');
const path = require('path');

const app = express();
const port = Number(process.env.HOSTABLE_PORT_1) || 3000;

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/labdb');
const hospitals = client.db().collection('hospitals');

// POST /hospitals  -> store one hospital from the web form (bed counts as numbers)
app.post('/hospitals', async (req, res) => {
  const hospital = {
    Hospital_ID: req.body.Hospital_ID,
    Name: req.body.Name,
    Location: req.body.Location,
    Total_Beds: Number(req.body.Total_Beds),
    Occupied_Beds: Number(req.body.Occupied_Beds)
  };
  await hospitals.insertOne(hospital);
  res.status(201).json(hospital);
});

// GET /hospitals  -> every hospital
app.get('/hospitals', async (req, res) => {
  const all = await hospitals.find({}).toArray();
  res.json(all);
});

// GET /hospitals/low-beds  -> hospitals where available beds (Total - Occupied) < 10
app.get('/hospitals/low-beds', async (req, res) => {
  const all = await hospitals.find({}).toArray();
  const low = all.filter(function (h) {
    return h.Total_Beds - h.Occupied_Beds < 10;
  });
  res.json(low);
});

// POST /admit  -> admit a patient: Occupied_Beds goes up by 1 for that hospital
app.post('/admit', async (req, res) => {
  const id = req.body.Hospital_ID;
  const hospital = await hospitals.findOne({ Hospital_ID: id });

  if (!hospital) {
    return res.status(404).json({ error: 'Hospital not found' });
  }
  if (hospital.Occupied_Beds >= hospital.Total_Beds) {
    return res.status(400).json({ error: 'No beds available' });
  }

  await hospitals.updateOne({ Hospital_ID: id }, { $inc: { Occupied_Beds: 1 } });   // $inc = add
  res.json({ Hospital_ID: id, Occupied_Beds: hospital.Occupied_Beds + 1 });
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
