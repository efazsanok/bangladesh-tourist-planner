const express = require('express');
const { body, param } = require('express-validator');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { DATE_RE, todayStr } = require('../utils/dates');
const { getOwnedTrip } = require('../utils/itinerary');
const { receivePhotos, cleanupOnError, looksLikeImage, removeFiles, filePath } = require('../utils/memoryFiles');

const router = express.Router();
const MAX_PHOTOS_PER_MEMORY = 12;
const idParam = param('id').isInt({ min: 1 });
const photoParam = param('photoId').isInt({ min: 1 });

// Multipart fields skip the global sanitizer (it runs before multer), so strip HTML tags here.
const stripTags = (s) => String(s ?? '').replace(/<[^>]*>/g, '').trim();

const memoryRules = [
  body('title').customSanitizer(stripTags).isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'),
  body('note').optional({ values: 'falsy' }).customSanitizer(stripTags)
    .isLength({ max: 2000 }).withMessage('Note must be at most 2000 characters'),
  body('memory_date').optional({ values: 'falsy' }).matches(DATE_RE).withMessage('Date must be YYYY-MM-DD'),
];

const SELECT_MEMORY = `SELECT m.*, t.title AS trip_title, t.start_date AS trip_start, t.end_date AS trip_end
                   FROM trip_memories m JOIN trips t ON t.id = m.trip_id`;

// Adds photos: [photoId, ...] to each memory.
async function attachPhotos(memories) {
  if (!memories.length) return memories;
  const [photos] = await pool.query(
    'SELECT id, memory_id FROM memory_photos WHERE memory_id IN (?) ORDER BY id',
    [memories.map((m) => m.id)]
  );
  for (const m of memories) m.photos = photos.filter((p) => p.memory_id === m.id).map((p) => p.id);
  return memories;
}

async function getOwnedMemory(userId, id) {
  const [rows] = await pool.query(`${SELECT_MEMORY} WHERE m.id = ? AND m.user_id = ?`, [id, userId]);
  if (!rows.length) throw httpError(404, 'Memory not found');
  return rows[0];
}

function checkDate(date, start, end) {
  if (date < start || date > end) throw httpError(400, 'Memory date must be within the trip dates');
  if (date > todayStr()) throw httpError(400, 'Memory date cannot be in the future');
}

// All memories of the logged-in user, newest first (used by the Memories page and dashboard).
router.get('/memories', authenticate, asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`${SELECT_MEMORY} WHERE m.user_id = ? ORDER BY m.memory_date DESC, m.id DESC`, [req.user.id]);
  res.json({ memories: await attachPhotos(rows) });
}));

router.get('/trips/:id/memories', authenticate, idParam, validate, asyncHandler(async (req, res) => {
  const trip = await getOwnedTrip(req.user.id, req.params.id);
  const [rows] = await pool.query(
    `${SELECT_MEMORY} WHERE m.trip_id = ? AND m.user_id = ? ORDER BY m.memory_date DESC, m.id DESC`,
    [trip.id, req.user.id]
  );
  res.json({
    trip: { id: trip.id, title: trip.title, start_date: trip.start_date, end_date: trip.end_date },
    can_add: trip.start_date <= todayStr(),
    memories: await attachPhotos(rows),
  });
}));

