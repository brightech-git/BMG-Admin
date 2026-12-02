// Premium header for an "orders by status" page: the status, its numbers, what to do next,
// and a pipeline strip with live counts that jumps to any other status.
//   <StatusPageHeader status="PACKING" total={42} amount={123456} actions={<Button/>} />
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ChevronRight, Lightbulb } from 'lucide-react';
import { cn } from '../../../utils/cn';
import { formatAmount, formatCount, formatLabel, toTitleCase } from '../../../utils/format';
import { MENU_CONFIG } from '../../../components/layout/menuConfig';
import { useAuth } from '../../../context/auth/authContext';
import { getAllOrderSummary } from '../api/orderService';
import { getStatusMeta } from '../constants/statusMeta';
import { NEXT_STATUS } from '../hooks/useOrderStatusFlow';

const MAIN_FLOW = ['PLACED', 'IN_PROCESSING', 'PACKING', 'READY_TO_SHIP', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'];

const GUIDE = {
    PENDING: 'Payment Is Not Confirmed Yet. Send A Reminder From The ⋮ Menu.',
    READY_TO_SHIP: 'Download The Shipping Label And Hand The Parcel To DTDC.',
    SHIPPED: 'Moves On Automatically With DTDC Tracking.',
    IN_TRANSIT: 'Moves On Automatically With DTDC Tracking.',
    OUT_FOR_DELIVERY: 'The Courier Is Delivering Today.',
    DELIVERED: 'Completed Orders. Nothing Left To Do.',
    CANCELLED: 'Cancelled Orders, For Reference.',
    RETURNED: 'Returned Orders. Check The Refund Module For Next Steps.',
    REFUNDED: 'Refund Completed.',
};

const STATUS_PAGES = (() => {
    const orders = MENU_CONFIG.find((m) => m.id === 'orders');
    const rows = [];
    const walk = (list = []) => list.forEach((n) => {
        const m = /\/admin\/order\/status\/([A-Z_]+)$/.exec(n.path || '');
        if (m) rows.push({ id: n.id, key: m[1], title: toTitleCase(n.title), path: n.path });
        walk(n.children);
    });
    walk(orders?.children);
    return rows;
})();

const Tile = ({ label, value }) => (
    <div className="min-w-[110px]">
        <p className="m-0 text-[11px] uppercase tracking-wide text-mutedText">{label}</p>
        <p className="m-0 mt-0.5 text-sm font-semibold tabular-nums text-primaryText">{value}</p>
    </div>
);

const Chip = ({ p, joined, activeKey }) => {
    const active = p.key === activeKey;
    const m = getStatusMeta(p.key);
    const PIcon = m.icon;
    return (
        <>
            {joined && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-mutedText opacity-60" aria-hidden="true" />}
            <Link
                to={p.path}
                aria-current={active ? 'page' : undefined}
                className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-solid px-2.5 py-1 text-xs no-underline transition',
                    active
                        ? 'border-transparent bg-[var(--primary-color)] font-semibold text-white shadow-[0_8px_18px_-10px_var(--primary-color)]'
                        : 'border-border bg-surface text-secondaryText hover:border-[var(--primary-subtle)] hover:text-primaryText'
                )}
            >
                <PIcon className="h-3.5 w-3.5" />
                {p.title}
                {p.count !== null && (
                    <span
                        className={cn(
                            'min-w-[18px] rounded-full px-1 text-center text-[10px] font-semibold tabular-nums',
                            active ? 'bg-white/25 text-white' : p.count > 0 ? 'bg-[var(--primary-soft)] text-[var(--primary-color)]' : 'bg-surface-muted text-mutedText'
                        )}
                    >
                        {p.count > 999 ? '999+' : p.count}
                    </span>
                )}
            </Link>
        </>
    );
};

export const StatusPageHeader = ({ status, total, amount, filtered, actions }) => {
    const key = String(status || '').toUpperCase();
    const meta = getStatusMeta(key);
    const Icon = meta.icon;
    const { path } = useAuth() || {};

    const { data: summary } = useQuery({
        queryKey: ['header-order-summary'],
        queryFn: getAllOrderSummary,
        refetchInterval: 60000,
        staleTime: 30000,
        retry: false,
    });

    const pages = useMemo(() => {
        const allowed = new Set(path || []);
        const count = (k) => {
            const row = summary?.cards?.find((c) => String(c.key).toUpperCase() === k);
            return row ? Number(row.count || 0) : null;
        };
        return STATUS_PAGES.filter((p) => !path || allowed.has(p.id)).map((p) => ({ ...p, count: count(p.key) }));
    }, [summary, path]);

    const main = pages.filter((p) => MAIN_FLOW.includes(p.key));
    const side = pages.filter((p) => !MAIN_FLOW.includes(p.key));
    const title = pages.find((p) => p.key === key)?.title || formatLabel(key);
    const next = NEXT_STATUS[key]?.[0];
    const guide = next ? `Next Step: ${next.label}. ${next.hint || ''}` : GUIDE[key];
    const avg = typeof total === 'number' && total > 0 && typeof amount === 'number' ? amount / total : null;

    return (
        <div className="mb-[16px] overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div
                className="relative px-[16px] py-[16px] sm:px-[20px]"
                style={{ background: 'linear-gradient(120deg, var(--primary-subtle) 0%, var(--card-background-color) 55%)' }}
            >
                <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-[var(--primary-soft)] opacity-70 blur-3xl" />
                <div className="relative flex flex-wrap items-start justify-between gap-[16px]">
                    <div className="flex min-w-0 items-center gap-[12px]">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--primary-color),color-mix(in_srgb,var(--primary-color)_68%,black))] text-white shadow-[0_10px_24px_-12px_var(--primary-color)]">
                            <Icon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="m-0 text-sm font-semibold text-primaryText">{title} Orders</h2>
                            {guide && (
                                <p className="m-0 mt-0.5 flex items-start gap-1 text-xs text-mutedText">
                                    {next ? <ArrowRight className="mt-px h-3.5 w-3.5 shrink-0 text-[var(--primary-color)]" /> : <Lightbulb className="mt-px h-3.5 w-3.5 shrink-0" />}
                                    <span>{guide}</span>
                                </p>
                            )}
                        </div>
                    </div>
                    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
                </div>

                <div className="relative mt-[16px] flex flex-wrap gap-x-[24px] gap-y-[12px] border-t border-dashed border-border pt-[12px]">
                    <Tile label={filtered ? 'Matching Orders' : 'Orders'} value={typeof total === 'number' ? formatCount(total) : '…'} />
                    <Tile label="Order Value" value={typeof amount === 'number' ? formatAmount(amount) : '—'} />
                    <Tile label="Average Order" value={avg !== null ? formatAmount(avg) : '—'} />
                </div>
            </div>

            {pages.length > 1 && (
                <nav aria-label="Order Status" className="flex items-center gap-1.5 overflow-x-auto border-t border-border bg-surface-muted px-[12px] py-2.5 [scrollbar-width:thin] sm:px-[20px]">
                    {main.map((p, i) => <Chip key={p.id} p={p} joined={i > 0} activeKey={key} />)}
                    {side.length > 0 && <span className="mx-1.5 h-5 w-px shrink-0 bg-[var(--border-color)]" aria-hidden="true" />}
                    {side.map((p) => <Chip key={p.id} p={p} activeKey={key} />)}
                </nav>
            )}
        </div>
    );
};

export default StatusPageHeader;
