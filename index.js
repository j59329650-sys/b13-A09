const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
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

async function run() {
  try {
    await client.connect();
    console.log("Successfully connected to MongoDB!");

    const appointmentCollection = client.db("doctorAppointment").collection("bookings");

    // ১. Bookings POST API (ডাটাবেজে বুকিং ডাটা পাঠানোর জন্য)
    app.post('/bookings', async (req, res) => {
        const booking = req.body;
        console.log('পাওয়া বুকিং ডাটা:', booking);
        const result = await appointmentCollection.insertOne(booking);
        res.send(result);
    });

    // 🎯 ২. Bookings GET API (এই অংশটি এখন রান ফাংশনের ভেতরে থাকবে)
    app.get('/bookings', async (req, res) => {
        const cursor = appointmentCollection.find();
        const results = await cursor.toArray();
        res.send(results);
    });
    app.delete('/bookings/:id', async (req, res) => {
    const id = req.params.id;
    const query = { _id: new ObjectId(id) };
    const result = await appointmentCollection.deleteOne(query);
    res.send(result);
});

  } finally {
    // এখানে কানেকশন ক্লোজ করা যাবে না, তাই কমেন্ট করা থাকবে
    // await client.close();
  }
}
run().catch(console.dir);

// বেজ API
app.get('/', (req, res) => {
    res.send('Doctor Appointment Server is Running!');
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});