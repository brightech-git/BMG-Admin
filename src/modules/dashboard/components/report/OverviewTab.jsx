import { useMemo } from 'react';
import { toNumber } from '../../../../utils/format';
import RecentOrdersCard from '../RecentOrdersCard';
import ReportKpis from './ReportKpis';
import ReportTrendCard from './ReportTrendCard';
import NeedsAttentionCard from './NeedsAttentionCard';
import { FulfilmentCard, OrderStatusCard, PaymentCard, RefundsCombosCard } from './BreakdownCards';
import { PlacesCard, TimingCard, TopCustomersCard, TopProductsCard } from './TopListCards';

/** Everything from /order/dashboard-report for the chosen dates. */
const OverviewTab = ({ report, loading, onOpenTab }) => {
    const r = report || {};
    const recent = useMemo(
        () => (r.recentOrders || []).map((o) => ({ ...o, contact: o.mobileNo, totalAmount: toNumber(o.amount) })),
        [r.recentOrders]
    );

    return (
        <div className="flex flex-col gap-[16px]">
            <ReportKpis report={r} loading={loading} />

            <div className="grid grid-cols-1 gap-[16px] xl:grid-cols-3">
                <div className="min-w-0 xl:col-span-2">
                    <ReportTrendCard trend={r.trend || []} granularity={r.trendGranularity} loading={loading} />
                </div>
                <NeedsAttentionCard data={r.needsAttention} loading={loading} />
            </div>

            <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-2 xl:grid-cols-3">
                <OrderStatusCard rows={r.byOrderStatus || []} loading={loading} />
                <PaymentCard byMode={r.byPaymentMode || []} byStatus={r.byPaymentStatus || []} loading={loading} />
                <FulfilmentCard data={r.fulfilment} loading={loading} />
            </div>

            <div className="grid grid-cols-1 gap-[16px] lg:grid-cols-2 xl:grid-cols-3">
                <TopProductsCard products={r.topProducts || []} subItems={r.topSubItems || []} loading={loading} onOpenReport={() => onOpenTab('products')} />
                <TopCustomersCard rows={r.topCustomers || []} loading={loading} onOpenReport={() => onOpenTab('customers')} />
                <PlacesCard report={r} loading={loading} />
            </div>

            <div className="grid grid-cols-1 gap-[16px] xl:grid-cols-3">
                <div className="min-w-0 xl:col-span-2">
                    <TimingCard byHour={r.byHourOfDay || []} byDay={r.byDayOfWeek || []} loading={loading} />
                </div>
                <RefundsCombosCard refunds={r.refunds || []} combos={r.combos} loading={loading} />
            </div>

            <RecentOrdersCard
                orders={recent}
                loading={loading}
                subtitle="Newest Orders In This Range"
                viewAllTo="/admin/AllOrderPage"
            />
        </div>
    );
};

export default OverviewTab;
