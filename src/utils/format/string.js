// Text helpers.

/** "READY_TO_SHIP" -> "Ready To Ship". */
export const formatLabel = (str) => {
    if (!str) return '';
    return String(str)
        .replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase());
};

/** "payment mode" -> "Payment Mode". Capitalises each word and keeps existing capitals (ID, S.No, COD). */
export const toTitleCase = (str) => {
    if (str === null || str === undefined) return '';
    return String(str).replace(/(^|[\s(\-/])([a-z])/g, (_, p, c) => p + c.toUpperCase());
};

/** "Ravi Kumar" -> "RK". */
export const initials = (name = '', max = 2) =>
    String(name)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, max)
        .map((w) => w[0].toUpperCase())
        .join('');

/** Cuts long text and adds "…". */
export const truncate = (str, max = 40) => {
    if (!str) return '';
    const s = String(str);
    return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

/** Shows "—" for empty values in tables and cards. */
export const orDash = (val) => (val === null || val === undefined || val === '' ? '—' : val);
