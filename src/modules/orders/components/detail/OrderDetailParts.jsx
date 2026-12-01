// Building blocks for the order detail page. Theme tokens only, so all themes and dark mode work.
import { useState } from 'react';
import {
    Building2, Check, ChevronDown, Copy, CreditCard, Gem, History, Layers3, Mail, MapPin,
    Phone, Receipt, Truck, User, Warehouse,
} from 'lucide-react';
import { cn } from '../../../../utils/cn';
import { formatAmount, formatDate, formatDateTime, formatLabel, formatWeight, toNumber } from '../../../../utils/format';
import { ProductImage } from '../../../../components/ui/ProductImage';
import { getStatusMeta } from '../../constants/statusMeta';
import { ORDER_FLOW, STATUS_LABELS, TERMINAL, normStatus } from './orderDetailModel';

/* ---------------------------------------------------------------- shared */

const TONE = {
    neutral: 'bg-surface-muted text-secondaryText border-border',
    primary: 'bg-[var(--primary-soft)] text-[var(--primary-color)] border-[var(--primary-subtle)]',
    success: 'bg-[color-mix(in_srgb,var(--success-color)_12%,transparent)] text-[var(--success-color)] border-[color-mix(in_srgb,var(--success-color)_28%,transparent)]',
    warning: 'bg-[color-mix(in_srgb,var(--warning-color)_14%,transparent)] text-[var(--warning-color)] border-[color-mix(in_srgb,var(--warning-color)_30%,transparent)]',
    danger: 'bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)] border-[color-mix(in_srgb,var(--error-color)_28%,transparent)]',
    info: 'bg-[color-mix(in_srgb,var(--info-color)_12%,transparent)] text-[var(--info-color)] border-[color-mix(in_srgb,var(--info-color)_28%,transparent)]',
};

const ACRONYMS = ['UPI', 'COD', 'NEFT', 'IMPS', 'RTGS', 'EMI', 'GST', 'ID'];
/** formatLabel that keeps payment acronyms upper case: "upi" -> "UPI", "net_banking" -> "Net Banking". */
export const niceLabel = (v) =>
    formatLabel(v)
        .split(' ')
        .map((w) => (ACRONYMS.includes(w.toUpperCase()) ? w.toUpperCase() : w))
        .join(' ');

export const statusLabel = (s) => STATUS_LABELS[normStatus(s)] || getStatusMeta(s).label;

export const Pill = ({ tone = 'neutral', icon: Icon, dot, children, className }) => (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-solid px-2 py-0.5 text-xs font-medium', TONE[tone] || TONE.neutral, className)}>
        {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
        {Icon && <Icon className="h-3 w-3" />}
        {children}
    </span>
);

export const StatusPill = ({ status }) => {
    const m = getStatusMeta(status);
    return <Pill tone={m.tone} icon={m.icon}>{statusLabel(status)}</Pill>;
};

const paymentTone = (s) => {
    const v = normStatus(s);
    if (['SUCCESS', 'PAID', 'SUC', 'COMPLETED', 'CAPTURED'].includes(v)) return 'success';
    if (['FAILED', 'FAILURE', 'CANCELLED', 'REFUNDED'].includes(v)) return 'danger';
    return 'warning';
};
export const PaymentPill = ({ status }) => (status ? <Pill tone={paymentTone(status)} dot>{formatLabel(status)}</Pill> : null);

/** Card with an icon tile, title and optional actions. */
export const Panel = ({ icon: Icon, title, subtitle, actions, children, className, bodyClassName }) => (
    <section className={cn('overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.08)]', className)}>
        <header className="flex items-center justify-between gap-[12px] border-b border-border px-[16px] py-[12px]">
            <div className="flex min-w-0 items-center gap-2.5">
                {Icon && (
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary-color)]">
                        <Icon className="h-4 w-4" />
                    </span>
                )}
                <div className="min-w-0">
                    <h3 className="m-0 truncate text-sm font-semibold text-primaryText">{title}</h3>
                    {subtitle && <p className="m-0 truncate text-xs text-mutedText">{subtitle}</p>}
                </div>
            </div>
            {actions}
        </header>
        <div className={cn('p-[16px]', bodyClassName)}>{children}</div>
    </section>
);

