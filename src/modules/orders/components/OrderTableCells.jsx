// Shared columns and cells for every order table (all orders, by status, by date),
// so the column order and look stay the same everywhere.
import { Ban, Banknote, Bell, Copy, CreditCard, Eye, Phone, RefreshCw, Tag } from 'lucide-react';
import { CANCELLABLE, NEXT_STATUS } from '../hooks/useOrderStatusFlow';
import { cn } from '../../../utils/cn';
import { formatAmount, formatDate, formatTime, initials } from '../../../utils/format';
import { getStatusMeta } from '../constants/statusMeta';

/** Column order: S.No, Order ID, Order date, Amount, Name, Mobile, Status, Payment mode, Actions. */
export const ORDER_COLUMNS = [
    { key: 'sno', label: 'S.No', align: 'center', width: 56 },
    { key: 'orderId', label: 'Order ID', align: 'left' },
    { key: 'orderDate', label: 'Order Date', align: 'left' },
    { key: 'amount', label: 'Amount', align: 'right' },
    { key: 'name', label: 'Name', align: 'left' },
    { key: 'mobile', label: 'Mobile', align: 'left' },
    { key: 'status', label: 'Status', align: 'center' },
    { key: 'paymentMode', label: 'Payment Mode', align: 'center' },
    { key: 'actions', label: 'Actions', align: 'center' },
];

const blank = (v) => v === undefined || v === null || v === '' || v === 'N/A';

/** Reads the same fields whatever shape the API sends (camelCase or snake_case). */
export const toOrderRow = (o = {}) => ({
    orderId: o.orderId ?? o.order_id ?? o.id,
    orderTime: o.orderTime ?? o.order_time ?? o.date,
    amount: o.totalAmount ?? o.total_amount ?? o.amount,
    name: o.customerName ?? o.user_name ?? o.address?.name,
    mobile: o.contact ?? o.address?.phone,
    status: o.status,
    paymentMode: o.paymentMode ?? o.payment_mode,
});

const Dash = () => <span className="text-xs text-mutedText">—</span>;

const TONE_CLASS = {
    neutral: 'bg-surface-muted text-secondaryText border-border',
    primary: 'bg-[var(--primary-soft)] text-[var(--primary-color)] border-[var(--primary-subtle)]',
    success: 'bg-[color-mix(in_srgb,var(--success-color)_12%,transparent)] text-[var(--success-color)] border-[color-mix(in_srgb,var(--success-color)_28%,transparent)]',
    warning: 'bg-[color-mix(in_srgb,var(--warning-color)_14%,transparent)] text-[var(--warning-color)] border-[color-mix(in_srgb,var(--warning-color)_30%,transparent)]',
    danger: 'bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)] border-[color-mix(in_srgb,var(--error-color)_28%,transparent)]',
    info: 'bg-[color-mix(in_srgb,var(--info-color)_12%,transparent)] text-[var(--info-color)] border-[color-mix(in_srgb,var(--info-color)_28%,transparent)]',
};

const Pill = ({ tone, icon: Icon, children, onClick, title }) => {
    const Tag = onClick ? 'button' : 'span';
    return (
        <Tag
            type={onClick ? 'button' : undefined}
            onClick={onClick}
            title={title}
            className={cn(
                'inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-solid px-2 py-0.5 text-xs font-medium',
                TONE_CLASS[tone] || TONE_CLASS.neutral,
                onClick && 'cursor-pointer transition hover:brightness-95',
            )}
        >
            {Icon && <Icon className="h-3 w-3 shrink-0" />}
            {children}
        </Tag>
    );
};

export const OrderStatusBadge = ({ status, onClick }) => {
    if (blank(status)) return <Dash />;
    const m = getStatusMeta(status);
    return <Pill tone={m.tone} icon={m.icon} onClick={onClick} title={onClick ? 'Change Status' : undefined}>{m.label}</Pill>;
};

export const PaymentModeBadge = ({ mode }) => {
    if (blank(mode) || String(mode).toLowerCase() === 'payment') return <Dash />;
    const cod = String(mode).trim().toUpperCase() === 'COD';
    return (
        <Pill tone={cod ? 'warning' : 'success'} icon={cod ? Banknote : CreditCard}>
            {cod ? 'COD' : getStatusMeta(mode).label}
        </Pill>
    );
};

const ACTION_TONES = {
    default: 'border-border bg-surface text-secondaryText hover:border-[var(--primary-color)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary-color)]',
    primary: 'border-[var(--primary-subtle)] bg-[var(--primary-soft)] text-[var(--primary-color)] hover:border-[var(--primary-color)]',
    danger: 'border-border bg-surface text-[var(--error-color)] hover:border-[var(--error-color)] hover:bg-[color-mix(in_srgb,var(--error-color)_10%,transparent)]',
};

