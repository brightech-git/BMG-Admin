import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Clock } from 'lucide-react';
import { Badge, EmptyState } from '../../../../components/ui';
import { getStatusMeta } from '../../../orders/constants/statusMeta';
import { formatAmount, formatDate, formatTime, toNumber } from '../../../../utils/format';
import { count } from '../../utils/reportFormat';
import { ReportCard, Segmented } from './ReportParts';

const daysAgo = (t) => {
    const d = new Date(t);
    if (isNaN(d)) return '';
    const n = Math.floor((Date.now() - d.getTime()) / 86400000);
    return n <= 0 ? 'Today' : n === 1 ? '1 Day Ago' : `${n} Days Ago`;
};

/** Open problems right now, whatever the date range: late shipments, payment mismatches, failed deliveries. */
const NeedsAttentionCard = ({ data, loading }) => {
    const navigate = useNavigate();
    const a = data || {};
    const tabs = [
        { id: 'late', label: `Not Shipped (${count(a.paidNotShippedOver2Days?.length)})`, rows: a.paidNotShippedOver2Days || [], empty: 'Every Paid Order Older Than 2 Days Has Shipped.' },
        { id: 'mismatch', label: `Amount Mismatch (${count(a.amountMismatch?.length)})`, rows: a.amountMismatch || [], empty: 'No Payment Amount Mismatches.' },
        { id: 'failed', label: `Not Delivered (${count(a.notDelivered?.length)})`, rows: a.notDelivered || [], empty: 'No Failed Deliveries.' },
    ];
    const [tab, setTab] = useState('late');
    const current = tabs.find((t) => t.id === tab);
    const pending = toNumber(a.paymentPendingOver1Hour);

    return (
        <ReportCard
            icon={AlertTriangle}
            tone="warning"
            title="Needs Attention"
            subtitle="Open Right Now, Any Date"
            loading={loading}
            className="h-full"
        >
            <div className="flex flex-col gap-2 px-[16px] pt-[12px]">
                <Segmented options={tabs} value={tab} onChange={setTab} />
                {pending > 0 && (
                    <p className="m-0 flex items-center gap-1.5 text-xs text-mutedText">
                        <Clock className="h-3.5 w-3.5 text-[var(--warning-color)]" />
                        {count(pending)} Orders In The Last 7 Days Have Waited Over 1 Hour For Payment.
                    </p>
                )}
            </div>
            {!current.rows.length ? (
                <EmptyState title="All Clear" description={current.empty} />
            ) : (
                <ul className="m-0 mt-2 max-h-[300px] list-none divide-y divide-border overflow-y-auto p-0">
                    {current.rows.map((o) => {
                        const m = o.status ? getStatusMeta(o.status) : null;
                        return (
                            <li key={o.orderId}>
                                <button
                                    type="button"
                                    onClick={() => navigate(`/admin/track/order/${o.orderId}`)}
                                    className="group flex w-full items-center gap-[12px] px-[16px] py-2.5 text-left hover:bg-surface-muted"
                                >
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center gap-2">
                                            <span className="text-xs font-semibold text-primaryText">#{o.orderId}</span>
                                            {m && <Badge tone={m.tone} dot>{m.label}</Badge>}
                                        </span>
                                        <span className="mt-0.5 block truncate text-xs text-mutedText">
                                            {[o.customerName, o.mobileNo, o.trackingNo && `AWB ${o.trackingNo}`].filter(Boolean).join(' · ')}
                                        </span>
                                    </span>
                                    <span className="shrink-0 text-right">
                                        {o.amount !== undefined && <span className="block text-xs font-semibold tabular-nums text-primaryText">{formatAmount(o.amount)}</span>}
                                        <span className="block text-xs text-mutedText" title={`${formatDate(o.orderTime)} ${formatTime(o.orderTime)}`}>{daysAgo(o.orderTime)}</span>
                                    </span>
                                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-mutedText transition-transform group-hover:translate-x-0.5" />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </ReportCard>
    );
};

export default NeedsAttentionCard;
