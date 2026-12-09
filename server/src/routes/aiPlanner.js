// AI Trip Autopilot: the user gives members, budget and a date range; the app returns three complete
// trip plans WITHOUT saving anything. Only "finalize" creates a real trip (using the existing tables).
const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { DATE_RE, addDays, daysInclusive, todayStr } = require('../utils/dates');
const { normalizeTime } = require('../utils/itinerary');
const { findBestTrips, buildPlans, MAX_AI_DAYS } = require('../utils/tripPlanner');
const { isConfigured } = require('../utils/aiClient');
const { improvePlans } = require('../utils/aiWriter');

const router = express.Router();
const CATEGORIES = ['beach', 'hill', 'heritage', 'nature'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d(:00)?$/;

// Every AI request costs money, so each user may generate 10 times per hour.
const generateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  keyGenerator: (req) => `user-${req.user.id}`,
  message: { message: 'You reached the AI planner limit (10 plans per hour). Please try again later.' },
});

const generateRules = [
  body('travelers').isInt({ min: 1, max: 50 }).withMessage('Members must be between 1 and 50'),
  body('budget').isInt({ min: 1000, max: 100000000 }).withMessage('Budget must be at least 1000'),
  body('window_start').matches(DATE_RE).withMessage('Start of date range must be YYYY-MM-DD').bail()
    .custom((start) => {
      if (start < todayStr()) throw new Error('The date range cannot start in the past');
      if (start > addDays(todayStr(), 365)) throw new Error('Choose dates within the next 12 months');
      return true;
    }),
  body('window_end').matches(DATE_RE).withMessage('End of date range must be YYYY-MM-DD').bail()
    .custom((end, { req }) => {
      const len = daysInclusive(req.body.window_start, end);
      if (!(len >= 1)) throw new Error('The date range must end on or after its start');
      if (len > 60) throw new Error('The date range can be at most 60 days');
      if (req.body.days && Number(req.body.days) > len) {
        throw new Error('Trip length is longer than your date range');
      }
      return true;
    }),
  body('days').optional({ values: 'falsy' }).isInt({ min: 1, max: MAX_AI_DAYS })
    .withMessage(`Trip length must be 1-${MAX_AI_DAYS} days`),
  body('interests').optional().isArray({ max: 4 }).withMessage('Invalid interests'),
  body('interests.*').isIn(CATEGORIES).withMessage('Invalid interest'),
];

// POST /api/ai-planner/generate - nothing is written to the database here.
router.post('/ai-planner/generate', authenticate, generateRules, validate, generateLimit,
  asyncHandler(async (req, res) => {
    const b = req.body;
    const request = {
      travelers: Number(b.travelers), budget: Number(b.budget),
      windowStart: b.window_start, windowEnd: b.window_end,
      days: b.days ? Number(b.days) : null, interests: b.interests || [],
    };
    // No interests given? Use the travel style saved in the user's profile.
    const [[user]] = await pool.query('SELECT travel_style FROM users WHERE id = ?', [req.user.id]);
    const style = user && user.travel_style ? [user.travel_style] : [];
    request.preferred = request.interests.length ? request.interests : style;
    const { candidates, excluded } = await findBestTrips(request);
    if (!candidates.length) return res.json({ engine: 'none', plans: [], excluded });

    const built = buildPlans(candidates);
    let plans = built.plans;
    let engine = 'rules';
    if (isConfigured()) {
      try {
        const improved = await improvePlans(request, plans, built.entries);
        plans = improved.plans;
        if (improved.usedAi) engine = 'ai';
      } catch (err) {
        console.warn('AI planner fell back to rules:', err.message); // details are never sent to the client
      }
    }
    res.json({ engine, plans, excluded });
  })
);

