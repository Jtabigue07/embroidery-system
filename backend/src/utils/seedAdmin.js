const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

dotenv.config();

const seedAdmin = async () => {
  try {
    await connectDB();

    const email = 'admin@embroidery.com';
    const existingAdmin = await User.findOne({ email });

    if (!existingAdmin) {
      await User.create({
        email,
        password: 'admin123',
        role: 'admin',
      });
    }

    console.log(`Admin credentials: ${email} / admin123`);
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin().catch((error) => {
  console.error(`Admin seed failed: ${error.message}`);
  process.exitCode = 1;
});
