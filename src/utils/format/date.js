// Date and time formatting.
// Show dates as dd-mm-yyyy, send them to the API as yyyy-mm-dd, show time as hh:mm AM/PM.
// The API already returns the correct time, so nothing here adds +5:30 by hand:
// values are read with `new Date()` and shown in the browser's local time.

import { parse, isValid } from 'date-fns';
import { pad2 } from './number';

const INPUT_FORMATS = ['yyyy-MM-dd', 'dd-MM-yyyy', 'dd/MM/yyyy', 'yyyy/MM/dd'];

/** Accepts a Date, ISO string, epoch number, or yyyy-mm-dd / dd-mm-yyyy text. Returns a Date or null. */
export const toDate = (value) => {
    if (value === null || value === undefined || value === '') return null;
    if (value instanceof Date) return isNaN(value) ? null : value;
    if (typeof value === 'number') {
        const d = new Date(value);
        return isNaN(d) ? null : d;
    }
    const str = String(value).trim();
    // Plain dates first, so "05-09-2025" is read as 5 Sep and not 9 May.
    if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(str) || /^\d{4}[-/]\d{2}[-/]\d{2}$/.test(str)) {
        return parseAnyDate(str);
    }
    const d = new Date(str);
    return isNaN(d) ? null : d;
};

/** "dd-mm-yyyy" for showing a date. */
export const formatDate = (value) => {
    const d = toDate(value);
    if (!d) return '';
    return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
};

/** "hh:mm AM" for showing a time. */
export const formatTime = (value) => {
    const d = toDate(value);
    if (!d) return '';
    const h = d.getHours();
    return `${pad2(h % 12 || 12)}:${pad2(d.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`;
};

/** "dd-mm-yyyy hh:mm AM" for showing a date with its time. */
export const formatDateTime = (value) => {
    const d = toDate(value);
    if (!d) return '';
    return `${formatDate(d)} ${formatTime(d)}`;
};

/** "yyyy-mm-dd" for sending a date to the API or to an <input type="date">. */
export const toApiDate = (value) => {
    const d = toDate(value);
    if (!d) return '';
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

/** "yyyy-mm-ddTHH:mm:ss" in local time (no zone), for APIs that take a local date-time. */
export const toLocalISO = (value) => {
    const d = toDate(value);
    if (!d) return '';
    return `${toApiDate(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
};

/** Reads yyyy-mm-dd, dd-mm-yyyy, dd/mm/yyyy or yyyy/mm/dd text. Returns a Date or null. */
export const parseAnyDate = (value) => {
    if (!value) return null;
    for (const fmt of INPUT_FORMATS) {
        const parsed = parse(value, fmt, new Date());
        if (isValid(parsed)) return parsed;
    }
    return null;
};

/** Old name kept for existing screens: same as toApiDate. */
export const toFormDate = toApiDate;
