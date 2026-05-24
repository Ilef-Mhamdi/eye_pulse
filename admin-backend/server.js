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

// ========== NEW: Load security routes ==========
const securityRoutes = require('./routes/securityRoutes');
console.log('🔧 STEP 2.5: Loading Security routes...');

console.log('🔧 STEP 3: Creating Express app...');
const app = express();

// CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001','http://localhost:3002'],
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
  });

// Routes - REGISTER THEM BEFORE MongoDB connects
console.log('🔧 STEP 6: Registering routes...');
app.use('/api/oauth', oauthRoutes);
console.log('   ✅ /api/oauth routes registered');
app.use('/api/users', userRoutes);
app.use('/api/historique', historiqueRoutes);
app.use('/api/cameras', cameraRoutes);

// ========== NEW: Register security routes ==========
app.use('/api/security', securityRoutes);
console.log('   ✅ /api/security routes registered');

app.use('/uploads', express.static('uploads'));

const contactRoutes = require('./routes/contact');
app.use('/api/contact', contactRoutes);
console.log('   ✅ /api/contact routes registered');

// Simple test routes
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
  console.log(`🌐 Google login: http://localhost:${PORT}/api/oauth/google`);
  console.log(`🔒 Security routes: http://localhost:${PORT}/api/security/preferences`);
  console.log(`\n`);
});

server.on('error', (err) => {
  console.error('Server error:', err);
});