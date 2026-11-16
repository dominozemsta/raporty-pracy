import * as api from './api.js';
import { Calendar } from './calendar.js';
import { ReportManager } from './reports.js';

// default date is todays date 
let selectedDate = new Date().toISOString().split('T')[0];
let currentReportId = null;

const reportManager = new ReportManager({
    formId: 'report-form',
    tasksContainerId: 'tasks-container',
    linksContainerId: 'links-container',
    galleryId: 'images-gallery',
    titleId: 'selected-date-title',

    // implement logic for deleting a photo sending DELETE request and reloading report
    onImageDelete: async (imageId) => {
        try {
            await api.deleteImage(imageId);
            await loadReport(selectedDate);
        } catch (err) {
            alert(`File removal error: ${err.message}`);
        }
    }
});

const calendar = new Calendar({
    containerId: 'calendar-days',
    titleId: 'calendar-title',
    //action after pressing any day 
    onDateSelect: (date) => {
        selectedDate = date;
        loadReport(date);
    },
    // action after switching places with arrows
    onMonthChange: (yearMonth) => {
        loadMonthDots(yearMonth);
    }
});

// gets reports data for specific day and passes it to view
async function loadReport(date) {
    try {
        const reportData = await api.getDayReport(date);
        currentReportId = reportData ? reportData.id : null;
        reportManager.renderDayReport(date, reportData);

        //whow delete button only when report is imported from db
        const deleteBtn = document.getElementById('btn-delete-report');
        if(deleteBtn) {
            deleteBtn.style.display = reportData ? 'inline-block' : 'none';
        }
    } catch (err) {
        console.error('error while loading the daily report:', err);
        currentReportId = null;
        reportManager.renderDayReport(date, null);

        //hide button when report is empty 
        const deleteBtn = document.getElementById('btn-delete-report');
        if(deleteBtn) {
            deleteBtn.style.display = 'none';
        }
    }
}

//gets reports for specific month and puts green dots in calendar
async function loadMonthDots(yearMonth) {
    try {
        const dates = await api.getMonthReports(yearMonth);
        calendar.setReportDates(dates);
    } catch (err) {
        console.error('Failed to retrieve calendar dots', err);
    }
}
// calendar navigation
document.getElementById('prev-month').addEventListener('click', () => calendar.prevMonth());
document.getElementById('next-month').addEventListener('click', () => calendar.nextMonth());
// adding next rows in form
document.getElementById('add-task-btn').addEventListener('click', () => reportManager.addTaskRow());
document.getElementById('add-link-btn').addEventListener('click', () => reportManager.addLinkRow());
// saving full day report
document.getElementById('report-form').addEventListener('submit', async (e) => {
    e.preventDefault(); // preventing default page reload behavior by browser

    const payload = reportManager.getFormData(selectedDate);

    try{
        await api.saveReport(payload);
        //after succesful save refresh dots in calendar
        await loadMonthDots(calendar.getYearMonth());
        await loadReport(selectedDate);
        alert('Report is succefuly saved!');
    } catch (err) {
        alert(`Failed saving: ${err.message}`);
    }
});

//deleteing full report
document.getElementById('btn-delete-report').addEventListener('click', async () => {
    if (!currentReportId) return;

    if(confirm('Are you sure you want to delete the report for this day? All tasks, links, and photos will also be removed.')){
        try {
            await api.deleteReport(currentReportId);
            currentReportId = null;

            //refresh calendar and clear form
            await loadMonthDots(calendar.getYearMonth());
            await loadReport(selectedDate);
        } catch (err) {
            alert(`Error while deleting: ${err.message}`);
        }
    }
});

//photo upload
document.getElementById('input-image-upload').addEventListener('change', async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
        if (!currentReportId) {
            const payload = reportManager.getFormData(selectedDate);
            await api.saveReport(payload);
            const createdReport = await api.getDayReport(selectedDate);
            currentReportId = createdReport ? createdReport.id : null;
            await loadMonthDots(calendar.getYearMonth());
        }

        await api.uploadImages(currentReportId, files);
        // after uploading, refreshing report section for images to appear
        await loadReport(selectedDate);
    } catch (err) {
        alert(`Error while uploading photos: ${err.message}`);
    } finally {
        e.target.value = '';
    }
});

// export backup copy to JSON file
document.getElementById('btn-export-json').addEventListener('click', () => {
    window.location.href = '/api/backup/export';
});

//import backup cpy from JSON file
document.getElementById('input-import-json').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const confirmed = confirm('importing a backup will overwrite existing entries. Do you want to continue?');
    if(confirmed) {
        try {
            await api.importBackup(file);
            alert('backup copy has been restored!');
            await loadMonthDots(calendar.getYearMonth());
            await loadReport(selectedDate);
        } catch (err) {
            alert(`Error in importing file: ${err.message}`);
        }
    }

    e.target.value = '';
});

calendar.render();
loadMonthDots(calendar.getYearMonth());
loadReport(selectedDate);