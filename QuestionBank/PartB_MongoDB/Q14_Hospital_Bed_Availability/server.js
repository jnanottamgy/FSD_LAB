// Hospital Bed Availability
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
const hospitals = client.db().collection('hospitals');

// C - POST /hospitals : both bed counts are numbers; occupiedBeds must be 0..totalBeds (else 400)
app.post('/hospitals', async (req, res) => {
  const totalBeds = Number(req.body.totalBeds);
  const occupiedBeds = Number(req.body.occupiedBeds);
  if (isNaN(totalBeds) || isNaN(occupiedBeds) || occupiedBeds < 0 || occupiedBeds > totalBeds) {
    return res.status(400).json({ error: 'need 0 <= occupiedBeds <= totalBeds' });
  }
  const hospital = {
    hospitalId: req.body.hospitalId,
    name: req.body.name,
    location: req.body.location,
    totalBeds: totalBeds,
    occupiedBeds: occupiedBeds
  };
  await hospitals.insertOne(hospital);
  res.status(201).json(hospital);
});

// R - GET /hospitals : every record
app.get('/hospitals', async (req, res) => {
  const all = await hospitals.find({}).toArray();
  res.json(all);
});

// R - GET /hospitals/available : the RULE (at least one free bed)
app.get('/hospitals/available', async (req, res) => {
  const all = await hospitals.find({}).toArray();
  res.json(all.filter(h => h.totalBeds - h.occupiedBeds > 0));
});

// R - GET /hospitals/low-availability : the RULE (fewer than 10 free; exactly 10 is not low)
app.get('/hospitals/low-availability', async (req, res) => {
  const all = await hospitals.find({}).toArray();
  res.json(all.filter(h => h.totalBeds - h.occupiedBeds < 10));
});

// U - POST /hospitals/:hospitalId/admit : +1 occupied, never above totalBeds (full or unknown -> 400)
app.post('/hospitals/:hospitalId/admit', async (req, res) => {
  const hospital = await hospitals.findOne({ hospitalId: req.params.hospitalId });
  if (!hospital || hospital.occupiedBeds >= hospital.totalBeds) {
    return res.status(400).json({ error: 'Hospital not found or no free beds' });
  }
  await hospitals.updateOne({ hospitalId: req.params.hospitalId }, { $inc: { occupiedBeds: 1 } });
  hospital.occupiedBeds = hospital.occupiedBeds + 1;
  res.json(hospital);
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
