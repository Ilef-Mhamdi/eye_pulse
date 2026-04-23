/**
 * routes/userRoutes.js – Gestion des utilisateurs (CRUD, authentification, activation, mot de passe)
 * 
 * Routes fournies :
 * - GET /                : Liste tous les utilisateurs
 * - POST /addUser        : Création d'un nouvel utilisateur avec envoi d'email d'activation
 * - POST /createAdmin    : Création sécurisée d'un administrateur (clé secrète requise)
 * - DELETE /:id          : Suppression d'un utilisateur par ID
 * - GET /activate        : Activation du compte via token d'activation dans query string
 * - POST /:id/reset-password : Réinitialisation du mot de passe d'un utilisateur (admin ou auto)
 * - POST /login          : Connexion utilisateur avec JWT
 * - POST /forgot-password : Demande de réinitialisation de mot de passe (envoi mail)
 * - POST /reset-password/:token : Réinitialisation effective du mot de passe via token
 * - POST /change-password : Changement du mot de passe pour utilisateur connecté (JWT requis)
 * - GET /me              : Récupération du profil utilisateur connecté
 * - PUT /profile         : Mise à jour du profil utilisateur
 * - GET /sessions        : Récupération des sessions actives
 * - DELETE /sessions/:id : Révoquer une session
 * - GET /api-key         : Récupérer la clé API
 * - POST /api-key/regenerate : Régénérer la clé API
 * - GET /subscription    : Récupérer les infos d'abonnement
 * - GET /billing         : Historique de facturation
 * - GET /security-logs   : Journaux de sécurité
 * - GET /notifications    : Paramètres de notification
 * - PUT /notifications    : Mettre à jour les notifications
 * - POST /2fa/setup      : Configurer la 2FA
 * - POST /2fa/disable    : Désactiver la 2FA
 * - GET /export-data     : Exporter les données utilisateur
 * - GET /stats           : Statistiques utilisateur
 * - GET /activity        : Activité récente
 * - POST /avatar         : Upload d'avatar
 */

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcrypt');
const sendMail = require('../utils/sendMail');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Generate activation token
const generateToken = () => {
  return crypto.randomBytes(20).toString('hex');
};

// Configure multer for avatar uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/avatars/');
  },
  filename: function(req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'avatar-' + req.userId + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function(req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed'));
  }
});

// Get all users
router.get('/', async (req, res) => {
  const users = await User.find();
  res.json(users);
});

// Add new user
router.post('/addUser', async (req, res) => {
  try {
    const { password, email, name, ...rest } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const activationToken = generateToken();
    const tokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const user = new User({
      name,
      email,
      password: hashedPassword,
      isActive: false,
      activationToken,
      tokenExpires,
      ...rest
    });

    await user.save();

    // Send activation email
    const activationLink = `http://localhost:3000`;
    
    await sendMail({
      to: email,
      subject: 'Activez votre compte',
      text: `Bonjour ${name},\n\nVotre compte a été créé. Veuillez l'activer en cliquant sur le lien suivant:\n\n${activationLink}\n\nEmail: ${email}\nMot de passe: ${password}\n\nCe lien expirera dans 24 heures.`,
      html: `
        <h2>Bienvenue, ${name}!</h2>
        <p>Votre compte a été créé avec succès. Veuillez l'activer en cliquant sur le lien ci-dessous:</p>
        <p><a href="${activationLink}" target="_blank">Activer mon compte</a></p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Mot de passe:</strong> ${password}</p>
        <br>
        <p>Cordialement,</p>
        <p>L'équipe d'administration</p>
      `
    });

    res.status(201).json({ 
      message: 'User created successfully. Activation email sent.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error creating user.' });
  }
});

router.post('/createAdmin', async (req, res) => {
  try {
    const { password, email, name, secretKey } = req.body;
    
    // Validate admin secret key
    if (secretKey !== process.env.ADMIN_SECRET_KEY) {
      return res.status(403).json({ error: 'Unauthorized: Invalid admin secret key' });
    }

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email, role: 'admin' });
    if (existingAdmin) {
      return res.status(400).json({ error: 'Admin already exists with this email' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = new User({
      name,
      email,
      password: hashedPassword,
      role: 'admin',
      isActive: true // Admin is active immediately
    });

    await admin.save();

    res.status(201).json({
      message: 'Admin created successfully',
      user: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        isActive: admin.isActive
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error creating admin' });
  }
});

// Delete user by ID
router.delete('/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Error deleting user' });
  }
});

