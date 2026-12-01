// Number, money and weight formatting.
// Amounts use 2 decimals and Indian digit grouping (1,23,456.00).
// Weights use 3 decimals and the "g" unit (12.345 g).

const LOCALE = 'en-IN';

/** Safe number: null, '', NaN and invalid strings become `fallback`. */
export const toNumber = (val, fallback = 0) => {
    if (val === null || val === undefined || val === '') return fallback;
    const num = typeof val === 'number' ? val : Number(String(val).replace(/,/g, ''));
    return Number.isFinite(num) ? num : fallback;
};

/** 1234.5 -> "1,234.50" (decimals = 2 by default). */
export const formatNumber = (val, decimals = 2) =>
    toNumber(val).toLocaleString(LOCALE, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    });

/** Whole numbers with grouping: 12345 -> "12,345". */
export const formatCount = (val) =>
    Math.round(toNumber(val)).toLocaleString(LOCALE);

/** 1234.5 -> "₹1,234.50". */
export const formatAmount = (val, decimals = 2) => `₹${formatNumber(val, decimals)}`;

/** 12.3456 -> "12.346 g". Pass unit = '' to get only the number. */
export const formatWeight = (val, unit = 'g') => {
    const txt = toNumber(val).toFixed(3);
    return unit ? `${txt} ${unit}` : txt;
};

/** 12.345 -> "12.35%". */
export const formatPercent = (val, decimals = 2) => `${toNumber(val).toFixed(decimals)}%`;

/** 1500 -> "1.5k", 2500000 -> "25L" style short numbers for cards and charts. */
export const formatCompact = (val) => {
    const num = toNumber(val);
    const abs = Math.abs(num);
    if (abs >= 1e7) return `${+(num / 1e7).toFixed(2)}Cr`;
    if (abs >= 1e5) return `${+(num / 1e5).toFixed(2)}L`;
    if (abs >= 1e3) return `${+(num / 1e3).toFixed(1)}k`;
    return formatCount(num);
};

/** File size: 2048 -> "2.0 KB". */
export const formatFileSize = (bytes) => {
    const b = toNumber(bytes);
    if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2)} MB`;
    return `${(b / 1024).toFixed(1)} KB`;
};

/** Pads to two digits: 5 -> "05". */
export const pad2 = (n) => String(n).padStart(2, '0');

/** Old helper kept so existing screens keep working: fixed decimals, no grouping. */
export const numberFormatting = (val, decimal = 2) => toNumber(val).toFixed(decimal);
