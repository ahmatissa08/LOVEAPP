const router = require('express').Router();
const auth = require('../middleware/auth');
const db = require('../db');

// Update my location
router.post('/', auth, async (req, res) => {
  try {
    const { lat, lng, accuracy, address } = req.body;
    if (!lat || !lng) return res.status(400).json({ error: 'Coordonnées manquantes' });

    await db.locations.upsert(req.user.id, {
      lat, lng, accuracy, address,
      userName: req.user.name,
    });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Get all locations
router.get('/', auth, async (req, res) => {
  try {
    const locations = await db.locations.find({});
    res.json(locations);
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
