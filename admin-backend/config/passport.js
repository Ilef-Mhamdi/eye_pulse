const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const setupPassport = () => {
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID !== 'your_google_client_id_here') {
    passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "http://localhost:5001/api/oauth/google/callback"
    },
    async (accessToken, refreshToken, profile, done) => {
      return done(null, profile);
    }));
    console.log('✅ Google OAuth configured');
  }
  
  passport.serializeUser((user, done) => done(null, user));
  passport.deserializeUser((obj, done) => done(null, obj));
};

module.exports = setupPassport;