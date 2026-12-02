// Formatting helpers for the dashboard report.
import { formatAmount, formatCompact, formatCount, toNumber } from '../../../utils/format';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-05" -> "05 Nov", "2026-11" -> "Nov 26". */
export const periodLabel = (period, long = false) => {
    const p = String(period || '');
    const [y, m, d] = p.split('-');
    const mon = MONTHS[Number(m) - 1] || m;
    if (d) return long ? `${d} ${mon} ${y}` : `${d} ${mon}`;
    return long ? `${mon} ${y}` : `${mon} ${String(y).slice(2)}`;
};

/** ₹12.4L style for cards, with the full value for a tooltip. */
export const money = (v) => `₹${formatCompact(v)}`;
export const moneyFull = (v) => formatAmount(v, 2);
export const count = (v) => formatCount(v);
export const pct = (v) => (v === null || v === undefined ? '—' : `${toNumber(v).toFixed(1)}%`);

/** 0-23 -> "9 AM". */
export const hourLabel = (h) => {
    const n = toNumber(h);
    return `${n % 12 || 12} ${n < 12 ? 'AM' : 'PM'}`;
};

/** "+12.4%" text for a change, or null when there is nothing to compare with. */
export const changeOf = (comparison, key) => {
    const c = comparison?.[key]?.changePercent;
    return c === null || c === undefined ? undefined : toNumber(c);
};

export const daysBetween = (from, to) => {
    const a = new Date(`${from}T00:00:00`);
    const b = new Date(`${to}T00:00:00`);
    return Math.round((b - a) / 86400000) + 1;
};
