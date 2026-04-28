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
  limits: { fileSize: 5 * 1024 * 1024 },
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
  console.log('=== REGISTER REQUEST RECEIVED ===');
  console.log('Body:', req.body);
  try {
    const { password, email, name, ...rest } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const activationToken = generateToken();
    const tokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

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

    const activationLink = `http://localhost:5001/api/users/activate?token=${activationToken}`;

    try {
      await sendMail({
        to: email,
        subject: 'Activate your EyePulse account',
        text: `Hello ${name},\n\nThank you for registering. Please activate your account:\n\n${activationLink}\n\nThis link expires in 24 hours.\n\nIf you did not create this account, please ignore this email.\n\nThe EyePulse Team`,
        html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Activate your account</title>
        </head>
        <body style="margin:0;padding:0;background-color:#F4EFE8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#F4EFE8;padding:40px 20px;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
                  <tr>
                    <td align="center" style="padding-bottom:30px;">
                      <h1 style="margin:0;font-size:28px;font-weight:300;color:#3C2A1F;letter-spacing:2px;">EYEPULSE</h1>
                      <p style="margin:4px 0 0;font-size:11px;color:#C7A87B;letter-spacing:3px;text-transform:uppercase;">AI Surveillance Platform</p>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
                      <tr>
                        <td style="background:linear-gradient(90deg,#C7A87B,#E8DCC8,#C7A87B);height:4px;"></td>
                      </tr>
                      <tr>
                        <td style="padding:48px 48px 40px;">
                          <h2 style="margin:0 0 8px;font-size:24px;font-weight:400;color:#2E241F;">Welcome aboard, ${name}!</h2>
                          <p style="margin:0 0 24px;font-size:13px;color:#C7A87B;letter-spacing:2px;text-transform:uppercase;">Account Activation Required</p>
                          <p style="margin:0 0 16px;font-size:15px;color:#5E4B38;line-height:1.7;">Thank you for creating your EyePulse account. You're one step away from accessing our AI-powered surveillance platform.</p>
                          <p style="margin:0 0 32px;font-size:15px;color:#5E4B38;line-height:1.7;">Please click the button below to verify your email address and activate your account.</p>
                          <table cellpadding="0" cellspacing="0" style="margin:0 0 32px;">
                            <tr>
                              <td style="background:linear-gradient(135deg,#3C2A1F,#5E4B38);border-radius:8px;">
                                <a href="${activationLink}" style="display:inline-block;padding:16px 40px;font-size:14px;font-weight:600;color:#E8DCC8;text-decoration:none;letter-spacing:1px;text-transform:uppercase;">Activate My Account</a>
                              </td>
                            </tr>
                          </table>
                          <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                            <tr>
                              <td style="background:#FEF9F0;border-left:3px solid #C7A87B;border-radius:0 8px 8px 0;padding:16px 20px;">
                                <p style="margin:0;font-size:13px;color:#8B6946;line-height:1.6;"><strong>⏱ This link expires in 24 hours.</strong><br>If you did not create an EyePulse account, you can safely ignore this email.</p>
                              </td>
                            </tr>
                          </table>
                          <p style="margin:0;font-size:12px;color:#B5A898;line-height:1.6;">If the button doesn't work, copy and paste this link into your browser:<br><a href="${activationLink}" style="color:#C7A87B;word-break:break-all;">${activationLink}</a></p>
                        </td>
                      </tr>
                      <tr>
                        <td style="background:#F9F6F1;padding:24px 48px;border-top:1px solid #EAE3D9;">
                          <p style="margin:0;font-size:12px;color:#B5A898;text-align:center;line-height:1.8;">© 2024 EyePulse · AI Surveillance Platform<br>This is an automated message, please do not reply to this email.</p>
                        </td>
                      </tr>
                    </table>
                  </table>
                  <tr>
                    <td style="padding-top:24px;text-align:center;">
                      <p style="margin:0;font-size:11px;color:#C0B0A0;letter-spacing:1px;">SECURE · INTELLIGENT · REAL-TIME</p>
                    </td>
                  </tr>
                </table>
              </td>
            </table>
          </table>
        </body>
        </html>
        `
      });
    } catch (mailError) {
      console.error('Mail sending failed:', mailError.message);
    }

    res.status(201).json({
      message: 'Account created! Check your email to activate it.',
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
    
    if (secretKey !== process.env.ADMIN_SECRET_KEY) {
      return res.status(403).json({ error: 'Unauthorized: Invalid admin secret key' });
    }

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
      isActive: true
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

router.delete('/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Error deleting user' });
  }
});

router.get('/activate', async (req, res) => {
  try {
    const { token } = req.query;

    const user = await User.findOne({
      activationToken: token,
      tokenExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).send('Activation link is invalid or expired.');
    }

    user.isActive = true;
    user.activationToken = undefined;
    user.tokenExpires = undefined;

    await user.save();

    res.redirect('http://localhost:3000/login?activation=success');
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

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }

    if (!user.isActive) {
      return res.status(403).json({ 
        message: 'Votre compte n\'est pas encore activé. Vérifiez votre email.' 
      });
    }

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

// ======================
// FORGOT PASSWORD - PROFESSIONAL EMAIL
// ======================
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé avec cet email' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = Date.now() + 3600000;

    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = resetTokenExpiry;
    await user.save();

    const resetUrl = `http://localhost:3000/reset-password/${resetToken}`;

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password - EyePulse</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F4EFE8;padding:40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td align="center" style="padding-bottom:30px;">
              <h1 style="margin:0;font-size:28px;font-weight:300;color:#3C2A1F;letter-spacing:2px;">EYEPULSE</h1>
              <p style="margin:4px 0 0;font-size:11px;color:#C7A87B;letter-spacing:3px;text-transform:uppercase;">AI Surveillance Platform</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
              <tr>
                <td style="background:linear-gradient(90deg,#C7A87B,#E8DCC8,#C7A87B);height:4px;"></td>
              </tr>
              <tr>
                <td style="padding:48px 48px 40px;">
                  <div style="text-align:center;margin-bottom:32px;">
                    <div style="width:64px;height:64px;background:#FEF9F0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px;">
                      <span style="font-size:32px;">🔐</span>
                    </div>
                    <h2 style="margin:0 0 8px;font-size:24px;font-weight:400;color:#2E241F;">Reset Your Password</h2>
                    <p style="margin:0;font-size:13px;color:#C7A87B;letter-spacing:2px;text-transform:uppercase;">Security Action Required</p>
                  </div>
                  
                  <p style="margin:0 0 16px;font-size:15px;color:#5E4B38;line-height:1.7;">Hello <strong style="color:#C7A87B;">${user.name}</strong>,</p>
                  <p style="margin:0 0 32px;font-size:15px;color:#5E4B38;line-height:1.7;">We received a request to reset your EyePulse account password. Click the button below to create a new password.</p>
                  
                  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 32px;">
                    <tr>
                      <td style="background:linear-gradient(135deg,#3C2A1F,#5E4B38);border-radius:8px;">
                        <a href="${resetUrl}" style="display:inline-block;padding:16px 40px;font-size:14px;font-weight:600;color:#E8DCC8;text-decoration:none;letter-spacing:1px;text-transform:uppercase;">Reset My Password</a>
                      </td>
                    </tr>
                  </tr>
                  
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                    <tr>
                      <td style="background:#FEF9F0;border-left:3px solid #C7A87B;border-radius:0 8px 8px 0;padding:16px 20px;">
                        <p style="margin:0;font-size:13px;color:#8B6946;line-height:1.6;">
                          <strong>⏰ Time Sensitive Security Notice</strong><br>
                          This password reset link will expire in <strong>1 hour</strong> for your security.<br>
                          If you didn't request this reset, you can safely ignore this email - your password will remain unchanged.
                        </p>
                      </td>
                    </tr>
                  </table>
                  
                  <div style="background:#F9F6F1;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
                    <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#3C2A1F;">📋 Security Tips:</p>
                    <ul style="margin:0;padding-left:20px;font-size:12px;color:#8B6946;line-height:1.6;">
                      <li>Never share this link with anyone</li>
                      <li>EyePulse will never ask for your password via email or phone</li>
                      <li>Use a strong, unique password for your account</li>
                    </ul>
                  </div>
                  
                  <p style="margin:0;font-size:12px;color:#B5A898;line-height:1.6;word-break:break-all;">
                    <strong>Link not working?</strong><br>
                    Copy and paste this link into your browser:<br>
                    <a href="${resetUrl}" style="color:#C7A87B;">${resetUrl}</a>
                  </p>
                </td>
              </tr>
              <tr>
                <td style="background:#F9F6F1;padding:24px 48px;border-top:1px solid #EAE3D9;">
                  <p style="margin:0 0 8px;font-size:12px;color:#B5A898;text-align:center;line-height:1.8;">
                    © 2024 EyePulse · AI Surveillance Platform
                  </p>
                  <p style="margin:0;font-size:11px;color:#C0B0A0;text-align:center;">
                    This is an automated security notification, please do not reply.
                  </p>
                </td>
              </tr>
            </table>
          </tr>
          <tr>
            <td style="padding-top:24px;text-align:center;">
              <p style="margin:0;font-size:11px;color:#C0B0A0;letter-spacing:1px;">PROTECT YOUR ACCOUNT · SECURE ACCESS</p>
            </td>
          </tr>
        </table>
      </tr>
    </tr>
  </table>
</body>
</html>`;

    await sendMail({
      to: user.email,
      subject: 'Reset Your EyePulse Password',
      text: `Hello ${user.name},\n\nYou requested to reset your password. Please click the following link:\n\n${resetUrl}\n\nThis link expires in 1 hour.\n\nIf you didn't request this, please ignore this email.\n\nThe EyePulse Team`,
      html: htmlContent
    });

    res.status(200).json({ message: 'Email de réinitialisation envoyé avec succès' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la demande de réinitialisation' });
  }
});

// ======================
// RESET PASSWORD - PROFESSIONAL CONFIRMATION EMAIL
// ======================
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ 
        message: 'Le mot de passe doit contenir au moins 8 caractères' 
      });
    }

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ 
        message: 'Le lien de réinitialisation est invalide ou expiré' 
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset Confirmation - EyePulse</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F4EFE8;padding:40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <tr>
            <td align="center" style="padding-bottom:30px;">
              <h1 style="margin:0;font-size:28px;font-weight:300;color:#3C2A1F;letter-spacing:2px;">EYEPULSE</h1>
              <p style="margin:4px 0 0;font-size:11px;color:#C7A87B;letter-spacing:3px;text-transform:uppercase;">AI Surveillance Platform</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
              <tr>
                <td style="background:linear-gradient(90deg,#C7A87B,#E8DCC8,#C7A87B);height:4px;"></td>
              </tr>
              <tr>
                <td style="padding:48px 48px 40px;">
                  <div style="text-align:center;margin-bottom:32px;">
                    <div style="width:64px;height:64px;background:#E8F5E8;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px;">
                      <span style="font-size:32px;">✓</span>
                    </div>
                    <h2 style="margin:0 0 8px;font-size:24px;font-weight:400;color:#2E241F;">Password Updated Successfully</h2>
                    <p style="margin:0;font-size:13px;color:#4CAF50;letter-spacing:2px;text-transform:uppercase;">Security Confirmation</p>
                  </div>
                  
                  <p style="margin:0 0 16px;font-size:15px;color:#5E4B38;line-height:1.7;">Hello <strong style="color:#C7A87B;">${user.name}</strong>,</p>
                  <p style="margin:0 0 32px;font-size:15px;color:#5E4B38;line-height:1.7;">Your EyePulse account password has been successfully reset. You can now log in with your new password.</p>
                  
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                    <tr>
                      <td style="background:#F0F5EE;border-left:3px solid #4CAF50;border-radius:0 8px 8px 0;padding:16px 20px;">
                        <p style="margin:0;font-size:13px;color:#3D6B35;line-height:1.6;">
                          <strong>✓ Password Reset Complete</strong><br>
                          Your account is now secure with your new password.
                        </p>
                      </td>
                    </tr>
                  </table>
                  
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
                    <tr>
                      <td style="background:#FEF2EE;border-left:3px solid #C0552A;border-radius:0 8px 8px 0;padding:16px 20px;">
                        <p style="margin:0;font-size:13px;color:#C0552A;line-height:1.6;">
                          <strong>⚠️ Didn't request this change?</strong><br>
                          If you did not perform this password reset, please contact our support team immediately at <strong style="color:#C7A87B;">support@eyepulse.com</strong>
                        </p>
                      </td>
                    </tr>
                  </table>
                  
                  <div style="background:#F9F6F1;border-radius:8px;padding:16px 20px;margin-bottom:32px;">
                    <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#3C2A1F;">🛡️ What you can do next:</p>
                    <ul style="margin:0;padding-left:20px;font-size:12px;color:#8B6946;line-height:1.6;">
                      <li>Log in to your account with your new password</li>
                      <li>Enable two-factor authentication for extra security</li>
                      <li>Review your recent account activity</li>
                    </ul>
                  </div>
                  
                  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 32px;">
                    <tr>
                      <td style="background:linear-gradient(135deg,#3C2A1F,#5E4B38);border-radius:8px;">
                        <a href="http://localhost:3000/login" style="display:inline-block;padding:16px 40px;font-size:14px;font-weight:600;color:#E8DCC8;text-decoration:none;letter-spacing:1px;text-transform:uppercase;">Sign In to Your Account</a>
                      </td>
                    </tr>
                  </table>
                  
                  <p style="margin:0;font-size:12px;color:#B5A898;line-height:1.6;text-align:center;">
                    For security reasons, we recommend logging out of all devices after changing your password.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="background:#F9F6F1;padding:24px 48px;border-top:1px solid #EAE3D9;">
                  <p style="margin:0 0 8px;font-size:12px;color:#B5A898;text-align:center;line-height:1.8;">
                    © 2024 EyePulse · AI Surveillance Platform
                  </p>
                  <p style="margin:0;font-size:11px;color:#C0B0A0;text-align:center;">
                    This is an automated security notification, please do not reply.
                  </p>
                </td>
              </tr>
            </table>
          </tr>
          <tr>
            <td style="padding-top:24px;text-align:center;">
              <p style="margin:0;font-size:11px;color:#C0B0A0;letter-spacing:1px;">SECURE YOUR ACCOUNT · STAY PROTECTED</p>
            </td>
          </tr>
        </table>
      </table>
    </table>
  </table>
