const express = require('express');
const path = require('path');
const MESSAGES = require('./constants/messages');
const { createInternalBackup } = require('./services/backupService');

// connecting files with routes
const reportsRoutes = require('./routes/reports');
const imagesRoutes = require('./routes/images'); 
const backupRoutes = require('./routes/backup');

//creating  express instalation
const app = express();

//PORT configuration
const PORT = process.env.PORT || 3000;

// resolve compiled React frontend directory
const clientDistPath = path.join(__dirname, '../dist');

//automaticly parsing JSON from req.body from /routes files
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(express.static(clientDistPath))

// connecting API routes to prefixes
app.use('/api/reports', reportsRoutes);
app.use('/api/images', imagesRoutes);
app.use('/api/backup', backupRoutes);



// every query that is not mathing static file or API, returns index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
});

// walidation
app.use((err, req, res, next) => {
    console.error('[server error]:', err.message);
    res.status(err.status || 500).json({
        error: err.message || MESSAGES.SERVER.UNEXPECTED_ERROR,
    });
});


// start to HTTP server and bind to 0.0.0.0 for Docker container compatibility 
// listen on 0.0.0.0 to accept incoming request from Docker 

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Report server works on port ${PORT}`);
    createInternalBackup('startup');
});