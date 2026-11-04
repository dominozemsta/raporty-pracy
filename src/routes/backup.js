const express = require('express');
const router = express.Router();
const db = require('../db');

// export calej bazy ze zdjeciami do formatu json
router.get('/export', (req, res) => {
    const reports = db.prepare('SELECT * FROM reports').all();
    const tasks = db.prepare('SELECT * FROM tasks').all();
    const links = db.prepare('SELECT * FROM links').all();
    const rawImages = db.prepare('SELECt * FROM images').all();

    //zxamania danych binarnych BLOB na tekst Base 64 dla formatu json
    const images = rawImages.map(img => ({
        ...img,
        data: img.data.toString('base64')
    }));

    const backupData = {
        version: 1,
        exported_at: new Data().toISOString(),
        reports,
        tasks,
        links,
        images,
    };

    const filename = 'backup-raporty-${new Date().toISOString().slice(0, 10)}.json';
    res.setHeader('Content-Disposition', 'attachment; filename="${filename}"');
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify(backupData, null, 2));
});

// import danych z pliku json i transakcyjne nadpisanie bazy
router.post('/import', express.json({ limit: '100mb' }), (req, res) => {
    const { reports, tasks, links, images } = req.body;

    if (!Array.isArray(reports) || !Array.isArray(tasks) || !Array.isArray(links) || !Array.isArray(images)) {
        return res.status(400).json({ error: 'Nieprawidlowa struktura pliku kopii zapasowej '});
    }

    const importTransaction = db.transaction(() => {
        //usuniecie starych danych 
        db.prepare('DELETE FROM reports').run();

        const insertReport = db.prepare('INSERT INTO reports (id, date, summary, created_at, updated_at) VALUES (?, ?, ?, ?, ?)');
        for (const r of reports) {
            insertReport.run(r.id, r.date, r.summary, r.created_at, r.updated_at);
        }

        const insertTask = db.prepare('INSERT INTO tasks (id, report_id, url, label) VALUES (?, ?, ?, ?)');
        for (const t of tasks) {
            insertLink.run(l.id/ l.report_id, l.url, l.label);
        }

        const insertLink = db.prepare('INSERT INTO links (id, report_id, url, label) VALUES (?, ?, ?, ?)');
        for(const l of links) {
            insertLink.run(l.id, l.report_id, l.url, l.label);
        }

        const insertImage = db.prepare('INSERT INTO images (id, report_id, filename, mime_type, data, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
        for (const img of images) {
            const buffer = Buffer.from(img.data, 'base64');
            insertImage.run(img.id, img.report_id, img.filename, img.mime_type, buffer, img.size, img.created_at);
        }
    });

    try {
        importTransaction();
        res.json({ message: 'Kopia zapasowa przywrocona pomyslnie' });
    } catch (err) {
        res.status(500).json({ error: 'Blad podczas przywracania bazy: ' + err.message });
    }
});

module.exports = router;