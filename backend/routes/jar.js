const router = require('express').Router();
const auth = require('../middleware/auth');
const db = require('../db');

// Get all notes (unread first, then read)
router.get('/', auth, async (req, res) => {
  try {
    const notes = await db.jar.find();
    res.json(notes);
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// Add a note
router.post('/', auth, async (req, res) => {
  try {
    const { text, emoji } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Texte requis' });
    const note = await db.jar.insert({
      text: text.trim(),
      emoji: emoji || '💝',
      authorId: req.user.id,
      authorName: req.user.name,
      opened: false,
      openedAt: null,
      createdAt: Date.now(),
    });
    res.json(note);
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// Open a note (mark as read)
router.patch('/:id/open', auth, async (req, res) => {
  try {
    const note = await db.jar.findOne({ _id: req.params.id });
    if (!note) return res.status(404).json({ error: 'Note introuvable' });
    await db.jar.update({ _id: req.params.id }, { opened: true, openedAt: Date.now() });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// Delete a note
router.delete('/:id', auth, async (req, res) => {
  try {
    const note = await db.jar.findOne({ _id: req.params.id });
    if (!note) return res.status(404).json({ error: 'Introuvable' });
    if (note.authorId !== req.user.id) return res.status(403).json({ error: 'Non autorisé' });
    await db.jar.remove({ _id: req.params.id });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

module.exports = router;
