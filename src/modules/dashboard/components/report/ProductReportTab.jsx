import { useMemo, useState } from 'react';
import ResponsiveTable from '../../../../components/ui/ResponsiveTable';
import { makeReportColumns, ReportExporter, ReportExportButtons } from '../../../../components/report';
import { useItemNames, useSubItems } from '../../../../hooks/useItemNames';
import { formatAmount, formatDate, formatWeight, toNumber, toTitleCase } from '../../../../utils/format';
import { getAllReportRows, getProductReport } from '../../api/dashboardReportService';
import { useProductReport } from '../../hooks/useReports';
import { count, money, moneyFull } from '../../utils/reportFormat';
import { MiniStat, Segmented } from './ReportParts';
import ReportFilters from './ReportFilters';

const GROUPS = [
    { id: 'item', label: 'By Product' },
    { id: 'subItem', label: 'By Sub Item' },
    { id: 'tag', label: 'By Tag' },
];
const BASIS = [
    { id: 'paid', label: 'Paid Orders' },
    { id: 'all', label: 'All Orders' },
];
const PAYMENT_TYPES = ['ONLINE', 'COD', 'RAZORPAY', 'UPI', 'CARD'].map((v) => ({ value: v, label: v === 'COD' ? 'COD' : toTitleCase(v.toLowerCase()) }));
const STATUSES = ['PLACED', 'IN_PROCESSING', 'PACKING', 'READY_TO_SHIP', 'SHIPPED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'NOT_DELIVERED', 'RETURNED', 'REFUNDED', 'CANCELLED']
    .map((v) => ({ value: v, label: toTitleCase(v.replace(/_/g, ' ').toLowerCase()) }));
const EMPTY = { productName: '', itemId: '', subItemId: '', tagNo: '', status: '', paymentType: '' };

const SORT_PARAM = { name: 'name', quantity: 'quantity', orders: 'orders', customers: 'customers', sales: 'sales', netWeight: 'netWeight', lastSoldAt: 'lastSold' };

const nice = (s) => (s ? toTitleCase(String(s).toLowerCase()) : '');
const nameOf = (r, group) =>
    group === 'subItem' ? nice(r.subItemName) || `Sub Item ${r.subItemId ?? '—'}` : nice(r.productName) || `Item ${r.itemId ?? '—'}`;

const headersFor = (group) => [
    { key: 'sno', label: 'S.No', width: 56 },
    { key: 'name', label: group === 'subItem' ? 'Sub Item' : 'Product', sortable: true, grow: true },
    ...(group === 'tag' ? [{ key: 'tagNo', label: 'Tag No' }] : []),
    { key: 'quantity', label: 'Qty', sortable: true, align: 'right' },
    { key: 'orders', label: 'Orders', sortable: true, align: 'right' },
    { key: 'customers', label: 'Customers', sortable: true, align: 'right' },
    { key: 'sales', label: 'Sales', sortable: true, align: 'right' },
    { key: 'share', label: 'Share', width: 120 },
    { key: 'averagePrice', label: 'Avg Price', align: 'right' },
    { key: 'gstAmount', label: 'GST', align: 'right' },
    { key: 'netWeight', label: 'Net Wt', sortable: true, align: 'right' },
    { key: 'soldInCombo', label: 'In Combo', align: 'right' },
    { key: 'lastSoldAt', label: 'Last Sold', sortable: true },
];

const exportColumnsFor = (group) =>
    makeReportColumns([
        { id: 'sno', label: 'S.No', render: 'number', align: 'center' },
        { id: 'name', label: group === 'subItem' ? 'Sub Item' : 'Product' },
        ...(group === 'tag' ? [{ id: 'tagNo', label: 'Tag No' }, { id: 'subItemName', label: 'Sub Item' }] : []),
        { id: 'quantity', label: 'Qty', render: 'number', total: true },
        { id: 'orders', label: 'Orders', render: 'number' },
        { id: 'customers', label: 'Customers', render: 'number' },
        { id: 'sales', label: 'Sales', render: 'currency', total: true },
        { id: 'salesSharePercent', label: 'Share %', render: 'number' },
        { id: 'averagePrice', label: 'Avg Price', render: 'currency' },
        { id: 'grossAmount', label: 'Gross Amount', render: 'currency', total: true, visible: false },
        { id: 'gstAmount', label: 'GST', render: 'currency', total: true },
        { id: 'netWeight', label: 'Net Wt', render: 'number', total: true },
        { id: 'grossWeight', label: 'Gross Wt', render: 'number', total: true, visible: false },
        { id: 'firstSoldAt', label: 'First Sold', render: 'date', visible: false },
        { id: 'lastSoldAt', label: 'Last Sold', render: 'date' },
    ]);

/** Product-wise sales for the dashboard range: by product, sub item or tag, with filters and Print / Export. */
const ProductReportTab = ({ range, rangeText }) => {
    const [group, setGroup] = useState('item');
    const [basis, setBasis] = useState('paid');
    const [filters, setFilters] = useState(EMPTY);
    const [page, setPage] = useState(0);
    const [size, setSize] = useState(25);
    const [sort, setSort] = useState({ key: 'sales', dir: 'desc' });
    const [exportOpen, setExportOpen] = useState(false);

    const { items } = useItemNames();
    const itemOptions = useMemo(
        () => (Array.isArray(items) ? items : items?.data ?? []).map((i) => ({ value: String(i.ITEMID ?? i.itemId ?? i.id), label: nice(i.ITEMNAME ?? i.itemName ?? i.name) })),
        [items]
    );
    const { data: subData } = useSubItems(filters.itemId || null);
    const subOptions = useMemo(
        () => (Array.isArray(subData) ? subData : subData?.data ?? []).map((s) => ({ value: String(s.subItemId ?? s.SUBITEMID ?? s.id), label: nice(s.subItemName ?? s.SUBITEMNAME ?? s.name) })),
        [subData]
    );

    const fields = useMemo(
        () => [
            { key: 'productName', label: 'Search Product Name', type: 'search' },
          //  { key: 'itemId', label: 'Product', type: 'select', options: itemOptions, placeholder: 'All Products' },
           // ...(filters.itemId ? [{ key: 'subItemId', label: 'Sub Item', type: 'select', options: subOptions, placeholder: 'All Sub Items' }] : []),
            { key: 'tagNo', label: 'Tag No', width: 'sm:w-32' },
            { key: 'status', label: 'Status', type: 'select', options: STATUSES, placeholder: 'All Status' },
            //{ key: 'paymentType', label: 'Payment Mode', type: 'select', options: PAYMENT_TYPES, placeholder: 'All Payment Modes' },
        ],
        [itemOptions, subOptions, filters.itemId]
    );

    const base = useMemo(
        () => ({
            fromDate: range.from,
            toDate: range.to,
            groupBy: group,
            ...filters,
            includeUnpaid: basis === 'all' ? true : undefined,
            sortBy: SORT_PARAM[sort.key],
            sortDir: sort.dir,
        }),
        [range, group, filters, basis, sort]
    );
    const params = useMemo(() => ({ ...base, page, size }), [base, page, size]);
    const { data, isLoading, isFetching, isError, error, refetch } = useProductReport(params);
    const rows = data?.rows || [];
    const t = data?.totals || {};
    const headers = useMemo(() => headersFor(group), [group]);
    const maxShare = Math.max(1, ...rows.map((r) => toNumber(r.salesSharePercent)));

    const resetPage = () => setPage(0);
    const apply = (f) => {
        setFilters({ ...f, subItemId: f.itemId === filters.itemId ? f.subItemId : '' });
        resetPage();
    };

    const renderCell = (key, r, _m, _a, i) => {
        switch (key) {
            case 'sno':
                return page * size + i + 1;
            case 'name':
                return (
                    <div className="min-w-0">
                        <div className="max-w-[320px] truncate font-medium text-primaryText" title={nameOf(r, group)}>{nameOf(r, group)}</div>
                        <div className="text-mutedText">
                            {group === 'subItem' ? `ID ${r.subItemId ?? '—'}` : group === 'tag' && r.subItemName ? nice(r.subItemName) : `Item ID ${r.itemId ?? '—'}`}
                        </div>
                    </div>
                );
            case 'sales':
            case 'averagePrice':
            case 'gstAmount':
                return <span className={key === 'sales' ? 'font-medium tabular-nums' : 'tabular-nums'}>{formatAmount(r[key], 2)}</span>;
            case 'share':
                return (
                    <div className="flex items-center gap-2" title={`${toNumber(r.salesSharePercent).toFixed(2)}% Of Sales`}>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                            <span className="block h-full rounded-full bg-[var(--primary-color)]" style={{ width: `${Math.max(2, (toNumber(r.salesSharePercent) / maxShare) * 100)}%` }} />
                        </span>
                        <span className="w-12 text-right tabular-nums text-secondaryText">{toNumber(r.salesSharePercent).toFixed(1)}%</span>
                    </div>
                );
            case 'netWeight':
                return toNumber(r.netWeight) ? formatWeight(r.netWeight) : '—';
            case 'lastSoldAt':
                return formatDate(r.lastSoldAt) || '—';
            case 'quantity':
            case 'orders':
            case 'customers':
            case 'soldInCombo':
                return <span className="tabular-nums">{toNumber(r[key]) ? count(r[key]) : key === 'soldInCombo' ? '—' : 0}</span>;
            default:
                return r[key] ?? '—';
        }
    };

    const exportRows = async () =>
        (await getAllReportRows(getProductReport, base)).map((r, i) => ({
            ...r,
            sno: i + 1,
            name: nameOf(r, group),
            subItemName: nice(r.subItemName),
            salesSharePercent: toNumber(r.salesSharePercent).toFixed(2),
            netWeight: toNumber(r.netWeight).toFixed(3),
            grossWeight: toNumber(r.grossWeight).toFixed(3),
        }));

    return (
        <div className="flex flex-col gap-[12px]">
            <div className="grid grid-cols-2 gap-[8px] sm:grid-cols-3 xl:grid-cols-6">
                <MiniStat label="Sales" value={isLoading ? '…' : money(t.sales)} hint={moneyFull(t.sales)} />
                <MiniStat label="Quantity Sold" value={isLoading ? '…' : count(t.quantity)} />
                <MiniStat label="Orders" value={isLoading ? '…' : count(t.orders)} />
                <MiniStat label="Customers" value={isLoading ? '…' : count(t.customers)} />
                <MiniStat label="Net Weight" value={isLoading ? '…' : formatWeight(t.netWeight)} hint={`Gross ${formatWeight(t.grossWeight)}`} />
                <MiniStat label="GST" value={isLoading ? '…' : money(t.gstAmount)} hint={`Gross Amount ${money(t.grossAmount)}`} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
                <Segmented
                    options={GROUPS}
                    value={group}
                    onChange={(g) => {
                        setGroup(g);
                        setSort({ key: 'sales', dir: 'desc' });
                        resetPage();
                    }}
                />
                <Segmented
                    options={BASIS}
                    value={basis}
                    onChange={(b) => {
                        setBasis(b);
                        resetPage();
                    }}
                />
            </div>

            <ReportFilters
                fields={fields}
                value={filters}
                onApply={apply}
                actions={<ReportExportButtons onOpen={() => setExportOpen(true)} disabled={isLoading || !rows.length} />}
            />

            <ResponsiveTable
                headers={headers}
                data={rows.map((r, i) => ({ ...r, id: `${r.itemId ?? ''}-${r.subItemId ?? ''}-${r.tagNo ?? ''}-${i}` }))}
                renderCell={renderCell}
                isLoading={isLoading}
                isError={isError}
                error={error}
                onRetry={refetch}
                sort={sort}
                onSortChange={(s) => {
                    setSort(s);
                    resetPage();
                }}
                emptyMessage="No Products Sold"
                emptyDescription="Change The Dates Or Filters."
                maxHeight="640px"
                className={isFetching && !isLoading ? 'opacity-70 transition-opacity' : undefined}
                totals={rows.length ? {
                    quantity: count(t.quantity),
                    orders: count(t.orders),
                    customers: count(t.customers),
                    sales: formatAmount(t.sales, 2),
                    gstAmount: formatAmount(t.gstAmount, 2),
                    netWeight: formatWeight(t.netWeight),
                } : undefined}
                totalsLabel={`Total (${count(data?.totalRows)} Rows)`}
                pagination={{
                    page,
                    pageSize: size,
                    total: data?.totalRows ?? 0,
                    totalPages: data?.totalPages,
                    onPageChange: setPage,
                    onPageSizeChange: (n) => {
                        setSize(n);
                        resetPage();
                    },
                    pageSizeOptions: [25, 50, 100, 200],
                    itemLabel: 'rows',
                }}
            />

            <ReportExporter
                open={exportOpen}
                onClose={() => setExportOpen(false)}
                label={`Product Wise Sales (${GROUPS.find((g) => g.id === group)?.label.replace('By ', '')})`}
                subtitle={`${rangeText}${basis === 'all' ? ' · All Orders' : ' · Paid Orders'}`}
                columns={exportColumnsFor(group)}
                loadRows={exportRows}
            />
        </div>
    );
};

export default ProductReportTab;
