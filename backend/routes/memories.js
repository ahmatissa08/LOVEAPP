const router = require('express').Router();
const auth = require('../middleware/auth');
const db = require('../db');

const MEMORY_TYPES = ['first_meet', 'first_date', 'restaurant', 'travel', 'home', 'special', 'other'];

router.get('/', auth, async (req, res) => {
  try { res.json(await db.memories.find()); }
  catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const { title, lat, lng, type, note, date, emoji } = req.body;
    if (!title || !lat || !lng) return res.status(400).json({ error: 'title, lat, lng requis' });
    const memory = await db.memories.insert({
      title, lat: parseFloat(lat), lng: parseFloat(lng),
      type: type || 'special', note: note || '',
      date: date || null, emoji: emoji || '📍',
      authorId: req.user.id, authorName: req.user.name,
      createdAt: Date.now(),
    });
    res.json(memory);
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const m = await db.memories.findOne({ _id: req.params.id });
    if (!m) return res.status(404).json({ error: 'Introuvable' });
    if (m.authorId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
    await db.memories.remove({ _id: req.params.id });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

module.exports = router;