/** Label on the left, value on the right. */
export const InfoRow = ({ label, children, strong, mono }) => (
    <div className="flex items-start justify-between gap-[16px] py-1.5">
        <span className="shrink-0 text-xs text-mutedText">{label}</span>
        <span className={cn('min-w-0 break-all text-right text-xs text-primaryText', strong && 'font-semibold', mono && 'font-mono')}>
            {children === undefined || children === null || children === '' ? <span className="text-mutedText">—</span> : children}
        </span>
    </div>
);

export const CopyButton = ({ value, label = 'Copy' }) => {
    const [done, setDone] = useState(false);
    if (!value) return null;
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(String(value));
            setDone(true);
            setTimeout(() => setDone(false), 1500);
        } catch {
            /* clipboard blocked: nothing to do */
        }
    };
    return (
        <button
            type="button"
            onClick={copy}
            title={done ? 'Copied' : label}
            aria-label={label}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-mutedText transition hover:bg-surface-muted hover:text-[var(--primary-color)]"
        >
            {done ? <Check className="h-3.5 w-3.5 text-[var(--success-color)]" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
    );
};

/* ---------------------------------------------------------------- progress */

export const OrderProgress = ({ status }) => {
    const current = normStatus(status);
    if (TERMINAL.includes(current) || current === 'PENDING') {
        const m = getStatusMeta(current);
        const Icon = m.icon;
        const tone = current === 'PENDING' ? 'warning' : m.tone;
        return (
            <div className={cn('flex items-center gap-[12px] rounded-2xl border border-solid px-[16px] py-[12px]', TONE[tone])}>
                <Icon className="h-5 w-5 shrink-0" />
                <div>
                    <p className="m-0 text-sm font-semibold">{statusLabel(current)}</p>
                    <p className="m-0 text-xs opacity-80">
                        {current === 'PENDING' ? 'Payment Is Not Confirmed Yet For This Order.' : 'This Order Is Out Of The Normal Delivery Flow.'}
                    </p>
                </div>
            </div>
        );
    }
    const idx = Math.max(0, ORDER_FLOW.findIndex((s) => s.key === current));
    const pct = (idx / (ORDER_FLOW.length - 1)) * 100;
    return (
        <div className="rounded-2xl border border-border bg-surface px-[16px] py-[16px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="relative mx-[36px] hidden sm:block">
                <div className="absolute left-0 right-0 top-[13px] h-[2px] rounded-full bg-[var(--border-color)]" />
                <div className="absolute left-0 top-[13px] h-[2px] rounded-full bg-[var(--primary-color)] transition-all duration-500" style={{ width: `${pct}%` }} />
                <ol className="relative m-0 flex list-none justify-between p-0">
                    {ORDER_FLOW.map((s, i) => {
                        const done = i < idx;
                        const active = i === idx;
                        return (
                            <li key={s.key} className="flex w-0 flex-col items-center">
                                <span
                                    className={cn(
                                        'flex h-7 w-7 items-center justify-center rounded-full border-2 border-solid text-xs font-semibold transition',
                                        done && 'border-[var(--primary-color)] bg-[var(--primary-color)] text-white',
                                        active && 'border-[var(--primary-color)] bg-surface text-[var(--primary-color)] ring-4 ring-[var(--primary-soft)]',
                                        !done && !active && 'border-[var(--border-color)] bg-surface text-mutedText'
                                    )}
                                >
                                    {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                                </span>
                                <span className={cn('mt-2 whitespace-nowrap text-xs', active ? 'font-semibold text-primaryText' : done ? 'text-secondaryText' : 'text-mutedText')}>
                                    {s.label}
                                </span>
                            </li>
                        );
                    })}
                </ol>
            </div>
            {/* Phone: one line with the current step */}
            <div className="sm:hidden">
                <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-primaryText">{ORDER_FLOW[idx].label}</span>
                    <span className="text-mutedText">Step {idx + 1} Of {ORDER_FLOW.length}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--border-color)]">
                    <div className="h-full rounded-full bg-[var(--primary-color)]" style={{ width: `${Math.max(pct, 6)}%` }} />
                </div>
            </div>
        </div>
    );
};

