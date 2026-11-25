const fs = require('fs');
const path = require('path');
const db = require('../db');
const { BACKUP_DIR } = require('../config/paths');
const { objectsToCsv } = require('../utils/csv');
const { BACKUP } = require('../constants/messages');
const { uploadBackupToS3 } = require('./s3Service');

const MAX_BACKUPS = 15;

const CSV_HEADERS = [
  'record_type',
  'id',
  'report_id',
  'date',
  'summary',
  'title',
  'description',
  'start_time',
  'end_time',
  'url',
  'label',
  'filename',
  'mime_type',
  'size',
  'created_at',
  'updated_at',
];

function generateCsvSnapshot() {
    const reports = db.prepare('SELECT * FROM reports').all();
    const tasks = db.prepare('SELECT * FROM tasks').all();
    const links = db.prepare('SELECT * FROM links').all();
    const images = db.prepare('SELECT id, report_id, filename, mime_type, size, created_at FROM images').all();

const unifiedRows = [
    ...reports.map((r) => ({
      record_type: 'report',
      id: r.id,
      date: r.date,
      summary: r.summary,
      created_at: r.created_at,
      updated_at: r.updated_at,
    })),
    ...tasks.map((t) => ({
      record_type: 'task',
      id: t.id,
      report_id: t.report_id,
      title: t.title,
      description: t.description,
      start_time: t.start_time,
      end_time: t.end_time,
    })),
    ...links.map((l) => ({
      record_type: 'link',
      id: l.id,
      report_id: l.report_id,
      url: l.url,
      label: l.label,
    })),
    ...images.map((img) => ({
      record_type: 'image',
      id: img.id,
      report_id: img.report_id,
      filename: img.filename,
      mime_type: img.mime_type,
      size: img.size,
      created_at: img.created_at,
    })),
  ];

  return '\uFEFF' + objectsToCsv(CSV_HEADERS, unifiedRows);
}

function rotateOldBackups() {
    const files = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith('auto-backup-') && f.endsWith('.csv')).sort();

    while (files.length > MAX_BACKUPS) {
        const oldest = files.shift();
        fs.unlinkSync(path.join(BACKUP_DIR, oldest));
    }
}

async function createInternalBackup(reason = 'manual') {
    try {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
        const csvContent = generateCsvSnapshot();
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `auto-backup-${stamp}-${reason}.csv`;
        const fullPath = path.join(BACKUP_DIR, filename);

        fs.writeFileSync(fullPath, csvContent, 'utf-8');
        rotateOldBackups();
        await uploadBackupToS3(filename, csvContent);

        return { filename, fullPath, csvContent };
    } catch (err) {
        console.error('[backupService] Internal backup failed:', err.message);
        return null;
    }
}

module.exports = {
    generateCsvSnapshot,
    createInternalBackup,
};