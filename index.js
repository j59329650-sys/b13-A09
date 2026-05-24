const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const jwt = require('jsonwebtoken');

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

const uri = process.env.MONGODB_URI;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

// JWT Verify Middleware
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).send({ message: 'Unauthorized' });
  const token = authHeader.split(' ')[1];
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).send({ message: 'Forbidden' });
    req.decoded = decoded;
    next();
  });
};

async function run() {
  try {
    await client.connect();
    console.log("Successfully connected to MongoDB!");

    const appointmentCollection = client
      .db("doctorAppointment")
      .collection("bookings");

    const userCollection = client
      .db("doctorAppointment")
      .collection("users");

    // ✅ JWT Token Generate
    app.post('/jwt', (req, res) => {
      const user = req.body;
      const token = jwt.sign(user, process.env.JWT_SECRET, {
        expiresIn: '7d'
      });
      res.send({ token });
    });

    // ✅ Bookings POST - save to MongoDB
    app.post('/bookings', verifyToken, async (req, res) => {
      const booking = req.body;
      booking.userEmail = req.decoded.email;
      console.log("নতুন বুকিং ডাটা:", booking);
      const result = await appointmentCollection.insertOne(booking);
      res.send(result);
    });

    // ✅ Bookings GET - only logged in user's bookings
    app.get('/bookings', verifyToken, async (req, res) => {
      const email = req.decoded.email;
      const result = await appointmentCollection
        .find({ userEmail: email })
        .toArray();
      res.send(result);
    });

    // ✅ Booking DELETE
    app.delete('/bookings/:id', verifyToken, async (req, res) => {
      const id = req.params.id;
      const result = await appointmentCollection.deleteOne({
        _id: new ObjectId(id)
      });
      res.send(result);
    });

    // ✅ Booking UPDATE
    app.put('/bookings/:id', verifyToken, async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;
      const result = await appointmentCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updatedData }
      );
      res.send(result);
    });

    // ✅ User Profile GET
    app.get('/users/:email', verifyToken, async (req, res) => {
      const email = req.params.email;
      const result = await userCollection.findOne({ email });
      res.send(result);
    });

    // ✅ User Profile Save/Update
    app.put('/users', async (req, res) => {
      const user = req.body;
      const result = await userCollection.updateOne(
        { email: user.email },
        { $set: user },
        { upsert: true }
      );
      res.send(result);
    });

    app.get('/', (req, res) => {
      res.send('Doctor Appointment Server Running!');
    });

  } finally {
    // client.close();
  }
}

run().catch(console.dir);

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});