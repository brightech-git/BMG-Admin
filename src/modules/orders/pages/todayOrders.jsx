import React, { useState, useEffect, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { MyContext } from '../../../context/theme/themeContext';
import { useOrdersByDateRange } from '../hooks/useAllOrder';
import { useMediaQuery } from 'react-responsive';
import { ORDER_COLUMNS, OrderActionButton, renderOrderCell } from '../components/OrderTableCells';
import ResponsiveTable from '../../../components/ui/ResponsiveTable';

import { ArrowRight, Truck } from 'lucide-react';
import { formatAmount, formatCount, formatDate, formatTime, toApiDate } from '../../../utils/format';
import { DateRangePicker, FilterBar, SearchInput } from '../../../components/form';

const OrdersByRange = () => {
    const { themeMode } = useContext(MyContext);
    const [range, setRange] = useState(() => ({ from: toApiDate(new Date()), to: toApiDate(new Date()) }));
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(10);


    const navigate = useNavigate();
    const isMobile = useMediaQuery({ query: '(max-width: 768px)' });
    const isTablet = useMediaQuery({ query: '(max-width: 1024px)' });

    const formattedStartDate = range.from;
    const formattedEndDate = range.to || range.from;

    const { data: orders = [], isLoading, isError, refetch } = useOrdersByDateRange(
        formattedStartDate,
        formattedEndDate
    );

    useEffect(() => {
        refetch();
    }, [formattedStartDate, formattedEndDate, refetch]);

   

    const handleTrackOrder = (orderId) => {
        navigate(`/admin/track/order/${orderId}`);
    };

 

    // The API already filters by date; only the search box filters here.
    const filteredOrders = useMemo(() => {
        const list = Array.isArray(orders) ? orders : [];
        const term = searchQuery.trim().toLowerCase();
        if (!term) return list;
        return list.filter((o) =>
            String(o.orderId ?? '').toLowerCase().includes(term) ||
            String(o.contact ?? '').toLowerCase().includes(term) ||
            String(o.customerName ?? '').toLowerCase().includes(term)
        );
    }, [orders, searchQuery]);

    useEffect(() => setPage(0), [searchQuery, formattedStartDate, formattedEndDate, pageSize]);
    const pageRows = filteredOrders.slice(page * pageSize, (page + 1) * pageSize);
    const totalValue = filteredOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    const handleNextAction = (row) => {
        const path = `/admin/order/status/${row.status}`;
        if (row.status) {
            navigate(path, { state: { key: row.status} });
        }
    };

    const renderCell = (key, row, _themeMode, _showNextArrow, index) =>
        renderOrderCell(key, row, {
            index,
            offset: page * pageSize,
            actions: (o) => (
                <>
                    <OrderActionButton icon={Truck} label="Track Order" onClick={() => handleTrackOrder(o.orderId)} />
                    {o.status && <OrderActionButton icon={ArrowRight} label="Open Status List" tone="primary" onClick={() => handleNextAction(o)} />}
                </>
            ),
        });

    if (isError) {
        return (
            <div className="p-4 md:p-8" style={{ backgroundColor: 'var(--background-color)' }}>
                <div className="p-6 rounded-[var(--border-radius-md)] shadow-professional"
                    style={{ backgroundColor: 'var(--card-background-color)' }}>
                    <div className="p-4 mb-4 rounded-[var(--border-radius-md)] text-white"
                        style={{ backgroundColor: 'var(--error-color)' }}>
                        <p className="text-responsive-sm">Failed to load orders. Please try again.</p>
                    </div>
                    <button
                        onClick={refetch}
                        className="px-4 py-2 text-responsive-sm font-medium text-white rounded-[var(--border-radius-sm)] transition-smooth"
                        style={{ backgroundColor: 'var(--primary-color)' }}
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mt-[20px] overflow-auto">
            <div className="mb-[16px] ml-2 rounded-xl border border-border bg-surface p-[12px] sm:ml-[16px] sm:p-[16px]">
                <div>


                    {/* Header */}
                    <div className="mb-[16px] flex flex-wrap items-end justify-between gap-[12px]">
                        <div>
                            <h2 className="m-0 text-sm font-semibold text-primaryText">Orders By Date</h2>
                            <p className="m-0 mt-0.5 text-xs text-mutedText">
                                {formatCount(filteredOrders.length)} Orders · {formatAmount(totalValue)}
                            </p>
                        </div>
                    </div>

                    <FilterBar
                        className="mb-[12px]"
                        chips={searchQuery ? [{ key: 'q', label: `Search: ${searchQuery}`, onRemove: () => setSearchQuery('') }] : []}
                        onClear={() => setSearchQuery('')}
                    >
                        <DateRangePicker value={range} onChange={setRange} />
                        <SearchInput
                            className="sm:w-72"
                            value={searchQuery}
                            onChange={setSearchQuery}
                            placeholder="Search Order ID, Name Or Mobile"
                        />
                    </FilterBar>

                    <ResponsiveTable
                        headers={ORDER_COLUMNS}
                        data={pageRows}
                        renderCell={renderCell}
                        themeMode={themeMode}
                        actionColumn="actions"
                        isLoading={isLoading}
                        isError={isError}
                        onRetry={refetch}
                        emptyMessage="No Orders In This Date Range"
                        emptyDescription="Pick a wider range or clear the search."
                        totals={{ amount: formatAmount(totalValue) }}
                        totalsLabel={`Total (${formatCount(filteredOrders.length)} Orders)`}
                        pagination={{
                            page,
                            pageSize,
                            total: filteredOrders.length,
                            onPageChange: setPage,
                            onPageSizeChange: setPageSize,
                            itemLabel: 'orders',
                        }}
                    />
                </div>
            </div>

        </div>
    );
};

export default OrdersByRange;