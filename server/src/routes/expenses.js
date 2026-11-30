const express = require('express');
const { body, param } = require('express-validator');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { DATE_RE } = require('../utils/dates');
const { getOwnedTrip } = require('../utils/itinerary');

const router = express.Router();
const CATEGORIES = ['transport', 'accommodation', 'food', 'activities', 'other'];
const idParam = param('id').isInt({ min: 1 });

const expenseRules = [
    body('category').isIn(CATEGORIES).withMessage('Choose a valid category'),
    body('amount').isInt({ min: 1, max: 100000000 }).withMessage('Amount must be a positive whole number'),
    body('description').optional({ values: 'null' }).isLength({ max: 200 }).withMessage('Description is too long'),
    body('spent_on').matches(DATE_RE).withMessage('Date must be YYYY-MM-DD'),
];

async function buildResponse(trip) {
    const [expenses] = await pool.query('SELECT * FROM expenses WHERE trip_id = ? ORDER BY spent_on DESC, id DESC', [trip.id]);
    const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c, 0])); expenses.forEach((e) => { byCategory[e.category] += e.amount; });
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const planned = trip.total_budget;
    const percentUsed = planned > 0 ? Math.round((total / planned) * 100) : 0;
    let status = 'ok';
    if (planned === 0) status = 'no_budget';
    else if (total > planned) status = 'exceeded';
    else if (percentUsed >= 80) status = 'warning';
    return {
        expenses, summary: {
            planned, total, remaining: planned - total, percentUsed, status, byCategory
        }
    };
}

router.get('/trips/:id/expenses', authenticate, idParam, validate, asyncHandler(async (req, res) => {
    const trip = await getOwnedTrip(req.user.id, req.params.id);
    res.json(await buildResponse(trip));
}));

router.post('/trips/:id/expenses', authenticate, idParam, expenseRules, validate, asyncHandler(async (req,
    res) => {
    const trip = await getOwnedTrip(req.user.id, req.params.id);
    const b = req.body;
    await pool.query('INSERT INTO expenses (trip_id, category, amount, description, spent_on) VALUES (?, ?, ?, ?, ?)',
        [trip.id, b.category, b.amount, b.description || null, b.spent_on]);
    res.status(201).json(await buildResponse(trip));
}));

router.put('/trips/:id/expenses/:expenseId', authenticate, idParam, param('expenseId').isInt({ min: 1 }),
    expenseRules, validate, asyncHandler(async (req, res) => {
        const trip = await getOwnedTrip(req.user.id, req.params.id);
        const b = req.body;
        const [r] = await pool.query(
            'UPDATE expenses SET category = ?, amount = ?, description = ?, spent_on = ? WHERE id = ? AND trip_id = ? ',
            [b.category, b.amount, b.description || null, b.spent_on, req.params.expenseId, trip.id]);
        if (!r.affectedRows) throw httpError(404, 'Expense not found');
        res.json(await buildResponse(trip));
}));

router.delete('/trips/:id/expenses/:expenseId', authenticate, idParam, param('expenseId').isInt({ min: 1 }),
    validate, asyncHandler(async (req, res) => {
        const trip = await getOwnedTrip(req.user.id, req.params.id);
        await pool.query('DELETE FROM expenses WHERE id = ? AND trip_id = ?', [req.params.expenseId, trip.id]);
        res.json(await buildResponse(trip));
}));

module.exports = router;