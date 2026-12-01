import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, ClipboardList } from 'lucide-react';
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, IconTile, Skeleton } from '../../../components/ui';
import { getStatusMeta } from '../../orders/constants/statusMeta';
import { formatAmount, formatDate, formatTime } from '../../../utils/format';

const StatusBadge = ({ status }) => {
    const m = getStatusMeta(status);
    return <Badge tone={m.tone} dot>{m.label}</Badge>;
};

/** Latest orders in the chosen range. Rows open the order's tracking page. */
const RecentOrdersCard = ({ orders, loading, days }) => {
    const navigate = useNavigate();
    const open = (o) => navigate(`/admin/track/order/${o.orderId}`);

    return (
        <Card>
            <CardHeader
                icon={<IconTile icon={ClipboardList} size="sm" />}
                title="Recent orders"
                subtitle={`Newest orders from the last ${days} days`}
                actions={
                    <Button variant="outline" size="sm" iconRight={<ArrowUpRight className="h-3.5 w-3.5" />} onClick={() => navigate('/admin/order/today')}>
                        View all
                    </Button>
                }
            />
            {loading ? (
                <div className="space-y-2 p-[16px]">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
            ) : !orders.length ? (
                <EmptyState title="No orders in this range" description="Try a longer range above." />
            ) : (
                <>
                    {/* Desktop table */}
                    <div className="hidden overflow-x-auto md:block">
                        <table className="w-full border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-muted text-left text-mutedText">
                                    <th className="px-[16px] py-2.5 font-medium">Order</th>
                                    <th className="px-[16px] py-2.5 font-medium">Customer</th>
                                    <th className="px-[16px] py-2.5 font-medium">Date</th>
                                    <th className="px-[16px] py-2.5 font-medium">Payment</th>
                                    <th className="px-[16px] py-2.5 font-medium">Status</th>
                                    <th className="px-[16px] py-2.5 text-right font-medium">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((o) => (
                                    <tr
                                        key={o.orderId}
                                        onClick={() => open(o)}
                                        className="cursor-pointer border-t border-border transition-colors hover:bg-surface-muted"
                                    >
                                        <td className="px-[16px] py-[12px] font-semibold text-primaryText">#{o.orderId}</td>
                                        <td className="px-[16px] py-[12px]">
                                            <div className="flex items-center gap-2.5">
                                                <Avatar name={o.customerName} />
                                                <div className="min-w-0">
                                                    <div className="truncate font-medium text-primaryText">{o.customerName || '—'}</div>
                                                    <div className="truncate text-mutedText">{o.contact}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-[16px] py-[12px]">
                                            <div className="text-primaryText">{formatDate(o.orderTime)}</div>
                                            <div className="text-mutedText">{formatTime(o.orderTime)}</div>
                                        </td>
                                        <td className="px-[16px] py-[12px] text-secondaryText">{getStatusMeta(o.paymentMode).label}</td>
                                        <td className="px-[16px] py-[12px]"><StatusBadge status={o.status} /></td>
                                        <td className="px-[16px] py-[12px] text-right font-semibold tabular-nums text-primaryText">{formatAmount(o.totalAmount)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {/* Mobile list */}
                    <ul className="m-0 list-none divide-y divide-border p-0 md:hidden">
                        {orders.map((o) => (
                            <li key={o.orderId}>
                                <button type="button" onClick={() => open(o)} className="flex w-full items-center gap-[12px] px-[16px] py-[12px] text-left">
                                    <Avatar name={o.customerName} />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-xs font-semibold text-primaryText">#{o.orderId}</span>
                                            <span className="text-xs font-semibold tabular-nums text-primaryText">{formatAmount(o.totalAmount)}</span>
                                        </div>
                                        <div className="mt-1 flex items-center justify-between gap-2">
                                            <span className="truncate text-xs text-mutedText">
                                                {o.customerName} · {formatDate(o.orderTime)}
                                            </span>
                                            <StatusBadge status={o.status} />
                                        </div>
                                    </div>
                                </button>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </Card>
    );
};

export default RecentOrdersCard;
