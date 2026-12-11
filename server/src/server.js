const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

if (!process.env.JWT_SECRET) {
    console.warn('JWT_SECRET not found in .env; using development fallback secret.');
    process.env.JWT_SECRET = 'Weather&BudgetSmartBangladeshTouristPlanner';
}

const app = require('./app');
const pool = require('./config/db');

async function ensureDatabaseReady() {
    const sqlPath = path.join(__dirname, '../sql/init_database.sql');
    if (!fs.existsSync(sqlPath)) return;
    const conn = await mysql.createConnection({
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true,
    });
    try {
        const sql = fs.readFileSync(sqlPath, 'utf8');
        await conn.query(sql);
    } finally {
        await conn.end();
    }
}

const PORT = process.env.PORT || 5000;
(async () => {
    try {
        await ensureDatabaseReady();
        await pool.query('SELECT 1');
        console.log('MySQL connected (database & tables verified)');
    } catch (err) {
        console.error('MySQL connection failed (is XAMPP MySQL running?):', err.message);
    }
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
})();
