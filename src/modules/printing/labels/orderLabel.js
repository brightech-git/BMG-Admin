// Order labels in three BMG styles, as HTML for a 4 × 6 in sheet (384 × 576 CSS px).
// Every style carries the same content, in this order: delivery address, company address,
// customer details, order details, items, and our assurance, with a QR code for the order.
// Inter at 10 / 12 / 14 px only. Black on white only, so they print cleanly on thermal label printers.
//   const data = toLabelData(order, settings);
//   const html = orderLabelHtml(data, 'signature', { showValue: true, showItems: true, showAssurance: true });
import { normalizeOrder } from '../../orders/hooks/useOrderStatusFlow';
import { qrSvg } from '../lib/qr';

const esc = (v) =>
    String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

const clean = (v) => {
    const s = String(v ?? '').trim();
    return !s || s === 'N/A' || s === 'null' || s === 'undefined' ? '' : s;
};

const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const shortDate = (v) => {
    if (!v) return '';
    const d = v instanceof Date ? v : new Date(String(v).replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return String(v).slice(0, 10);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const titleCase = (s) =>
    String(s || '')
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

const PAYMENT_NAMES = { COD: 'Cash On Delivery', ONLINE: 'Online', RAZORPAY: 'Online', PAYPHI: 'Online', UPI: 'UPI', CARD: 'Card' };

/**
 * The FROM address: the order's own origin (warehouse) address from the invoice API when there is one,
 * else the one saved in Printer Setup. The store name always comes from Printer Setup.
 */
const senderFrom = (origin, saved = {}) => {
    let o = origin;
    if (typeof o === 'string') {
        try {
            o = JSON.parse(o);
        } catch {
            o = null;
        }
    }
    if (!o || typeof o !== 'object' || !clean(o.addressLine1 ?? o.addressLine)) return saved;
    return {
        ...saved,
        line1: clean(o.addressLine1 ?? o.addressLine),
        line2: clean(o.addressLine2),
        city: clean(o.city) || saved.city,
        state: clean(o.state) || saved.state,
        pincode: clean(o.pincode) || saved.pincode,
        phone: clean(o.phone) || saved.phone,
    };
};

/** Everything a label needs, from an order row or a tracking response. */
export const toLabelData = (raw = {}, settings = {}) => {
    const o = normalizeOrder(raw);
    const a = o.address || {};
    const items = (o.orderItems || []).map((i) => ({
        name: clean(i.product_name) || 'Item',
        qty: Number(i.quantity) || 1,
        price: Number(i.price) || 0,
        tag: clean(i.tagno),
    }));
    const mode = String(o.payment_mode || '').toUpperCase();
    // addressLine can hold line breaks typed by the customer.
    const street = [clean(a.addressLine), clean(a.locality)]
        .filter(Boolean)
        .join(', ')
        .replace(/\s*[\r\n]+\s*/g, ', ')
        .replace(/,\s*,/g, ',');
    const pieces = items.reduce((s, i) => s + i.qty, 0);
    const payStatus = clean(o.payment_status);
    return {
        orderId: clean(o.order_id),
        orderDate: shortDate(o.order_time),
        printedOn: shortDate(new Date()),
        status: titleCase(clean(o.status)),
        amount: o.total_amount || 0,
        cod: mode === 'COD',
        payment: PAYMENT_NAMES[mode] || titleCase(mode) || 'Online',
        paymentStatus: payStatus ? titleCase(payStatus) : '',
        awb: clean(raw.courierTrackingId ?? raw.courier_tracking_id ?? raw.trackingId),
        courier: clean(raw.courierName ?? raw.courier_name),
        invoiceNo: clean(raw.invoiceNo ?? raw.invoice_no),
        customer: {
            name: clean(o.user_name) || clean(a.name),
            phone: clean(o.contact) || clean(a.phone),
            email: clean(o.email),
        },
        to: {
            name: clean(a.name) || clean(o.user_name),
            company: clean(a.companyName),
            street,
            landmark: clean(a.landmark),
            city: clean(a.city),
            state: clean(a.state),
            pincode: clean(a.pincode) || clean(raw.pincode),
            phone: clean(a.phone) || clean(o.contact),
            altPhone: clean(a.alternatePhone),
        },
        items,
        pieces: pieces || items.length,
        sender: senderFrom(raw.originAddress ?? raw.origin_address, settings.sender),
        greeting: settings.greeting || '',
        assurances: (settings.assurances || []).map(clean).filter(Boolean),
        qrLink: clean(settings.qrLink),
    };
};

/** A filled-in order for the preview in Printer Setup. */
export const SAMPLE_ORDER = {
    orderId: 'ORD-8B6BEEDF',
    customerName: 'Priya Raman',
    contact: '9876543210',
    email: 'priya.raman@example.com',
    status: 'PACKING',
    paymentMode: 'ONLINE',
    paymentStatus: 'SUCCESS',
    totalAmount: 48250,
    orderTime: new Date().toISOString(),
    courierTrackingId: '7D139409151',
    courierName: 'DTDC',
    invoiceNo: 'INV-2026-0412',
    address: {
        name: 'Priya Raman',
        addressLine: '12, 3rd Cross Street, Anna Nagar East',
        locality: 'Anna Nagar',
        landmark: 'Near Tower Park',
        city: 'Chennai',
        state: 'Tamil Nadu',
        pincode: '600069',
        phone: '9876543210',
    },
    orderItems: [
        { productName: 'Gold Stud Earrings 22K', quantity: 1, price: 18250, tagno: 'GE10245' },
        { productName: 'Silver Anklet Pair', quantity: 1, price: 4500, tagno: 'SA20311' },
        { productName: 'Gold Chain 22K 18 In', quantity: 1, price: 25500, tagno: 'GC30988' },
    ],
};

/** What the QR holds: the tracking link when one is set, otherwise the order summary as text. */
export const qrText = (d, { showValue } = {}) => {
    if (d.qrLink) return d.qrLink.replace(/\{orderId\}/g, encodeURIComponent(d.orderId));
    return [
        d.sender.name || 'BMG Jewellers',
        `Order: ${d.orderId}`,
        d.orderDate && `Date: ${d.orderDate}`,
        d.customer.name && `Customer: ${d.customer.name}${d.customer.phone ? ` (${d.customer.phone})` : ''}`,
        d.to.pincode && `Ship To: ${[d.to.city, d.to.pincode].filter(Boolean).join(' - ')}`,
        `Items: ${d.pieces}`,
        showValue && `Value: Rs. ${Number(d.amount || 0).toLocaleString('en-IN')}`,
        `Payment: ${d.payment}`,
        d.awb && `AWB: ${d.awb}${d.courier ? ` (${d.courier})` : ''}`,
    ]
        .filter(Boolean)
        .join('\n');
};

const senderLine = (s) =>
    [clean(s.line1), clean(s.line2), [clean(s.city), clean(s.pincode)].filter(Boolean).join(' - '), clean(s.state)].filter(Boolean).join(', ');

const TICK = '<svg class="tick" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5.2" fill="none" stroke="#000" stroke-width="1.3"/><path d="M3.6 6.2l1.6 1.6 3.2-3.4" fill="none" stroke="#000" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const BASE_CSS = `
.lbl{box-sizing:border-box;width:384px;height:576px;background:#fff;color:#000;font-family:'Inter',Arial,Helvetica,sans-serif;font-size:10px;line-height:1.3;overflow:hidden;display:flex;flex-direction:column}
.lbl *{box-sizing:border-box;margin:0;padding:0}
.lbl .k{font-size:10px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.lbl .b{font-weight:700}
.lbl .mono{font-variant-numeric:tabular-nums;letter-spacing:.02em}
.lbl .one{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lbl .clamp2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lbl .qr svg{display:block}
.lbl table{width:100%;border-collapse:collapse}
.lbl .kv{display:flex;justify-content:space-between;gap:6px}
.lbl .kv span:first-child{color:#000;opacity:.75}
.lbl .tick{display:inline-block;width:10px;height:10px;margin-right:4px;vertical-align:-1px}
.lbl .box{display:inline-block;width:10px;height:10px;border:1.3px solid #000}
`;

/** Rows for the items table, with a "+N more" line when they do not fit. */
const itemRows = (d, max, { showValue, tags = true, check = false }) => {
    const rows = d.items.slice(0, max);
    const more = d.items.length - rows.length;
    const cols = 2 + (showValue ? 1 : 0) + (check ? 1 : 0);
    if (!rows.length) return `<tr><td colspan="${cols}" style="padding:6px 0;text-align:center">Items Are Listed On The Order</td></tr>`;
    return (
        rows
            .map(
                (i) => `<tr>
  <td style="padding:3px 0;vertical-align:top;max-width:0;width:100%"><div class="b one">${esc(i.name)}</div>${tags && i.tag ? `<div class="mono" style="font-size:10px">Tag ${esc(i.tag)}</div>` : ''}</td>
  <td style="padding:3px 6px;vertical-align:top;text-align:center;white-space:nowrap">× ${i.qty}</td>
  ${showValue ? `<td style="padding:3px 0;vertical-align:top;text-align:right;white-space:nowrap">${esc(money(i.price))}</td>` : ''}
  ${check ? `<td style="padding:3px 0 3px 6px;vertical-align:top;text-align:right"><span class="box"></span></td>` : ''}
</tr>`
            )
            .join('') + (more > 0 ? `<tr><td colspan="${cols}" style="padding:2px 0;font-size:10px">+ ${more} More Item${more > 1 ? 's' : ''} In This Order</td></tr>` : '')
    );
};

const addressHtml = (to, { nameSize = 14 } = {}) => `
  <div class="b" style="font-size:${nameSize}px;line-height:1.15">${esc(to.name)}</div>
  ${to.company ? `<div class="one">${esc(to.company)}</div>` : ''}
  <div class="clamp2">${esc(to.street)}</div>
  ${to.landmark ? `<div class="one">Near ${esc(to.landmark.replace(/^near\s+/i, ''))}</div>` : ''}
  <div class="one">${esc([to.city, to.state].filter(Boolean).join(', '))}</div>`;

/* ── Signature: brand header, address first, then details, items and assurance ── */
const signature = (d, opt) => {
    const s = d.sender;
    return `
<style>${BASE_CSS}
.sg{border:1.5px solid #000;border-radius:10px;padding:0 12px}
.sg .hd{display:flex;justify-content:space-between;align-items:flex-end;padding:10px 0 7px;border-bottom:3px double #000}
.sg .sec{padding:7px 0;border-bottom:1px solid #000}
.sg .pin{display:inline-block;border:1.5px solid #000;border-radius:5px;padding:1px 6px;font-size:14px;font-weight:800;letter-spacing:.06em;margin-top:3px}
</style>
<div class="lbl sg">
  <div class="hd">
    <div>
      <div style="font-size:14px;font-weight:800;letter-spacing:.24em">${esc(String(s.name || 'BMG Jewellers').toUpperCase())}</div>
      <div class="k" style="margin-top:2px;letter-spacing:.2em">Order Label</div>
    </div>
    <div style="text-align:right">
      <div class="k">Order Date</div>
      <div class="b" style="font-size:10px">${esc(d.orderDate)}</div>
    </div>
  </div>

  <div class="sec" style="display:flex;gap:10px">
    <div style="flex:1;min-width:0">
      <div class="k" style="margin-bottom:2px">Deliver To</div>
      ${addressHtml(d.to, { nameSize: 14 })}
      <div style="display:flex;align-items:center;gap:8px">
        <span class="pin">${esc(d.to.pincode || '——')}</span>
        <span class="b">${esc(d.to.phone)}</span>
      </div>
    </div>
    <div style="text-align:center">
      <div class="qr">${qrSvg(qrText(d, opt), { size: 96 })}</div>
      <div class="k" style="margin-top:1px">Scan For Order</div>
    </div>
  </div>

  <div class="sec">
    <div class="k" style="margin-bottom:1px">From</div>
    <div class="clamp2"><b>${esc(s.name)}</b>, ${esc(senderLine(s))}</div>
    ${clean(s.phone) || clean(s.gstin) ? `<div class="one">${clean(s.phone) ? `Ph: ${esc(s.phone)}` : ''}${clean(s.phone) && clean(s.gstin) ? ' · ' : ''}${clean(s.gstin) ? `GSTIN: ${esc(s.gstin)}` : ''}</div>` : ''}
  </div>

  <div class="sec" style="display:flex;gap:12px">
    <div style="flex:1;min-width:0">
      <div class="k" style="margin-bottom:2px">Customer</div>
      <div class="b one">${esc(d.customer.name)}</div>
      <div class="one">${esc(d.customer.phone)}</div>
      ${d.customer.email ? `<div class="one">${esc(d.customer.email)}</div>` : ''}
    </div>
    <div style="flex:1.15;min-width:0">
      <div class="k" style="margin-bottom:2px">Order</div>
      <div class="kv"><span>Order ID</span><b class="mono">${esc(d.orderId)}</b></div>
      <div class="kv"><span>Payment</span><b>${esc(d.payment)}${d.paymentStatus && !d.cod ? ` · ${esc(d.paymentStatus)}` : ''}</b></div>
      ${d.invoiceNo ? `<div class="kv"><span>Invoice</span><b>${esc(d.invoiceNo)}</b></div>` : ''}
      ${d.awb ? `<div class="kv"><span>${esc(d.courier || 'AWB')}</span><b class="mono">${esc(d.awb)}</b></div>` : ''}
    </div>
  </div>

  ${
      opt.showItems
          ? `<div class="sec" style="flex:1;min-height:0;overflow:hidden">
    <div class="kv" style="margin-bottom:2px"><span class="k" style="opacity:1">Items In This Box</span><span class="k" style="opacity:1">${d.pieces} Pc${d.pieces === 1 ? '' : 's'}</span></div>
    <table>${itemRows(d, 6, opt)}</table>
    ${opt.showValue ? `<div class="kv" style="border-top:1px dashed #000;margin-top:3px;padding-top:3px"><b>Order Total</b><b style="font-size:12px">${esc(money(d.amount))}</b></div>` : ''}
  </div>`
          : `<div style="flex:1"></div>`
  }

  ${
      opt.showAssurance && d.assurances.length
          ? `<div class="sec">
    <div class="k" style="margin-bottom:3px">Our Assurance</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px">${d.assurances
        .slice(0, 4)
        .map((a) => `<div class="one">${TICK}${esc(a)}</div>`)
        .join('')}</div>
  </div>`
          : ''
  }

  <div style="padding:6px 0 8px;text-align:center;font-style:italic;font-size:10px" class="clamp2">${esc(d.greeting)}</div>
</div>`;
};

/* ── Classic: boxed grid, inverse header ── */
const classic = (d, opt) => {
    const s = d.sender;
    return `
<style>${BASE_CSS}
.cl{border:2px solid #000}
.cl .hd{background:#000;color:#fff;padding:8px 10px;display:flex;justify-content:space-between;align-items:center}
.cl .row{display:flex;border-bottom:1.5px solid #000}
.cl .c{padding:6px 9px;min-width:0}
.cl .vr{border-left:1.5px solid #000}
.cl .badge{border:1.2px solid #000;border-radius:4px;padding:2px 5px;font-size:10px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
</style>
<div class="lbl cl">
  <div class="hd">
    <div style="font-size:14px;font-weight:800;letter-spacing:.2em">${esc(String(s.name || 'BMG Jewellers').toUpperCase())}</div>
    <div style="text-align:right;font-size:10px"><div class="mono b" style="font-size:12px">${esc(d.orderId)}</div><div>${esc(d.orderDate)}</div></div>
  </div>

  <div class="row">
    <div class="c" style="flex:1">
      <div class="k" style="margin-bottom:2px">Ship To</div>
      ${addressHtml(d.to, { nameSize: 14 })}
      <div class="b">Ph: ${esc(d.to.phone)}${d.to.altPhone ? ` / ${esc(d.to.altPhone)}` : ''}</div>
    </div>
    <div class="c vr" style="width:104px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
      <div class="k">Pincode</div>
      <div style="font-size:14px;font-weight:800;line-height:1.1;letter-spacing:.02em">${esc(d.to.pincode || '——')}</div>
      <div class="one" style="max-width:90px">${esc(d.to.city)}</div>
    </div>
  </div>

  <div class="row">
    <div class="c" style="flex:1">
      <div class="k" style="margin-bottom:1px">From</div>
      <div class="b one">${esc(s.name)}</div>
      <div class="clamp2" style="font-size:10px">${esc(senderLine(s))}${clean(s.phone) ? ` · Ph: ${esc(s.phone)}` : ''}</div>
    </div>
  </div>

  <div class="row">
    <div class="c" style="flex:1">
      <div class="k" style="margin-bottom:2px">Customer</div>
      <div class="b one">${esc(d.customer.name)}</div>
      <div class="one">${esc(d.customer.phone)}</div>
      ${d.customer.email ? `<div class="one" style="font-size:10px">${esc(d.customer.email)}</div>` : ''}
    </div>
    <div class="c vr" style="flex:1.2">
      <div class="k" style="margin-bottom:2px">Order</div>
      <div class="kv"><span>Payment</span><b>${esc(d.payment)}</b></div>
      ${d.paymentStatus && !d.cod ? `<div class="kv"><span>Status</span><b>${esc(d.paymentStatus)}</b></div>` : ''}
      ${d.invoiceNo ? `<div class="kv"><span>Invoice</span><b>${esc(d.invoiceNo)}</b></div>` : ''}
      ${d.awb ? `<div class="kv"><span>${esc(d.courier || 'AWB')}</span><b class="mono">${esc(d.awb)}</b></div>` : ''}
    </div>
  </div>

  <div class="row" style="flex:1;min-height:0">
    <div class="c" style="flex:1;overflow:hidden">
      ${
          opt.showItems
              ? `<div class="k" style="margin-bottom:2px">Items (${d.pieces})</div><table>${itemRows(d, 4, opt)}</table>
      ${opt.showValue ? `<div class="kv" style="border-top:1px solid #000;margin-top:3px;padding-top:3px"><b>Total</b><b>${esc(money(d.amount))}</b></div>` : ''}`
              : `<div class="k">Contents</div><div>Jewellery · ${d.pieces} Pc${d.pieces === 1 ? '' : 's'}</div>`
      }
    </div>
    <div class="c vr" style="width:104px;display:flex;flex-direction:column;align-items:center;justify-content:center">
      <div class="qr">${qrSvg(qrText(d, opt), { size: 86 })}</div>
      <div class="k" style="margin-top:2px">Scan Me</div>
    </div>
  </div>

  ${
      opt.showAssurance && d.assurances.length
          ? `<div style="padding:6px 8px 7px">
    <div class="k" style="margin-bottom:3px;text-align:center">Our Assurance</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px">${d.assurances
        .slice(0, 4)
        .map((a) => `<div class="badge">${TICK}${esc(a)}</div>`)
        .join('')}</div>
  </div>`
          : ''
  }
</div>`;
};

/* ── Compact: big QR and an item checklist for the packing counter ── */
const compact = (d, opt) => {
    const s = d.sender;
    return `
<style>${BASE_CSS}
.cp{border:1.5px solid #000;padding:10px 12px}
.cp .sec{padding:6px 0;border-top:1px solid #000}
.cp .sign{flex:1;border:1.2px solid #000;border-radius:4px;padding:3px 5px;height:34px;display:flex;flex-direction:column;justify-content:space-between}
</style>
<div class="lbl cp">
  <div style="display:flex;gap:10px;align-items:flex-start;padding-bottom:7px">
    <div class="qr">${qrSvg(qrText(d, opt), { size: 128 })}</div>
    <div style="flex:1;min-width:0">
      <div class="k">${esc(s.name || 'BMG Jewellers')}</div>
      <div class="mono" style="font-size:14px;font-weight:800;line-height:1.15;margin-top:2px;word-break:break-all">${esc(d.orderId)}</div>
      <div style="margin-top:4px" class="kv"><span>Ordered</span><b>${esc(d.orderDate)}</b></div>
      <div class="kv"><span>Payment</span><b>${esc(d.payment)}</b></div>
      ${opt.showValue ? `<div class="kv"><span>Value</span><b>${esc(money(d.amount))}</b></div>` : ''}
      ${d.status ? `<div class="kv"><span>Status</span><b>${esc(d.status)}</b></div>` : ''}
      ${d.awb ? `<div class="kv"><span>AWB</span><b class="mono">${esc(d.awb)}</b></div>` : ''}
    </div>
  </div>

  <div class="sec" style="display:flex;gap:10px">
    <div style="flex:1.3;min-width:0">
      <div class="k" style="margin-bottom:1px">Deliver To</div>
      <div class="b one" style="font-size:12px">${esc(d.to.name)}</div>
      <div class="clamp2">${esc(d.to.street)}</div>
      <div class="one">${esc(d.to.city)}${d.to.pincode ? ` - <b>${esc(d.to.pincode)}</b>` : ''}</div>
    </div>
    <div style="flex:1;min-width:0">
      <div class="k" style="margin-bottom:1px">Customer</div>
      <div class="b one">${esc(d.customer.name)}</div>
      <div class="one">${esc(d.customer.phone)}</div>
      ${d.customer.email ? `<div class="one" style="font-size:10px">${esc(d.customer.email)}</div>` : ''}
    </div>
  </div>

  <div class="sec clamp2" style="font-size:10px"><span class="k">From</span> ${esc(s.name)}, ${esc(senderLine(s))}</div>

  <div class="sec" style="flex:1;min-height:0;overflow:hidden">
    <div class="kv" style="margin-bottom:2px"><span class="k" style="opacity:1">Pack These Items</span><span class="k" style="opacity:1">${d.pieces} Pc${d.pieces === 1 ? '' : 's'}</span></div>
    <table>${opt.showItems ? itemRows(d, 5, { ...opt, check: true }) : '<tr><td>Jewellery</td></tr>'}</table>
  </div>

  ${
      opt.showAssurance && d.assurances.length
          ? `<div class="sec" style="font-size:10px">${d.assurances
                .slice(0, 4)
                .map((a) => `<span style="white-space:nowrap;margin-right:8px">${TICK}${esc(a)}</span>`)
                .join('')}</div>`
          : ''
  }
  <div style="display:flex;gap:6px;padding-top:6px;border-top:1px solid #000">
    <div class="sign"><span class="k">Checked By</span><span style="font-size:10px">Sign / Time</span></div>
    <div class="sign"><span class="k">Packed By</span><span style="font-size:10px">Sign / Time</span></div>
    <div class="sign"><span class="k">Seal No</span><span style="font-size:10px">Wt ____ g</span></div>
  </div>
</div>`;
};

const BUILDERS = { signature, classic, compact };

/** Label HTML body (a fixed 384 × 576 px block) for one order. */
export const orderLabelHtml = (data, style = 'signature', options = {}) => {
    const build = BUILDERS[style] || signature;
    return build(data, {
        showValue: options.showValue !== false,
        showItems: options.showItems !== false,
        showAssurance: options.showAssurance !== false,
    });
};
