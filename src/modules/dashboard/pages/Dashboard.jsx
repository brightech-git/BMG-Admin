import { useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button, Card } from '../../../components/ui';
import { useAuth } from '../../../context/auth/authContext';
import { usePollNewOrders } from '../../../hooks/usePollNewOrders';
import { getAllOrders } from '../../orders/api/orderService';
import { formatDate, formatTime } from '../../../utils/format';
import { useDashboardData } from '../hooks/useDashboardData';
import KpiRow from '../components/KpiRow';
import SalesTrendCard from '../components/SalesTrendCard';
import StatusPipelineCard from '../components/StatusPipelineCard';
import AttentionCard from '../components/AttentionCard';
import RecentOrdersCard from '../components/RecentOrdersCard';

const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const Dashboard = () => {
    const [days, setDays] = useState(7);
    const auth = useAuth() || {};
    const firstName = String(auth.user?.name || '').split(' ')[0];
    const data = useDashboardData(days);
    usePollNewOrders(getAllOrders);

    return (
        <div className="mx-auto flex w-full min-w-0 max-w-[1600px] flex-col gap-[16px] p-1 sm:p-2">
            {/* Page header */}
            <div className="flex flex-wrap items-end justify-between gap-[12px]">
                <div>
                    <h1 className="m-0 text-sm font-semibold text-primaryText">
                        {greeting()}{firstName ? `, ${firstName}` : ''}
                    </h1>
                    <p className="m-0 mt-0.5 text-xs text-mutedText">
                        Here is how the store is doing · {formatDate(new Date())}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {data.updatedAt > 0 && (
                        <span className="hidden text-xs text-mutedText sm:inline">Updated {formatTime(data.updatedAt)}</span>
                    )}
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<RefreshCw className={data.isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />}
                        onClick={data.refetch}
                        disabled={data.isFetching}
                    >
                        Refresh
                    </Button>
                </div>
            </div>

            {data.isError && (
                <Card className="flex items-center gap-[12px] p-[12px]">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[var(--error-color)]" />
                    <span className="flex-1 text-xs text-primaryText">The order summary could not be loaded.</span>
                    <Button size="xs" variant="outline" onClick={data.refetch}>Try again</Button>
                </Card>
            )}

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
                            title="Returns & refunds"
                            subtitle="Refund requests by stage"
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

export default Dashboard;
