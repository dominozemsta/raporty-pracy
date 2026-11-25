const express = require('express');
const router = express.Router();
const db = require('../db');
const MESSAGES = require('../constants/messages');
const { objectsToCsv, csvToObjects } = require('../utils/csv');
const { generateCsvSnapshot, createInternalBackup } = require('../services/backupService');

const CSV_HEADERS = ['record_type','id','report_id','date','summary','title','description','start_time','end_time','url','label','filename','mime_type','size','created_at','updated_at',];

// exporting db to JSON file 
router.get('/export', (req, res) => {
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



    const csvContent = generateCsvSnapshot();

    const filename = `backup-raporty-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader(`Content-Disposition`, `attachment; filename="${filename}"`); // forcing browser to open file downloading window instead displaying raw JSON
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.send(csvContent);// formatting JSON so file is more readable
});

// backuping db from file 
// limit: - localy increase limit to 100MB for larger files 
router.post('/import', express.text({ type: () => true, limit: '20mb' }), (req, res) => {
    const csvText = typeof req.body === 'string' ? req.body : '';
    const { headers, records } = csvToObjects(csvText);
    
    if (headers.length === 0) {
        return res.status(400).json({ error: MESSAGES.BACKUP.EMPTY_FILE });
    }

    if (!headers.includes('record_type') || !headers.includes('id')) {
      return res.status(400).json({ error: MESSAGES.BACKUP.INVALID_HEADER });
    }

    const reports = records.filter((r) => r.record_type === 'report');
    const tasks = records.filter((r) => r.record_type === 'task');
    const links = records.filter((r) => r.record_type === 'link');
    const images = records.filter((r) => r.record_type === 'image');

    
    // deleting records from table reports will automaticly clear related tasks, links, images
    const importTransaction = db.transaction(() => {
        db.prepare('DELETE FROM images').run();
        db.prepare('DELETE FROM links').run();
        db.prepare('DELETE FROM tasks').run();
        db.prepare('DELETE FROM reports').run();

        const insertReport = db.prepare('INSERT INTO reports (id, date, summary, created_at, updated_at) VALUES (?, ?, ?, ?, ?)');
        for (const r of reports) {
            insertReport.run(Number(r.id), r.date, r.summary || '', r.created_at || new Date().toISOString(), r.updated_at || new Date().toISOString());
        }

        const insertTask = db.prepare('INSERT INTO tasks (id, report_id, title, description, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)');
        for (const t of tasks) {
            insertTask.run(Number(t.id), Number(t.report_id), t.title, t.description || '', t.start_time, t.end_time);
        }

        const insertLink = db.prepare('INSERT INTO links (id, report_id, url, label) VALUES (?, ?, ?, ?)');
        for(const l of links) {
            insertLink.run(Number(l.id), Number(l.report_id), l.url, l.label || l.url);
        }

        // converting back from Base64 to Buffer decoding from JSON to BLOB
        const insertImage = db.prepare('INSERT INTO images (id, report_id, filename, mime_type, size, created_at) VALUES (?, ?, ?, ?, ?, ?)');
        for (const img of images) {
            insertImage.run(Number(img.id), Number(img.report_id), img.filename, img.mime_type, Number(img.size) || 0, img.created_at || new Date().toISOString());
        }
    });


    //walidation 
    try {
        importTransaction();
        createInternalBackup('csv-import');
        res.json({ message: MESSAGES.BACKUP.RESTORED });
    } catch (err) {
        res.status(500).json({ error: MESSAGES.BACKUP.RESTORE_ERROR(err.message) });
    }
});

module.exports = router;