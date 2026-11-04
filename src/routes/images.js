const express = require('express');
const router = wxpress.Router();
const db = require('../db');
const upload = require('../middleware/upload');

//wgrywanie pliku graficznego i zapis do bazy w BLOB
router.post('/upload/:reportId', upload.single('image'), (req, res) => {
    const { reportId } = req.params;
    const file = req.file;

    if(!file) {
        return res.status(400).json({ error: 'Brak pliku obrazu' });
    }

    const report = db.prepare('SELECT id FROM reports WHERE id = ?').get(reportId);
    if (!report) {
        return res.status(404).json({ error: 'Raport o podanym Id nie istnieje'});
    }

    const stmt = db.prepare('INSERT INTO images (report_id, filename, mime_type, data, size) VALUES (?, ?, ?, ?, ?)');
    const info = stmt.run(reportId, file.originalname, file.mimetype, file.buffer, file.size);

    res.json({
        id: info.lastInsertRowid,
        filename: file.originalname,
        size: file.size
    });
});

//strumieniowanie obrazu bezposrednio do tagu <img> na stronie
router.get('/:id', (req, res) => {
    const img = db.prepare('SELECT mime_type, data FROM images WHERE id = ?').get(req.params.id);
    if (!img) {
        return res.status(404).json({ error: 'Obraz nie isnieje' });
    }

    res.setHeader('Content-Type', img.mime_type);
    res.send(img.data);
});

//usuniecie zrzutu ekranu
router.delete('/:id', (req, res) => {
    const info = db.prepare('DELETE FROM images WHERE id = ?').run(req.params.id);
    if (info.changes === 0) {
        return res.status(404).json({ error: 'Obraz nie istnieje' });
    }
    res.json({ message: 'Zrzut zostal usuniety' });
});

module.exports = router;