const MESSAGES = {
    SERVER: {
        UNEXPECTED_ERROR: 'Unexpected server error',
    },
    REPORTS: {
        INVALID_MONTH_FORMAT: 'Month parameter in YYYY-MM format is required',
        NOT_FOUND_FOR_DATE: 'No report found for the specified date',
        NOT_FOUND: 'Report does no exist',
        INVALID_DATE_FORMAT: 'Invalid date format (YYYY-MM-DD required)',
        TASK_FIELDS_REQUIRED: 'Each task must have a title, start time, end time',
        TASK_END_BEFORE_START: (title) => `End time for task "${title}" must be later than start time`,
        SAVED: 'Saved successfully',
        SAVE_ERROR: (details) => `Error saving data: ${details}`,
        DELETED: 'Report deleted successfully',
    },
    IMAGES: {
        NO_FILE: 'No image file provided',
        REPORT_NOT_FOUND: 'Report with the specified ID does not exist',
        NOT_FOUND: 'Image does not exist',
        DELETED: 'Image deleted successfully',
        INVALID_FORMAT: 'Invalid file format. Allowed: JPEG, PNG, WEBP.',
        FILE_NOT_FOUND_ON_DISK: 'Image file not found on disk'
    },
    BACKUP: {
        INVALID_STRUCTURE: 'Invalid backup file structure',
        RESTORED: 'Backup restored successfully',
        RESTORE_ERROR: (details) => `Error restoring database: ${details}`,
        EMPTY_FILE: 'Backup CSV file is empty or missing data rows',
        INVALID_HEADER: 'Invalid CSV header structure'
    },
};

module.exports = MESSAGES;