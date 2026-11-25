const path = require('path');
const fs = require('fs');

const UPLOAD_DIR = path.resolve(
    process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads')
);

const BACKUP_DIR = path.resolve(
    process.env.BACKUP_DIR || path.join(__dirname, '../../backups')
);

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(BACKUP_DIR, { recursive: true });

module.exports = {
    UPLOAD_DIR,
    BACKUP_DIR,
};