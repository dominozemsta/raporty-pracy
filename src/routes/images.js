const express = require('express');
const router = express.Router();
const db = require('../db');
const upload = require('../middleware/upload'); // inporting Multer middleware
const MESSAGES = require('../constants/messages');
const fs = require('fs');
const path = require('path');
const { UPLOAD_DIR } = require('../config/paths');
const { createInternalBackup } = require('../services/backupService');
const { uploadImageToS3, restoreImageFromS3 } = require('../services/s3Service');


function removeFileFromDisk(filename) {
    if (!filename) return;
    const filePath = path.join(UPLOAD_DIR, path.basename(filename));
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (err) {
        console.error('[images] failed to delete file from disk:', err.message);
    }
}
// saving screenshots as BLOB
// single.('image) tells  Multer to await only one image file if file goes thru walidation Multer create in object req.file
router.post('/upload/:reportId', upload.single('image'), async (req, res) => {
    const { reportId } = req.params;
    const file = req.file;

    if(!file) {
        return res.status(400).json({ error: MESSAGES.IMAGES.NO_FILE });
    }


    //Verifying database consistency
    const report = db.prepare('SELECT id FROM reports WHERE id = ?').get(reportId);
    if (!report) {
        removeFileFromDisk(file.filename);
        return res.status(404).json({ error: MESSAGES.IMAGES.REPORT_NOT_FOUND });
    }

    const stmt = db.prepare('INSERT INTO images (report_id, filename, mime_type, size) VALUES (?, ?, ?, ?)');
    const info = stmt.run(reportId, file.filename, file.mimetype, file.size);

    await uploadImageToS3(file.filename, file.path, file.mimetype);
    await createInternalBackup('image-upload');

    // file.mimetype saves file type fe.(/png, /jpeg)
    // We return only the metadata of the newly created photo.
    res.json({
        id: info.lastInsertRowid,
        filename: file.filename,
        size: file.size
    });
});

// this endpoint changes BLOB into normal graphic file visible in web
router.get('/:id', async (req, res) => {
    const img = db.prepare('SELECT filename, mime_type FROM images WHERE id = ?').get(req.params.id);
    if (!img) {
        return res.status(404).json({ error: MESSAGES.IMAGES.NOT_FOUND });
    }
    const safeName = path.basename(img.filename);
    const filePath = path.join(UPLOAD_DIR, safeName);
    if (!fs.existsSync(filePath)) {
        const restored = await restoreImageFromS3(safeName, filePath);
        if (!restored || !fs.existsSync(filePath)) {
        return res.status(404).json({ error: MESSAGES.IMAGES.FILE_NOT_FOUND_ON_DISK });
        }
    }


    // informing browser how to interprate sended bites so when browser sees headliner as (Content-Type: image/png), knows to render graphic 
    res.setHeader('Content-Type', img.mime_type);
    res.sendFile(filePath);
});

//deleting screenshots
router.delete('/:id', async (req, res) => {
    const img = db.prepare('SELECT filename FROM images WHERE id = ?').get(req.params.id);
    if (!img) {
        return res.status(404).json({ error: MESSAGES.IMAGES.NOT_FOUND });
    }
    db.prepare('DELETE FROM images WHERE id = ?').run(req.params.id);
    removeFileFromDisk(img.filename);
    await createInternalBackup('image-delete');

    res.json({ message: MESSAGES.IMAGES.DELETED });
});

module.exports = router;