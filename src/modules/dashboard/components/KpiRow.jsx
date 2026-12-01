import { CalendarClock, CheckCircle2, IndianRupee, Receipt, ShoppingBag, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatCard } from '../../../components/ui';
import { formatAmount, formatCompact, formatCount } from '../../../utils/format';

const HEADLINE = {
    todayOrders: { icon: CalendarClock, tone: 'primary', to: '/admin/order/today' },
    totalOrders: { icon: ShoppingBag, tone: 'info', to: '/admin/AllOrderPage' },
    deliveredOrders: { icon: CheckCircle2, tone: 'success', to: '/admin/order/status/DELIVERED' },
    totalUsers: { icon: Users, tone: 'warning', to: '/admin/userDetails' },
};

/** Top row: headline counts from the summary API plus order value for the chosen range. */
const KpiRow = ({ headline, totals, days, loading, ordersLoading }) => {
    const navigate = useNavigate();
    const items = headline.length ? headline : Object.keys(HEADLINE).map((key) => ({ key, label: '' }));

    return (
        <div className="grid min-w-0 grid-cols-2 gap-[12px] md:grid-cols-3 xl:grid-cols-6">
            <StatCard
                className="col-span-2 md:col-span-1 xl:col-span-1"
                label={`Order value (${days}D)`}
                value={<span title={formatAmount(totals.value)}>₹{formatCompact(totals.value)}</span>}
                icon={IndianRupee}
                tone="primary"
                hint={`${formatCount(totals.count)} orders`}
                loading={ordersLoading}
            />
            <StatCard
                className="hidden md:block"
                label="Average order"
                value={formatAmount(totals.average, 0)}
                icon={Receipt}
                tone="neutral"
                hint={`${formatCount(totals.customers)} customers`}
                loading={ordersLoading}
            />
            {items.map((item) => {
                const cfg = HEADLINE[item.key] || { icon: ShoppingBag, tone: 'neutral' };
                return (
                    <StatCard
                        key={item.key}
                        label={item.label}
                        value={formatCount(item.count)}
                        icon={cfg.icon}
                        tone={cfg.tone}
                        loading={loading}
                        onClick={cfg.to ? () => navigate(cfg.to) : undefined}
                    />
                );
            })}
        </div>
    );
};

export default KpiRow;
