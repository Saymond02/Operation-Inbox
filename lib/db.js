const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(process.cwd(), 'data', 'reports.db');

let db;

function getDb() {
  if (!db) {
    const fs = require('fs');
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    // Create tables
    // NOTE: url is nullable — a submission is valid with a URL OR an attached image
    // (some marketplace apps, per the field report dump, don't expose a clean shareable link).
    db.exec(`
      CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        url TEXT,
        image_data TEXT,
        image_mime_type TEXT,
        description TEXT NOT NULL,
        severity TEXT NOT NULL CHECK(severity IN ('low', 'medium', 'high', 'critical')),
        platform TEXT DEFAULT '',
        country TEXT DEFAULT '',
        analyst_name TEXT DEFAULT 'Anonymous',
        status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'reviewed', 'escalated', 'resolved')),
        archived INTEGER NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT (datetime('now')),
        updated_at DATETIME DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_reports_severity ON reports(severity);
      CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
      CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports(created_at);
      CREATE INDEX IF NOT EXISTS idx_reports_url ON reports(url);
    `);

    // Migration for databases created before the archived column existed.
    const columns = db.prepare("PRAGMA table_info(reports)").all();
    if (!columns.some((c) => c.name === 'archived')) {
      db.exec("ALTER TABLE reports ADD COLUMN archived INTEGER NOT NULL DEFAULT 0");
    }
  }
  return db;
}

module.exports = { getDb };
