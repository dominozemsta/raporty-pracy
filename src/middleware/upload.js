const multer = require('multer');
const path  =require('path');
const MESSAGES = require('../constants/messages');
const crypto = require('crypto');
const fs = require('fs');
const { UPLOAD_DIR } = require('../config/path');

const storage = multer.memoryStorage({
    destination: (req, file, cb) => {
        fs.mkdirSync(UPLOAD_DIR, { recursive: true });
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const uniqueFilename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
        cb(null, uniqueFilename);
    },
}); //wybor magazynu pamieci 

//walidacja formatu pliku
const fileFilter = (req, file, cb) => {
    const allowedMimes = ['images/jpeg', 'image/png', 'image/webp'];
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();

    const isMimeOk = allowedMimes.includes(file.mimetype);
    const isExtOk = allowedExts.includes(ext);

    if ((isMimeOk && isExtOk) || (file.mimetype === 'application/octet-steam' && isExtOk)) {
        cb(null, true); // akceptowanie pliku 
    } else {
        cb(new Error(MESSAGES.IMAGES.INVALID_FORMAT), false); //odrzucanie pliku 
    }
};

// ustawaianie limitow rozmiaru pliku 
const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize : 10 * 1024 * 1024 } // 10MB
});

module.exports = upload;