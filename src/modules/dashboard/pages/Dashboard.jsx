import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { startOfMonth, startOfYear, subDays } from 'date-fns';
import { AlertCircle, Gem, LayoutDashboard, RefreshCw, Users } from 'lucide-react';
import { Button, Card } from '../../../components/ui';
import { DATE_PRESETS, DateRangePicker } from '../../../components/form';
import { useAuth } from '../../../context/auth/authContext';
import { usePollNewOrders } from '../../../hooks/usePollNewOrders';
import { getAllOrders } from '../../orders/api/orderService';
import { formatDate, formatTime, toApiDate } from '../../../utils/format';
import { useDashboardReport } from '../hooks/useReports';
import { Segmented } from '../components/report/ReportParts';
import OverviewTab from '../components/report/OverviewTab';
import CustomerReportTab from '../components/report/CustomerReportTab';
import ProductReportTab from '../components/report/ProductReportTab';
import LegacyOverview from '../components/LegacyOverview';

const TABS = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
    { id: 'customers', label: 'Customer Report', icon: <Users className="h-3.5 w-3.5" /> },
    { id: 'products', label: 'Product Report', icon: <Gem className="h-3.5 w-3.5" /> },
];

const PRESETS = [
    ...DATE_PRESETS,
    { id: '90d', label: 'Last 90 Days', range: () => [subDays(new Date(), 89), new Date()] },
    { id: 'year', label: 'This Year', range: () => [startOfYear(new Date()), new Date()] },
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
};

/**
 * Admin dashboard: overview from /order/dashboard-report plus customer-wise and product-wise reports.
 * Dates and tab live in the address (?tab=customers&from=2026-11-01&to=2026-11-30) so a view can be shared.
 */
const Dashboard = () => {
    const auth = useAuth() || {};
    const firstName = String(auth.user?.name || '').split(' ')[0];
    usePollNewOrders(getAllOrders);

    const [params, setParams] = useSearchParams();
    const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'overview';
    const range = useMemo(() => {
        const from = params.get('from');
        const to = params.get('to');
        if (DATE_RE.test(from || '') && DATE_RE.test(to || '') && from <= to) return { from, to };
        return { from: toApiDate(startOfMonth(new Date())), to: toApiDate(new Date()) };
    }, [params]);
    const rangeText = `${formatDate(range.from)} To ${formatDate(range.to)}`;

    const update = useCallback(
        (patch) => {
            const next = new URLSearchParams(params);
            Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
            setParams(next, { replace: true });
        },
        [params, setParams]
    );

    const queryClient = useQueryClient();
    const report = useDashboardReport({ fromDate: range.from, toDate: range.to });
    const refresh = () =>
        Promise.all(['dashboardReport', 'customerReport', 'productReport', 'orderSearch'].map((k) => queryClient.invalidateQueries({ queryKey: [k] })));
    const noReportApi = report.error?.notAvailable;
    const warnings = report.data?.warnings || [];

    return (
        <div className="mx-auto flex w-full min-w-0 max-w-[1600px] flex-col gap-[16px] p-1 sm:p-2">
            {/* Page header */}
            <div className="flex flex-wrap items-end justify-between gap-[12px]">
                <div className="min-w-0">
                    <h1 className="m-0 text-sm font-semibold text-primaryText">
                        {greeting()}
                        {firstName ? `, ${firstName}` : ''}
                    </h1>
                    <p className="m-0 mt-0.5 text-xs text-mutedText">Store Performance · {rangeText}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {report.data?.period?.generatedAt && (
                        <span className="hidden text-xs text-mutedText sm:inline">Updated {formatTime(report.data.period.generatedAt)}</span>
                    )}
                    {!noReportApi && (
                        <DateRangePicker className="w-56" align="end" value={range} presets={PRESETS} onChange={(r) => update({ from: r.from, to: r.to })} />
                    )}
                    <Button
                        variant="outline"
                        size="sm"
                        icon={<RefreshCw className={report.isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />}
                        onClick={refresh}
                        disabled={report.isFetching}
                    >
                        Refresh
                    </Button>
                </div>
            </div>

            {!noReportApi && <Segmented size="md" options={TABS} value={tab} onChange={(id) => update({ tab: id === 'overview' ? '' : id })} className="self-start" />}

            {report.isError && !noReportApi && (
                <Card className="flex items-center gap-[12px] p-[12px]">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[var(--error-color)]" />
                    <span className="flex-1 text-xs text-primaryText">{report.error?.message || 'The Dashboard Could Not Be Loaded.'}</span>
                    <Button size="xs" variant="outline" onClick={() => report.refetch()}>Try Again</Button>
                </Card>
            )}
            {warnings.length > 0 && tab === 'overview' && (
                <Card className="flex items-center gap-[12px] p-[12px]">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[var(--warning-color)]" />
                    <span className="flex-1 text-xs text-secondaryText">Some Sections Could Not Be Loaded: {warnings.join(', ')}.</span>
                </Card>
            )}

            {noReportApi ? (
                <>
                    <Card className="flex items-center gap-[12px] p-[12px]">
                        <AlertCircle className="h-4 w-4 shrink-0 text-[var(--info-color)]" />
                        <span className="flex-1 text-xs text-secondaryText">
                            Showing The Basic Dashboard. Reports And Date Filters Appear Once The Server Has The Latest Update.
                        </span>
                    </Card>
                    <LegacyOverview />
                </>
            ) : tab === 'customers' ? (
                <CustomerReportTab range={range} rangeText={rangeText} />
            ) : tab === 'products' ? (
                <ProductReportTab range={range} rangeText={rangeText} />
            ) : (
                <OverviewTab report={report.data} loading={report.isLoading} onOpenTab={(id) => update({ tab: id })} />
            )}
        </div>
    );
};

export default Dashboard;
