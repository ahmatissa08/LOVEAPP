const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const auth = require('../middleware/auth');
const db = require('../db');

const uploadDir = path.join(__dirname, '../uploads/avatars');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar-${req.user.id}-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith('image/')),
});

// Update profile (name, bio)
router.put('/', auth, async (req, res) => {
  try {
    const { name, bio } = req.body;
    const updates = {};
    if (name?.trim()) updates.name = name.trim();
    if (bio !== undefined) updates.bio = bio.trim();
    await db.users.update({ _id: req.user.id }, { $set: updates });
    const user = await db.users.findOne({ _id: req.user.id });
    res.json({ id: user._id, email: user.email, name: user.name, avatar: user.avatar, bio: user.bio });
  } catch (err) { res.status(500).json({ error: 'Erreur serveur' }); }
});

// Upload avatar
router.post('/avatar', auth, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Fichier invalide' });
    
    // Delete old avatar if exists
    const user = await db.users.findOne({ _id: req.user.id });
    if (user?.avatar) {
      const oldPath = path.join(__dirname, '..', user.avatar.replace('/uploads/', 'uploads/'));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await db.users.update({ _id: req.user.id }, { $set: { avatar: avatarUrl } });
    res.json({ avatar: avatarUrl });
  } catch (err) { res.status(500).json({ error: 'Erreur upload' }); }
});

module.exports = router;
