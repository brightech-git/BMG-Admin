// Excel export. Walks every print page with buildReportPageModel, exactly like the preview and print,
// so the sheet has the same header lines, columns, order, values, page totals and full total.
// Loaded only when someone exports (xlsx is large).
import * as XLSX from 'xlsx';
import {
    buildReportPageModel, formatNowDateTime, getPageCount, getVisibleColumnsInOrder, reportFileName, withPrintRowsPerPage,
} from './reportModel';
import { toDate } from '../../utils/format';

const CURRENCY_FMT = '"₹"#,##0.00';
const NUMBER_FMT = '#,##0.###';
const DATE_FMT = 'dd-mm-yyyy';

const cellValue = (raw, render) => {
    if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) return '';
    if (render === 'number' || render === 'currency') {
        const n = typeof raw === 'number' ? raw : Number(String(raw).replace(/,/g, ''));
        return Number.isFinite(n) ? n : 0;
    }
    if (render === 'date') {
        // Keep the local calendar day: SheetJS writes dates in UTC, so a late-night IST order would slip a day.
        const d = toDate(raw);
        return d ? new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) : String(raw);
    }
    return String(raw);
};

export const exportReportToExcel = (config, rows, meta) => {
    const printConfig = withPrintRowsPerPage(config);
    const columns = getVisibleColumnsInOrder(printConfig);
    const pageCount = getPageCount(rows.length, printConfig.rowsPerPage);
    const generatedAt = new Date();
    const colCount = Math.max(columns.length, 1);

    const aoa = [];
    const merges = [];
    const formats = []; // [rowIndex, colIndex, fmt]

    const line = (text) => {
        merges.push({ s: { r: aoa.length, c: 0 }, e: { r: aoa.length, c: colCount - 1 } });
        aoa.push([text]);
    };

    if (config.header.title) line(meta.title);
    if (meta.subtitle) line(meta.subtitle);
    if (config.header.companyDetails) {
        line(meta.companyName);
        if (meta.companyAddress) line(meta.companyAddress);
    }
    if (config.header.dateTime) line(formatNowDateTime(generatedAt));
    if (aoa.length) aoa.push([]);

    aoa.push(columns.map((c) => c.label));

    const pushFormats = (rowIdx, cols, skipFirst) =>
        cols.forEach((col, ci) => {
            if (skipFirst && ci === 0) return;
            if (col.render === 'currency') formats.push([rowIdx, ci, CURRENCY_FMT]);
            else if (col.render === 'number') formats.push([rowIdx, ci, NUMBER_FMT]);
            else if (col.render === 'date' && !skipFirst) formats.push([rowIdx, ci, DATE_FMT]);
        });

    for (let page = 1; page <= pageCount; page += 1) {
        const model = buildReportPageModel({ ...printConfig, currentPage: page }, rows);
        model.rows.forEach((row) => {
            pushFormats(aoa.length, model.columns, false);
            aoa.push(model.columns.map((col) => cellValue(row[col.id], col.render)));
        });
        if (model.showPageTotal) {
            pushFormats(aoa.length, model.columns, true);
            aoa.push(model.columns.map((col, i) => (i === 0 ? 'Page Total' : model.pageTotals[col.id] ?? '')));
        }
        if (model.showFullTotal && model.fullTotals) {
            pushFormats(aoa.length, model.columns, true);
            aoa.push(model.columns.map((col, i) => (i === 0 ? 'Report Total' : model.fullTotals[col.id] ?? '')));
        }
    }

    if (config.footer.generatedBy) {
        aoa.push([]);
        line(`Printed By ${meta.generatedByName}`);
    }

    const sheet = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true });
    sheet['!merges'] = merges;
    sheet['!cols'] = columns.map((c) => ({ wch: Math.max(c.label.length + 4, c.render === 'currency' ? 16 : c.render === 'date' ? 13 : 14) }));
    formats.forEach(([r, c, z]) => {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (!cell || cell.v === '') return;
        cell.z = z === NUMBER_FMT && Number.isInteger(cell.v) ? '#,##0' : z;
    });

    const book = XLSX.utils.book_new();
    book.Props = { Title: meta.title, Author: meta.generatedByName, CreatedDate: generatedAt };
    XLSX.utils.book_append_sheet(book, sheet, 'Report');
    XLSX.writeFile(book, reportFileName(meta.title, 'xlsx', generatedAt), { cellDates: true });
};

export default exportReportToExcel;