/* ---------------------------------------------------------------- items */

const Chip = ({ children }) => (
    <span className="inline-flex items-center rounded-md bg-surface-muted px-1.5 py-0.5 text-xs text-secondaryText">{children}</span>
);

const hasWt = (v) => v !== undefined && v !== null && toNumber(v) > 0;

const ItemLine = ({ item, inCombo }) => (
    <div className="flex items-start gap-[12px] py-[12px]">
        <ProductImage src={item.image} alt={item.name} size="md" rounded="rounded-xl" />
        <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-[12px]">
                <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-semibold text-primaryText" title={item.name}>{item.name}</p>
                    <p className="m-0 mt-0.5 font-mono text-xs text-mutedText">
                        SKU {item.itemId ?? '—'}-{item.tagNo ?? '—'}
                    </p>
                </div>
                <div className="shrink-0 text-right">
                    <p className="m-0 text-sm font-semibold tabular-nums text-primaryText">{formatAmount(item.price)}</p>
                    {item.qty > 1 && <p className="m-0 text-xs text-mutedText">Qty {item.qty}</p>}
                </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
                {hasWt(item.netWt) && <Chip>Net Wt {formatWeight(item.netWt)}</Chip>}
                {hasWt(item.grsWt) && <Chip>Gross Wt {formatWeight(item.grsWt)}</Chip>}
                {item.gstPer > 0 && <Chip>GST {item.gstPer}%</Chip>}
                {item.sno && <Chip>S.No {item.sno}</Chip>}
                {!inCombo && item.shipping > 0 && <Chip>Shipping {formatAmount(item.shipping)}</Chip>}
            </div>
        </div>
    </div>
);

const ComboGroup = ({ group }) => {
    const [open, setOpen] = useState(true);
    return (
        <div className="my-[12px] overflow-hidden rounded-xl border border-[var(--primary-subtle)] bg-[color-mix(in_srgb,var(--primary-soft)_45%,transparent)]">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="flex w-full items-center gap-[12px] px-[12px] py-2.5 text-left"
            >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-color)] text-white">
                    <Layers3 className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-primaryText">{group.name}</span>
                        <Pill tone="primary">Combo</Pill>
                    </div>
                    <p className="m-0 text-xs text-mutedText">
                        {group.code ? `#${group.code} · ` : ''}{group.items.length} {group.items.length === 1 ? 'Product' : 'Products'} · Qty {group.qty}
                    </p>
                </div>
                <span className="text-sm font-semibold tabular-nums text-[var(--primary-color)]">{formatAmount(group.price)}</span>
                <ChevronDown className={cn('h-4 w-4 text-mutedText transition', open && 'rotate-180')} />
            </button>
            {open && (
                <div className="divide-y divide-[var(--border-color)] border-t border-[var(--primary-subtle)] bg-surface px-[12px]">
                    {group.items.map((it) => <ItemLine key={it.key} item={it} inCombo />)}
                </div>
            )}
        </div>
    );
};

export const ItemsPanel = ({ groups, count }) => (
    <Panel icon={Gem} title={`Items (${count})`} bodyClassName="py-0">
        {groups.length === 0 ? (
            <p className="m-0 py-[20px] text-center text-xs text-mutedText">No Items Found For This Order</p>
        ) : (
            <div className="divide-y divide-[var(--border-color)]">
                {groups.map((g) => (g.type === 'combo' ? <ComboGroup key={g.key} group={g} /> : <ItemLine key={g.key} item={g.item} />))}
            </div>
        )}
    </Panel>
);

/* ---------------------------------------------------------------- summary & payment */

