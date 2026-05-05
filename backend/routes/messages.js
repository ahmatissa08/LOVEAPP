const router = require('express').Router();
const auth = require('../middleware/auth');
const db = require('../db');

router.get('/', auth, async (req, res) => {
  try { res.json(await db.messages.findRecent(100)); }
  catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

module.exports = router;
