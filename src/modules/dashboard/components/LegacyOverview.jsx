// The basic dashboard, from /order/status-summary and orders by date. Shown only when the server
// has no /order/dashboard-report yet.
import { useState } from 'react';
import { useDashboardData } from '../hooks/useDashboardData';
import KpiRow from './KpiRow';
import SalesTrendCard from './SalesTrendCard';
import StatusPipelineCard from './StatusPipelineCard';
import AttentionCard from './AttentionCard';
import RecentOrdersCard from './RecentOrdersCard';

const LegacyOverview = () => {
    const [days, setDays] = useState(7);
    const data = useDashboardData(days);

    return (
        <div className="flex flex-col gap-[16px]">
            <KpiRow headline={data.headline} totals={data.totals} days={days} loading={data.isLoading} ordersLoading={data.ordersLoading} />
            <div className="grid grid-cols-1 gap-[16px] xl:grid-cols-3">
                <div className="min-w-0 xl:col-span-2">
                    <SalesTrendCard data={data.trend} days={days} onDaysChange={setDays} loading={data.ordersLoading} />
                </div>
                <AttentionCard pipeline={data.pipeline} refunds={data.refunds} payment={data.totals.payment} loading={data.isLoading} />
            </div>
            <div className="grid grid-cols-1 gap-[16px] xl:grid-cols-3">
                <div className="min-w-0 xl:col-span-2">
                    <RecentOrdersCard orders={data.recent} loading={data.ordersLoading} days={days} />
                </div>
                <div className="flex min-w-0 flex-col gap-[16px]">
                    <StatusPipelineCard items={data.pipeline} total={data.totalInPipeline} loading={data.isLoading} />
                    {data.refunds.length > 0 && (
                        <StatusPipelineCard
                            title="Returns And Refunds"
                            subtitle="Refund Requests By Stage"
                            items={data.refunds}
                            total={0}
                            loading={data.isLoading}
                            basePath="/admin/order/refund/status/"
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default LegacyOverview;