export const SummaryPanel = ({ summary, productCount }) => {
    const { subtotal, shipping, gst, total, diff } = summary;
    const gstIsExtra = gst > 0 && Math.abs(diff - gst) < 1;
    const other = gstIsExtra ? 0 : diff;
    return (
        <Panel icon={Receipt} title="Order Summary" subtitle={`${productCount} ${productCount === 1 ? 'Product' : 'Products'}`}>
            <InfoRow label="Subtotal">{formatAmount(subtotal)}</InfoRow>
            {gstIsExtra && <InfoRow label="GST">{formatAmount(gst)}</InfoRow>}
            <InfoRow label="Shipping Fee">{shipping > 0 ? formatAmount(shipping) : <Pill tone="success">Free</Pill>}</InfoRow>
            {Math.abs(other) >= 0.5 && <InfoRow label={other > 0 ? 'Other Charges' : 'Discount'}>{other > 0 ? formatAmount(other) : `− ${formatAmount(Math.abs(other))}`}</InfoRow>}
            <div className="mt-2 flex items-center justify-between rounded-xl bg-[var(--primary-soft)] px-[12px] py-2.5">
                <span className="text-sm font-semibold text-primaryText">Total</span>
                <span className="text-sm font-bold tabular-nums text-[var(--primary-color)]">{formatAmount(total)}</span>
            </div>
            {gst > 0 && !gstIsExtra && <p className="m-0 mt-2 text-right text-xs text-mutedText">Includes GST {formatAmount(gst)}</p>}
        </Panel>
    );
};

export const PaymentPanel = ({ payment }) => (
    <Panel icon={CreditCard} title="Payment Information" actions={<PaymentPill status={payment.status} />}>
        <InfoRow label="Mode" strong>{payment.mode ? (normStatus(payment.mode) === 'COD' ? 'Cash On Delivery' : niceLabel(payment.mode)) : null}</InfoRow>
        {payment.method && <InfoRow label="Method">{niceLabel(payment.method)}</InfoRow>}
        <InfoRow label="Status">{payment.status ? formatLabel(payment.status) : null}</InfoRow>
        {payment.txnId && (
            <InfoRow label="Transaction ID" mono>
                <span className="inline-flex items-center gap-1">{payment.txnId}<CopyButton value={payment.txnId} label="Copy Transaction ID" /></span>
            </InfoRow>
        )}
        {payment.authId && <InfoRow label="Auth ID" mono>{payment.authId}</InfoRow>}
        {payment.gatewayStatus && <InfoRow label="Gateway Response">{payment.gatewayStatus}</InfoRow>}
        {payment.paidOn && <InfoRow label="Paid On">{formatDateTime(payment.paidOn)}</InfoRow>}
        {payment.amount !== undefined && <InfoRow label="Amount" strong>{formatAmount(payment.amount)}</InfoRow>}
    </Panel>
);

