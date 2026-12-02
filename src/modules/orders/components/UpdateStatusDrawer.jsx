// Premium "Update Order Status" dialog: move an order to its next status, cancel it,
// or (Ready To Ship) download the shipping label. Same props as before, so every list
// and the order detail page keep working unchanged.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ArrowRight, Ban, Check, CheckCircle2, ClipboardCheck, Copy, CornerDownLeft, Download, Info,
    MessageSquareText, Package, Sparkles, TriangleAlert, Undo2, X,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { ProductImage } from '../../../components/ui/ProductImage';
import { cn } from '../../../utils/cn';
import { formatAmount, formatLabel, initials } from '../../../utils/format';
import { getStatusMeta } from '../constants/statusMeta';
import { CANCELLABLE, NEXT_STATUS } from '../hooks/useOrderStatusFlow';
import { OrderMediaPicker } from './OrderMediaPicker';

const LABELS = {
    IN_PROCESSING: 'Quality Check',
    PENDING: 'Payment Pending',
    PLACED: 'Order Placed',
    SHIPPED: 'Dispatched',
    READY_TO_SHIP: 'Ready To Ship',
    OUT_FOR_DELIVERY: 'Out For Delivery',
};
const label = (s) => LABELS[String(s || '').toUpperCase()] || formatLabel(s);

/** The main road an order travels. Used for the journey on the left. */
const JOURNEY = ['PLACED', 'IN_PROCESSING', 'PACKING', 'READY_TO_SHIP', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'];

const TONE = {
    neutral: 'bg-surface-muted text-secondaryText border-border',
    primary: 'bg-[var(--primary-soft)] text-[var(--primary-color)] border-[var(--primary-subtle)]',
    success: 'bg-[color-mix(in_srgb,var(--success-color)_12%,transparent)] text-[var(--success-color)] border-[color-mix(in_srgb,var(--success-color)_28%,transparent)]',
    warning: 'bg-[color-mix(in_srgb,var(--warning-color)_14%,transparent)] text-[var(--warning-color)] border-[color-mix(in_srgb,var(--warning-color)_30%,transparent)]',
    danger: 'bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)] border-[color-mix(in_srgb,var(--error-color)_28%,transparent)]',
    info: 'bg-[color-mix(in_srgb,var(--info-color)_12%,transparent)] text-[var(--info-color)] border-[color-mix(in_srgb,var(--info-color)_28%,transparent)]',
};

const StatusTag = ({ status, strong }) => {
    const m = getStatusMeta(status);
    const Icon = m.icon;
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-solid px-2.5 py-1 text-xs font-semibold',
                strong ? 'border-transparent bg-[var(--primary-color)] text-white shadow-[0_6px_16px_-8px_var(--primary-color)]' : TONE[m.tone]
            )}
        >
            <Icon className="h-3.5 w-3.5" />
            {label(status)}
        </span>
    );
};

const CANCEL_REASONS = ['Customer Requested', 'Out Of Stock', 'Payment Issue', 'Address Not Serviceable', 'Duplicate Order'];
const QUICK_NOTES = {
    IN_PROCESSING: ['All Pieces Verified', 'Hallmark Checked', 'Weight Matches Invoice'],
    PACKING: ['Quality Check Passed', 'Packed With Care', 'Gift Wrapped'],
    READY_TO_SHIP: ['Packed And Sealed', 'Invoice Placed Inside', 'Ready For Pickup'],
};
const MAX_NOTE = 250;

const StepTitle = ({ n, children, hint, danger }) => (
    <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2">
            <span
                className={cn(
                    'inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold',
                    danger ? 'bg-[color-mix(in_srgb,var(--error-color)_14%,transparent)] text-[var(--error-color)]' : 'bg-[var(--primary-soft)] text-[var(--primary-color)]'
                )}
            >
                {n}
            </span>
            <span className="text-sm font-semibold text-primaryText">{children}</span>
        </span>
        {hint && <span className="text-xs text-mutedText">{hint}</span>}
    </div>
);

