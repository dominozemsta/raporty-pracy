const express = require('express');
const router = express.Router();
const db = require('../db');

//gathering dates for frontend calendar
router.get('/', (req, res) => {
    const { month } = req.query;
    if (!month || !/^\d{4}-\d{2}$/.test(month)) { //regex 
        return res.status(400).json({ error: 'Wymagany parametr month w dormacie YYYY-MM'});
    }

    const stmt = db.prepare("SELECT date FROM reports WHERE strftime('%Y-%m', date) = ?"); // ? - SQLite self secures values to prevent atacks like SQL injection
    const rows = stmt.all(month);
    res.json(rows.map(r => r.date)); // converting results to table to make it easier for frontend
});


// getting full day report  
router.get('/:date', (req, res) => {
    const { date } = req.params; // getting variables from URL 
    const report = db.prepare('SELECT * FROM reports WHERE date = ?').get(date); // returns ony one first record as normal object or undefined if there is no records

    if (!report) {
        return res.status(404).json({ error: 'Brak raportu dla podanej daty '});
    }

    const tasks = db.prepare('SELECT * FROM tasks WHERE report_id = ?').all(report.id);
    const links = db.prepare('SELECT * FROM links WHERE report_id = ?').all(report.id);

    const images = db.prepare('SELECT id, report_id, filename, mime_type, size , created_at FROM images WHERE report_id = ?').all(report.id); 
    // getting ony metadatas skiping column data for reducing json file weight

    res.json({ ...report, tasks, links, images}); // ... - spread operator unpack report properties and add to them tasks, links and photos tables into a single, coherent response object.
});


//saving or updating reports
router.post('/', (req, res) => {
    const { date, summary, tasks = [], links = [] } = req.body; // [] secures loop from triggering an error

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({ error: 'Niepoprawny format daty (wymagany YYYY-MM-DD)' });
    }

    //walidation 
    for (const t of tasks) {
        if (!t.title || !t.start_time || !t.end_time) {
            return res.status(400).json({ error: 'Kazde zadanie musi posiadac tytul oraz godzien rozpoczecia i zakonczenia' });
        }
        if (t.end_time <= t.start_time) {
            return res.status(400).json({ error: `Godzina zakonczenia zadanie "${t.title}" musi byc pozniejsza niz godzina rozpoczecia` });
        }
    }

    // transaction it guarantees atomicity so if there is some errors database will automaticly do a rollback data base will never be corupted or partialy saved
    const saveTransaction = db.transaction(() => {
        let report = db.prepare('SELECT id FROM reports WHERE date = ?').get(date);
        let reportId;

        //if report exsists just uptade its summary and modification time and delete old tasks and links 
        if (report) {
            reportId = report.id;
            db.prepare("UPDATE reports SET summary = ?, updated_at = datetime('now', 'localtime') WHERE id = ?")
            .run(summary || '', reportId);

            db.prepare('DELETE FROM tasks WHERE report_id = ?').run(reportId);
            db.prepare('DELETE FROM links WHERE report_id = ?').run(reportId);
        } else {
            const info = db.prepare('INSERT INTO reports (date, summary) VALUES (?, ?)').run(date, summary || '');
            reportId = info.lastInsertRowid;
        }


        // insertTask and insertLink are prepared before loop it is a key performance principle in SQLite - compiling it once and in loop execute them .run(...) with different data
        const insertTask = db.prepare('INSERT INTO tasks (report_id, title, description, start_time, end_time) VALUES (?, ?, ?, ?, ?)');
        for (const t of tasks) {
            insertTask.run(reportId, t.title, t.description || '', t.start_time, t.end_time);
        }

        // link walidation to prevent injecting dangerous protocols
        const insertLink = db.prepare('INSERT INTO links (report_id, url, label) VALUES (?, ?, ?)');
        for (const l of links) {
            if (l.url && (l.url.startsWith('http://') || l.url.startsWith('https://'))) {
                insertLink.run(reportId, l.url, l.label || l.url);
            }
        }

        return reportId;
    });


    // saveTransaction triggers function definded above
    try{
        const reportId = saveTransaction();
        res.json({ message: 'Zapisano pomyslnie', id: reportId });
    } catch (err) {
        res.status(500).json({ error: 'Blad zapisu danych: ' + err.message });
    }
});

// deleting reports
router.delete('/:id', (req, res) => {
    const info = db.prepare('DELETE FROM reports WHERE id = ?').run(req.params.id);
    if (info.changes === 0) {
        return res.status(404).json({ error: 'Raport nie istnieje'});
    }
    res.json({ message: 'Raport zostal pomyslnie usuniety'});
});

module.exports = router;