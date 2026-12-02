// Orders by date (opens on today), with every filter the backend's admin order search has.
import { useContext, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MyContext } from '../../../context/theme/themeContext';
import { ORDER_COLUMNS, getOrderMenuItems, renderOrderCell } from '../components/OrderTableCells';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { ReportExporter, ReportExportButtons } from '../../../components/report';
import { ORDER_REPORT_COLUMNS, toOrderReportRows } from '../components/orderReport';
import { EMPTY_ORDER_FILTERS, LegacySearchNote, OrderFilters, describeOrderFilters, toOrderSearchParams } from '../components/OrderFilters';
import { searchAllOrders } from '../api/orderSearchService';
import { useOrderSearch } from '../hooks/useOrderSearch';
import { useOrderStatusDrawer } from '../hooks/useOrderStatusDrawer';
import { normalizeOrder } from '../hooks/useOrderStatusFlow';
import ResponsiveTable from '../../../components/ui/ResponsiveTable';
import { useOrderLabel } from '../../printing';
import { formatAmount, formatCount, formatDate, toApiDate } from '../../../utils/format';
import { DateRangePicker } from '../../../components/form';

const OrdersByRange = () => {
    const { themeMode } = useContext(MyContext);
    const navigate = useNavigate();
    const [range, setRange] = useState(() => ({ from: toApiDate(new Date()), to: toApiDate(new Date()) }));
    const [filters, setFilters] = useState(EMPTY_ORDER_FILTERS);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(10);
    const [reportOpen, setReportOpen] = useState(false);

    const fromDate = range.from;
    const toDate = range.to || range.from;

    const searchParams = useMemo(() => ({ ...toOrderSearchParams(filters), fromDate, toDate }), [filters, fromDate, toDate]);
    const { data, isLoading, isFetching, isError, error, refetch } = useOrderSearch({ ...searchParams, page, size: pageSize }, { enabled: !!fromDate });

    const statusDrawer = useOrderStatusDrawer({ onDone: () => refetch() });
    const orderLabel = useOrderLabel();
    const orders = data?.orders ?? [];
    const totalOrders = data?.totalOrders ?? 0;
    const totalValue = data?.totalAmount;
    const filterText = describeOrderFilters(filters, { hideDates: true });
    const rangeText = `${formatDate(fromDate)}${toDate !== fromDate ? ` To ${formatDate(toDate)}` : ''}`;

    const handleTrackOrder = (orderId) => navigate(`/admin/track/order/${orderId}`);

    const renderCell = (key, row, _themeMode, _showNextArrow, index) =>
        renderOrderCell(key, row, {
            index,
            offset: page * pageSize,
            actions: (o) => (
                <ActionMenu
                    items={getOrderMenuItems(o, {
                        onView: (x) => handleTrackOrder(x.orderId),
                        onLabel: orderLabel.open,
                        onUpdate: (x) => statusDrawer.open(x, 'update'),
                        onCancel: (x) => statusDrawer.open(x, 'cancel'),
                        onNotify: (x) => statusDrawer.sendNotification(normalizeOrder(x)),
                    })}
                />
            ),
        });

    return (
        <div className="mt-[20px] overflow-auto">
            <div className="mb-[16px] ml-2 rounded-xl border border-border bg-surface p-[12px] sm:ml-[16px] sm:p-[16px]">
                <div className="mb-[16px] flex flex-wrap items-end justify-between gap-[12px]">
                    <div>
                        <h2 className="m-0 text-sm font-semibold text-primaryText">Orders By Date</h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">
                            {rangeText} · {formatCount(totalOrders)} {filterText ? 'Matching ' : ''}Orders
                            {typeof totalValue === 'number' && ` · ${formatAmount(totalValue)}`}
                        </p>
                    </div>
                    <ReportExportButtons onOpen={() => setReportOpen(true)} disabled={isLoading || !orders.length} />
                </div>

                <OrderFilters
                    className="mb-[12px]"
                    value={filters}
                    hideDates
                    onChange={(next) => {
                        setFilters(next);
                        setPage(0);
                    }}
                    leading={
                        <DateRangePicker
                            value={range}
                            onChange={(r) => {
                                setRange(r);
                                setPage(0);
                            }}
                        />
                    }
                />
                <LegacySearchNote show={data?.legacy && !!filterText} />

                <ResponsiveTable
                    headers={ORDER_COLUMNS}
                    data={orders}
                    renderCell={renderCell}
                    onRowClick={(row) => handleTrackOrder(row.orderId ?? row.order_id)}
                    themeMode={themeMode}
                    actionColumn="actions"
                    isLoading={isLoading || (isFetching && !orders.length)}
                    isError={isError}
                    error={error}
                    onRetry={refetch}
                    emptyMessage={filterText ? 'No Orders Match These Filters' : 'No Orders In This Date Range'}
                    emptyDescription="Pick A Wider Range Or Clear The Filters."
                    totals={typeof totalValue === 'number' ? { amount: formatAmount(totalValue) } : undefined}
                    totalsLabel={`Total (${formatCount(totalOrders)} Orders)`}
                    pagination={{
                        page,
                        pageSize,
                        total: totalOrders,
                        totalPages: data?.totalPages,
                        onPageChange: setPage,
                        onPageSizeChange: (n) => {
                            setPageSize(n);
                            setPage(0);
                        },
                        pageSizeOptions: [10, 25, 50, 100],
                        itemLabel: 'orders',
                    }}
                />
            </div>

            {statusDrawer.element}
            {orderLabel.element}
            <ReportExporter
                open={reportOpen}
                onClose={() => setReportOpen(false)}
                label="Orders By Date"
                subtitle={[rangeText, filterText].filter(Boolean).join(' · ')}
                columns={ORDER_REPORT_COLUMNS}
                loadRows={async () => toOrderReportRows(await searchAllOrders(searchParams))}
            />
        </div>
    );
};

export default OrdersByRange;
