// The dialog shown after "Update Status" is pressed: the steps running for this order
// (DTDC consignment, photo upload, status update, customer notification), then a success card.
//   <OrderUpdateProgress open progress={72} job={{ orderId, customer, from, to, media, consignment }} stage="update|upload|consignment|done" />
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Bell, Check, CloudUpload, Loader2, RefreshCw, Truck } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { formatLabel } from '../../../utils/format';
import { getStatusMeta } from '../constants/statusMeta';

const LABELS = { IN_PROCESSING: 'Quality Check', PLACED: 'Order Placed', SHIPPED: 'Dispatched', READY_TO_SHIP: 'Ready To Ship' };
const label = (s) => LABELS[String(s || '').toUpperCase()] || formatLabel(s);

const ORDER = ['consignment', 'upload', 'update', 'done'];

const Ring = ({ progress, done, danger }) => {
    const r = 34;
    const c = 2 * Math.PI * r;
    const color = done ? 'var(--success-color)' : danger ? 'var(--error-color)' : 'var(--primary-color)';
    return (
        <div className="relative h-[84px] w-[84px]">
            <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
                <circle cx="42" cy="42" r={r} fill="none" stroke="var(--surface-muted)" strokeWidth="6" />
                <motion.circle
                    cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
                    strokeDasharray={c}
                    initial={{ strokeDashoffset: c }}
                    animate={{ strokeDashoffset: c - (c * Math.min(100, progress)) / 100 }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
                <AnimatePresence mode="wait">
                    {done ? (
                        <motion.span
                            key="done"
                            initial={{ scale: 0, rotate: -90 }}
                            animate={{ scale: 1, rotate: 0 }}
                            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                            className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--success-color)] text-white shadow-[0_10px_24px_-10px_var(--success-color)]"
                        >
                            <Check className="h-6 w-6" strokeWidth={3} />
                        </motion.span>
                    ) : (
                        <motion.span key="pct" exit={{ opacity: 0 }} className="text-sm font-semibold tabular-nums text-primaryText">
                            {Math.round(progress)}%
                        </motion.span>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

const StatusPill = ({ status, strong }) => {
    const m = getStatusMeta(status);
    const Icon = m.icon;
    const danger = String(status).toUpperCase() === 'CANCELLED';
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-solid px-2.5 py-1 text-xs font-semibold',
                strong
                    ? danger
                        ? 'border-transparent bg-[var(--error-color)] text-white'
                        : 'border-transparent bg-[var(--primary-color)] text-white'
                    : 'border-border bg-surface-muted text-secondaryText'
            )}
        >
            <Icon className="h-3.5 w-3.5" />
            {label(status)}
        </span>
    );
};

export const OrderUpdateProgress = ({ open, progress = 0, job, stage = 'update' }) => {
    const cancelling = String(job?.to).toUpperCase() === 'CANCELLED';
    const done = stage === 'done';
    const steps = [
        job?.consignment && { key: 'consignment', label: 'Creating DTDC Consignment', doneLabel: 'Consignment And Label Created', icon: Truck },
        job?.media > 0 && { key: 'upload', label: `Uploading ${job.media} ${job.media === 1 ? 'File' : 'Files'}`, doneLabel: `${job.media} ${job.media === 1 ? 'File' : 'Files'} Uploaded`, icon: CloudUpload },
        { key: 'update', label: cancelling ? 'Cancelling The Order' : 'Updating Order Status', doneLabel: cancelling ? 'Order Cancelled' : 'Status Updated', icon: RefreshCw },
        { key: 'notify', label: 'Notifying The Customer', doneLabel: 'Customer Notification Sent', icon: Bell },
    ].filter(Boolean);
    const at = ORDER.indexOf(stage);
    const stateOf = (key) => {
        if (done) return 'done';
        if (key === 'notify') return 'todo';
        const i = ORDER.indexOf(key);
        return i < at ? 'done' : i === at ? 'active' : 'todo';
    };

    return createPortal(
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[1500] flex items-center justify-center p-[16px]" role="alertdialog" aria-modal="true" aria-live="polite" aria-label={done ? 'Order Updated' : 'Updating Order'}>
                    <motion.div
                        className="absolute inset-0 bg-[rgba(8,12,20,0.6)] backdrop-blur-[8px]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    />
                    <motion.div
                        initial={{ opacity: 0, y: 18, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="relative w-full max-w-[420px] overflow-hidden rounded-[22px] border border-border bg-surface shadow-[0_32px_80px_-24px_rgba(8,12,20,0.6)]"
                    >
                        {/* Glow */}
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full opacity-70 blur-3xl transition-colors duration-500"
                            style={{ background: done ? 'color-mix(in srgb, var(--success-color) 22%, transparent)' : cancelling ? 'color-mix(in srgb, var(--error-color) 18%, transparent)' : 'var(--primary-soft)' }}
                        />

                        <div className="relative flex flex-col items-center px-[24px] pb-[16px] pt-[28px] text-center">
                            <Ring progress={done ? 100 : progress} done={done} danger={cancelling} />
                            <p className="m-0 mt-[16px] text-sm font-semibold text-primaryText">
                                {done ? (cancelling ? 'Order Cancelled' : 'Order Updated') : cancelling ? 'Cancelling Order' : 'Updating Order'}
                            </p>
                            <p className="m-0 mt-1 text-xs text-mutedText">
                                {job?.orderId ? `Order #${job.orderId}` : ''}
                                {job?.customer && job.customer !== 'N/A' ? ` · ${job.customer}` : ''}
                            </p>

                            {job?.from && job?.to && (
                                <div className="mt-[14px] flex flex-wrap items-center justify-center gap-2">
                                    <StatusPill status={job.from} />
                                    <ArrowRight className={cn('h-4 w-4', cancelling ? 'text-[var(--error-color)]' : 'text-[var(--primary-color)]')} />
                                    <StatusPill status={job.to} strong />
                                </div>
                            )}
                        </div>

                        <ul className="relative m-0 list-none space-y-1 border-t border-border bg-surface-muted px-[20px] py-[14px]">
                            {steps.map((s) => {
                                const st = stateOf(s.key);
                                const Icon = s.icon;
                                return (
                                    <li key={s.key} className="flex items-center gap-2.5 py-1">
                                        <span
                                            className={cn(
                                                'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors',
                                                st === 'done' && 'bg-[var(--success-color)] text-white',
                                                st === 'active' && 'bg-[var(--primary-soft)] text-[var(--primary-color)]',
                                                st === 'todo' && 'border border-solid border-border bg-surface text-mutedText'
                                            )}
                                        >
                                            {st === 'done' ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : st === 'active' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3 w-3" />}
                                        </span>
                                        <span className={cn('text-xs', st === 'todo' ? 'text-mutedText' : 'font-medium text-primaryText')}>
                                            {st === 'done' ? s.doneLabel : s.label}
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>

                        <p className="relative m-0 px-[20px] py-2.5 text-center text-[11px] text-mutedText">
                            {done ? 'Closing In A Moment…' : 'Please Keep This Window Open.'}
                        </p>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default OrderUpdateProgress;
