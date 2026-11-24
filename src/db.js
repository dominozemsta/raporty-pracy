const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../reports.sqlite');

const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const schemaPath = path.join(__dirname, '../db/schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schema);

const imageColumns = db.prepare('PRAGMA table_info(images)').all();
if (imageColumns.some((col) => col.name === 'data')) {
    db.exec('ALTER TABLE images DROP COLUMN data');
}

module.exports = db;