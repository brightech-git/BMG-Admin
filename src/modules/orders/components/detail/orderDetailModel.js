// Turns the tracking + invoice API responses into one shape for the order detail page.
import { toNumber } from '../../../../utils/format';

const pick = (obj, ...keys) => {
    if (!obj) return undefined;
    for (const k of keys) {
        const v = obj[k];
        if (v !== undefined && v !== null && v !== '' && v !== 'N/A') return v;
    }
    return undefined;
};

/** One order line, whichever API it came from. */
export const toItem = (i = {}, index = 0) => ({
    key: pick(i, 'id', 'sno') ?? index,
    name: pick(i, 'productName', 'product_name') || 'Product',
    qty: toNumber(pick(i, 'quantity'), 1),
    price: toNumber(pick(i, 'price')),
    gross: toNumber(pick(i, 'grossAmount', 'gross_amount')),
    gstPer: toNumber(pick(i, 'gstPer', 'gst_per')),
    gstAmount: toNumber(pick(i, 'gstAmount', 'gst_amount')),
    netWt: pick(i, 'netWt', 'net_wt'),
    grsWt: pick(i, 'grsWt', 'grs_wt'),
    sno: pick(i, 'sno'),
    itemId: pick(i, 'itemid', 'itemId'),
    tagNo: pick(i, 'tagno', 'tagNo'),
    image: pick(i, 'image_path', 'imagePath'),
    shipping: toNumber(pick(i, 'shippingFee', 'ShippingFee', 'shipping_fee')),
    total: toNumber(pick(i, 'totalAmount', 'total_amount')),
    inCombo: Boolean(i.inCombo && i.comboId),
    comboId: i.comboId,
    comboCode: i.comboCode,
    comboName: i.comboName,
    comboPrice: toNumber(i.comboPrice),
    comboQty: toNumber(i.comboQty, 1),
});

/** Combos grouped together, single products kept in order. */
export const groupItems = (items) => {
    const groups = [];
    const combos = {};
    items.forEach((item) => {
        if (item.inCombo) {
            if (!combos[item.comboId]) {
                combos[item.comboId] = {
                    type: 'combo',
                    key: `combo-${item.comboId}`,
                    comboId: item.comboId,
                    code: item.comboCode,
                    name: item.comboName || 'Combo',
                    price: item.comboPrice,
                    qty: item.comboQty || 1,
                    items: [],
                };
                groups.push(combos[item.comboId]);
            }
            combos[item.comboId].items.push(item);
        } else {
            groups.push({ type: 'product', key: `item-${item.key}`, item });
        }
    });
    return groups;
};

export const buildOrderDetail = (orderId, tracking = {}, invoice = {}) => {
    const t = tracking || {};
    const inv = invoice || {};

    const rawItems = (Array.isArray(t.items) && t.items.length ? t.items : inv.items) || [];
    const items = rawItems.map(toItem);
    const groups = groupItems(items);

    const productCount = items.length;
    const subtotal = groups.reduce(
        (sum, g) => sum + (g.type === 'combo' ? g.price || g.items.reduce((s, i) => s + i.price, 0) : g.item.price),
        0
    );
    const gst = items.reduce((s, i) => s + i.gstAmount, 0);
    const shipping = toNumber(pick(inv, 'shippingFee'), items.reduce((s, i) => s + i.shipping, 0));
    const totalFromItems = items.reduce((s, i) => s + i.total, 0);
    const total = toNumber(pick(inv, 'totalAmount'), totalFromItems || subtotal + shipping);
    const diff = Math.round((total - subtotal - shipping) * 100) / 100;

    const history = (Array.isArray(t.history) ? t.history : []).map((h, i) => ({
        key: `${h.status}-${h.updated_at}-${i}`,
        status: h.status,
        label: h.label,
        at: h.updated_at,
        remarks: h.remarks,
        source: h.source,
    }));

    const payphi = inv.payphiResponse || null;

    return {
        orderId: pick(t, 'order_id') || pick(inv, 'orderId') || orderId,
        status: pick(t, 'current_status') || pick(inv, 'status') || 'PENDING',
        orderTime: pick(inv, 'orderTime') || history[0]?.at,
        items,
        groups,
        productCount,
        summary: { subtotal, shipping, gst, total, diff },
        payment: {
            mode: pick(inv, 'paymentMode'),
            status: pick(inv, 'paymentStatus'),
            method: pick(payphi, 'payment_mode'),
            txnId: pick(payphi, 'txn_id'),
            authId: pick(payphi, 'txn_auth_id'),
            reference: pick(payphi, 'order_id'),
            amount: pick(payphi, 'amount'),
            paidOn: pick(payphi, 'paidOn', 'created_at'),
            gatewayStatus: pick(payphi, 'txn_resp_description', 'txn_status'),
        },
        customer: {
            id: pick(inv, 'userId') ?? pick(t.delivery_address, 'customerId'),
            name: pick(inv, 'customerName') || pick(t.delivery_address, 'name'),
            mobile: pick(inv, 'contact') || pick(t.delivery_address, 'phone'),
            email: pick(inv, 'email'),
        },
        deliveryAddress: t.delivery_address || inv.address || null,
        originAddress: inv.origin_address || null,
        shipment: {
            courier: pick(inv, 'courierName'),
            trackingId: pick(t, 'courier_tracking_id') || pick(inv, 'courierTrackingId'),
            invoiceNo: pick(inv, 'invoiceNo'),
            invoiceDate: pick(inv, 'invoiceDate'),
            pincode: pick(inv, 'shippingPincode'),
        },
        history,
    };
};

/** The normal forward flow shown in the progress bar. */
export const ORDER_FLOW = [
    { key: 'PLACED', label: 'Placed' },
    { key: 'IN_PROCESSING', label: 'Quality Check' },
    { key: 'PACKING', label: 'Packing' },
    { key: 'READY_TO_SHIP', label: 'Ready To Ship' },
    { key: 'SHIPPED', label: 'Shipped' },
    { key: 'OUT_FOR_DELIVERY', label: 'Out For Delivery' },
    { key: 'DELIVERED', label: 'Delivered' },
];

export const STATUS_LABELS = { IN_PROCESSING: 'Quality Check', PENDING: 'Payment Pending' };

/** Statuses that end the normal flow (shown as a banner instead of a step). */
export const TERMINAL = ['CANCELLED', 'RETURNED', 'PARTIALLY_RETURNED', 'NOT_DELIVERED', 'DELIVERY_FAILED', 'REFUNDED', 'RTO_IN_PROGRESS', 'RTO_DELIVERED'];

export const normStatus = (s) => String(s || '').trim().replace(/\s+/g, '_').toUpperCase();
