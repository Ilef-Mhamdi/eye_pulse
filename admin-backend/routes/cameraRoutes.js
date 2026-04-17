const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Camera = require('../models/Camera');

// GET all cameras for authenticated user
router.get('/', auth, async (req, res) => {
  try {
    const cameras = await Camera.find({ userId: req.user.userId });
    res.json(cameras);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST add new camera
router.post('/', auth, async (req, res) => {
  try {
    const { name, location, url } = req.body;
    
    if (!name || !url) {
      return res.status(400).json({ message: 'Name and URL are required' });
    }
    
    const camera = new Camera({
      userId: req.user.userId,
      name,
      location: location || '',
      url,
      status: 'offline',
      lastActive: new Date()
    });
    
    await camera.save();
    res.status(201).json(camera);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE camera
router.delete('/:id', auth, async (req, res) => {
  try {
    const camera = await Camera.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId
    });
    
    if (!camera) {
      return res.status(404).json({ message: 'Camera not found' });
    }
    
    res.json({ message: 'Camera deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT update camera status
router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const camera = await Camera.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { status, lastActive: new Date() },
      { new: true }
    );
    
    if (!camera) {
      return res.status(404).json({ message: 'Camera not found' });
    }
    
    res.json(camera);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;