/** Vertical order journey: done, current and the step this update moves to. */
const Journey = ({ current, target, cancelling }) => {
    const at = JOURNEY.indexOf(current);
    const to = JOURNEY.indexOf(target);
    return (
        <ol className="m-0 list-none p-0">
            {JOURNEY.map((s, i) => {
                const done = at > -1 && i < at;
                const isCurrent = i === at;
                const isNext = !cancelling && i === to;
                const last = i === JOURNEY.length - 1;
                return (
                    <li key={s} className="relative flex gap-2.5 pb-[14px] last:pb-0">
                        {!last && (
                            <span
                                className={cn(
                                    'absolute left-[9px] top-5 h-[calc(100%-16px)] w-px',
                                    done || isCurrent ? 'bg-[var(--primary-color)]' : 'bg-[var(--border-color)]',
                                    isCurrent && !isNext && 'bg-[linear-gradient(var(--primary-color),var(--border-color))]'
                                )}
                            />
                        )}
                        <span
                            className={cn(
                                'relative z-[1] mt-px inline-flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border border-solid',
                                done && 'border-[var(--primary-color)] bg-[var(--primary-color)] text-white',
                                isCurrent && 'border-[var(--primary-color)] bg-surface ring-4 ring-[var(--primary-soft)]',
                                isNext && 'border-dashed border-[var(--primary-color)] bg-[var(--primary-soft)]',
                                !done && !isCurrent && !isNext && 'border-border bg-surface'
                            )}
                        >
                            {done && <Check className="h-3 w-3" strokeWidth={3} />}
                            {isCurrent && <span className="h-2 w-2 rounded-full bg-[var(--primary-color)]" />}
                            {isNext && <ArrowRight className="h-2.5 w-2.5 text-[var(--primary-color)]" strokeWidth={3} />}
                        </span>
                        <span className="min-w-0 leading-tight">
                            <span
                                className={cn(
                                    'block text-xs',
                                    isCurrent || isNext ? 'font-semibold text-primaryText' : done ? 'text-secondaryText' : 'text-mutedText'
                                )}
                            >
                                {label(s)}
                            </span>
                            {isCurrent && <span className="block text-[11px] text-[var(--primary-color)]">Current</span>}
                            {isNext && <span className="block text-[11px] text-[var(--primary-color)]">After This Update</span>}
                        </span>
                    </li>
                );
            })}
            {cancelling && (
                <li className="relative mt-[14px] flex gap-2.5 border-t border-dashed border-border pt-[14px]">
                    <span className="inline-flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full border border-dashed border-[var(--error-color)] bg-[color-mix(in_srgb,var(--error-color)_10%,transparent)]">
                        <Ban className="h-2.5 w-2.5 text-[var(--error-color)]" strokeWidth={3} />
                    </span>
                    <span className="leading-tight">
                        <span className="block text-xs font-semibold text-[var(--error-color)]">Cancelled</span>
                        <span className="block text-[11px] text-mutedText">After This Update</span>
                    </span>
                </li>
            )}
        </ol>
    );
};

const OrderItems = ({ items }) => {
    if (!items.length) return null;
    const shown = items.slice(0, 3);
    return (
        <div className="space-y-2">
            {shown.map((it, i) => (
                <div key={`${it.tagno}-${i}`} className="flex items-center gap-2.5">
                    <ProductImage src={it.image_path} alt={it.product_name} size="sm" rounded="rounded-lg" />
                    <div className="min-w-0 flex-1">
                        <p className="m-0 truncate text-xs font-medium text-primaryText" title={it.product_name}>{it.product_name}</p>
                        <p className="m-0 truncate text-[11px] text-mutedText">
                            {it.tagno && it.tagno !== 'N/A' ? `Tag ${it.tagno}` : 'Item'}
                            {it.quantity > 1 ? ` · Qty ${it.quantity}` : ''}
                        </p>
                    </div>
                    {it.price > 0 && <span className="shrink-0 text-xs tabular-nums text-secondaryText">{formatAmount(it.price)}</span>}
                </div>
            ))}
            {items.length > shown.length && (
                <p className="m-0 text-[11px] text-mutedText">+{items.length - shown.length} More {items.length - shown.length === 1 ? 'Item' : 'Items'}</p>
            )}
        </div>
    );
};

