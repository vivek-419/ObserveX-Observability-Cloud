const mysql = require('mysql2/promise');

// Reuse a small pool of MySQL connections instead of opening one per request.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'observex',
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

/**
 * Verifies that ObserveX can acquire a connection and query MySQL.
 * The connection is always released back to the pool.
 */
const testConnection = async () => {
  let connection;

  try {
    connection = await pool.getConnection();
    await connection.query('SELECT 1');
    console.log('MySQL connection established successfully.');
  } catch (error) {
    console.error('Unable to connect to MySQL:', error.message);
    throw error;
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Attaching the helper preserves pool.execute(...) usage in existing models.
pool.testConnection = testConnection;

module.exports = pool;
