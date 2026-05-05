require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  transports: ['websocket', 'polling'],
});

app.use(cors({ origin: '*' }));
app.use(express.json());

// Static files
const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(path.join(uploadsDir, 'avatars'), { recursive: true });
app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  next();
}, express.static(uploadsDir));

// Routes
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/messages',  require('./routes/messages'));
app.use('/api/photos',    require('./routes/photos'));
app.use('/api/locations', require('./routes/locations'));
app.use('/api/couple',    require('./routes/couple'));
app.use('/api/jar',       require('./routes/jar'));
app.use('/api/memories',  require('./routes/memories'));
app.use('/api/profile',   require('./routes/profile'));
app.get('/api/health', (req, res) => res.json({ ok: true, version: '3.0' }));

// Online users map
const onlineUsers = new Map();

// Socket auth
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Non autorisé'));
  try { socket.user = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { next(new Error('Token invalide')); }
});

io.on('connection', (socket) => {
  const { id: userId, name } = socket.user;
  console.log(`✅ ${name} connecté (${socket.id})`);
  onlineUsers.set(socket.id, { userId, name });
  io.emit('online_users', getOnlineList());

  // ── CHAT ──
  socket.on('send_message', async (data) => {
    try {
      const msg = await db.messages.insert({
        senderId: userId, senderName: name,
        text: data.text?.trim() || '',
        type: data.type || 'text',
        imageUrl: data.imageUrl || null,
        replyTo: data.replyTo || null,   // { id, senderName, text }
        reactions: {},                    // { emoji: [userId, ...] }
        readBy: [],
        createdAt: Date.now(),
      });
      io.emit('new_message', msg);
    } catch (err) { console.error('send_message:', err); }
  });

  socket.on('typing', (v) => socket.broadcast.emit('user_typing', { userId, name, isTyping: v }));

  // ── READ RECEIPT ──
  socket.on('mark_read', async (msgIds) => {
    try {
      if (!Array.isArray(msgIds)) return;
      // Update each message's readBy array
      for (const id of msgIds) {
        const msg = await db.messages.findOne({ _id: id });
        if (msg && !msg.readBy?.includes(userId)) {
          const readBy = [...(msg.readBy || []), userId];
          await db.messages.update({ _id: id }, { $set: { readBy } });
          io.emit('message_read', { msgId: id, userId, name });
        }
      }
    } catch (err) { console.error('mark_read:', err); }
  });

  // ── REACTION ──
  socket.on('react_message', async ({ msgId, emoji }) => {
    try {
      const msg = await db.messages.findOne({ _id: msgId });
      if (!msg) return;
      const reactions = { ...(msg.reactions || {}) };
      if (!reactions[emoji]) reactions[emoji] = [];
      const idx = reactions[emoji].indexOf(userId);
      if (idx === -1) reactions[emoji].push(userId);   // add
      else reactions[emoji].splice(idx, 1);             // toggle off
      if (reactions[emoji].length === 0) delete reactions[emoji];
      await db.messages.update({ _id: msgId }, { $set: { reactions } });
      io.emit('reaction_updated', { msgId, reactions });
    } catch (err) { console.error('react_message:', err); }
  });

  // ── LOCATION ──
  socket.on('update_location', async (data) => {
    try {
      await db.locations.upsert(userId, { lat: data.lat, lng: data.lng, accuracy: data.accuracy, userName: name });
      io.emit('location_update', { userId, name, lat: data.lat, lng: data.lng, accuracy: data.accuracy, updatedAt: Date.now() });
    } catch (err) { console.error('location:', err); }
  });

  // ── PHOTOS ──
  socket.on('photo_uploaded', (photo) => socket.broadcast.emit('new_photo', photo));
  socket.on('photo_deleted', (id) => io.emit('photo_removed', id));

  // ── MOOD ──
  socket.on('set_mood', async (data) => {
    try {
      await db.moods.upsert(userId, { emoji: data.emoji, label: data.label, note: data.note || '', userName: name });
      io.emit('mood_update', { userId, name, emoji: data.emoji, label: data.label, note: data.note || '', updatedAt: Date.now() });
    } catch (err) { console.error('set_mood:', err); }
  });

  // ── CALENDAR ──
  socket.on('calendar_add', (event) => socket.broadcast.emit('calendar_event_added', event));
  socket.on('calendar_delete', (id) => io.emit('calendar_event_deleted', id));

  // ── JAR OF LOVE ──
  socket.on('jar_add', (note) => socket.broadcast.emit('jar_new_note', note));
  socket.on('jar_opened', (noteId) => socket.broadcast.emit('jar_note_opened', noteId));
  socket.on('jar_deleted', (noteId) => io.emit('jar_note_deleted', noteId));

  // ── MEMORIES ──
  socket.on('memory_add', (memory) => socket.broadcast.emit('memory_added', memory));
  socket.on('memory_delete', (id) => io.emit('memory_deleted', id));

  // ── PROFILE ──
  socket.on('profile_updated', (data) => socket.broadcast.emit('partner_profile_updated', data));

  // ── NOTIFICATIONS ──
  socket.on('send_notification', (data) => socket.broadcast.emit('push_notification', { from: name, ...data }));

  socket.on('disconnect', () => {
    console.log(`❌ ${name} déconnecté`);
    onlineUsers.delete(socket.id);
    io.emit('online_users', getOnlineList());
    io.emit('user_typing', { userId, name, isTyping: false });
  });
});

function getOnlineList() {
  const seen = new Set(), list = [];
  for (const [, u] of onlineUsers) if (!seen.has(u.userId)) { seen.add(u.userId); list.push(u); }
  return list;
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`🚀 LoveApp v3 on http://localhost:${PORT}`));