const CopyId = ({ id }) => {
    const [copied, setCopied] = useState(false);
    if (!id) return null;
    return (
        <button
            type="button"
            onClick={() => {
                navigator.clipboard?.writeText(String(id)).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1400);
                }).catch(() => {});
            }}
            title="Copy Order ID"
            className="inline-flex items-center gap-1 rounded-md border border-solid border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-secondaryText transition hover:text-primaryText"
        >
            #{id}
            {copied ? <Check className="h-3 w-3 text-[var(--success-color)]" /> : <Copy className="h-3 w-3" />}
        </button>
    );
};

/**
 * <UpdateStatusDrawer open order={normalizedOrder} mode="update|cancel" onSubmit={(status, remarks, { images, videos }) => …} />
 * Photos and videos are optional. READY_TO_SHIP orders show the shipping label download (pass onDownloadLabel).
 * Ctrl+Enter saves, Escape closes.
 */
const UpdateStatusDrawer = ({
    open,
    onClose,
    order,
    mode: initialMode = 'update',
    onSubmit,
    submitting = false,
    error = '',
    onDownloadLabel,
    labelReady = false,
}) => {
    const current = String(order?.status || '').toUpperCase();
    const options = useMemo(() => NEXT_STATUS[current] || [], [current]);
    const canCancel = CANCELLABLE.includes(current);
    const isLabelStep = current === 'READY_TO_SHIP';

    const [mode, setMode] = useState(initialMode);
    const [next, setNext] = useState('');
    const [note, setNote] = useState('');
    const [media, setMedia] = useState({ images: [], videos: [] });

    useEffect(() => {
        if (!open) return;
        setMode(initialMode === 'cancel' && canCancel ? 'cancel' : 'update');
        setNext(options[0]?.value || '');
        setNote('');
        setMedia({ images: [], videos: [] });
    }, [open, initialMode, canCancel, options, order?.order_id]);

    const cancelling = mode === 'cancel';
    const target = cancelling ? 'CANCELLED' : next;
    const needsNote = cancelling && !note.trim();
    const canSubmit = !submitting && !!target && !needsNote && !isLabelStep;
    const submit = () => canSubmit && onSubmit?.(target, note.trim(), media);

    // Escape closes, Ctrl+Enter saves; the page behind does not scroll.
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape' && !submitting) onClose?.();
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                submit();
            }
        };
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    });

    const items = order?.orderItems || [];
    const customer = order?.user_name && order.user_name !== 'N/A' ? order.user_name : 'Customer';
    const payMode = order?.payment_mode && order.payment_mode !== 'payment'
        ? (String(order.payment_mode).toUpperCase() === 'COD' ? 'COD' : formatLabel(order.payment_mode))
        : '';
    const curMeta = getStatusMeta(current);
    const HeadIcon = cancelling ? Ban : isLabelStep ? Download : curMeta.icon;
    const quick = cancelling ? CANCEL_REASONS : QUICK_NOTES[target] || [];
    const title = cancelling ? 'Cancel Order' : isLabelStep ? 'Shipping Label' : 'Update Order Status';

    const addQuick = (q) => {
        if (cancelling) return setNote(q);
        setNote((n) => {
            if (n.includes(q)) return n;
            const joined = n.trim() ? `${n.trim().replace(/[.,]$/, '')}. ${q}` : q;
            return joined.slice(0, MAX_NOTE);
        });
    };

    const accent = cancelling ? 'var(--error-color)' : 'var(--primary-color)';

    return createPortal(
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[1300] flex items-end justify-center sm:items-center sm:p-[16px]">
                    <motion.div
                        className="absolute inset-0 bg-[rgba(8,12,20,0.55)] backdrop-blur-[6px]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={() => !submitting && onClose?.()}
                    />
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-label={title}
                        initial={{ opacity: 0, y: 24, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 16, scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="relative flex max-h-[94vh] w-full max-w-[920px] flex-col overflow-hidden rounded-t-[20px] border border-border bg-surface shadow-[0_32px_80px_-24px_rgba(8,12,20,0.55)] sm:rounded-[20px]"
                    >
                        {/* Header */}
                        <header
                            className="relative overflow-hidden border-b border-border px-[20px] py-[16px]"
                            style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${accent} 14%, var(--card-background-color)) 0%, var(--card-background-color) 62%)` }}
                        >
                            <span
                                aria-hidden="true"
                                className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full opacity-60 blur-2xl"
                                style={{ background: `color-mix(in srgb, ${accent} 22%, transparent)` }}
                            />
                            <div className="relative flex items-start gap-[12px]">
                                <span
                                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-[0_10px_24px_-10px_var(--primary-color)]"
                                    style={{ background: `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 70%, black))` }}
                                >
                                    <HeadIcon className="h-5 w-5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="m-0 text-sm font-semibold text-primaryText">{title}</h2>
                                        <CopyId id={order?.order_id} />
                                    </div>
                                    <p className="m-0 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-mutedText">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-surface-muted text-[10px] font-semibold text-secondaryText">
                                                {initials(customer)}
                                            </span>
                                            <span className="font-medium text-secondaryText">{customer}</span>
                                        </span>
                                        <span>·</span>
                                        <span>{items.length} {items.length === 1 ? 'Item' : 'Items'}</span>
                                        {payMode && (<><span>·</span><span>{payMode}</span></>)}
                                    </p>
                                </div>
                                <div className="hidden shrink-0 text-right sm:block">
                                    <p className="m-0 text-[11px] uppercase tracking-wide text-mutedText">Order Value</p>
                                    <p className="m-0 text-sm font-semibold tabular-nums text-primaryText">{formatAmount(order?.total_amount)}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={submitting}
                                    aria-label="Close"
                                    className="-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-0 bg-transparent text-mutedText transition hover:bg-surface-muted hover:text-primaryText disabled:opacity-40"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            {/* From -> To */}
                            {!isLabelStep && (
                                <div className="relative mt-[14px] flex flex-wrap items-center gap-2 rounded-xl border border-solid border-border bg-[color-mix(in_srgb,var(--card-background-color)_80%,transparent)] px-[12px] py-2.5 backdrop-blur">
                                    <span className="text-xs text-mutedText">From</span>
                                    <StatusTag status={current} />
                                    <span className="relative mx-1 hidden h-px w-10 sm:block" style={{ background: `linear-gradient(90deg, var(--border-color), ${accent})` }}>
                                        <ArrowRight className="absolute -right-1.5 -top-[7px] h-3.5 w-3.5" style={{ color: accent }} />
                                    </span>
                                    <ArrowRight className="h-3.5 w-3.5 sm:hidden" style={{ color: accent }} />
                                    <span className="text-xs text-mutedText">To</span>
                                    {target ? (
                                        cancelling ? <StatusTag status="CANCELLED" /> : <StatusTag status={target} strong />
                                    ) : (
                                        <span className="text-xs text-mutedText">No Next Step</span>
                                    )}
                                </div>
                            )}
                        </header>

                        {/* Body */}
                        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[264px_minmax(0,1fr)] lg:overflow-hidden">
                            {/* Summary */}
                            <aside className="hidden border-r border-border bg-surface-muted px-[16px] py-[16px] lg:block lg:overflow-y-auto">
                                <p className="m-0 mb-[12px] text-[11px] font-semibold uppercase tracking-wider text-mutedText">Order Journey</p>
                                <Journey current={current} target={target} cancelling={cancelling} />
                                {items.length > 0 && (
                                    <>
                                        <p className="m-0 mb-2.5 mt-[20px] text-[11px] font-semibold uppercase tracking-wider text-mutedText" style={{ marginTop: 24 }}>In This Order</p>
                                        <OrderItems items={items} />
                                    </>
                                )}
                            </aside>

                            <div className="min-w-0 space-y-[20px] px-[16px] py-[16px] sm:px-[20px] lg:overflow-y-auto">
                                {/* Mobile: items strip */}
                                {items.length > 0 && (
                                    <div className="flex items-center gap-1.5 lg:hidden">
                                        {items.slice(0, 5).map((it, i) => (
                                            <ProductImage key={`${it.tagno}-${i}`} src={it.image_path} alt={it.product_name} size="sm" rounded="rounded-lg" />
                                        ))}
                                        <span className="ml-auto text-sm font-semibold tabular-nums text-primaryText sm:hidden">{formatAmount(order?.total_amount)}</span>
                                    </div>
                                )}

                                {/* Label step */}
                                {isLabelStep && (
                                    <div className="overflow-hidden rounded-2xl border border-solid border-[var(--primary-subtle)]">
                                        <div className="flex flex-col items-center gap-[12px] bg-[var(--primary-soft)] px-[20px] py-[24px] text-center">
                                            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-[var(--primary-color)] shadow-sm">
                                                <Package className="h-6 w-6" />
                                            </span>
                                            <div>
                                                <p className="m-0 text-sm font-semibold text-primaryText">Parcel Is Ready To Ship</p>
                                                <p className="m-0 mt-1 text-xs text-secondaryText">
                                                    The DTDC Consignment Is Created. Download The Label, Stick It On The Parcel And Hand It To The Courier.
                                                </p>
                                            </div>
                                            <Button size="md" onClick={onDownloadLabel} disabled={!labelReady || !onDownloadLabel} loading={!labelReady && !!onDownloadLabel} icon={<Download className="h-4 w-4" />}>
                                                {labelReady ? 'Download Shipping Label' : 'Preparing Label…'}
                                            </Button>
                                        </div>
                                        {order?.courierTrackingId && order.courierTrackingId !== 'N/A' && (
                                            <div className="flex items-center justify-between gap-2 border-t border-border px-[16px] py-2.5 text-xs">
                                                <span className="text-mutedText">Tracking Number</span>
                                                <span className="font-mono font-medium text-primaryText">{order.courierTrackingId}</span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* 1. Move to */}
                                {!isLabelStep && !cancelling && (
                                    <section>
                                        <StepTitle n={1} hint={options.length > 1 ? 'Pick One' : undefined}>Move To</StepTitle>
                                        {options.length === 0 ? (
                                            <div className="flex items-start gap-2 rounded-xl border border-dashed border-border px-[12px] py-[12px] text-xs text-mutedText">
                                                <Info className="mt-px h-3.5 w-3.5 shrink-0" />
                                                This Order Has No Manual Next Step From {label(current)}.
                                            </div>
                                        ) : (
                                            <div className={cn('grid gap-2', options.length > 1 && 'sm:grid-cols-2')}>
                                                {options.map((o) => {
                                                    const m = getStatusMeta(o.value);
                                                    const Icon = m.icon;
                                                    const on = next === o.value;
                                                    return (
                                                        <button
                                                            key={o.value}
                                                            type="button"
                                                            onClick={() => setNext(o.value)}
                                                            aria-pressed={on}
                                                            className={cn(
                                                                'group relative flex w-full items-center gap-[12px] overflow-hidden rounded-2xl border border-solid px-[14px] py-[14px] text-left transition',
                                                                on
                                                                    ? 'border-[var(--primary-color)] bg-[var(--primary-subtle)] shadow-[0_0_0_4px_var(--primary-soft)]'
                                                                    : 'border-border bg-surface hover:border-[var(--primary-subtle)] hover:bg-surface-muted'
                                                            )}
                                                        >
                                                            <span
                                                                className={cn(
                                                                    'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition',
                                                                    on ? 'bg-[var(--primary-color)] text-white' : 'bg-surface-muted text-secondaryText'
                                                                )}
                                                            >
                                                                <Icon className="h-5 w-5" />
                                                            </span>
                                                            <span className="min-w-0 flex-1">
                                                                <span className="flex items-center gap-2">
                                                                    <span className="text-sm font-semibold text-primaryText">{o.label}</span>
                                                                    {options.length === 1 && (
                                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-[var(--primary-color)]">
                                                                            <Sparkles className="h-2.5 w-2.5" /> Next Step
                                                                        </span>
                                                                    )}
                                                                </span>
                                                                {o.hint && <span className="mt-0.5 block text-xs text-mutedText">{o.hint}</span>}
                                                            </span>
                                                            <span
                                                                className={cn(
                                                                    'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-solid transition',
                                                                    on ? 'border-[var(--primary-color)] bg-[var(--primary-color)] text-white' : 'border-border'
                                                                )}
                                                            >
                                                                {on && <Check className="h-3 w-3" strokeWidth={3} />}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </section>
                                )}

                                {/* 1. Reason (cancel) */}
                                {cancelling && (
                                    <section>
                                        <StepTitle n={1} danger hint="Required">Reason For Cancelling</StepTitle>
                                        <div className="grid gap-2 sm:grid-cols-2">
                                            {CANCEL_REASONS.map((r) => {
                                                const on = note === r;
                                                return (
                                                    <button
                                                        key={r}
                                                        type="button"
                                                        onClick={() => setNote(r)}
                                                        aria-pressed={on}
                                                        className={cn(
                                                            'flex items-center justify-between gap-2 rounded-xl border border-solid px-[12px] py-2.5 text-left text-sm transition',
                                                            on
                                                                ? 'border-[var(--error-color)] bg-[color-mix(in_srgb,var(--error-color)_8%,transparent)] font-medium text-[var(--error-color)]'
                                                                : 'border-border bg-surface text-primaryText hover:bg-surface-muted'
                                                        )}
                                                    >
                                                        {r}
                                                        {on && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </section>
                                )}

                                {/* 2. Note */}
                                {!isLabelStep && (
                                    <section>
                                        <StepTitle n={2} danger={cancelling} hint={cancelling ? 'Required' : 'Optional'}>
                                            {cancelling ? 'Cancellation Note' : 'Note For The Timeline'}
                                        </StepTitle>
                                        <div className="rounded-2xl border border-solid border-border bg-surface transition focus-within:border-[var(--primary-color)] focus-within:shadow-[0_0_0_4px_var(--focus-ring)]">
                                            <div className="flex items-start gap-2 px-[12px] pt-2.5">
                                                <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-mutedText" />
                                                <textarea
                                                    id="status-note"
                                                    rows={3}
                                                    maxLength={MAX_NOTE}
                                                    value={note}
                                                    onChange={(e) => setNote(e.target.value)}
                                                    placeholder={cancelling ? 'Why Is This Order Being Cancelled?' : 'Add A Note The Team Will See On The Order Timeline'}
                                                    className="block min-h-[64px] w-full resize-none border-0 bg-transparent p-0 text-sm text-primaryText outline-none placeholder:text-mutedText focus:ring-0"
                                                />
                                            </div>
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-[12px] py-2">
                                                <div className="flex flex-wrap gap-1.5">
                                                    {!cancelling && quick.map((q) => (
                                                        <button
                                                            key={q}
                                                            type="button"
                                                            onClick={() => addQuick(q)}
                                                            className={cn(
                                                                'rounded-full border border-solid px-2 py-0.5 text-[11px] transition',
                                                                note.includes(q)
                                                                    ? 'border-[var(--primary-color)] bg-[var(--primary-soft)] text-[var(--primary-color)]'
                                                                    : 'border-border text-secondaryText hover:bg-surface-muted'
                                                            )}
                                                        >
                                                            + {q}
                                                        </button>
                                                    ))}
                                                    {cancelling && <span className="text-[11px] text-mutedText">Pick A Reason Above Or Write Your Own.</span>}
                                                </div>
                                                <span className={cn('text-[11px] tabular-nums', note.length > MAX_NOTE - 20 ? 'text-[var(--warning-color)]' : 'text-mutedText')}>
                                                    {note.length}/{MAX_NOTE}
                                                </span>
                                            </div>
                                        </div>
                                    </section>
                                )}

                                {/* 3. Media */}
                                {!isLabelStep && (
                                    <section>
                                        <StepTitle n={3} danger={cancelling} hint="Optional">Proof Photos & Videos</StepTitle>
                                        <OrderMediaPicker value={media} onChange={setMedia} disabled={submitting} hideTitle />
                                    </section>
                                )}

                                {cancelling && (
                                    <div className="flex items-start gap-2 rounded-xl border border-solid border-[color-mix(in_srgb,var(--warning-color)_30%,transparent)] bg-[color-mix(in_srgb,var(--warning-color)_10%,transparent)] px-[12px] py-2.5 text-xs text-[var(--warning-color)]">
                                        <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" />
                                        <span>Cancelling Can't Be Undone. The Customer Gets A Cancellation Notification.</span>
                                    </div>
                                )}

                                {!cancelling && !isLabelStep && target === 'READY_TO_SHIP' && (
                                    <div className="flex items-start gap-2 rounded-xl border border-solid border-[color-mix(in_srgb,var(--info-color)_28%,transparent)] bg-[color-mix(in_srgb,var(--info-color)_8%,transparent)] px-[12px] py-2.5 text-xs text-[var(--info-color)]">
                                        <ClipboardCheck className="mt-px h-3.5 w-3.5 shrink-0" />
                                        <span>Saving Creates The DTDC Consignment. The Shipping Label Is Ready Right After.</span>
                                    </div>
                                )}

                                {error && (
                                    <div role="alert" className="flex items-start gap-2 rounded-xl border border-solid border-[color-mix(in_srgb,var(--error-color)_28%,transparent)] bg-[color-mix(in_srgb,var(--error-color)_8%,transparent)] px-[12px] py-2.5 text-xs text-[var(--error-color)]">
                                        <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" />
                                        <span>{error}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Footer */}
                        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-[color-mix(in_srgb,var(--surface-muted)_60%,var(--card-background-color))] px-[16px] py-[12px] sm:px-[20px]">
                            <div className="flex items-center gap-[12px]">
                                {!isLabelStep && canCancel && (
                                    cancelling ? (
                                        options.length > 0 && (
                                            <Button variant="ghost" size="sm" onClick={() => { setMode('update'); setNote(''); }} disabled={submitting} icon={<Undo2 className="h-3.5 w-3.5" />}>
                                                Back To {label(options[0].value)}
                                            </Button>
                                        )
                                    ) : (
                                        <Button variant="danger-ghost" size="sm" onClick={() => { setMode('cancel'); setNote(''); }} disabled={submitting} icon={<Ban className="h-3.5 w-3.5" />}>
                                            Cancel Order
                                        </Button>
                                    )
                                )}
                                {!isLabelStep && (
                                    <span className="hidden items-center gap-1 text-[11px] text-mutedText md:inline-flex">
                                        <kbd className="rounded border border-solid border-border bg-surface px-1 font-sans text-[10px] text-secondaryText">Ctrl</kbd>
                                        <CornerDownLeft className="h-3 w-3" /> To Save
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="md" onClick={onClose} disabled={submitting}>Close</Button>
                                {!isLabelStep && (
                                    <Button
                                        variant={cancelling ? 'danger' : 'primary'}
                                        size="md"
                                        onClick={submit}
                                        disabled={!canSubmit}
                                        loading={submitting}
                                        icon={cancelling ? <Ban className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                                        className="min-w-[150px]"
                                        data-shortcut="save"
                                    >
                                        {cancelling ? 'Cancel Order' : target ? `Move To ${label(target)}` : 'Update Status'}
                                    </Button>
                                )}
                            </div>
                        </footer>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default UpdateStatusDrawer;
