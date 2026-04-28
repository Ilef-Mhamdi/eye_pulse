console.log('🚀🚀🚀 OAUTH ROUTES FILE IS BEING EXECUTED! 🚀🚀🚀');

const express = require('express');
const router = express.Router();
const passport = require('passport');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const crypto = require('crypto');
const bcrypt = require('bcrypt');

// Helper function to find or create user from Google profile
const findOrCreateGoogleUser = async (profile) => {
  console.log('🔍 Looking up user with email:', profile.emails?.[0]?.value);
  
  const email = profile.emails?.[0]?.value;
  if (!email) {
    console.error('❌ No email provided by Google');
    throw new Error('No email provided by Google');
  }
  
  const name = profile.displayName || 'Google User';
  
  try {
    // Try to find existing user
    let user = await User.findOne({ email });
    
    if (!user) {
      console.log('📝 Creating new user for:', email);
      // Create new user
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const hashedPassword = await bcrypt.hash(randomPassword, 10);
      
      user = new User({
        name: name,
        email: email,
        password: hashedPassword,
        isActive: true, // Auto-activate OAuth users
        role: 'user',
        googleId: profile.id,
        avatar: profile.photos?.[0]?.value || null
      });
      
      await user.save();
      console.log(`✅ Created new Google user: ${email}`);
    } else {
      console.log(`📖 Found existing user: ${email}`);
      // Update Google ID if not set
      if (!user.googleId) {
        user.googleId = profile.id;
        await user.save();
        console.log(`✅ Updated user with Google ID`);
      }
    }
    
    return user;
  } catch (error) {
    console.error('❌ Database error:', error.message);
    throw error;
  }
};

// Generate JWT token
const generateToken = (user) => {
  console.log('🔑 Generating token for user:', user.email);
  return jwt.sign(
    { 
      userId: user._id, 
      role: user.role, 
      email: user.email,
      name: user.name
    },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// Google OAuth Routes
router.get('/google',
  (req, res, next) => {
    console.log('🌐 Google OAuth initiated');
    next();
  },
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/google/callback',
  (req, res, next) => {
    console.log('📞 Google callback received at', new Date().toISOString());
    console.log('Query params:', req.query);
    next();
  },
  passport.authenticate('google', { 
    failureRedirect: 'http://localhost:3000/login?oauth_error=true&error=auth_failed',
    session: false 
  }),
  async (req, res) => {
    try {
      console.log('✅ Google authentication successful');
      console.log('User profile:', req.user?.emails?.[0]?.value);
      
      if (!req.user) {
        console.error('❌ No user data from Google');
        return res.redirect('http://localhost:3000/login?oauth_error=true&error=no_user_data');
      }
      
      const user = await findOrCreateGoogleUser(req.user);
      const token = generateToken(user);
      
      console.log(`🎉 Login successful! Redirecting to frontend with token`);
      res.redirect(`http://localhost:3000/login?oauth_token=${token}&oauth_provider=google&success=true`);
      
    } catch (error) {
      console.error('❌ Google OAuth error:', error.message);
      console.error('Stack:', error.stack);
      res.redirect(`http://localhost:3000/login?oauth_error=true&error=${encodeURIComponent(error.message)}`);
    }
  }
);

// Test route
router.get('/test', (req, res) => {
  res.json({ 
    message: 'OAuth routes working!', 
    googleConfigured: !!process.env.GOOGLE_CLIENT_ID,
    mongoUri: process.env.MONGO_URI,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;