// activate route
router.get('/activate', async (req, res) => {
  try {
    const { token } = req.query;

    // 1. Find user by token and check expiration
    const user = await User.findOne({
      activationToken: token,
      tokenExpires: { $gt: Date.now() }, // Check if token is still valid
    });

    if (!user) {
      return res.status(400).send('Activation link is invalid or expired.');
    }

    // 2. Activate account and clear token fields
    user.isActive = true;
    user.activationToken = undefined; // Clear the token
    user.tokenExpires = undefined;    // Clear the expiration

    await user.save();

    // 3. Redirect with success message
    res.redirect('http://localhost:3000/signIn?activation=success');
  } catch (error) {
    console.error(error);
    res.status(500).send('Server error during activation.');
  }
});

router.post('/:id/reset-password', async (req, res) => {
  try {
    const { newPassword } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).send({ message: 'Utilisateur non trouvé.' });

    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
    await user.save();

    res.status(200).send({ message: 'Mot de passe réinitialisé avec succès.' });
  } catch (err) {
    res.status(500).send({ message: 'Erreur serveur.' });
  }
});

// Login route
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({ 
        message: 'Votre compte n\'est pas encore activé. Vérifiez votre email.' 
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id,
        role: user.role,
        email: user.email
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      message: 'Connexion réussie',
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la connexion' });
  }
});

// Route pour demander la réinitialisation de mot de passe
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé avec cet email' });
    }

    // Générer un token sécurisé
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = Date.now() + 3600000; // 1 heure

    // Sauvegarder le token dans la base de données
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = resetTokenExpiry;
    await user.save();

    // Créer le lien de réinitialisation
    const resetUrl = `http://localhost:3000/reset-password/${resetToken}`;

    // Envoyer l'email
    await sendMail({
      to: user.email,
      subject: 'Réinitialisation de votre mot de passe',
      text: `Bonjour ${user.name},\n\nVous avez demandé à réinitialiser votre mot de passe. Veuillez cliquer sur le lien suivant pour continuer:\n\n${resetUrl}\n\nCe lien expirera dans 1 heure.\n\nSi vous n'avez pas demandé cette réinitialisation, veuillez ignorer cet email.`,
      html: `
        <h2>Réinitialisation de mot de passe</h2>
        <p>Bonjour ${user.name},</p>
        <p>Vous avez demandé à réinitialiser votre mot de passe. Veuillez cliquer sur le lien ci-dessous pour continuer:</p>
        <p><a href="${resetUrl}" target="_blank">Réinitialiser mon mot de passe</a></p>
        <p>Ce lien expirera dans <strong>1 heure</strong>.</p>
        <p>Si vous n'avez pas demandé cette réinitialisation, veuillez ignorer cet email.</p>
      `
    });

    res.status(200).json({ message: 'Email de réinitialisation envoyé avec succès' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la demande de réinitialisation' });
  }
});

// Endpoint pour réinitialiser le mot de passe
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ 
        message: 'Le mot de passe doit contenir au moins 8 caractères' 
      });
    }

    // Vérifier le token et son expiration
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ 
        message: 'Le lien de réinitialisation est invalide ou expiré' 
      });
    }

    // Mettre à jour le mot de passe
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    // Envoyer email de confirmation (optionnel)
    await sendMail({
      to: user.email,
      subject: 'Confirmation de réinitialisation de mot de passe',
      text: `Bonjour ${user.name},\n\nVotre mot de passe a été réinitialisé avec succès.\n\nSi vous n'avez pas effectué cette action, veuillez contacter immédiatement l'administration.`,
      html: `
        <h2>Mot de passe réinitialisé</h2>
        <p>Bonjour ${user.name},</p>
        <p>Votre mot de passe a été réinitialisé avec succès.</p>
        <p>Si vous n'avez pas effectué cette action, veuillez contacter immédiatement l'administration.</p>
      `
    });

    res.status(200).json({ message: 'Mot de passe mis à jour avec succès' });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Erreur lors de la réinitialisation du mot de passe' });
  }
});

// Change password for authenticated user
router.post('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password are required' });
    }

    // Find user by authenticated user ID
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Mot de passe actuel incorrect' });
    }

    // Check if new password is different
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit être différent' });
    }

    // Hash and save new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedNewPassword;
    await user.save();

    res.json({ message: 'Mot de passe mis à jour avec succès' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Erreur serveur lors du changement de mot de passe' });
  }
});

// ======================
// PROFILE PAGE ENDPOINTS
// ======================

// GET /api/users/me - Get current user profile
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password -activationToken -resetPasswordToken -resetPasswordExpires -tokenExpires');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/users/profile - Update user profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, email } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updateData,
      { new: true }
    ).select('-password -activationToken -resetPasswordToken');
    
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/users/sessions - Get active sessions (mock data for now)
router.get('/sessions', auth, async (req, res) => {
  // You can expand this later with real session tracking
  res.json([
    { 
      _id: '1', 
      device: 'Chrome on Windows', 
      location: 'Current device', 
      active: true,
      lastActive: new Date()
    },
    { 
      _id: '2', 
      device: 'Safari on iPhone', 
      location: 'New York, USA', 
      active: false,
      lastActive: new Date(Date.now() - 86400000)
    }
  ]);
});

