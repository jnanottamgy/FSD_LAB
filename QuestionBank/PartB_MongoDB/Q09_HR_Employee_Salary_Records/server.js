// HR Employee Salary Records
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
const employees = client.db().collection('employees');

// C - POST /employees : salary is a number
app.post('/employees', async (req, res) => {
  const employee = {
    empId: req.body.empId,
    name: req.body.name,
    department: req.body.department,
    salary: Number(req.body.salary)
  };
  await employees.insertOne(employee);
  res.status(201).json(employee);
});

// R - GET /employees : every record
app.get('/employees', async (req, res) => {
  const all = await employees.find({}).toArray();
  res.json(all);
});

// R - GET /employees/high-salary : the RULE (MORE than 50000, so 50000 itself is not included)
app.get('/employees/high-salary', async (req, res) => {
  const all = await employees.find({}).toArray();
  res.json(all.filter(e => e.salary > 50000));
});

// U - PUT /employees/:empId/salary : the new salary must be a positive number (else 400)
app.put('/employees/:empId/salary', async (req, res) => {
  const salary = Number(req.body.salary);
  if (isNaN(salary) || salary <= 0) {
    return res.status(400).json({ error: 'salary must be a positive number' });
  }
  const employee = await employees.findOne({ empId: req.params.empId });
  if (!employee) return res.status(404).json({ error: 'Employee not found' });
  await employees.updateOne({ empId: req.params.empId }, { $set: { salary: salary } });
  employee.salary = salary;
  res.json(employee);
});

app.listen(port, () => {
  console.log('Server listening on port ' + port);
});
