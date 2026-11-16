// downloading report list for choosen month
export async function getMonthReports(yearMonth) {
    const res = await fetch(`/api/reports?month=${yearMonth}`);
    if (!res.ok) throw new Error(`couldnt download month reports (Status: ${res.status})`);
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
export async function uploadImages(reportId, files) {
    for(let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append('image', files[i]);
    
    const res = await fetch(`/api/images/upload/${reportId}`, {
        method: 'POST',
        body: formData
    });
    if (!res.ok){
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Error uploading image');
    }
    }
}
// Deliting image
export async function deleteImage(imageId) {
    const res = await fetch(`/api/images/${imageId}`, {method: 'DELETE'});
    if (!res.ok) throw new Error('Error');
    return res.json();
}

// import db copy
export async function importBackup(file) {
    const text = await file.text();

    const res = await fetch('/api/backup/import', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: text
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed import');
    }
    return res.json();
}

export async function deleteReport(id) {
    const res = await fetch(`/api/reports/${id}`, {
        method: 'DELETE'
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete report');
    }

    return res.json();
}