const finalizeRules = [
  body('destination_id').isInt({ min: 1 }).withMessage('Choose a plan'),
  body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'),
  body('start_date').matches(DATE_RE).withMessage('Start date must be YYYY-MM-DD'),
  body('end_date').matches(DATE_RE).withMessage('End date must be YYYY-MM-DD').bail()
    .custom((end, { req }) => {
      const days = daysInclusive(req.body.start_date, end);
      if (!(days >= 1) || days > MAX_AI_DAYS) throw new Error(`The plan must be 1-${MAX_AI_DAYS} days long`);
      return true;
    }),
  body('travelers').isInt({ min: 1, max: 50 }).withMessage('Members must be between 1 and 50'),
  body('total_budget').isInt({ min: 0, max: 100000000 }).withMessage('Budget must be a positive whole number'),
  body('items').isArray({ max: 40 }).withMessage('Invalid activity list'),
  body('items.*.attraction_id').isInt({ min: 1 }).withMessage('Invalid activity'),
  body('items.*.day_number').isInt({ min: 1, max: MAX_AI_DAYS }).withMessage('Invalid day'),
  body('items.*.start_time').optional({ values: 'falsy' }).matches(TIME_RE).withMessage('Time must be HH:MM'),
  body('items.*.notes').optional({ values: 'falsy' }).isLength({ max: 300 }).withMessage('Notes are too long'),
];

// POST /api/ai-planner/finalize - the user chose a plan: create the trip and its itinerary in one transaction.
router.post('/ai-planner/finalize', authenticate, finalizeRules, validate, asyncHandler(async (req, res) => {
  const b = req.body;
  const days = daysInclusive(b.start_date, b.end_date);
  if (b.start_date < todayStr()) throw httpError(400, 'This plan starts in the past - generate a new one');
  const [dest] = await pool.query('SELECT id FROM destinations WHERE id = ?', [b.destination_id]);
  if (!dest.length) throw httpError(404, 'Destination not found');

  const items = b.items.map((i) => ({
    id: Number(i.attraction_id), day: Number(i.day_number),
    time: i.start_time ? normalizeTime(i.start_time) : null, notes: i.notes || null,
  }));

  // The browser is never trusted: every activity is checked against the database and its price is read from there.
  const ids = [...new Set(items.map((i) => i.id))];
  let known = [];
  if (ids.length) {
    [known] = await pool.query(
      'SELECT id, name, is_outdoor, est_cost FROM attractions WHERE destination_id = ? AND id IN (?)',
      [b.destination_id, ids]
    );
    if (known.length !== ids.length) throw httpError(400, 'Some activities do not belong to this destination');
  }
  const byId = new Map(known.map((a) => [a.id, a]));
  const seen = new Set();
  for (const it of items) {
    if (it.day > days) throw httpError(400, `Day must be between 1 and ${days}`);
    const keys = [`a|${it.day}|${it.id}`];
    if (it.time) keys.push(`t|${it.day}|${it.time}`);
    if (keys.some((k) => seen.has(k))) throw httpError(409, 'The plan contains clashing activities');
    keys.forEach((k) => seen.add(k));
  }

  const timeKey = (i) => String(i.time || '99');
  const sorted = [...items].sort((x, y) => x.day - y.day || timeKey(x).localeCompare(timeKey(y)));
  const conn = await pool.getConnection();
  let tripId;
  try {
    await conn.beginTransaction();
    const [r] = await conn.query(
      'INSERT INTO trips (user_id, title, start_date, end_date, travelers, total_budget) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, b.title, b.start_date, b.end_date, b.travelers, b.total_budget]
    );
    tripId = r.insertId;
    const position = {};
    for (const it of sorted) {
      const a = byId.get(it.id);
      position[it.day] = (position[it.day] || 0) + 1;
      await conn.query(
        `INSERT INTO itinerary_items (trip_id, destination_id, attraction_id, day_number, position, title,
                                      activity_type, start_time, est_cost, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [tripId, b.destination_id, a.id, it.day, position[it.day], a.name,
          a.is_outdoor ? 'outdoor' : 'indoor', it.time, a.est_cost, it.notes]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  res.status(201).json({ trip: { id: tripId } });
}));

module.exports = router;
