require('dotenv').config();
const mysql = require('mysql2/promise');

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'tourist_planner',
    multipleStatements: true,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });
  if (process.argv.includes('--reset')) await conn.query('DROP TABLE IF EXISTS memory_photos, trip_memories');
  await conn.query(`
    CREATE TABLE IF NOT EXISTS trip_memories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      trip_id INT NOT NULL,
      user_id INT NOT NULL,
      title VARCHAR(120) NOT NULL,
      note TEXT NULL,
      memory_date DATE NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_memory_user (user_id, memory_date),
      INDEX idx_memory_trip (trip_id)
    );
    CREATE TABLE IF NOT EXISTS memory_photos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      memory_id INT NOT NULL,
      file_name VARCHAR(100) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (memory_id) REFERENCES trip_memories(id) ON DELETE CASCADE,
      INDEX idx_photo_memory (memory_id)
    );`);
  await conn.end();
  console.log('Trip memories tables are ready.');
}

main().catch((err) => {
  console.error('Memories setup failed:', err.message);
  process.exit(1);
});