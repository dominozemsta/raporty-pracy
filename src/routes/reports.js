const express = require('express');
const router = express.Router();
const db = require('../db');

//Pobieranie listy dat z zapisanymi raportami w danym miesiacu 
router.get('/', (req, res) => {
    const { month } = req.query;
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({ error: 'Wymagany parametr mont w dormacie YYYY-MM'});
    }

    const stmt = db.prepare("SELECT date FROM reports WHERE strftime('%Y-%m', date) = ?");
    const rows = stmt.all(month);
    res.json(rows.map(r => r.date));
});


// Pobieranie pelnego raportu danego dnia 
router.get('/:date', (req, res) => {
    const { date } = req.params;
    const report = db.prepare('SELECT * FROM reports WHERE date = ?').get(date);

    if (!report) {
        return res.status(404).json({ error: 'Brak raportu dla podanej daty '});
    }

    const tasks = db.prepare('SELECT * FROM tasks WHERE report_id = ?').all(report.id);
    const links = db.prepare('SELECT * FROM tasks WHERE report_id = ?').all(report.id);
    // Pobieramy tylko metadane zdjec 
    const images = db.prepare('SELECT id, report_id, filename, mime_type, size , created_at FROM images WHERE report_id = ?').all(report.id);

    res.json({ ...report, tasks, links, images});
});


//zapisywanie nowego raportu lub aktualizacja isniejacego 
router.post('/', (req, res) => {
    const { date, summary, tasks = [], links = [] } = req.body;

    if (!date || !/^\d{4}-\d{2}$/.test(date)) {
        return res.status(400).json({ error: 'Niepoprawny format daty (wymagany YYYY-MM-DD)' });
    }

    for (const t of tasks) {
        if (!t.title || !t.start_time || !t.end_time) {
            return res.status(400).json({ error: 'Kazde zadanie musi posiadac tytul oraz godzien rozpoczecia i zakonczenia' });
        }
        if (t.end_time <= t.start_time) {
            return res.status(400).json({ error: 'Godzina zakonczenia zadanie "${t.title}" musi byc pozniejsza niz godzina rozpoczecia' });
        }
    }

    // wykonanie zapisu w jednej bezpiecznej transakcji
    const saveTransaction = db.transaction(() => {
        let report = db.prepare('SELECT id FROM reports WHERE date = ?').get(date);
        let reportId;

        if (report) {
            reportId = report.id;
            db.prepare("UPDATE reports SET summary = ?, updated_at = datetime('now', 'localtime') WHERE id = ?")
            .run(summary || '', reportId);

            //usuniecie starych powiazan przed wstawieniem aktualizacji
            db.prepare('DELETE FROM tasks WHERE report_id = ?').run(reportId);
            db.prepare('DELETE FROM links WHERE report_id = ?').run(reportId);
        } else {
            const info = db.prepare('INSERT INTO reports (date, summary) VALUES (?, ?)').run(date, summary || '');
            reportId = info.lastInsertRowid;
        }

        const insertTask = db.prepare('INSERT INTO tasks (report_id, title, description, start_time, end_time) VALUES (?, ?, ?, ?, ?)');
        for (const t of tasks) {
            insertTask.run(reportId, t.title, t.description || '', t.start_time, t.end_time);
        }

        const insertLink = db.prepare('INSERT INTO links (report_id, url, label) VALUES (?, ?, ?)');
        for (const l of links) {
            if (l.url && (l.url.startsWith('http://') || l.url.startsWith('https://'))) {
                insertLink.run(reportId, l.url, l.label || l.url);
            }
        }

        return reportId;
    });

    try{
        const reportId = saveTransaction();
        res.json({ message: 'Zapisano pomyslnie', id: reportId });
    } catch (err) {
        res.status(500).json({ error: 'Blad zapisu danych: ' + err.message });
    }
});

// usuniecie raportu dnia
router.delete('/:id', (req, res) => {
    const info = db.prepare('DELETE FROM reports WHERE id = ?').run(req.params.id);
    if (info.changes === 0) {
        return res.status(404).json({ error: 'Raport nie istnieje'});
    }
    res.json({ message: 'Raport zostal pomyslnie usuniety'});
});

module.exports = router;