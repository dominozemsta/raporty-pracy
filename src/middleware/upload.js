const multer = require('multer');

const storage = multer.memoryStorage(); //wybor magazynu pamieci 

//walidacja formatu pliku
const fileFilter = (req, file, cb) => {
    const allowedMimeTypes = ['images/jpeg', 'image/png', 'image/webp'];
    if (allowedMimeTypes.includes(file.miemetype)) {
        cb(null, true); // akceptowanie pliku 
    } else {
        cb(new Error('Niedozwolony format pliku. Dozwolone: JPEG, PNG, WEBP.'), false); //odrzucanie pliku 
    }
};

// ustawaianie limitow rozmiaru pliku 
const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 *1024 // 5MB
    },
    fileFilter
});

module.exports = upload;