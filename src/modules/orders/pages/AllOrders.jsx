// All orders, with every filter the backend's admin order search has.
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { formatAmount, formatCount } from '../../../utils/format';

const AllOrders = () => {
    const navigate = useNavigate();
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [filters, setFilters] = useState(EMPTY_ORDER_FILTERS);
    const [reportOpen, setReportOpen] = useState(false);

    const searchParams = useMemo(() => toOrderSearchParams(filters), [filters]);
    const { data, isLoading, isFetching, isError, error, refetch } = useOrderSearch({ ...searchParams, page, size: rowsPerPage });

    const statusDrawer = useOrderStatusDrawer({ onDone: () => refetch() });
    const orderLabel = useOrderLabel();
    const orders = data?.orders ?? [];
    const totalOrders = data?.totalOrders;
    const hasFilters = describeOrderFilters(filters) !== '';

    const applyFilters = (next) => {
        setFilters(next);
        setPage(0);
    };
    const handleTrackOrder = (orderId) => navigate(`/admin/track/order/${orderId}`);

    const renderCell = (key, row, _themeMode, _showNextArrow, index) =>
        renderOrderCell(key, row, {
            index,
            offset: page * rowsPerPage,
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
                        <h2 className="m-0 text-sm font-semibold text-primaryText">All Orders</h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">
                            {typeof totalOrders === 'number' ? `${formatCount(totalOrders)} ${hasFilters ? 'Matching ' : ''}Orders` : 'Loading Orders…'}
                            {typeof data?.totalAmount === 'number' && ` · ${formatAmount(data.totalAmount)} In Total`}
                        </p>
                    </div>
                    <ReportExportButtons onOpen={() => setReportOpen(true)} disabled={isLoading || !orders.length} />
                </div>

                <OrderFilters className="mb-[12px]" value={filters} onChange={applyFilters} />
                <LegacySearchNote show={data?.legacy && hasFilters} />

                <ResponsiveTable
                    headers={ORDER_COLUMNS}
                    data={orders}
                    renderCell={renderCell}
                    onRowClick={(row) => handleTrackOrder(row.orderId ?? row.order_id)}
                    actionColumn="actions"
                    isLoading={isLoading || (isFetching && !orders.length)}
                    isError={isError}
                    error={error}
                    onRetry={refetch}
                    emptyMessage={hasFilters ? 'No Orders Match These Filters' : 'No Orders Yet'}
                    pagination={{
                        page,
                        pageSize: rowsPerPage,
                        total: typeof totalOrders === 'number' ? totalOrders : undefined,
                        totalPages: data?.totalPages,
                        onPageChange: setPage,
                        onPageSizeChange: (n) => {
                            setRowsPerPage(n);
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
                label="All Orders"
                subtitle={describeOrderFilters(filters) || undefined}
                columns={ORDER_REPORT_COLUMNS}
                loadRows={async () => toOrderReportRows(await searchAllOrders(searchParams))}
            />
        </div>
    );
};

export default AllOrders;
