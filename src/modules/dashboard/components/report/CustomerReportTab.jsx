import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Drawer, EmptyState, Skeleton } from '../../../../components/ui';
import ResponsiveTable from '../../../../components/ui/ResponsiveTable';
import { makeReportColumns, ReportExporter, ReportExportButtons } from '../../../../components/report';
import { formatAmount, formatDate, formatTime, formatWeight, toNumber, toTitleCase } from '../../../../utils/format';
import { getStatusMeta } from '../../../orders/constants/statusMeta';
import { useOrderSearch } from '../../../orders/hooks/useOrderSearch';
import { getAllReportRows, getCustomerReport } from '../../api/dashboardReportService';
import { useCustomerReport } from '../../hooks/useReports';
import { count, money, moneyFull } from '../../utils/reportFormat';
import { MiniStat } from './ReportParts';
import ReportFilters from './ReportFilters';

const TYPE = {
    REPEAT: { label: 'Repeat', tone: 'success' },
    ONE_TIME: { label: 'One Time', tone: 'info' },
    NOT_PAID: { label: 'Not Paid', tone: 'neutral' },
};

const FIELDS = [
    { key: 'q', label: 'Search Name Or Mobile', type: 'search' },
    { key: 'email', label: 'Email' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'pincode', label: 'Pincode', width: 'sm:w-28' },
    { key: 'minOrders', label: 'Min Orders', type: 'number', width: 'sm:w-28' },
    { key: 'minSales', label: 'Min Sales ₹', type: 'number', width: 'sm:w-32' },
];
const EMPTY = Object.fromEntries(FIELDS.map((f) => [f.key, '']));

const HEADERS = [
    { key: 'sno', label: 'S.No', width: 56 },
    { key: 'customerName', label: 'Customer', sortable: true, grow: true },
    { key: 'mobileNo', label: 'Mobile' },
    { key: 'location', label: 'Location' },
    { key: 'orders', label: 'Orders', sortable: true, align: 'right' },
    { key: 'paidOrders', label: 'Paid', sortable: true, align: 'right' },
    { key: 'cancelledOrders', label: 'Cancelled', align: 'right' },
    { key: 'netSales', label: 'Net Sales', sortable: true, align: 'right' },
    { key: 'averageOrderValue', label: 'Avg Order', align: 'right' },
    { key: 'itemsBought', label: 'Items', sortable: true, align: 'right' },
    { key: 'netWeightBought', label: 'Net Wt', align: 'right' },
    { key: 'lastOrderAt', label: 'Last Order', sortable: true },
    { key: 'customerType', label: 'Type', align: 'center' },
];
const SORT_PARAM = { customerName: 'name', orders: 'orders', paidOrders: 'paidOrders', netSales: 'sales', itemsBought: 'items', lastOrderAt: 'lastOrder' };

const EXPORT_COLUMNS = makeReportColumns([
    { id: 'sno', label: 'S.No', render: 'number', align: 'center' },
    { id: 'customerName', label: 'Customer' },
    { id: 'mobileNo', label: 'Mobile' },
    { id: 'email', label: 'Email', visible: false },
    { id: 'city', label: 'City' },
    { id: 'state', label: 'State' },
    { id: 'pincode', label: 'Pincode', visible: false },
    { id: 'orders', label: 'Orders', render: 'number', total: true },
    { id: 'paidOrders', label: 'Paid Orders', render: 'number', total: true },
    { id: 'cancelledOrders', label: 'Cancelled', render: 'number', total: true, visible: false },
    { id: 'netSales', label: 'Net Sales', render: 'currency', total: true },
    { id: 'averageOrderValue', label: 'Avg Order', render: 'currency' },
    { id: 'itemsBought', label: 'Items', render: 'number', total: true },
    { id: 'firstOrderAt', label: 'First Order', render: 'date', visible: false },
    { id: 'lastOrderAt', label: 'Last Order', render: 'date' },
    { id: 'customerType', label: 'Type' },
]);

const nameOf = (r) => (r.customerName ? toTitleCase(String(r.customerName).toLowerCase()) : '—');

const toParams = (f) => {
    const q = String(f.q || '').trim();
    const digits = /^[\d\s+-]+$/.test(q);
    return {
        mobileNo: digits ? q : '',
        customerName: digits ? '' : q,
        email: f.email,
        city: f.city,
        state: f.state,
        pincode: f.pincode,
        minOrders: f.minOrders,
        minSales: f.minSales,
    };
};

