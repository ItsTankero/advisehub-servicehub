const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const DEFAULT_DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'advisehub.db');
const SCHEMA_PATH = path.join(__dirname, '..', 'data', 'schema.sql');
const SEED_PATH = path.join(__dirname, '..', 'data', 'seed.sql');

let dbInstance = null;

function getDb() {
  if (!dbInstance) {
    throw new Error('Database has not been initialized. Call initDb() first.');
  }
  return dbInstance;
}

function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDb().run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDb().get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDb().all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

function dbExec(sql) {
  return new Promise((resolve, reject) => {
    getDb().exec(sql, (err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

async function initDb(customPath = DEFAULT_DB_PATH) {
  if (dbInstance) {
    await closeDb();
  }

  fs.mkdirSync(path.dirname(customPath), { recursive: true });

  dbInstance = await new Promise((resolve, reject) => {
    const conn = new sqlite3.Database(customPath, (err) => {
      if (err) return reject(err);
      resolve(conn);
    });
  });

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  await dbExec(schemaSql);

  const countRow = await dbGet('SELECT COUNT(*) AS count FROM advising_requests');
  if (countRow && countRow.count === 0) {
    const seedSql = fs.readFileSync(SEED_PATH, 'utf-8');
    await dbExec(seedSql);
  }

  return dbInstance;
}

function closeDb() {
  return new Promise((resolve, reject) => {
    if (!dbInstance) return resolve();
    dbInstance.close((err) => {
      if (err) return reject(err);
      dbInstance = null;
      resolve();
    });
  });
}

module.exports = {
  initDb,
  closeDb,
  dbRun,
  dbGet,
  dbAll
};
