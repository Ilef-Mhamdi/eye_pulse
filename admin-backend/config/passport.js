const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const LinkedInStrategy = require('passport-linkedin-oauth2').Strategy;

const setupPassport = () => {
  // Google Strategy
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID !== 'your_google_client_id_here') {
    passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "http://localhost:5001/api/oauth/google/callback"
    },
    async (accessToken, refreshToken, profile, done) => {
      profile.provider = 'google';
      return done(null, profile);
    }));
    console.log('✅ Google OAuth configured');
  }

  // GitHub Strategy
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_ID !== 'your_github_client_id_here') {
    passport.use(new GitHubStrategy({
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: "http://localhost:5001/api/oauth/github/callback",
      scope: ['user:email']
    },
    async (accessToken, refreshToken, profile, done) => {
      if (!profile.emails && profile._json?.email) {
        profile.emails = [{ value: profile._json.email }];
      }
      profile.provider = 'github';
      return done(null, profile);
    }));
    console.log('✅ GitHub OAuth configured');
  }

  // LinkedIn Strategy - Let LinkedIn use default scopes
  if (process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_ID !== 'your_linkedin_client_id_here') {
    passport.use(new LinkedInStrategy({
      clientID: process.env.LINKEDIN_CLIENT_ID,
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
      callbackURL: "http://localhost:5001/api/oauth/linkedin/callback",
      scope: null,  // Let LinkedIn use default
      state: false
    },
    async (accessToken, refreshToken, profile, done) => {
      console.log('📧 LinkedIn profile received');
      profile.provider = 'linkedin';
      return done(null, profile);
    }));
    console.log('✅ LinkedIn OAuth configured');
  }
};

module.exports = setupPassport;