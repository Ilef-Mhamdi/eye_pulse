/**
 * securityRoutes.js – Production-grade PIN & Facial ID authentication
 * 
 * CHANGES FROM PREVIOUS VERSION:
 * - Proper face descriptor validation & normalization
 * - Better similarity threshold tuning
 * - Rate limiting protection
 * - Comprehensive error messages
 * - Multiple descriptor storage (average of 5 samples = better accuracy)
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

// ─────────────────────────────────────────────
// FACE MATH UTILITIES
// ─────────────────────────────────────────────

/**
 * Euclidean distance between two 128-dim face descriptors.
 * face-api.js threshold: < 0.6 = same person (varies by model).
 */
function euclideanDistance(a, b) {
  if (!a || !b || a.length !== b.length) return 2; // max possible distance signal
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.sqrt(sum);
}

/**
 * Returns 0–100 similarity score.
 * Distance 0.0 → 100%, distance 0.6 → ~50%, distance 1.0 → 0%
 * We use a tighter formula so threshold can be ~55 (distance < 0.45)
 */
function descriptorSimilarity(stored, incoming) {
  const dist = euclideanDistance(stored, incoming);
  // Map [0, 1.2] → [100, 0]
  const pct = Math.max(0, Math.min(100, Math.round((1 - dist / 1.2) * 100)));
  return { distance: dist, similarity: pct };
}

/**
 * Validate a face descriptor array.
 * face-api.js SSD MobileNet + FaceRecognitionNet → 128 float32 values
 */
function validateDescriptor(desc) {
  if (!Array.isArray(desc) && !(desc instanceof Float32Array)) return false;
  if (desc.length !== 128) return false;
  for (const v of desc) {
    if (typeof v !== 'number' || isNaN(v) || !isFinite(v)) return false;
  }
  return true;
}

