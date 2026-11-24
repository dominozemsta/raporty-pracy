import type { Image, Report, ReportPayload } from './types';

// helper that validates HTTP status and parse JSON response
async function handleResponse<T>(res: Response, fallbackError: string): Promise<T> {
    if (!res.ok) {
        // error message if available, or falls back to default text
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || fallbackError);
    }
    return res.json();
}

// gathers array of dates that have saved reports in picked month
export async function getMonthReports(yearMonth: string): Promise<string[]> {
    const res = await fetch(`/api/reports?month=${encodeURIComponent(yearMonth)}`);
    return handleResponse<string[]>(res, 'Failed to load month reports');
}

// gathers full report data for specific date or returning null when there is no reports existing
export async function getDayReport(date: string): Promise<Report | null> {
    const res = await fetch(`/api/reports/${encodeURIComponent(date)}`);
    if (res.status === 404) {
        return null;
    }
    return handleResponse<Report>(res, 'Failed to save report');
}

// create new report or pudate existing one 
export async function saveReport(payload: ReportPayload): Promise<Report> {
    const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    return handleResponse<Report>(res, 'Failed to save report');
}

// deletes reports whit its joined tasks, links, and images
export async function deleteReport(id: number): Promise<{ message: string}> {
    const res = await fetch(`/api/reports/${id}`, {
        method: 'DELETE',
    });
    return handleResponse<{ message: string }>(res, 'Failed to delete report');
}

// uploads multiple images files 
export async function uploadImages(reportId: number, files: File[]): Promise<Image[]> {
    const uploaded: Image[] = [];
    for (const file of files) {
        const formData = new FormData();
        formData.append('image', file);

        const res = await fetch(`/api/images/upload/${reportId}`, {
            method: 'POST',
            body: formData,
        });
        const img = await handleResponse<Image>(res, `Error while uploading ${file.name}`);
        uploaded.push(img);
    }
    return uploaded;
}

// deletes a one image with joined ID
export async function deleteImage(imageId: number): Promise<{ message: string }> {
    const res = await fetch(`/api/images/${imageId}`, {
        method: 'DELETE',
    });
    return handleResponse<{ message: string }>(res, 'Failed to delete image');
}

// read JSON backup file as text and restore the database 
export async function importBackup(file: File): Promise<{ message: string}> {
    const text = await file.text();
    const res = await fetch('/api/backup/import', {
        method: 'POST',
        headers: { 'Content-Type' : 'text/csv; charset=utf-8' },
        body: text,
    });
    return handleResponse<{ message: string }>(res, 'Failed import');
}