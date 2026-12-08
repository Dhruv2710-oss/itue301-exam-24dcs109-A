const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Hub = require('../models/Hub');

dotenv.config();

const SAMPLE_HUBS = [
  {
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Delhi NCR Hub',
    city: 'New Delhi',
    pincode: '110001',
    isOperational: true,
  },
  {
    name: 'Bengaluru Tech Hub',
    city: 'Bengaluru',
    pincode: '560001',
    isOperational: true,
  },
  {
    name: 'Chennai Port Maintenance Hub',
    city: 'Chennai',
    pincode: '600001',
    isOperational: false,
  },
];

const seedHubs = async () => {
  try {
    await connectDB();

    for (const hub of SAMPLE_HUBS) {
      await Hub.findOneAndUpdate(
        { name: hub.name, pincode: hub.pincode },
        { $set: hub },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );
    }

    const totalHubs = await Hub.countDocuments();
    console.log(`Hub seeding complete. Total hubs in database: ${totalHubs}`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding hubs:', error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedHubs();