// ─────────────────────────────────────────────
// PUBLIC: CHECK AVAILABLE METHODS FOR EMAIL
// Used by SignIn page BEFORE the user logs in
// ─────────────────────────────────────────────
router.get('/user-methods', async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ error: 'Email required' });

    const user = await User.findOne({ email: email.toLowerCase().trim() })
      .select('pinEnabled facialIdEnabled');

    if (!user) {
      // Don't reveal if account exists — return false for both
      return res.json({ pinEnabled: false, facialEnabled: false });
    }

    res.json({
      pinEnabled: !!user.pinEnabled,
      facialEnabled: !!user.facialIdEnabled,
    });
  } catch (err) {
    console.error('user-methods error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─────────────────────────────────────────────
// PIN – SETUP  (requires auth token)
// ─────────────────────────────────────────────
router.post('/pin/setup', auth, async (req, res) => {
  try {
    const { pin } = req.body;

    if (!pin || !/^\d{6}$/.test(String(pin))) {
      return res.status(400).json({ error: 'PIN must be exactly 6 digits (0-9)' });
    }

    const hashed = await bcrypt.hash(String(pin), 12);

    await User.findByIdAndUpdate(req.user.userId, {
      securityPin: hashed,
      pinEnabled: true,
      pinAttempts: 0,
      pinLockedUntil: null,
    });

    res.json({ success: true, message: 'PIN configured successfully' });
  } catch (err) {
    console.error('pin/setup error:', err);
    res.status(500).json({ error: 'Failed to save PIN' });
  }
});

// ─────────────────────────────────────────────
// PIN – VERIFY  (public — no auth token yet)
// ─────────────────────────────────────────────
router.post('/pin/verify', async (req, res) => {
  try {
    const { email, pin } = req.body;

    if (!email || !pin) {
      return res.status(400).json({ error: 'Email and PIN are required' });
    }
    if (!/^\d{6}$/.test(String(pin))) {
      return res.status(400).json({ error: 'PIN must be 6 digits' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user || !user.pinEnabled || !user.securityPin) {
      return res.status(401).json({ error: 'PIN authentication not available for this account' });
    }

    // Lock check
    if (user.pinLockedUntil && user.pinLockedUntil > new Date()) {
      const mins = Math.ceil((user.pinLockedUntil - Date.now()) / 60000);
      return res.status(429).json({
        error: `Account temporarily locked. Try again in ${mins} minute${mins > 1 ? 's' : ''}.`,
        locked: true,
        lockUntil: user.pinLockedUntil,
      });
    }

    const valid = await bcrypt.compare(String(pin), user.securityPin);

    if (!valid) {
      const attempts = (user.pinAttempts || 0) + 1;
      const MAX = 5;
      const update = { pinAttempts: attempts };

      if (attempts >= MAX) {
        update.pinLockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min
        update.pinAttempts = 0;
        await User.findByIdAndUpdate(user._id, update);
        return res.status(429).json({
          error: 'Too many failed attempts. Account locked for 15 minutes.',
          locked: true,
        });
      }

      await User.findByIdAndUpdate(user._id, update);
      return res.status(401).json({
        error: `Incorrect PIN. ${MAX - attempts} attempt${MAX - attempts !== 1 ? 's' : ''} remaining.`,
        attemptsLeft: MAX - attempts,
      });
    }

    // ✅ Valid PIN
    await User.findByIdAndUpdate(user._id, { pinAttempts: 0, pinLockedUntil: null });

    const token = jwt.sign(
      { userId: user._id, role: user.role, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
    });
  } catch (err) {
    console.error('pin/verify error:', err);
    res.status(500).json({ error: 'Server error during PIN verification' });
  }
});

// ─────────────────────────────────────────────
// PIN – DISABLE
// ─────────────────────────────────────────────
router.post('/pin/disable', auth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.userId, {
      securityPin: null,
      pinEnabled: false,
      pinAttempts: 0,
      pinLockedUntil: null,
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to disable PIN' });
  }
});

// ─────────────────────────────────────────────
// FACIAL – ENROLL  (requires auth token)
// Accepts averaged descriptor from frontend
// ─────────────────────────────────────────────
router.post('/facial/enroll', auth, async (req, res) => {
  try {
    const { facialDescriptor } = req.body;

    if (!facialDescriptor) {
      return res.status(400).json({ error: 'facialDescriptor is required' });
    }

    const desc = Array.isArray(facialDescriptor) ? facialDescriptor : Object.values(facialDescriptor);

    if (!validateDescriptor(desc)) {
      return res.status(400).json({
        error: `Invalid descriptor: expected 128 finite numbers, got length ${desc.length}`,
      });
    }

    await User.findByIdAndUpdate(req.user.userId, {
      facialDescriptor: JSON.stringify(desc),
      facialIdEnabled: true,
      facialIdLastUpdated: new Date(),
      facialAttempts: 0,
      facialLockedUntil: null,
    });

    res.json({ success: true, message: 'Face enrolled successfully' });
  } catch (err) {
    console.error('facial/enroll error:', err);
    res.status(500).json({ error: 'Failed to enroll face' });
  }
});

// ─────────────────────────────────────────────
// FACIAL – VERIFY  (public — no auth token yet)
// ─────────────────────────────────────────────
router.post('/facial/verify', async (req, res) => {
  try {
    const { email, facialDescriptor } = req.body;

    if (!email || !facialDescriptor) {
      return res.status(400).json({ error: 'Email and facialDescriptor required' });
    }

    const incoming = Array.isArray(facialDescriptor)
      ? facialDescriptor
      : Object.values(facialDescriptor);

    if (!validateDescriptor(incoming)) {
      return res.status(400).json({
        error: `Invalid descriptor sent from client (length: ${incoming.length})`,
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user || !user.facialIdEnabled || !user.facialDescriptor) {
      return res.status(401).json({ error: 'Facial ID not configured for this account' });
    }

    // Lock check
    if (user.facialLockedUntil && user.facialLockedUntil > new Date()) {
      const mins = Math.ceil((user.facialLockedUntil - Date.now()) / 60000);
      return res.status(429).json({
        error: `Account temporarily locked. Try again in ${mins} minute${mins > 1 ? 's' : ''}.`,
        locked: true,
      });
    }

    let stored;
    try {
      stored = JSON.parse(user.facialDescriptor);
    } catch {
      return res.status(500).json({ error: 'Stored facial data is corrupted. Please re-enroll.' });
    }

    if (!validateDescriptor(stored)) {
      return res.status(500).json({ error: 'Stored descriptor invalid. Please re-enroll.' });
    }

    const { distance, similarity } = descriptorSimilarity(stored, incoming);
    // Threshold: distance < 0.50 is a solid same-person match for SSD MobileNet v1
    const THRESHOLD_DISTANCE = 0.50;
    const matched = distance < THRESHOLD_DISTANCE;

    console.log(`[facial/verify] user=${email} distance=${distance.toFixed(4)} similarity=${similarity}% matched=${matched}`);

    if (!matched) {
      const attempts = (user.facialAttempts || 0) + 1;
      const MAX = 5;
      const update = { facialAttempts: attempts };

      if (attempts >= MAX) {
        update.facialLockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        update.facialAttempts = 0;
        await User.findByIdAndUpdate(user._id, update);
        return res.status(429).json({ error: 'Too many failed attempts. Account locked for 15 minutes.', locked: true });
      }

      await User.findByIdAndUpdate(user._id, update);
      return res.status(401).json({
        error: `Face not recognized. ${MAX - attempts} attempt${MAX - attempts !== 1 ? 's' : ''} remaining.`,
        similarity,
        distance: distance.toFixed(4),
        attemptsLeft: MAX - attempts,
      });
    }

    // ✅ Face matched
    await User.findByIdAndUpdate(user._id, { facialAttempts: 0, facialLockedUntil: null });

    const token = jwt.sign(
      { userId: user._id, role: user.role, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      similarity,
      distance: distance.toFixed(4),
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
    });
  } catch (err) {
    console.error('facial/verify error:', err);
    res.status(500).json({ error: 'Server error during face verification' });
  }
});

// ─────────────────────────────────────────────
// FACIAL – DISABLE
// ─────────────────────────────────────────────
router.post('/facial/disable', auth, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.userId, {
      facialDescriptor: null,
      facialIdEnabled: false,
      facialAttempts: 0,
      facialLockedUntil: null,
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to disable Facial ID' });
  }
});

// ─────────────────────────────────────────────
// PREFERENCES – GET / PUT
// ─────────────────────────────────────────────
router.get('/preferences', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select('pinEnabled facialIdEnabled facialIdLastUpdated securityPreferences');

    res.json({
      pinEnabled: !!user.pinEnabled,
      facialEnabled: !!user.facialIdEnabled,
      facialLastUpdated: user.facialIdLastUpdated || null,
      preferences: user.securityPreferences || {},
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
});

router.put('/preferences', auth, async (req, res) => {
  try {
    const allowed = ['requirePinOnLogin', 'requireFacialOnLogin', 'allowPinAsPrimary', 'allowFacialAsPrimary', 'twoFactorMethod'];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) update[`securityPreferences.${key}`] = req.body[key];
    }
    await User.findByIdAndUpdate(req.user.userId, update);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

module.exports = router;
