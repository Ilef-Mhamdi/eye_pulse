/**
 * User.js – Modèle Mongoose pour les utilisateurs
 *
 * Ce modèle gère les informations des comptes utilisateurs, notamment :
 * - Les informations personnelles (nom, email)
 * - Les rôles d’accès (admin, user, etc.)
 * - L’état d’activation du compte
 * - Les jetons d’activation et de réinitialisation de mot de passe
 * - Les paramètres de profil et préférences pour la page de profil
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
  
  // NEW FIELDS FOR PROFILE PAGE
  apiKey: {
    type: String,
    sparse: true
  },
  plan: {
    type: String,
    enum: ['free', 'pro', 'enterprise'],
    default: 'free'
  },
  nextBillingDate: {
    type: Date
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  avatar: {
    type: String
  },
  // Notification settings
  emailAlerts: {
    type: Boolean,
    default: true
  },
  pushNotifications: {
    type: Boolean,
    default: true
  },
  weeklyReport: {
    type: Boolean,
    default: false
  },
  securityAlerts: {
    type: Boolean,
    default: true
  },
  marketingEmails: {
    type: Boolean,
    default: false
  },
  systemUpdates: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true // Adds createdAt and updatedAt automatically
});

module.exports = mongoose.model('User', userSchema);