export const CustomerPanel = ({ customer }) => (
    <Panel icon={User} title="Customer Details">
        <div className="mb-[12px] flex items-center gap-[12px]">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary-color)] text-sm font-semibold text-white">
                {String(customer.name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
            </span>
            <div className="min-w-0">
                <p className="m-0 truncate text-sm font-semibold text-primaryText">{customer.name || '—'}</p>
                {customer.id !== undefined && <p className="m-0 text-xs text-mutedText">User ID {customer.id}</p>}
            </div>
        </div>
        {customer.mobile && (
            <a href={`tel:${customer.mobile}`} className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-xs text-secondaryText no-underline hover:text-[var(--primary-color)]">
                <Phone className="h-3.5 w-3.5" /> {customer.mobile}
            </a>
        )}
        {customer.email && (
            <a href={`mailto:${customer.email}`} className="flex items-center gap-2 break-all rounded-lg px-1 py-1.5 text-xs text-secondaryText no-underline hover:text-[var(--primary-color)]">
                <Mail className="h-3.5 w-3.5 shrink-0" /> {customer.email}
            </a>
        )}
    </Panel>
);

export const ShipmentPanel = ({ shipment }) => (
    <Panel icon={Truck} title="Shipment">
        <InfoRow label="Courier">{shipment.courier}</InfoRow>
        <InfoRow label="Tracking ID" mono>
            {shipment.trackingId ? (
                <span className="inline-flex items-center gap-1">{shipment.trackingId}<CopyButton value={shipment.trackingId} label="Copy Tracking ID" /></span>
            ) : null}
        </InfoRow>
        <InfoRow label="Invoice No" mono>{shipment.invoiceNo}</InfoRow>
        <InfoRow label="Invoice Date">{shipment.invoiceDate ? formatDate(shipment.invoiceDate) : null}</InfoRow>
    </Panel>
);

/* ---------------------------------------------------------------- addresses */

const addressLines = (a = {}) =>
    [
        a.addressLine || [a.addressLine1, a.addressLine2].filter(Boolean).join(', '),
        [a.locality, a.landmark].filter(Boolean).join(', '),
        [a.city, a.state].filter(Boolean).join(', ') + (a.pincode ? ` – ${a.pincode}` : ''),
        a.country,
    ].filter((l) => l && l.trim());

export const AddressPanel = ({ title, address, icon = MapPin, emptyText = 'No Address On This Order' }) => (
    <Panel icon={icon} title={title} className="h-full">
        {!address ? (
            <p className="m-0 text-xs text-mutedText">{emptyText}</p>
        ) : (
            <div className="space-y-1.5">
                <p className="m-0 text-sm font-semibold text-primaryText">{address.name || '—'}</p>
                {address.companyName && (
                    <p className="m-0 flex items-center gap-1.5 text-xs text-secondaryText"><Building2 className="h-3.5 w-3.5" />{address.companyName}</p>
                )}
                {(address.phone || address.alternatePhone) && (
                    <p className="m-0 flex items-center gap-1.5 text-xs text-secondaryText">
                        <Phone className="h-3.5 w-3.5" />
                        {[address.phone, address.alternatePhone].filter(Boolean).join(' / ')}
                    </p>
                )}
                <div className="pt-1 text-xs leading-relaxed text-secondaryText">
                    {addressLines(address).map((l) => <p key={l} className="m-0">{l}</p>)}
                </div>
                {address.gstNumber && (
                    <p className="m-0 pt-1 text-xs text-secondaryText">
                        <span className="text-mutedText">GSTIN </span><span className="font-mono">{address.gstNumber}</span>
                    </p>
                )}
            </div>
        )}
    </Panel>
);

export const OriginIcon = Warehouse;

/* ---------------------------------------------------------------- timeline */

const sourceLabel = (s) => {
    const v = normStatus(s);
    if (v === 'DB') return 'BMG';
    return v || null;
};

export const TimelinePanel = ({ history }) => (
    <Panel icon={History} title="Order Timeline" subtitle={history.length ? `${history.length} ${history.length === 1 ? 'Update' : 'Updates'}` : undefined}>
        {history.length === 0 ? (
            <p className="m-0 text-xs text-mutedText">No Status Updates Yet</p>
        ) : (
            <ol className="relative m-0 list-none p-0">
                {history.map((h, i) => {
                    const m = getStatusMeta(h.status);
                    const Icon = m.icon;
                    const last = i === history.length - 1;
                    return (
                        <li key={h.key} className="relative flex gap-[12px] pb-[16px] last:pb-0">
                            {!last && <span className="absolute left-[13px] top-7 bottom-0 w-px bg-[var(--border-color)]" />}
                            <span
                                className={cn(
                                    'relative z-[1] inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-solid',
                                    last ? 'border-[var(--primary-color)] bg-[var(--primary-color)] text-white ring-4 ring-[var(--primary-soft)]' : TONE[m.tone]
                                )}
                            >
                                <Icon className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <span className="text-sm font-semibold text-primaryText">{statusLabel(h.status) || formatLabel(h.label)}</span>
                                    {sourceLabel(h.source) && <Pill tone={sourceLabel(h.source) === 'DTDC' ? 'info' : 'neutral'}>{sourceLabel(h.source)}</Pill>}
                                    {last && <Pill tone="primary">Latest</Pill>}
                                </div>
                                <p className="m-0 mt-0.5 text-xs text-mutedText">{formatDateTime(h.at)}</p>
                                {h.remarks && <p className="m-0 mt-1 text-xs text-secondaryText">{h.remarks}</p>}
                            </div>
                        </li>
                    );
                })}
            </ol>
        )}
    </Panel>
);


