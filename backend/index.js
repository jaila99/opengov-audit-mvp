require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const govRoutes = require('./routes/govRoutes');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.json({ status: 'OpenGov Audit Ledger API Running' }));
app.use('/api', govRoutes);

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('⚠️ Missing MONGO_URI in .env! Add your MongoDB Atlas URI to ~/opengov-mvp/backend/.env');
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB Atlas');
    app.listen(PORT, () => console.log(`🚀 Backend running on http://localhost:${PORT}`));
  })
  .catch((err) => console.error('❌ MongoDB connection error:', err.message));