router.post('/trips/:id/memories', authenticate, receivePhotos, cleanupOnError, idParam, memoryRules, validate,
  asyncHandler(async (req, res) => {
    const trip = await getOwnedTrip(req.user.id, req.params.id);
    if (trip.start_date > todayStr()) throw httpError(400, 'You can add memories once your trip has started');
    const files = req.files || [];
    const note = req.body.note || null;
    if (!files.length && !note) throw httpError(400, 'Add a note or at least one photo');
    if (!files.every((f) => looksLikeImage(f.path))) throw httpError(400, 'One of the files is not a valid image');
    const date = req.body.memory_date || (trip.end_date < todayStr() ? trip.end_date : todayStr());
    checkDate(date, trip.start_date, trip.end_date);

    const conn = await pool.getConnection();
    let memoryId;
    try {
      await conn.beginTransaction();
      const [r] = await conn.query(
        'INSERT INTO trip_memories (trip_id, user_id, title, note, memory_date) VALUES (?, ?, ?, ?, ?)',
        [trip.id, req.user.id, req.body.title, note, date]
      );
      memoryId = r.insertId;
      if (files.length) {
        await conn.query('INSERT INTO memory_photos (memory_id, file_name) VALUES ?', [files.map((f) => [memoryId, f.filename])]);
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    const [memory] = await attachPhotos([await getOwnedMemory(req.user.id, memoryId)]);
    res.status(201).json({ memory });
  }));

router.put('/memories/:id', authenticate, idParam, memoryRules, validate, asyncHandler(async (req, res) => {
  const memory = await getOwnedMemory(req.user.id, req.params.id);
  const date = req.body.memory_date || memory.memory_date;
  checkDate(date, memory.trip_start, memory.trip_end);
  await pool.query('UPDATE trip_memories SET title = ?, note = ?, memory_date = ? WHERE id = ?',
    [req.body.title, req.body.note || null, date, memory.id]);
  const [updated] = await attachPhotos([await getOwnedMemory(req.user.id, memory.id)]);
  res.json({ memory: updated });
}));

router.post('/memories/:id/photos', authenticate, receivePhotos, cleanupOnError, idParam, validate,
  asyncHandler(async (req, res) => {
    const memory = await getOwnedMemory(req.user.id, req.params.id);
    const files = req.files || [];
    if (!files.length) throw httpError(400, 'Choose at least one photo');
    if (!files.every((f) => looksLikeImage(f.path))) throw httpError(400, 'One of the files is not a valid image');
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM memory_photos WHERE memory_id = ?', [memory.id]);
    if (total + files.length > MAX_PHOTOS_PER_MEMORY) {
      throw httpError(400, `A memory can have at most ${MAX_PHOTOS_PER_MEMORY} photos`);
    }
    await pool.query('INSERT INTO memory_photos (memory_id, file_name) VALUES ?', [files.map((f) => [memory.id, f.filename])]);
    const [updated] = await attachPhotos([memory]);
    res.status(201).json({ memory: updated });
  }));

router.delete('/memories/:id', authenticate, idParam, validate, asyncHandler(async (req, res) => {
  const memory = await getOwnedMemory(req.user.id, req.params.id);
  const [photos] = await pool.query('SELECT file_name FROM memory_photos WHERE memory_id = ?', [memory.id]);
  await pool.query('DELETE FROM trip_memories WHERE id = ?', [memory.id]); // photo rows cascade
  removeFiles(photos.map((p) => p.file_name));
  res.json({ message: 'Memory deleted' });
}));

// Photos are private: the file is only sent to its owner (an <img> tag cannot send the token, so the
// client downloads it with axios and shows it from a blob URL).
async function getOwnedPhoto(userId, photoId) {
  const [rows] = await pool.query(
    `SELECT p.id, p.file_name FROM memory_photos p JOIN trip_memories m ON m.id = p.memory_id
      WHERE p.id = ? AND m.user_id = ?`,
    [photoId, userId]
  );
  if (!rows.length) throw httpError(404, 'Photo not found');
  return rows[0];
}

router.get('/memories/photos/:photoId', authenticate, photoParam, validate, asyncHandler(async (req, res) => {
  const photo = await getOwnedPhoto(req.user.id, req.params.photoId);
  res.set('Cache-Control', 'private, max-age=86400');
  res.sendFile(filePath(photo.file_name));
}));

router.delete('/memories/photos/:photoId', authenticate, photoParam, validate, asyncHandler(async (req, res) => {
  const photo = await getOwnedPhoto(req.user.id, req.params.photoId);
  await pool.query('DELETE FROM memory_photos WHERE id = ?', [photo.id]);
  removeFiles([photo.file_name]);
  res.json({ message: 'Photo removed' });
}));

module.exports = router;