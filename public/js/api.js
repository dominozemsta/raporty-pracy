// downloading report list for choosen month
export async function getMontReports(yearMonth) {
    const res = await fetch('/api/reports?month=${yearMonth}');
    if (!res.ok) throw new Error('couldnt download month reports');
    return res.json();
}

// downloading report details for choosen day
export async function getDayReport(date) {
    const res = await fetch(`/api/reports/${date}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('couldnt download report');
    return res.json();
}

// saving or updating report
export async function saveReport(payload) {
    const res = await fetch('/api/reports' , {
        method: 'POST',
        headers: {'Content-Type' : 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed report save');
    }
    return res.json();
}

// Images uploading
export async function uploadImages(date, files) {
    const formData = new FormData();
    for(let i = 0; i < files.lenght; i++) {
        formData.append('images', files[i]);
    }
    formData.append('date', date);

    const res = await fetch('/api/images', {
        method: 'POST',
        body: formData
    });
    if (!res.ok) throw new Error('Uploading images went wrong');
    return res.json();
}
// Deliting image
export async function deleteImage(imageId) {
    const res = await fetch(`/api/images/${imageId}`, {method: 'DELETE'});
    if (!res.ok) throw new Error('Error');
    return res.json();
}

// import db copy
export async function importBackup(file) {
    const formData = new FormData();
    formData.append('backup', file);

    const res = await fetch('/api/backup/import', {
        method: 'POST',
        body: formData
    });
    if (!res.ok) throw new Error('Failed import');
    return res.json();
}
