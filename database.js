/**
 * Database connection, login sessions and first-time setup for a live server.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const session = require('express-session');

const production = process.env.NODE_ENV === 'production';

/* ---------- Connection ---------- */

// Railway shares its MySQL settings as one address in MYSQL_URL. Elsewhere, use the DB_ settings.
function connectionSettings(env = process.env) {
  if (env.MYSQL_URL) {
    const url = new URL(env.MYSQL_URL);
    return { host: url.hostname, port: Number(url.port || 3306), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password), database: decodeURIComponent(url.pathname.slice(1)) };
  }
  return { host: env.DB_HOST || '127.0.0.1', port: Number(env.DB_PORT || 3306), user: env.DB_USER || 'root', password: env.DB_PASSWORD || '', database: env.DB_NAME || 'internship_portal' };
}

// On this computer or a host's private network, MySQL may send the key that encrypts the password.
// Over the internet that would not be safe, so those connections use TLS with a checked certificate.
function connectionSecurity(host, env = process.env) {
  const isPrivate = ['127.0.0.1', 'localhost', '::1'].includes(host) || host.endsWith('.railway.internal');
  if (isPrivate) return { allowPublicKeyRetrieval: true };
  if (env.DB_SSL === 'false') return {};
  return { ssl: env.DB_SSL_CA ? { ca: env.DB_SSL_CA.replace(/\\n/g, '\n') } : {} };
}

const settings = connectionSettings();
const pool = mysql.createPool({
  ...settings,
  ...connectionSecurity(settings.host),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 20000,
  // Close unused connections after a minute, so a free host can put the app and database to sleep.
  maxIdle: 0,
  idleTimeout: 60000
});

/* ---------- Login sessions ---------- */

// Keeps sessions in MySQL so people stay logged in when the server restarts.
class MySqlSessionStore extends session.Store {
  async table() {
    if (!this.created) {
      this.created = pool.query('CREATE TABLE IF NOT EXISTS sessions (id VARCHAR(128) PRIMARY KEY, data TEXT NOT NULL, expires_at BIGINT NOT NULL, INDEX (expires_at)) ENGINE=InnoDB');
      this.created.catch(() => { this.created = null; });
    }
    return this.created;
  }

  run(callback, work) {
    this.table().then(work).then(result => callback?.(null, result), error => callback?.(error));
  }

  get(id, callback) {
    this.run(callback, async () => {
      const [rows] = await pool.execute('SELECT data FROM sessions WHERE id = ? AND expires_at > ?', [id, Date.now()]);
      return rows[0] ? JSON.parse(rows[0].data) : null;
    });
  }

  set(id, data, callback) {
    this.run(callback, async () => {
      const expires = data.cookie.expires ? new Date(data.cookie.expires).getTime() : Date.now() + 1000 * 60 * 60 * 4;
      await pool.execute('REPLACE INTO sessions (id, data, expires_at) VALUES (?, ?, ?)', [id, JSON.stringify(data), expires]);
      await pool.execute('DELETE FROM sessions WHERE expires_at < ?', [Date.now()]);
    });
  }

  destroy(id, callback) {
    this.run(callback, async () => { await pool.execute('DELETE FROM sessions WHERE id = ?', [id]); });
  }
}

/* ---------- Setup on a live server ---------- */

function readSql(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

// database.sql deletes the old tables first, which must never happen to a live site.
// So this only takes its CREATE TABLE statements, and only creates tables that are missing.
async function createTables() {
  const statements = readSql('database.sql').match(/^CREATE TABLE [\s\S]*?;$/gm);
  for (const statement of statements) {
    await pool.query(statement.replace('CREATE TABLE', 'CREATE TABLE IF NOT EXISTS').replace(/;$/, ' DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'));
  }
}

async function addSampleData() {
  const [[{ count }]] = await pool.query('SELECT (SELECT COUNT(*) FROM companies) + (SELECT COUNT(*) FROM students) AS count');
  if (Number(count)) return;
  const inserts = readSql('database.sql').match(/^INSERT INTO [\s\S]*?;$/gm).filter(statement => !statement.startsWith('INSERT INTO admins'));
  const connection = await mysql.createConnection({ ...settings, ...connectionSecurity(settings.host), multipleStatements: true });
  try {
    await connection.beginTransaction();
    for (const statement of inserts) await connection.query(statement);
    await connection.query(readSql('sample-data.sql').replace('START TRANSACTION;', ''));
    await connection.commit();
  } finally { await connection.end(); }
  console.log('Sample listings added.');
}

// The demo passwords are printed in the README, so nobody may log in with them on a live site.
async function lockDemoAccounts() {
  const hashes = [...new Set(readSql('database.sql').match(/\$2b\$10\$[./A-Za-z0-9]{53}/g))];
  for (const table of ['admins', 'students', 'companies']) await pool.query(`UPDATE ${table} SET password = 'locked' WHERE password IN (?)`, [hashes]);
}

// ADMIN_EMAIL and ADMIN_PASSWORD decide the admin login. Change them on the host to change the password.
async function saveAdmin() {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase(); const password = process.env.ADMIN_PASSWORD || '';
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 12) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in the host\'s variables.');
  const [rows] = await pool.execute('SELECT password FROM admins WHERE email = ?', [email]);
  if (rows[0] && await bcrypt.compare(password, rows[0].password)) return;
  const hash = await bcrypt.hash(password, 12);
  await pool.execute('INSERT INTO admins (name, email, password) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE password = ?', ['Portal Administrator', email, hash, hash]);
  console.log('Admin login saved.');
}

async function waitForDatabase(tries = 10) {
  for (let attempt = 1; ; attempt += 1) {
    try { return await pool.query('SELECT 1'); } catch (error) {
      if (attempt === tries || ['ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(error.code)) throw error;
      console.log(`Waiting for the database (${error.code})...`);
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
}

async function prepareLiveDatabase() {
  await waitForDatabase();
  await createTables();
  if (process.env.SAMPLE_DATA === 'true') await addSampleData();
  await lockDemoAccounts();
  await saveAdmin();
}

module.exports = { pool, production, connectionSettings, connectionSecurity, MySqlSessionStore, prepareLiveDatabase };
