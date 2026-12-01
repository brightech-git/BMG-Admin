import { useNavigate } from 'react-router-dom';
import { ChevronRight, Workflow } from 'lucide-react';
import { Card, CardHeader, EmptyState, IconTile, Skeleton } from '../../../components/ui';
import { getStatusMeta } from '../../orders/constants/statusMeta';
import { formatCount, toNumber } from '../../../utils/format';

/** Orders in each status, as a ranked list with a bar for share of all orders. */
const StatusPipelineCard = ({ items, total, loading, title = 'Order status', subtitle, basePath = '/admin/order/status/' }) => {
    const navigate = useNavigate();
    const max = Math.max(1, ...items.map((i) => toNumber(i.count)));

    return (
        <Card className="flex h-full flex-col">
            <CardHeader
                icon={<IconTile icon={Workflow} size="sm" />}
                title={title}
                subtitle={subtitle ?? `${formatCount(total)} orders in all`}
            />
            <div className="flex-1 overflow-y-auto px-2 py-2">
                {loading &&
                    Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="flex items-center gap-[12px] px-2 py-2.5">
                            <Skeleton className="h-8 w-8 rounded-lg" />
                            <div className="flex-1 space-y-1.5">
                                <Skeleton className="h-3 w-24" />
                                <Skeleton className="h-1.5 w-full" />
                            </div>
                        </div>
                    ))}
                {!loading && !items.length && <EmptyState title="No orders yet" />}
                {!loading &&
                    items.map((item) => {
                        const meta = getStatusMeta(item.key, item.label);
                        const count = toNumber(item.count);
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => navigate(basePath + item.key)}
                                className="group flex w-full items-center gap-[12px] rounded-lg px-2 py-2 text-left transition-colors hover:bg-surface-muted"
                            >
                                <IconTile icon={meta.icon} tone={meta.tone} size="sm" />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-baseline justify-between gap-2">
                                        <span className="truncate text-xs font-medium text-primaryText">{meta.label}</span>
                                        <span className="shrink-0 text-xs font-semibold tabular-nums text-primaryText">
                                            {formatCount(count)}
                                            {typeof item.percentage === 'number' && (
                                                <span className="ml-1.5 font-normal text-mutedText">{toNumber(item.percentage).toFixed(1)}%</span>
                                            )}
                                        </span>
                                    </div>
                                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                                        <div
                                            className="h-full rounded-full bg-[var(--primary-color)] transition-[width] duration-500"
                                            style={{ width: `${count ? Math.max(3, (count / max) * 100) : 0}%` }}
                                        />
                                    </div>
                                </div>
                                <ChevronRight className="h-4 w-4 shrink-0 text-mutedText opacity-0 transition-opacity group-hover:opacity-100" />
                            </button>
                        );
                    })}
            </div>
        </Card>
    );
};

export default StatusPipelineCard;
