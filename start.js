/**
 * Starts InternHub and sorts out the database on the way:
 *   1. asks for the MySQL password if the saved one doesn't work, and keeps it in .env (which git ignores)
 *   2. imports database.sql and sample-data.sql, but only when the database is empty or missing
 *   3. starts server.js and opens the site
 * Run it with: node start.js   (or double-click start.command on a Mac)
 */
const fs = require('fs');
const net = require('net');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');
const { execFile } = require('child_process');
const mysql = require('mysql2/promise');

const envFile = path.join(__dirname, '.env');

function readSettings() {
  const settings = { PORT: '3000', DB_HOST: '127.0.0.1', DB_PORT: '3306', DB_USER: 'root', DB_PASSWORD: '', DB_NAME: 'internship_portal' };
  const saved = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '';
  for (const line of saved.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (match) settings[match[1]] = match[2].replace(/^(['"`])(.*)\1$/, '$2');
  }
  if (!settings.SESSION_SECRET) settings.SESSION_SECRET = crypto.randomBytes(32).toString('hex');
  return settings;
}

function saveSettings(settings) {
  const lines = Object.entries(settings).map(([key, value]) => {
    const quote = ["'", '"', '`'].find(mark => !value.includes(mark));
    return `${key}=${quote}${value}${quote}`;
  });
  fs.writeFileSync(envFile, `${lines.join('\n')}\n`, { mode: 0o600 });
}

function askPassword(user) {
  return new Promise(resolve => {
    const prompt = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    prompt.question(`MySQL password for "${user}" (nothing shows while you type), then Enter: `, answer => { prompt.close(); console.log(); resolve(answer); });
    prompt._writeToOutput = () => {}; // keep the password off the screen
    prompt.on('SIGINT', () => { console.log(); process.exit(0); });
  });
}

// MySQL 8+ sends a key to encrypt the password with. Accepting it is only safe when MySQL runs on this computer.
function isLocal(host) {
  return ['127.0.0.1', 'localhost', '::1'].includes(host);
}

async function connect(settings) {
  for (;;) {
    try {
      return await mysql.createConnection({ host: settings.DB_HOST, port: Number(settings.DB_PORT), user: settings.DB_USER, password: settings.DB_PASSWORD, allowPublicKeyRetrieval: isLocal(settings.DB_HOST), multipleStatements: true });
    } catch (error) {
      if (error.code === 'ECONNREFUSED') throw new Error('MySQL is not running. Start it (System Settings > MySQL, or: brew services start mysql) and try again.');
      if (error.code !== 'ER_ACCESS_DENIED_ERROR') throw error;
      if (settings.DB_PASSWORD) console.log('MySQL did not accept that password.');
      settings.DB_PASSWORD = await askPassword(settings.DB_USER);
    }
  }
}

async function prepareDatabase(connection, settings) {
  const [tables] = await connection.query('SELECT table_name FROM information_schema.tables WHERE table_schema = ? AND table_name = ?', [settings.DB_NAME, 'internships']);
  if (tables.length) return console.log(`Database "${settings.DB_NAME}" found. Your data is unchanged.`);
  if (settings.DB_NAME !== 'internship_portal') throw new Error(`The database "${settings.DB_NAME}" is empty. Import database.sql into it first.`);
  console.log('Setting up the database with sample data...');
  for (const file of ['database.sql', 'sample-data.sql']) await connection.query(fs.readFileSync(path.join(__dirname, file), 'utf8'));
}

function portIsFree(port) {
  return new Promise(resolve => {
    const probe = net.createServer().once('error', () => resolve(false)).once('listening', () => probe.close(() => resolve(true)));
    probe.listen(port);
  });
}

async function main() {
  const settings = readSettings();
  const connection = await connect(settings);
  console.log('Connected to MySQL.');
  await prepareDatabase(connection, settings);
  await connection.end();
  saveSettings(settings);

  if (!(await portIsFree(Number(settings.PORT)))) {
    console.log(`An older copy is still running on port ${settings.PORT}. Press Ctrl+C in its Terminal window. Waiting...`);
    while (!(await portIsFree(Number(settings.PORT)))) await new Promise(resolve => setTimeout(resolve, 1000));
  }
  Object.assign(process.env, settings);
  require('./server.js');
  if (process.platform === 'darwin') setTimeout(() => execFile('open', [`http://localhost:${settings.PORT}`]), 800);
}

main().catch(error => { console.error(`\nCould not start: ${error.message}`); process.exit(1); });
