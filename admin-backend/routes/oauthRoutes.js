console.log('🚀 OAuth routes loading...');

const express = require('express');
const router = express.Router();
const passport = require('passport');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const crypto = require('crypto');
const bcrypt = require('bcrypt');

// Universal function for ANY OAuth provider
const findOrCreateOAuthUser = async (profile, provider) => {
  console.log(`🔍 Looking up ${provider} user:`, profile.emails?.[0]?.value);
  
  const email = profile.emails?.[0]?.value;
  if (!email) {
    console.error(`❌ No email provided by ${provider}`);
    throw new Error(`No email provided by ${provider}`);
  }
  
  const name = profile.displayName || `${provider} User`;
  const providerIdField = `${provider}Id`;
  
  try {
    let user = await User.findOne({ email });
    
    if (!user) {
      console.log(`📝 Creating new ${provider} user:`, email);
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const hashedPassword = await bcrypt.hash(randomPassword, 10);
      
      user = new User({
        name: name,
        email: email,
        password: hashedPassword,
        isActive: true,
        role: 'user',
        [providerIdField]: profile.id,
        avatar: profile.photos?.[0]?.value || null
      });
      
      await user.save();
      console.log(`✅ Created new ${provider} user: ${email}`);
    } else {
      console.log(`📖 Found existing user: ${email}`);
      if (!user[providerIdField]) {
        user[providerIdField] = profile.id;
        await user.save();
        console.log(`✅ Updated user with ${provider} ID`);
      }
    }
    
    return user;
  } catch (error) {
    console.error(`❌ Database error:`, error.message);
    throw error;
  }
};

// Generate JWT token
const generateToken = (user) => {
  console.log('🔑 Generating token for:', user.email);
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

// ======================
// GOOGLE
// ======================
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/google/callback',
  passport.authenticate('google', { 
    failureRedirect: 'http://localhost:3000/login?oauth_error=true',
    session: false 
  }),
  async (req, res) => {
    try {
      const user = await findOrCreateOAuthUser(req.user, 'google');
      const token = generateToken(user);
      res.redirect(`http://localhost:3000/login?oauth_token=${token}&oauth_provider=google`);
    } catch (error) {
      console.error('❌ Google error:', error.message);
      res.redirect('http://localhost:3000/login?oauth_error=true');
    }
  }
);

// ======================
// GITHUB
// ======================
router.get('/github',
  passport.authenticate('github', { scope: ['user:email'] })
);

router.get('/github/callback',
  passport.authenticate('github', { 
    failureRedirect: 'http://localhost:3000/login?oauth_error=true',
    session: false 
  }),
  async (req, res) => {
    try {
      const user = await findOrCreateOAuthUser(req.user, 'github');
      const token = generateToken(user);
      res.redirect(`http://localhost:3000/login?oauth_token=${token}&oauth_provider=github`);
    } catch (error) {
      console.error('❌ GitHub error:', error.message);
      res.redirect('http://localhost:3000/login?oauth_error=true');
    }
  }
);

// ======================
// LINKEDIN
// ======================
router.get('/linkedin',
  (req, res, next) => {
    console.log('🌐 LinkedIn OAuth initiated');
    next();
  },
  passport.authenticate('linkedin')
);

router.get('/linkedin/callback',
  passport.authenticate('linkedin', { 
    failureRedirect: 'http://localhost:3000/login?oauth_error=true',
    session: false 
  }),
  async (req, res) => {
    try {
      console.log('📞 LinkedIn callback received');
      const user = await findOrCreateOAuthUser(req.user, 'linkedin');
      const token = generateToken(user);
      res.redirect(`http://localhost:3000/login?oauth_token=${token}&oauth_provider=linkedin`);
    } catch (error) {
      console.error('❌ LinkedIn error:', error.message);
      res.redirect('http://localhost:3000/login?oauth_error=true');
    }
  }
);

// Test route
router.get('/test', (req, res) => {
  res.json({ 
    message: 'OAuth routes working!',
    providers: {
      google: !!process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID !== 'your_google_client_id_here',
      github: !!process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_ID !== 'your_github_client_id_here',
      linkedin: !!process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_ID !== 'your_linkedin_client_id_here'
    }
  });
});

module.exports = router;