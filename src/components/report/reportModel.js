// Report Exporter model (same design as the Savings project's report exporter).
// One function, buildReportPageModel(config, rows), feeds the preview, Print, PDF and Excel,
// so all four always show the same columns, order, values and totals.
import { formatAmount, formatCount, formatDate, formatNumber, toNumber } from '../../utils/format';

export const RENDER_OPTIONS = [
    { value: 'text', label: 'Text' },
    { value: 'number', label: 'Number' },
    { value: 'currency', label: 'Currency' },
    { value: 'date', label: 'Date' },
];
export const ALIGN_OPTIONS = [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
    { value: 'right', label: 'Right' },
];

export const MIN_ROWS_PER_PAGE = 10;
export const MAX_ROWS_PER_PAGE = 100;
export const DEFAULT_ROWS_PER_PAGE = 10;
export const MIN_PRINT_ROWS_PER_PAGE = 10;
export const MAX_PRINT_ROWS_PER_PAGE = 100;
export const DEFAULT_PRINT_ROWS_PER_PAGE = 30;

export const MIN_FONT_SIZE = 8;
export const MAX_FONT_SIZE = 32;
export const DEFAULT_FONT_SIZES = { header: 14, body: 12, footer: 12 };

export const clamp = (value, min, max) => (Number.isFinite(value) ? Math.min(Math.max(Math.round(value), min), max) : min);

export const resolveFontSizes = (sizes = {}) => {
    const pick = (v, fb) => (v !== undefined && Number.isFinite(Number(v)) ? clamp(Number(v), MIN_FONT_SIZE, MAX_FONT_SIZE) : fb);
    return {
        header: pick(sizes.header, DEFAULT_FONT_SIZES.header),
        body: pick(sizes.body, DEFAULT_FONT_SIZES.body),
        footer: pick(sizes.footer, DEFAULT_FONT_SIZES.footer),
    };
};

export const pxToPt = (px) => px * 0.75;

/**
 * Column list for the exporter. Pass the short form and get full column configs:
 * makeReportColumns([{ id: 'amount', label: 'Amount', render: 'currency', total: true }, …])
 * Options per column: align (default by render), render (text), total (false), visible (true).
 */
export const makeReportColumns = (cols) =>
    cols.map((c, i) => {
        const render = c.render || 'text';
        return {
            id: c.id,
            label: c.label,
            visible: c.visible !== false,
            render,
            align: c.align || (render === 'number' || render === 'currency' ? 'right' : 'left'),
            total: !!c.total && isSummable(render),
            order: i,
        };
    });

export const isSummable = (render) => render === 'number' || render === 'currency';

export const getVisibleColumnsInOrder = (config) =>
    config.columns.filter((c) => c.visible).slice().sort((a, b) => a.order - b.order);

export const getPageCount = (totalRows, rowsPerPage) => Math.max(1, Math.ceil(totalRows / rowsPerPage));
export const clampPage = (page, pageCount) => Math.min(Math.max(1, page), pageCount);

/** Same config with the print/PDF/Excel page size in place of the preview page size. */
export const withPrintRowsPerPage = (config) => ({ ...config, rowsPerPage: config.printRowsPerPage });

export const sumColumn = (rows, column) =>
    isSummable(column.render) ? rows.reduce((acc, row) => acc + toNumber(row[column.id]), 0) : 0;

const blank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/** Display text for one cell; the same rules everywhere (₹ with 2 decimals, dd-mm-yyyy dates). */
export const formatCellValue = (value, render) => {
    if (blank(value)) return '';
    switch (render) {
        case 'currency':
            return formatAmount(value);
        case 'number': {
            const n = toNumber(value);
            return Number.isInteger(n) ? formatCount(n) : formatNumber(n, 3).replace(/0+$/, '').replace(/\.$/, '');
        }
        case 'date':
            return formatDate(value) || String(value);
        default:
            return String(value);
    }
};

export const buildReportPageModel = (config, allRows) => {
    const columns = getVisibleColumnsInOrder(config);
    const pageCount = getPageCount(allRows.length, config.rowsPerPage);
    const page = clampPage(config.currentPage, pageCount);
    const start = (page - 1) * config.rowsPerPage;
    const rows = allRows.slice(start, start + config.rowsPerPage);
    const showPageTotal = config.footer.pageTotal;
    const showFullTotal = config.footer.fullTotal;

    const pageTotals = {};
    const fullTotals = page === pageCount && showFullTotal ? {} : null;
    columns.forEach((col) => {
        const summable = col.total && isSummable(col.render);
        pageTotals[col.id] = summable && showPageTotal ? sumColumn(rows, col) : null;
        if (fullTotals) fullTotals[col.id] = summable ? sumColumn(allRows, col) : null;
    });

    return {
        fontSizes: resolveFontSizes(config.fontSizes),
        page,
        pageCount,
        columns,
        rows,
        pageTotals,
        fullTotals,
        showPageTotal,
        showFullTotal,
        rangeStart: allRows.length === 0 ? 0 : start + 1,
        rangeEnd: Math.min(page * config.rowsPerPage, allRows.length),
        totalRows: allRows.length,
    };
};

export const getPaginationItems = (page, pageCount) => {
    if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
    const sorted = Array.from(new Set([1, 2, pageCount - 1, pageCount, page - 1, page, page + 1]))
        .filter((n) => n >= 1 && n <= pageCount)
        .sort((a, b) => a - b);
    const out = [];
    let prev = 0;
    sorted.forEach((n) => {
        if (prev && n - prev > 1) out.push('ellipsis');
        out.push(n);
        prev = n;
    });
    return out;
};

/** "02-12-2026 09:44 AM" */
export const formatNowDateTime = (date) => {
    const pad = (n) => String(n).padStart(2, '0');
    const h = date.getHours();
    return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${pad(h % 12 || 12)}:${pad(date.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`;
};

export const reportFileName = (title, ext, date = new Date()) =>
    `${String(title || 'report').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()}-${date.toISOString().slice(0, 10)}.${ext}`;

export const downloadBlob = (data, fileName, mimeType) => {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** The theme's primary colour as [r, g, b], read at export time so PDF and Excel follow the chosen theme. */
export const readPrimaryRgb = () => {
    const fallback = [241, 97, 54];
    try {
        const el = document.createElement('span');
        el.style.color = 'var(--primary-color)';
        el.style.display = 'none';
        document.body.appendChild(el);
        const rgb = getComputedStyle(el).color;
        document.body.removeChild(el);
        const m = rgb.match(/(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)/);
        return m ? [Math.round(+m[1]), Math.round(+m[2]), Math.round(+m[3])] : fallback;
    } catch {
        return fallback;
    }
};

export const mixWithWhite = ([r, g, b], amount) => [r, g, b].map((c) => Math.round(255 - (255 - c) * amount));
export const toHex = (rgb) => rgb.map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase();
