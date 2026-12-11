const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const cloudinary = require('./config/cloudinary');

const app = express();

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/designs', require('./routes/designRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/debug', require('./routes/debugRoutes'));

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'Embroidery Catalog API is running 🧵' });
});

app.get('/api/cloudinary/ping', async (req, res) => {
  try {
    const result = await cloudinary.api.ping();
    return res.status(200).json({
      status: 'success',
      cloudinary: result.status,
    });
  } catch (error) {
    console.error('Cloudinary ping endpoint failed:', error);
    return res.status(503).json({
      status: 'error',
      message: error.message || 'Cloudinary ping failed',
    });
  }
});

// Connect to DB then start server
const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  try {
    const result = await cloudinary.api.ping();
    console.log(`☁️  Cloudinary Connected: ${result.status}`);
  } catch (error) {
    console.error(`❌ Cloudinary Error: ${error.message}`);
  }

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
});