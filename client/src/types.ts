// single work task entry that mathes tasks SQlite table
export interface Task {
    id?: number; // optional - unsaved tasks do not have a db ID yet
    title: string;
    start_time: string;
    end_time: string;
}

// single reference link that matches links SQlite table
export interface Link {
    id?: number;
    label: string;
    url: string;
}

// image metadata returned rfom backend images table
export interface Image {
    id: number;
    url?: string;
    path?: string;
    filename?: string;
}

// full day preport structure returned by GET /api/reports/:date
export interface Report {
    id: number;
    date: string;
    summary: string;
    tasks: Task[];
    links: Link[];
    images: Image[];
}

// request body sent when creating or updating report by POST /api/reports
export interface ReportPayload {
    date: string;
    summary: string;
    tasks: Task[];
    links: Link[];
}

// form state structure managed by @mantine/form
export interface ReportFromValues {
    summary: string;
    tasks: Task[];
    links: Link[];
}