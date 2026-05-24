/**
 * routes/historique.js – Routes CRUD pour la gestion de l'historique des événements de détection
 *
 * Fournit :
 * - POST /api/historique   : Ajouter un nouvel événement détecté (ou chat – mais chat exclu du GET)
 * - GET /api/historique    : Récupérer UNIQUEMENT les événements de détection (pas les conversations chat)
 * - GET /api/historique/:id : Récupérer un événement unique par son ID MongoDB
 * - DELETE /api/historique : Supprimer tous les événements ou filtrer par videoName
 */

const express = require('express');
const router = express.Router();
const Historique = require('../models/Historique');

// POST – Ajouter un événement (détection ou chat)
router.post('/', async (req, res) => {
  try {
    const { videoName, eventName, description, score, ...extra } = req.body || {};

    if (!videoName || !eventName || !description || typeof score !== 'number') {
      return res.status(400).json({
        status: 'error',
        message: 'Missing or invalid required fields: videoName, eventName, description, score'
      });
    }

    const newEvent = new Historique({
      videoName,
      eventName,
      description,
      score,
      ...extra
    });

    const savedEvent = await newEvent.save();
    
    res.status(201).json({
      status: 'success',
      data: savedEvent
    });
  } catch (err) {
    console.error('Error saving to historique:', err.message);
    res.status(500).json({
      status: 'error',
      message: 'Server Error'
    });
  }
});

// GET all events – EXCLUDE chat conversations (conversationType = "chat")
// Also includes legacy events that have no conversationType field.
router.get('/', async (req, res) => {
  try {
    const limitRaw = Number(req.query.limit);
    const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 99999) : 0;
    const videoName = typeof req.query.videoName === 'string' ? req.query.videoName.trim() : '';

    // Build filter: exclude documents where conversationType equals "chat"
    // Include documents without conversationType (legacy detection events)
    const filter = {
      $or: [
        { conversationType: { $ne: "chat" } },   // explicitly not chat
        { conversationType: { $exists: false } } // old records (no type) → detection events
      ]
    };
    if (videoName) {
      filter.videoName = videoName;
    }

    let query = Historique.find(filter).sort({ timestamp: -1 });
    if (limit > 0) {
      query = query.limit(limit);
    }

    const events = await query;
    res.json(events);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// DELETE events (all or by videoName)
router.delete('/', async (req, res) => {
  try {
    const videoName = typeof req.query.videoName === 'string' ? req.query.videoName.trim() : '';
    const filter = videoName ? { videoName } : {};
    const result = await Historique.deleteMany(filter);

    return res.json({
      status: 'success',
      deletedCount: result.deletedCount || 0,
      scope: videoName ? `video:${videoName}` : 'all'
    });
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({
      status: 'error',
      message: 'Server Error'
    });
  }
});

// GET single event by ID
router.get('/:id', async (req, res) => {
  try {
    const event = await Historique.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ msg: 'Event not found' });
    }
    res.json(event);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;