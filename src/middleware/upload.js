const multer = require('multer');
const path  =require('path');
const MESSAGES = require('../constants/messages');

const storage = multer.memoryStorage(); //wybor magazynu pamieci 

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