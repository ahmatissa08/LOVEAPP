const Datastore = require('@seald-io/nedb');
const path = require('path');

const dbPath = path.join(__dirname, 'data');
require('fs').mkdirSync(dbPath, { recursive: true });

const db = {
  users: new Datastore({ filename: path.join(dbPath, 'users.db'), autoload: true }),
  messages: new Datastore({ filename: path.join(dbPath, 'messages.db'), autoload: true }),
  photos: new Datastore({ filename: path.join(dbPath, 'photos.db'), autoload: true }),
  locations: new Datastore({ filename: path.join(dbPath, 'locations.db'), autoload: true }),
};

// Indexes
db.users.ensureIndex({ fieldName: 'email', unique: true });
db.messages.ensureIndex({ fieldName: 'createdAt' });
db.photos.ensureIndex({ fieldName: 'createdAt' });
db.locations.ensureIndex({ fieldName: 'userId', unique: true });

// Promisify helpers
const p = (fn) => (...args) => new Promise((res, rej) =>
  fn(...args, (err, result) => err ? rej(err) : res(result))
);

module.exports = {
  users: {
    insert: p(db.users.insert.bind(db.users)),
    findOne: p(db.users.findOne.bind(db.users)),
    find: p(db.users.find.bind(db.users)),
    update: (query, update, opts = {}) => new Promise((res, rej) =>
      db.users.update(query, update, opts, (err, n) => err ? rej(err) : res(n))
    ),
  },
  messages: {
    insert: p(db.messages.insert.bind(db.messages)),
    findOne: p(db.messages.findOne.bind(db.messages)),
    find: (query) => new Promise((res, rej) =>
      db.messages.find(query).sort({ createdAt: 1 }).exec((err, docs) => err ? rej(err) : res(docs))
    ),
    findRecent: (limit = 50) => new Promise((res, rej) =>
      db.messages.find({}).sort({ createdAt: -1 }).limit(limit).exec((err, docs) => err ? rej(err) : res(docs ? docs.reverse() : []))
    ),
    update: (query, update) => new Promise((res, rej) =>
      db.messages.update(query, update, {}, (err, n) => err ? rej(err) : res(n))
    ),
  },
  photos: {
    insert: p(db.photos.insert.bind(db.photos)),
    find: () => new Promise((res, rej) =>
      db.photos.find({}).sort({ createdAt: -1 }).exec((err, docs) => err ? rej(err) : res(docs))
    ),
    findOne: p(db.photos.findOne.bind(db.photos)),
    remove: (query, opts = {}) => new Promise((res, rej) =>
      db.photos.remove(query, opts, (err, n) => err ? rej(err) : res(n))
    ),
  },
  locations: {
    upsert: (userId, data) => new Promise((res, rej) =>
      db.locations.update({ userId }, { userId, ...data, updatedAt: Date.now() }, { upsert: true }, (err, n) => err ? rej(err) : res(n))
    ),
    findOne: p(db.locations.findOne.bind(db.locations)),
    find: p(db.locations.find.bind(db.locations)),
  },
};

// Couple data
const coupleDb = new Datastore({ filename: path.join(dbPath, 'couple.db'), autoload: true });
const moodDb = new Datastore({ filename: path.join(dbPath, 'moods.db'), autoload: true });
const calendarDb = new Datastore({ filename: path.join(dbPath, 'calendar.db'), autoload: true });

moodDb.ensureIndex({ fieldName: 'userId' });
calendarDb.ensureIndex({ fieldName: 'date' });

module.exports.couple = {
  get: () => new Promise((res, rej) => coupleDb.findOne({}, (err, doc) => err ? rej(err) : res(doc))),
  set: (data) => new Promise((res, rej) => coupleDb.update({}, { $set: data }, { upsert: true }, (err, n) => err ? rej(err) : res(n))),
};
module.exports.moods = {
  upsert: (userId, data) => new Promise((res, rej) =>
    moodDb.update({ userId }, { userId, ...data, updatedAt: Date.now() }, { upsert: true }, (err) => err ? rej(err) : res())
  ),
  find: () => new Promise((res, rej) => moodDb.find({}, (err, docs) => err ? rej(err) : res(docs))),
};
module.exports.calendar = {
  insert: p(calendarDb.insert.bind(calendarDb)),
  find: () => new Promise((res, rej) => calendarDb.find({}).sort({ date: 1 }).exec((err, docs) => err ? rej(err) : res(docs))),
  findOne: p(calendarDb.findOne.bind(calendarDb)),
  remove: (query) => new Promise((res, rej) => calendarDb.remove(query, {}, (err) => err ? rej(err) : res())),
  update: (query, update) => new Promise((res, rej) => calendarDb.update(query, { $set: update }, {}, (err) => err ? rej(err) : res())),
};

// Jar of Love
const jarDb = new Datastore({ filename: path.join(dbPath, 'jar.db'), autoload: true });
jarDb.ensureIndex({ fieldName: 'createdAt' });

// Memory pins (map)
const memoriesDb = new Datastore({ filename: path.join(dbPath, 'memories.db'), autoload: true });

module.exports.jar = {
  insert: p(jarDb.insert.bind(jarDb)),
  find: () => new Promise((res, rej) => jarDb.find({}).sort({ createdAt: -1 }).exec((err, docs) => err ? rej(err) : res(docs))),
  findOne: p(jarDb.findOne.bind(jarDb)),
  update: (query, update) => new Promise((res, rej) => jarDb.update(query, { $set: update }, {}, (err) => err ? rej(err) : res())),
  remove: (query) => new Promise((res, rej) => jarDb.remove(query, {}, (err) => err ? rej(err) : res())),
};

module.exports.memories = {
  insert: p(memoriesDb.insert.bind(memoriesDb)),
  find: () => new Promise((res, rej) => memoriesDb.find({}).sort({ createdAt: -1 }).exec((err, docs) => err ? rej(err) : res(docs))),
  findOne: p(memoriesDb.findOne.bind(memoriesDb)),
  remove: (query) => new Promise((res, rej) => memoriesDb.remove(query, {}, (err) => err ? rej(err) : res())),
};