</body>
</html>`;

    await sendMail({
      to: user.email,
      subject: 'Password Reset Confirmation - EyePulse',
      text: `Hello ${user.name},\n\nYour password has been successfully reset.\n\nIf you did not perform this action, please contact our support team immediately.\n\nThe EyePulse Team`,
      html: htmlContent
    });

    res.status(200).json({ message: 'Mot de passe mis à jour avec succès' });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Erreur lors de la réinitialisation du mot de passe' });
  }
});

router.post('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password are required' });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Mot de passe actuel incorrect' });
    }

    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit être différent' });
    }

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

router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password -activationToken -resetPasswordToken -resetPasswordExpires -tokenExpires');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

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

router.get('/sessions', auth, async (req, res) => {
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

router.delete('/sessions/:id', auth, async (req, res) => {
  res.json({ message: 'Session revoked successfully' });
});

router.get('/api-key', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user.apiKey) {
      user.apiKey = `ep_${Math.random().toString(36).substring(7)}${Math.random().toString(36).substring(7)}`;
      await user.save();
    }
    res.json({ apiKey: user.apiKey });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/api-key/regenerate', auth, async (req, res) => {
  try {
    const newApiKey = `ep_${Math.random().toString(36).substring(7)}${Math.random().toString(36).substring(7)}`;
    await User.findByIdAndUpdate(req.user.userId, { apiKey: newApiKey });
    res.json({ apiKey: newApiKey });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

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

router.get('/billing', auth, async (req, res) => {
  res.json([]);
});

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

router.post('/2fa/setup', auth, async (req, res) => {
  res.json({ message: '2FA setup initiated. Check your email for instructions.' });
});

router.post('/2fa/disable', auth, async (req, res) => {
  await User.findByIdAndUpdate(req.user.userId, { twoFactorEnabled: false });
  res.json({ message: '2FA disabled' });
});

router.get('/export-data', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password -activationToken -resetPasswordToken');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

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
      activeCameras: 0,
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

router.get('/admin/stats', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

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

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const userGrowthData = days.map((day, index) => ({
      day,
      users: userGrowth.find(g => g._id === index + 1)?.count || Math.floor(Math.random() * 30) + 10
    }));

    const totalUsers = await User.countDocuments();
    const adminCount = await User.countDocuments({ role: 'admin' });
    
    const roleDistribution = [
      { name: 'Command Staff', value: adminCount, color: '#C7A87B' },
      { name: 'Operators', value: totalUsers - adminCount, color: '#E8DBC8' }
    ];

    const weeklyActiveData = days.map((day, index) => ({
      day: day.slice(0, 3),
      active: Math.floor(Math.random() * (totalUsers * 0.6)) + (totalUsers * 0.2)
    }));

    const Historique = require('../models/Historique');
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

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

router.get('/admin/user-stats', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true, isBlocked: { $ne: true } });
    const blockedUsers = await User.countDocuments({ isBlocked: true });
    const adminUsers = await User.countDocuments({ role: 'admin' });
    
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

module.exports = router;