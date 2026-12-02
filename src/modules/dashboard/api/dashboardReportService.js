// Dashboard and report APIs (backend OrderSearchController, admin token). Every answer is
// { success, message, data }; these helpers return `data`.
//
//   GET /order/dashboard-report  fromDate, toDate (yyyy-mm-dd, default this month), top (default 10, max 50)
//   GET /order/reports/customers fromDate, toDate, mobileNo, customerName, email, pincode, city, state, itemId, subItemId,
//                                minSales, minOrders, page, size (max 500), sortBy, sortDir
//   GET /order/reports/products  fromDate, toDate, groupBy (item | subItem | tag), itemId, subItemId, productName, tagNo,
//                                status, paymentType, includeUnpaid, page, size, sortBy, sortDir
//
// Sales in all three count only orders that are paid (PAID / SUCCESS / CAPTURED) and not cancelled.
// An older server without these routes answers 404: the error then has notAvailable = true.
import axiosInstance from '../../../api/axiosInstance';
import { cleanParams } from '../../orders/api/orderSearchService';

const unwrap = (res) => res?.data?.data ?? res?.data ?? null;

const fail = (err, fallback) => {
    const status = err?.response?.status;
    const e = new Error(status === 404 ? 'This Report Needs The Latest Server Update.' : err?.response?.data?.message || fallback);
    e.status = status;
    e.notAvailable = e.status === 404;
    return e;
};

const get = async (url, params, fallback) => {
    try {
        return unwrap(await axiosInstance.get(url, { params: cleanParams(params) }));
    } catch (err) {
        throw fail(err, fallback);
    }
};

export const getDashboardReport = (params) => get('/order/dashboard-report', params, 'Could Not Load The Dashboard.');
export const getCustomerReport = (params) => get('/order/reports/customers', params, 'Could Not Load The Customer Report.');
export const getProductReport = (params) => get('/order/reports/products', params, 'Could Not Load The Product Report.');

/** Every page of a report, for Print / Export (500 rows a call). */
export const getAllReportRows = async (loader, params, maxRows = 5000) => {
    const size = 500;
    const rows = [];
    for (let page = 0; rows.length < maxRows; page += 1) {
        const d = await loader({ ...params, page, size });
        rows.push(...(d?.rows ?? []));
        if (page + 1 >= (d?.totalPages ?? 0)) break;
    }
    return rows;
};
