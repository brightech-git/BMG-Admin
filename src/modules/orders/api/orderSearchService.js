// Admin order search: GET /order/admin-search. Every filter is optional and they combine (AND).
//   orderId, mobileNo, customerName, email, pincode, courierNo, itemId, subItemId, tagNo, productName,
//   paymentType, paymentStatus, status (comma separated lists), fromDate, toDate, asOnDate (yyyy-mm-dd),
//   minAmount, maxAmount, page (from 0), size (max 500), sortBy (orderTime | amount | status | customerName | orderId), sortDir.
// Answer: { page, size, totalOrders, totalPages, totalAmount, orders: [...] }.
//
// If the server is older and has no admin-search yet (404), it falls back to the old endpoints, which only
// know status + one search word, or a date range. Those results carry legacy: true so the page can say so.
import axiosInstance from '../../../api/axiosInstance';

export const MAX_PAGE_SIZE = 500;

/** Drops empty values and joins arrays with commas. */
export const cleanParams = (params = {}) => {
    const out = {};
    Object.entries(params).forEach(([k, v]) => {
        if (Array.isArray(v)) {
            if (v.length) out[k] = v.join(',');
        } else if (v !== undefined && v !== null && String(v).trim() !== '') {
            out[k] = typeof v === 'string' ? v.trim() : v;
        }
    });
    return out;
};

const errorText = (err) => err?.response?.data?.message || err?.response?.data?.error || err?.message || 'Could Not Load The Orders.';

// ── Old endpoints, only used when admin-search is missing ───────────────────
const legacySearch = async (p) => {
    const page = Number(p.page) || 0;
    const size = Number(p.size) || 10;
    const word = p.orderId || p.mobileNo || p.customerName || '';
    const statuses = p.status ? String(p.status).split(',') : [];

    if (p.fromDate || p.toDate) {
        const res = await axiosInstance.get('/order/orders-by-date', { params: { startDate: p.fromDate || p.toDate, endDate: p.toDate || p.fromDate } });
        let list = Array.isArray(res.data) ? res.data : res.data?.orders ?? [];
        if (statuses.length) list = list.filter((o) => statuses.includes(String(o.status || '').toUpperCase()));
        if (word) {
            const q = String(word).toLowerCase();
            list = list.filter((o) => [o.orderId, o.order_id, o.contact, o.customerName, o.user_name].some((v) => String(v ?? '').toLowerCase().includes(q)));
        }
        const totalAmount = list.reduce((s, o) => s + (Number(o.totalAmount ?? o.total_amount) || 0), 0);
        return { legacy: true, page, size, totalOrders: list.length, totalPages: Math.max(1, Math.ceil(list.length / size)), totalAmount, orders: list.slice(page * size, (page + 1) * size) };
    }
    if (statuses.length === 1) {
        const res = await axiosInstance.get('/order/orders-by-status', { params: cleanParams({ status: statuses[0], page, size, search: word }) });
        const d = res.data || {};
        return { legacy: true, page, size, totalOrders: d.totalByStatus ?? 0, totalPages: d.totalPages ?? 1, totalAmount: null, orders: d.orders ?? [] };
    }
    const res = await axiosInstance.get('/order/all-ordersCount', { params: { page, size } });
    const d = res.data || {};
    return { legacy: true, page, size, totalOrders: d.totalOrders ?? 0, totalPages: d.totalPages ?? 1, totalAmount: null, orders: d.orders ?? [] };
};

export const searchOrders = async (params = {}) => {
    const p = cleanParams(params);
    try {
        const res = await axiosInstance.get('/order/admin-search', { params: p });
        const d = res.data?.data ?? res.data ?? {};
        return { legacy: false, ...d, orders: Array.isArray(d.orders) ? d.orders : [] };
    } catch (err) {
        if (err?.response?.status === 404) {
            try {
                return await legacySearch(p);
            } catch (e) {
                throw new Error(errorText(e));
            }
        }
        throw new Error(errorText(err));
    }
};

/** Every order matching the filters (all pages), for Print / Export. */
export const searchAllOrders = async (params = {}) => {
    const first = await searchOrders({ ...params, page: 0, size: MAX_PAGE_SIZE });
    const all = [...first.orders];
    const pages = first.legacy ? 1 : Number(first.totalPages) || 1;
    for (let page = 1; page < pages; page += 1) {
        const next = await searchOrders({ ...params, page, size: MAX_PAGE_SIZE });
        all.push(...next.orders);
    }
    return all;
};