/** Small square icon button with a tooltip, coloured by the theme. tone: default | primary | danger */
export const OrderActionButton = ({ icon: Icon, label, onClick, tone = 'default' }) => (
    <div className="group relative inline-flex">
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className={cn(
                'inline-flex h-7 w-7 items-center justify-center rounded-lg border border-solid transition',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                ACTION_TONES[tone] || ACTION_TONES.default,
            )}
        >
            <Icon className="h-3.5 w-3.5" />
        </button>
        <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-[var(--primary-text-color)] px-2 py-1 text-xs text-[var(--card-background-color)] opacity-0 shadow-sm transition group-hover:opacity-100">
            {label}
        </span>
    </div>
);

/**
 * Renders one order cell. `index` is the row's position on the page; `offset` is
 * page * pageSize so S.No keeps counting across pages. `actions(order)` returns the buttons.
 */
export const renderOrderCell = (key, order, { index = 0, offset = 0, actions, onStatusClick } = {}) => {
    const r = toOrderRow(order);
    switch (key) {
        case 'sno':
            return <span className="text-xs tabular-nums text-mutedText">{offset + index + 1}</span>;
        case 'orderId':
            return blank(r.orderId) ? <Dash /> : (
                <span className="whitespace-nowrap font-mono text-xs font-semibold tracking-tight text-[var(--primary-color)]">
                    {r.orderId}
                </span>
            );
        case 'orderDate':
            return blank(r.orderTime) ? <Dash /> : (
                <div className="flex flex-row items-center gap-1">
                    <div className="text-xs font-medium text-primaryText">{formatDate(r.orderTime)}</div>
                    <div className="text-xs text-mutedText">{formatTime(r.orderTime)}</div>
                </div>
            );
        case 'amount':
            return blank(r.amount) ? <Dash /> : (
                <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-primaryText">{formatAmount(r.amount)}</span>
            );
        case 'name':
            return blank(r.name) ? <Dash /> : (
                <div className="flex min-w-[140px] items-center gap-2">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-xs font-semibold text-[var(--primary-color)]">
                        {initials(r.name)}
                    </span>
                    <span className="truncate text-xs font-medium text-primaryText" title={r.name}>{r.name}</span>
                </div>
            );
        case 'mobile':
            return blank(r.mobile) ? <Dash /> : (
                <a
                    href={`tel:${r.mobile}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 whitespace-nowrap text-xs tabular-nums text-secondaryText no-underline hover:text-[var(--primary-color)]"
                >
                    <Phone className="h-3 w-3" />
                    {r.mobile}
                </a>
            );
        case 'status':
            return <OrderStatusBadge status={r.status} onClick={onStatusClick ? (e) => { e.stopPropagation(); onStatusClick(order); } : undefined} />;
        case 'paymentMode':
            return <PaymentModeBadge mode={r.paymentMode} />;
        case 'actions':
            return <div className="flex items-center justify-center gap-1.5">{actions ? actions(order) : null}</div>;
        default:
            return order[key] ?? <Dash />;
    }
};

/**
 * Items for the ⋮ menu on an order row.
 * getOrderMenuItems(order, { onView, onLabel, onUpdate, onCancel, onNotify }) — each handler is optional.
 */
export const getOrderMenuItems = (order, { onView, onLabel, onUpdate, onCancel, onNotify } = {}) => {
    const r = toOrderRow(order);
    const status = String(r.status || '').toUpperCase();
    return [
        { label: 'View Details', icon: Eye, onClick: () => onView?.(order), hidden: !onView },
        {
            label: 'Copy Order ID',
            icon: Copy,
            onClick: () => navigator.clipboard?.writeText(String(r.orderId ?? '')).catch(() => {}),
            hidden: blank(r.orderId),
        },
        { label: 'Order Label', icon: Tag, onClick: () => onLabel?.(order), hidden: !onLabel || ['CANCELLED', 'PENDING'].includes(status) },
        { label: 'Update Status', icon: RefreshCw, onClick: () => onUpdate?.(order), hidden: !onUpdate || !NEXT_STATUS[status] },
        { label: 'Send Notification', icon: Bell, onClick: () => onNotify?.(order), hidden: !onNotify || status !== 'PENDING' },
        { divider: true, hidden: !onCancel || !CANCELLABLE.includes(status) },
        { label: 'Cancel Order', icon: Ban, danger: true, onClick: () => onCancel?.(order), hidden: !onCancel || !CANCELLABLE.includes(status) },
    ];
};
