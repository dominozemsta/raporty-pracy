const express = require('express');
const router = express.Router();
const db = require('../db');
const MESSAGES = require('../constants/messages');

// exporting db to JSON file 
router.get('/export', (req, res) => {
    const reports = db.prepare('SELECT * FROM reports').all();
    const tasks = db.prepare('SELECT * FROM tasks').all();
    const links = db.prepare('SELECT * FROM links').all();
    const rawImages = db.prepare('SELECt * FROM images').all();

    //converting BLOB file to Base64 for it to save photos as text in JSON file 
    const images = rawImages.map(img => ({
        ...img,
        data: img.data ? img.data.toString('base64') : null
    }));


    //gathering all 4 tables in 1 object 
    const backupData = {
        version: 1,
        exported_at: new Date().toISOString(),
        reports,
        tasks,
        links,
        images,
    };

    const filename = `backup-raporty-${new Date().toISOString().slice(0, 10)}.json`;
    res.setHeader(`Content-Disposition`, `attachment; filename="${filename}"`); // forcing browser to open file downloading window instead displaying raw JSON
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify(backupData, null, 2));// formatting JSON so file is more readable
});

// backuping db from file 
// limit: - localy increase limit to 100MB for larger files 
router.post('/import', express.json({ limit: '100mb' }), (req, res) => { 
    const { reports, tasks, links, images } = req.body;


    // finding out if in backup file there is 4 tables 
    if (!Array.isArray(reports) || !Array.isArray(tasks) || !Array.isArray(links) || !Array.isArray(images)) {
        return res.status(400).json({ error: MESSAGES.BACKUP.INVALID_STRUCTURE });
    }

    // if file is corupted or something is missing transaction will do a rollback
    // deleting records from table reports will automaticly clear related tasks, links, images
    const importTransaction = db.transaction(() => {
        db.prepare('DELETE FROM images').run();
        db.prepare('DELETE FROM links').run();
        db.prepare('DELETE FROM tasks').run();
        db.prepare('DELETE FROM reports').run();

        const insertReport = db.prepare('INSERT INTO reports (id, date, summary, created_at, updated_at) VALUES (?, ?, ?, ?, ?)');
        for (const r of reports) {
            insertReport.run(r.id, r.date, r.summary, r.created_at, r.updated_at);
        }

        const insertTask = db.prepare('INSERT INTO tasks (id, report_id, title, description, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)');
        for (const t of tasks) {
            insertTask.run(t.id, t.report_id, t.title, t.description, t.start_time, t.end_time);
        }

        const insertLink = db.prepare('INSERT INTO links (id, report_id, url, label) VALUES (?, ?, ?, ?)');
        for(const l of links) {
            insertLink.run(l.id, l.report_id, l.url, l.label);
        }

        // converting back from Base64 to Buffer decoding from JSON to BLOB
        const insertImage = db.prepare('INSERT INTO images (id, report_id, filename, mime_type, data, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
        for (const img of images) {
            const buffer = Buffer.from(img.data, 'base64');
            insertImage.run(img.id, img.report_id, img.filename, img.mime_type, buffer, img.size, img.created_at);
        }
    });


    //walidation 
    try {
        importTransaction();
        res.json({ message: 'Kopia zapasowa przywrocona pomyslnie' });
    } catch (err) {
        res.status(500).json({ error: MESSAGES.BACKUP.RESTORE_ERROR(err.message) });
    }
});

module.exports = router;