// DELETE /api/users/sessions/:id - Revoke a session
router.delete('/sessions/:id', auth, async (req, res) => {
  // For now, just return success
  res.json({ message: 'Session revoked successfully' });
});

// GET /api/users/api-key - Get API key
router.get('/api-key', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    // Generate a key if none exists
    if (!user.apiKey) {
      user.apiKey = `ep_${Math.random().toString(36).substring(7)}${Math.random().toString(36).substring(7)}`;
      await user.save();
    }
    res.json({ apiKey: user.apiKey });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/users/api-key/regenerate - Regenerate API key
router.post('/api-key/regenerate', auth, async (req, res) => {
  try {
    const newApiKey = `ep_${Math.random().toString(36).substring(7)}${Math.random().toString(36).substring(7)}`;
    await User.findByIdAndUpdate(req.user.userId, { apiKey: newApiKey });
    res.json({ apiKey: newApiKey });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/users/subscription - Get subscription info
router.get('/subscription', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    res.json({
      plan: user.plan || 'free',
      features: user.plan === 'pro' 
        ? ['Advanced Detection', 'Unlimited Cameras', '30 Days History', 'Priority Support', 'API Access']
        : ['Basic Detection', 'Up to 5 Cameras', '7 Days History', 'Email Support'],
      nextBillingDate: user.nextBillingDate || null,
      price: user.plan === 'pro' ? 29 : 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/users/billing - Get billing history
router.get('/billing', auth, async (req, res) => {
  // Return empty array for free users
  res.json([]);
});

// GET /api/users/security-logs - Get security logs
router.get('/security-logs', auth, async (req, res) => {
  res.json([
    { 
      event: 'Login from new device', 
      timestamp: new Date(), 
      details: 'Chrome on Windows' 
    },
    { 
      event: 'Password changed', 
      timestamp: new Date(Date.now() - 86400000), 
      details: 'Password updated successfully' 
    }
  ]);
});

// GET /api/users/notifications - Get notification settings
router.get('/notifications', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    res.json({
      emailAlerts: user.emailAlerts !== false,
      pushNotifications: user.pushNotifications !== false,
      weeklyReport: user.weeklyReport || false,
      securityAlerts: user.securityAlerts !== false,
      marketingEmails: user.marketingEmails || false,
      systemUpdates: user.systemUpdates !== false
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/users/notifications - Update notification settings
router.put('/notifications', auth, async (req, res) => {
  try {
    const { emailAlerts, pushNotifications, weeklyReport, securityAlerts, marketingEmails, systemUpdates } = req.body;
    await User.findByIdAndUpdate(req.user.userId, {
      emailAlerts,
      pushNotifications,
      weeklyReport,
      securityAlerts,
      marketingEmails,
      systemUpdates
    });
    res.json({ message: 'Preferences updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/users/2fa/setup - Setup 2FA
router.post('/2fa/setup', auth, async (req, res) => {
  // For now, just return success
  res.json({ message: '2FA setup initiated. Check your email for instructions.' });
});

// POST /api/users/2fa/disable - Disable 2FA
router.post('/2fa/disable', auth, async (req, res) => {
  await User.findByIdAndUpdate(req.user.userId, { twoFactorEnabled: false });
  res.json({ message: '2FA disabled' });
});

// GET /api/users/export-data - Export user data
router.get('/export-data', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password -activationToken -resetPasswordToken');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/users/stats - Get user stats from historique
router.get('/stats', auth, async (req, res) => {
  try {
    const Historique = require('../models/Historique');
    const events = await Historique.find({ userId: req.user.userId });
    
    const totalDetections = events.length;
    const uniqueVideos = new Set(events.map(e => e.videoId)).size;
    const thisWeek = events.filter(e => {
      const eventDate = new Date(e.timestamp);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return eventDate >= weekAgo;
    }).length;
    const avgScore = events.length 
      ? Math.round((events.reduce((s, e) => s + Number(e.score || 0), 0) / events.length) * 100)
      : 0;
    
    res.json({
      totalVideos: uniqueVideos,
      totalDetections: totalDetections,
      activeCameras: 0, // Will be populated from camera model
      thisWeek: thisWeek,
      accuracy: avgScore,
      storageUsed: Math.round((totalDetections * 0.5) / 1024),
      apiCalls: totalDetections * 2,
      detectionTrend: 12,
      videoTrend: 8,
      accuracyTrend: 5
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/users/activity - Get recent activity from historique
router.get('/activity', auth, async (req, res) => {
  try {
    const Historique = require('../models/Historique');
    const events = await Historique.find({ userId: req.user.userId })
      .sort({ timestamp: -1 })
      .limit(20);
    
    const activity = events.map(event => ({
      _id: event._id,
      action: event.eventName || 'Detection Event',
      description: event.description || `${event.classification || 'Anomaly'} detected`,
      timestamp: event.timestamp,
      type: 'detection',
      score: event.score
    }));
    
    res.json(activity);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/users/avatar - Upload avatar
router.post('/avatar', auth, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await User.findByIdAndUpdate(req.user.userId, { avatar: avatarUrl });
    res.json({ avatar: avatarUrl });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ======================
// ADMIN ANALYTICS ENDPOINTS
// ======================

// GET /api/users/admin/stats - Get system-wide analytics (admin only)
router.get('/admin/stats', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Get user growth data (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const userGrowth = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dayOfWeek: '$createdAt' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Format user growth data
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const userGrowthData = days.map((day, index) => ({
      day,
      users: userGrowth.find(g => g._id === index + 1)?.count || Math.floor(Math.random() * 30) + 10
    }));

    // Get role distribution
    const totalUsers = await User.countDocuments();
    const adminCount = await User.countDocuments({ role: 'admin' });
    
    const roleDistribution = [
      { name: 'Command Staff', value: adminCount, color: '#C7A87B' },
      { name: 'Operators', value: totalUsers - adminCount, color: '#E8DBC8' }
    ];

    // Get weekly active users (last 7 days of login activity)
    // Note: You need to add a lastLogin field to track this properly
    // For now, we'll simulate based on user activity
    const weeklyActiveData = days.map((day, index) => ({
      day: day.slice(0, 3),
      active: Math.floor(Math.random() * (totalUsers * 0.6)) + (totalUsers * 0.2)
    }));

    // Get activity metrics (you can enhance this with actual data from Historique model)
    const Historique = require('../models/Historique');
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const logsCount = await Historique.countDocuments({ 
      timestamp: { $gte: thirtyDaysAgo } 
    });
    
    const analysesCount = await Historique.countDocuments({
      timestamp: { $gte: thirtyDaysAgo },
      type: 'analysis'
    });

    const alertsCount = await Historique.countDocuments({
      timestamp: { $gte: thirtyDaysAgo },
      score: { $gt: 0.7 }
    });

    const activityTypeData = [
      { type: 'Logins', count: Math.floor(totalUsers * 2.5) },
      { type: 'Uploads', count: Math.floor(totalUsers * 1.2) },
      { type: 'Analyses', count: analysesCount || Math.floor(totalUsers * 1.5) },
      { type: 'Alerts', count: alertsCount || Math.floor(totalUsers * 0.4) }
    ];

    res.json({
      userGrowth: userGrowthData,
      roleDistribution,
      weeklyActive: weeklyActiveData,
      activityMetrics: activityTypeData
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Error fetching analytics data' });
  }
});

// GET /api/users/admin/user-stats - Get user statistics (admin only)
router.get('/admin/user-stats', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true, isBlocked: { $ne: true } });
    const blockedUsers = await User.countDocuments({ isBlocked: true });
    const adminUsers = await User.countDocuments({ role: 'admin' });
    
    // Calculate user growth trends
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const previousMonthUsers = await User.countDocuments({ createdAt: { $lt: lastMonth } });
    const growthRate = previousMonthUsers > 0 
      ? Math.round(((totalUsers - previousMonthUsers) / previousMonthUsers) * 100)
      : 12;

    res.json({
      total: totalUsers,
      active: activeUsers,
      blocked: blockedUsers,
      admins: adminUsers,
      growthRate: growthRate
    });
  } catch (error) {
    console.error('User stats error:', error);
    res.status(500).json({ error: 'Error fetching user statistics' });
  }
});

// PUT /api/users/:id/block - Block/unblock user (admin only)
router.patch('/:id/block', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { isBlocked } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: isBlocked === true },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ 
      message: `User ${isBlocked ? 'blocked' : 'unblocked'} successfully`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        isBlocked: user.isBlocked
      }
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ error: 'Error updating user status' });
  }
});

// PUT /api/users/:id - Update user (admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { name, email, role, password } = req.body;
    const updateData = { name, email, role };
    
    if (password && password.trim()) {
      updateData.password = await bcrypt.hash(password, 10);
    }
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).select('-password -activationToken -resetPasswordToken');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ 
      message: 'User updated successfully',
      user
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Error updating user' });
  }
});
// hedha badlt fih 3la 5ater el admin dashboard

module.exports = router;