import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CreditCard } from 'lucide-react';
import { Badge, Card, CardHeader, IconTile, Skeleton } from '../../../components/ui';
import { getStatusMeta } from '../../orders/constants/statusMeta';
import { formatCount, toNumber } from '../../../utils/format';

const ACTION_STATUSES = ['PLACED', 'PACKING', 'READY_TO_SHIP'];

/** What needs someone today: orders waiting to move, refund requests, and the payment split. */
const AttentionCard = ({ pipeline, refunds, payment, loading }) => {
    const navigate = useNavigate();
    const rows = [
        ...ACTION_STATUSES.map((k) => pipeline.find((p) => p.key === k)).filter(Boolean).map((p) => ({ ...p, to: `/admin/order/status/${p.key}` })),
        ...refunds.filter((r) => r.key === 'REQUESTED').map((r) => ({ ...r, label: 'Refund requests', to: `/admin/order/refund/status/${r.key}` })),
    ];
    const payTotal = Object.values(payment).reduce((s, n) => s + n, 0);
    const payRows = Object.entries(payment).sort((a, b) => b[1] - a[1]);

    return (
        <Card className="flex h-full flex-col">
            <CardHeader icon={<IconTile icon={AlertTriangle} tone="warning" size="sm" />} title="Needs attention" subtitle="Orders waiting for your team" />
            <div className="divide-y divide-border">
                {loading && <div className="space-y-2 p-[16px]">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-8" />)}</div>}
                {!loading &&
                    rows.map((r) => {
                        const meta = getStatusMeta(r.key, r.label);
                        const n = toNumber(r.count);
                        return (
                            <button
                                key={r.to}
                                type="button"
                                onClick={() => navigate(r.to)}
                                className="group flex w-full items-center gap-[12px] px-[16px] py-2.5 text-left hover:bg-surface-muted"
                            >
                                <IconTile icon={meta.icon} tone={meta.tone} size="sm" />
                                <span className="flex-1 truncate text-xs font-medium text-primaryText">{meta.label}</span>
                                <Badge tone={n ? meta.tone : 'neutral'}>{formatCount(n)}</Badge>
                                <ArrowRight className="h-3.5 w-3.5 text-mutedText transition-transform group-hover:translate-x-0.5" />
                            </button>
                        );
                    })}
            </div>
            <div className="mt-auto border-t border-border px-[16px] py-[12px]">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-secondaryText">
                    <CreditCard className="h-3.5 w-3.5" /> Payment mode
                </div>
                {payTotal ? (
                    <>
                        <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
                            {payRows.map(([k, n], i) => (
                                <div
                                    key={k}
                                    title={`${getStatusMeta(k).label}: ${n}`}
                                    className="h-full first:rounded-l-full last:rounded-r-full"
                                    style={{
                                        width: `${(n / payTotal) * 100}%`,
                                        background: i === 0 ? 'var(--primary-color)' : i === 1 ? 'var(--secondary-text-color)' : 'var(--border-color)',
                                    }}
                                />
                            ))}
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                            {payRows.map(([k, n], i) => (
                                <span key={k} className="inline-flex items-center gap-1.5 text-xs text-secondaryText">
                                    <span
                                        className="h-2 w-2 rounded-full"
                                        style={{ background: i === 0 ? 'var(--primary-color)' : i === 1 ? 'var(--secondary-text-color)' : 'var(--border-color)' }}
                                    />
                                    {getStatusMeta(k).label}
                                    <span className="font-semibold text-primaryText">{Math.round((n / payTotal) * 100)}%</span>
                                </span>
                            ))}
                        </div>
                    </>
                ) : (
                    <p className="m-0 text-xs text-mutedText">No orders in this range.</p>
                )}
            </div>
        </Card>
    );
};

export default AttentionCard;
