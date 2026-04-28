const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const passport = require('passport');
const cameraRoutes = require('./routes/cameraRoutes');

require('dotenv').config();

console.log('🔧 STEP 1: Loading routes...');

const userRoutes = require('./routes/userRoutes');
const historiqueRoutes = require('./routes/historiqueRoutes');
console.log('🔧 STEP 2: Loading OAuth routes...');
const oauthRoutes = require('./routes/oauthRoutes');
const setupPassport = require('./config/passport');

console.log('🔧 STEP 3: Creating Express app...');
const app = express();

// CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

app.use(express.json());

// Initialize Passport for OAuth
console.log('🔧 STEP 4: Initializing Passport...');
app.use(passport.initialize());
setupPassport();

// MongoDB connection - DON'T EXIT ON ERROR
console.log('🔧 STEP 5: Connecting to MongoDB...');
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    console.log('⚠️ Continuing without MongoDB - OAuth will still work for testing');
    // DO NOT exit the process - let the server run anyway
  });

// Routes - REGISTER THEM BEFORE MongoDB connects
console.log('🔧 STEP 6: Registering routes...');
app.use('/api/oauth', oauthRoutes);
console.log('   ✅ /api/oauth routes registered');
app.use('/api/users', userRoutes);
app.use('/api/historique', historiqueRoutes);
app.use('/api/cameras', cameraRoutes);
app.use('/uploads', express.static('uploads'));

// Simple test routes (before any middleware that might fail)
app.get('/api/simple-test', (req, res) => {
  console.log('✅ Simple test route was called!');
  res.json({ message: 'Server is reachable!', timestamp: new Date().toISOString() });
});

app.get('/api/oauth/test-direct', (req, res) => {
  console.log('✅ Direct OAuth test route was called!');
  res.json({ message: 'Direct test works!', routes: ['/api/oauth/test', '/api/oauth/google'] });
});

console.log('🔧 STEP 7: Starting server...');
const PORT = process.env.PORT || 5001;
const server = app.listen(PORT, () => {
  console.log(`\n✅ Server running on port ${PORT}`);
  console.log(`📡 Simple test: http://localhost:${PORT}/api/simple-test`);
  console.log(`🔑 Direct test: http://localhost:${PORT}/api/oauth/test-direct`);
  console.log(`🌐 OAuth test: http://localhost:${PORT}/api/oauth/test`);
  console.log(`🌐 Google login: http://localhost:${PORT}/api/oauth/google\n`);
});

// Keep server running even if there are errors
server.on('error', (err) => {
  console.error('Server error:', err);
});