// Columns and rows for exporting order lists through the Report Exporter.
import { makeReportColumns } from '../../../components/report';
import { formatTime } from '../../../utils/format';
import { getStatusMeta } from '../constants/statusMeta';
import { toOrderRow } from './OrderTableCells';

export const ORDER_REPORT_COLUMNS = makeReportColumns([
    { id: 'sno', label: 'S.No', render: 'number', align: 'center' },
    { id: 'orderId', label: 'Order ID' },
    { id: 'orderDate', label: 'Order Date', render: 'date' },
    { id: 'orderTime', label: 'Order Time' },
    { id: 'amount', label: 'Amount', render: 'currency', total: true },
    { id: 'name', label: 'Name' },
    { id: 'mobile', label: 'Mobile' },
    { id: 'email', label: 'Email', visible: false },
    { id: 'status', label: 'Status', align: 'center' },
    { id: 'paymentMode', label: 'Payment Mode', align: 'center' },
    { id: 'paymentStatus', label: 'Payment Status', align: 'center', visible: false },
    { id: 'city', label: 'City', visible: false },
    { id: 'pincode', label: 'Pincode', visible: false },
]);

const clean = (v) => (v === undefined || v === null || v === 'N/A' ? '' : v);

// The address can come as an object or as a JSON string.
const addressOf = (a) => {
    if (!a || typeof a !== 'string') return a || {};
    try {
        return JSON.parse(a) || {};
    } catch {
        return {};
    }
};

export const toOrderReportRows = (orders = []) =>
    (Array.isArray(orders) ? orders : []).map((o, i) => {
        const r = toOrderRow(o);
        const mode = String(clean(r.paymentMode)).trim();
        const addr = addressOf(o.address);
        return {
            sno: i + 1,
            orderId: clean(r.orderId),
            orderDate: clean(r.orderTime),
            orderTime: r.orderTime ? formatTime(r.orderTime) : '',
            amount: clean(r.amount),
            name: clean(r.name),
            mobile: clean(r.mobile),
            email: clean(o.email),
            status: r.status ? getStatusMeta(r.status).label : '',
            paymentMode: !mode || mode.toLowerCase() === 'payment' ? '' : mode.toUpperCase() === 'COD' ? 'COD' : getStatusMeta(mode).label,
            paymentStatus: clean(o.paymentStatus ?? o.payment_status) ? getStatusMeta(o.paymentStatus ?? o.payment_status).label : '',
            city: clean(addr.city),
            pincode: clean(addr.pincode ?? o.pincode ?? o.shipping_pincode),
        };
    });
