/**
 * User.js – Modèle Mongoose pour les utilisateurs (UPDATED with 2FA and Biometrics)
 */
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // Existing fields
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, default: 'user' },
  isActive: { type: Boolean, default: false },
  activationToken: String,
  tokenExpires: Date,
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  
  // OAuth Fields
  googleId: { type: String, sparse: true },
  githubId: { type: String, sparse: true },
  avatar: { type: String },
  
  // NEW FIELDS FOR PROFILE PAGE
  apiKey: { type: String, sparse: true },
  plan: { type: String, enum: ['free', 'pro', 'enterprise'], default: 'free' },
  nextBillingDate: { type: Date },
  twoFactorEnabled: { type: Boolean, default: false },
  
  // ========== NEW SECURITY FIELDS ==========
  // PIN-based 2FA (6-digit)
  securityPin: { type: String, default: null },  // Will store hashed PIN
  pinEnabled: { type: Boolean, default: false },
  pinAttempts: { type: Number, default: 0 },
  pinLockedUntil: { type: Date, default: null },
  
  // Facial Recognition / Biometrics
  facialIdEnabled: { type: Boolean, default: false },
  facialDescriptor: { type: String, default: null },  // Serialized face descriptor
  facialIdLastUpdated: { type: Date, default: null },
  facialAttempts: { type: Number, default: 0 },
  facialLockedUntil: { type: Date, default: null },
  
  // Security preferences
  securityPreferences: {
    requirePinOnLogin: { type: Boolean, default: false },
    requireFacialOnLogin: { type: Boolean, default: false },
    allowPinAsPrimary: { type: Boolean, default: false },
    allowFacialAsPrimary: { type: Boolean, default: false },
    twoFactorMethod: { 
      type: String, 
      enum: ['none', 'pin', 'facial', 'both'],
      default: 'none'
    }
  },
  
  // Failed login tracking
  failedLoginAttempts: { type: Number, default: 0 },
  accountLockedUntil: { type: Date, default: null },
  
  // Notification settings
  emailAlerts: { type: Boolean, default: true },
  pushNotifications: { type: Boolean, default: true },
  weeklyReport: { type: Boolean, default: false },
  securityAlerts: { type: Boolean, default: true },
  marketingEmails: { type: Boolean, default: false },
  systemUpdates: { type: Boolean, default: true },
  isBlocked: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);