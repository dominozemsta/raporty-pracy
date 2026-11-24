function escapeCsvCell(value) { // Escapes a single cell value according to RFC 4180 CSV rules
    if (value === null || value === undefined) return '';
    const str = String(value);
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

// serializes an array of objects into a CSV string with a header row
function objectsToCsv(headers, rows) {
    const lines = [headers.join(',')];
    for (const row of rows) {
        const line = headers.map((h) => escapeCsvCell(row[h])).join(',');
        lines.push(line);
    }
    return lines.join('\r\n');
}

function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    const cleanText = text.replace(/^\uFEFF/, '');

    for (let i = 0; i < cleanText.length; i++) {
        const ch = cleanText[i];
        const next = cleanText[i + 1];

        if (inQuotes) {
            if (ch === '"' && next === '"') {
                field += '"';
                i++;
            } else if (ch === '"') {
                inQuotes = false;
            } else {
                field += ch;
            }
        } else if (ch === '"') {
            inQuotes = true;
        } else if (ch === ',') {
            row.push(field);
            field = '';
        } else if (ch === '\r' && next === '\n') {
            row.push(field);
            rows.push(row);
            row = [];
            field = '';
            i++;
        } else if (ch === '\n' || ch === '\r') {
            row.push(field);
            rows.push(row);
            row = [];
            field = '';
        } else {
            field += ch;
        }
    }

    if (field.length > 0 || row.length > 0) {
        row.push(field);
        rows.push(row);
    }

    return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
}

function csvToObjects(text) {
    const rows = parseCsvRows(text);
    if (rows.length === 0) return { headers: [], records: [] };

    const headers = rows[0].map((h) => h.trim());
    const records = rows.slice(1).map((cells) => {
        const obj = {};
        headers.forEach((h, idx) => {
            obj[h] = cells[idx] !== undefined ? cells[idx] : '';
        });
        return obj;
    });

    return { headers, records };
}

module.exports = {
objectsToCsv,
csvToObjects,
};