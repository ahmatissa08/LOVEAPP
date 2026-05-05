const router = require('express').Router();
const auth = require('../middleware/auth');
const db = require('../db');

// GET couple info (start date, names)
router.get('/', auth, async (req, res) => {
  try {
    const data = await db.couple.get();
    res.json(data || {});
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// SET couple start date
router.post('/start', auth, async (req, res) => {
  try {
    const { startDate } = req.body;
    if (!startDate) return res.status(400).json({ error: 'startDate requis' });
    await db.couple.set({ startDate });
    res.json({ success: true, startDate });
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// GET all moods
router.get('/moods', auth, async (req, res) => {
  try {
    const moods = await db.moods.find();
    res.json(moods);
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// SET my mood
router.post('/mood', auth, async (req, res) => {
  try {
    const { emoji, label, note } = req.body;
    if (!emoji) return res.status(400).json({ error: 'emoji requis' });
    await db.moods.upsert(req.user.id, { emoji, label, note: note || '', userName: req.user.name });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// GET calendar events
router.get('/calendar', auth, async (req, res) => {
  try {
    const events = await db.calendar.find();
    res.json(events);
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// POST calendar event
router.post('/calendar', auth, async (req, res) => {
  try {
    const { title, date, type, note, recurring } = req.body;
    if (!title || !date) return res.status(400).json({ error: 'title et date requis' });
    const event = await db.calendar.insert({
      title, date, type: type || 'event', note: note || '',
      recurring: recurring || false,
      createdBy: req.user.id,
      creatorName: req.user.name,
      createdAt: Date.now(),
    });
    res.json(event);
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// DELETE calendar event
router.delete('/calendar/:id', auth, async (req, res) => {
  try {
    const event = await db.calendar.findOne({ _id: req.params.id });
    if (!event) return res.status(404).json({ error: 'Introuvable' });
    await db.calendar.remove({ _id: req.params.id });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

module.exports = router;