/** A customer's orders in the range, newest first. */
const CustomerOrdersDrawer = ({ customer, range, onClose }) => {
    const navigate = useNavigate();
    const { data, isLoading } = useOrderSearch(
        { mobileNo: customer?.mobileNo, fromDate: range.from, toDate: range.to, size: 100, sortBy: 'orderTime', sortDir: 'desc' },
        { enabled: !!customer }
    );
    const orders = data?.orders || [];
    return (
        <Drawer open={!!customer} onClose={onClose} title={customer ? nameOf(customer) : ''} subtitle={customer ? `${customer.mobileNo}${customer.email ? ` · ${customer.email}` : ''}` : ''} size="md">
            {customer && (
                <div className="flex flex-col gap-[12px]">
                    <div className="grid grid-cols-2 gap-[8px] sm:grid-cols-4">
                        <MiniStat label="Net Sales" value={money(customer.netSales)} />
                        <MiniStat label="Orders" value={`${count(customer.paidOrders)} / ${count(customer.orders)}`} hint="Paid / All" />
                        <MiniStat label="Avg Order" value={money(customer.averageOrderValue)} />
                        <MiniStat label="Items" value={count(customer.itemsBought)} />
                    </div>
                    <p className="m-0 text-xs text-mutedText">
                        First Order {formatDate(customer.firstOrderAt)} · Last Order {formatDate(customer.lastOrderAt)}
                        {customer.city ? ` · ${toTitleCase(String(customer.city).toLowerCase())}` : ''}
                    </p>
                    <p className="m-0 text-xs font-semibold text-secondaryText">Orders In This Range</p>
                    {isLoading ? (
                        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
                    ) : !orders.length ? (
                        <EmptyState title="No Orders Found" />
                    ) : (
                        <ul className="m-0 list-none divide-y divide-border rounded-lg border border-border p-0">
                            {orders.map((o) => {
                                const m = getStatusMeta(o.status);
                                return (
                                    <li key={o.orderId}>
                                        <button type="button" onClick={() => navigate(`/admin/track/order/${o.orderId}`)} className="flex w-full items-center gap-[12px] px-[12px] py-2.5 text-left hover:bg-surface-muted">
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-xs font-semibold text-primaryText">#{o.orderId}</span>
                                                <span className="block text-xs text-mutedText">
                                                    {formatDate(o.orderTime)} {formatTime(o.orderTime)} · {(o.orderItems || []).length} Items
                                                </span>
                                            </span>
                                            <Badge tone={m.tone} dot>{m.label}</Badge>
                                            <span className="w-24 text-right text-xs font-semibold tabular-nums text-primaryText">{formatAmount(o.totalAmount)}</span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            )}
        </Drawer>
    );
};

/** Customer-wise sales for the dashboard range, with filters, sorting, paging and Print / Export. */
const CustomerReportTab = ({ range, rangeText }) => {
    const [filters, setFilters] = useState(EMPTY);
    const [page, setPage] = useState(0);
    const [size, setSize] = useState(25);
    const [sort, setSort] = useState({ key: 'netSales', dir: 'desc' });
    const [selected, setSelected] = useState(null);
    const [exportOpen, setExportOpen] = useState(false);

    const base = useMemo(
        () => ({ fromDate: range.from, toDate: range.to, ...toParams(filters), sortBy: SORT_PARAM[sort.key], sortDir: sort.dir }),
        [range, filters, sort]
    );
    const params = useMemo(() => ({ ...base, page, size }), [base, page, size]);
    const { data, isLoading, isFetching, isError, error, refetch } = useCustomerReport(params);
    const rows = data?.rows || [];
    const t = data?.totals || {};

    const apply = (f) => {
        setFilters(f);
        setPage(0);
    };

    const renderCell = (key, r, _m, _a, i) => {
        switch (key) {
            case 'sno':
                return page * size + i + 1;
            case 'customerName':
                return (
                    <div className="min-w-0">
                        <div className="truncate font-medium text-primaryText">{nameOf(r)}</div>
                        {r.email && <div className="max-w-[220px] truncate text-mutedText" title={r.email}>{r.email}</div>}
                    </div>
                );
            case 'location':
                return [r.city, r.state].filter(Boolean).map((x) => toTitleCase(String(x).toLowerCase())).join(', ') || '—';
            case 'netSales':
            case 'averageOrderValue':
                return <span className="font-medium tabular-nums">{formatAmount(r[key], 2)}</span>;
            case 'netWeightBought':
                return toNumber(r[key]) ? formatWeight(r[key]) : '—';
            case 'lastOrderAt':
                return (
                    <div>
                        <div>{formatDate(r.lastOrderAt)}</div>
                        {r.lastOrderId && <div className="text-mutedText">#{r.lastOrderId}</div>}
                    </div>
                );
            case 'customerType': {
                const m = TYPE[r.customerType] || TYPE.NOT_PAID;
                return <Badge tone={m.tone}>{m.label}</Badge>;
            }
            case 'orders':
            case 'paidOrders':
            case 'cancelledOrders':
            case 'itemsBought':
                return <span className="tabular-nums">{count(r[key])}</span>;
            default:
                return r[key] ?? '—';
        }
    };

    const exportRows = async () =>
        (await getAllReportRows(getCustomerReport, base)).map((r, i) => ({
            ...r,
            sno: i + 1,
            customerName: nameOf(r),
            city: r.city ? toTitleCase(String(r.city).toLowerCase()) : '',
            state: r.state ? toTitleCase(String(r.state).toLowerCase()) : '',
            customerType: (TYPE[r.customerType] || TYPE.NOT_PAID).label,
        }));

    return (
        <div className="flex flex-col gap-[12px]">
            <div className="grid grid-cols-2 gap-[8px] sm:grid-cols-3 xl:grid-cols-6">
                <MiniStat label="Customers" value={isLoading ? '…' : count(t.customers)} />
                <MiniStat label="Repeat Customers" value={isLoading ? '…' : count(t.repeatCustomers)} hint={toNumber(t.customers) ? `${((toNumber(t.repeatCustomers) / toNumber(t.customers)) * 100).toFixed(1)}% Of Customers` : undefined} />
                <MiniStat label="Net Sales" value={isLoading ? '…' : money(t.netSales)} hint={moneyFull(t.netSales)} />
                <MiniStat label="Orders" value={isLoading ? '…' : count(t.orders)} hint={`${count(t.paidOrders)} Paid`} />
                <MiniStat label="Items Bought" value={isLoading ? '…' : count(t.itemsBought)} />
                <MiniStat label="Sales Per Customer" value={isLoading ? '…' : money(toNumber(t.customers) ? toNumber(t.netSales) / toNumber(t.customers) : 0)} />
            </div>

            <ReportFilters
                fields={FIELDS}
                value={filters}
                onApply={apply}
                actions={<ReportExportButtons onOpen={() => setExportOpen(true)} disabled={isLoading || !rows.length} />}
            />

            <ResponsiveTable
                headers={HEADERS}
                data={rows.map((r) => ({ ...r, id: r.mobileNo }))}
                renderCell={renderCell}
                isLoading={isLoading}
                isError={isError}
                error={error}
                onRetry={refetch}
                onRowClick={(r) => setSelected(r)}
                sort={sort}
                onSortChange={(s) => {
                    setSort(s);
                    setPage(0);
                }}
                emptyMessage="No Customers Found"
                emptyDescription="Change The Dates Or Filters."
                maxHeight="640px"
                className={isFetching && !isLoading ? 'opacity-70 transition-opacity' : undefined}
                totals={rows.length ? {
                    orders: count(t.orders),
                    paidOrders: count(t.paidOrders),
                    netSales: formatAmount(t.netSales, 2),
                    itemsBought: count(t.itemsBought),
                } : undefined}
                totalsLabel={`Total (${count(t.customers)} Customers)`}
                pagination={{
                    page,
                    pageSize: size,
                    total: data?.totalRows ?? 0,
                    totalPages: data?.totalPages,
                    onPageChange: setPage,
                    onPageSizeChange: (n) => {
                        setSize(n);
                        setPage(0);
                    },
                    pageSizeOptions: [25, 50, 100, 200],
                    itemLabel: 'customers',
                }}
            />

            <CustomerOrdersDrawer customer={selected} range={range} onClose={() => setSelected(null)} />
            <ReportExporter
                open={exportOpen}
                onClose={() => setExportOpen(false)}
                label="Customer Wise Sales"
                subtitle={rangeText}
                columns={EXPORT_COLUMNS}
                loadRows={exportRows}
            />
        </div>
    );
};

export default CustomerReportTab;
