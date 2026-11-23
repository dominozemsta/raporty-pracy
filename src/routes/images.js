const express = require('express');
const router = express.Router();
const db = require('../db');
const upload = require('../middleware/upload'); // inporting Multer middleware
const MESSAGES = require('../constants/messages');

// saving screenshots as BLOB
// single.('image) tells  Multer to await only one image file if file goes thru walidation Multer create in object req.file
router.post('/upload/:reportId', upload.single('image'), (req, res) => {
    const { reportId } = req.params;
    const file = req.file;

    if(!file) {
        return res.status(400).json({ error: MESSAGES.IMAGES.NO_FILE });
    }


    //Verifying database consistency
    const report = db.prepare('SELECT id FROM reports WHERE id = ?').get(reportId);
    if (!report) {
        return res.status(404).json({ error: MESSAGES.IMAGES.REPORT_NOT_FOUND });
    }

    const stmt = db.prepare('INSERT INTO images (report_id, filename, mime_type, data, size) VALUES (?, ?, ?, ?, ?)');
    const info = stmt.run(reportId, file.originalname, file.mimetype, file.buffer, file.size);
    // file.buffer it is raw Buffer object in Node.js, better-sqlite3 automaticly recognizes this type and saves it straight to BLOB column in db
    // file.mimetype saves file type fe.(/png, /jpeg)

    // We return only the metadata of the newly created photo.
    res.json({
        id: info.lastInsertRowid,
        filename: file.originalname,
        size: file.size
    });
});

// this endpoint changes BLOB into normal graphic file visible in web
router.get('/:id', (req, res) => {
    const img = db.prepare('SELECT mime_type, data FROM images WHERE id = ?').get(req.params.id);
    if (!img) {
        return res.status(404).json({ error: MESSAGES.IMAGES.NOT_FOUND });
    }


    // informing browser how to interprate sended bites so when browser sees headliner as (Content-Type: image/png), knows to render graphic 
    res.setHeader('Content-Type', img.mime_type);
    res.send(img.data);
});

//deleting screenshots
router.delete('/:id', (req, res) => {
    const info = db.prepare('DELETE FROM images WHERE id = ?').run(req.params.id);
    if (info.changes === 0) {
        return res.status(404).json({ error: 'Obraz nie istnieje' });
    }
    res.json({ message: MESSAGES.IMAGES.DELETED });
});

module.exports = router;