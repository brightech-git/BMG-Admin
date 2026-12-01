import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllOrders } from '../hooks/useAllOrder';
import { format, subDays, parseISO, isWithinInterval } from 'date-fns';
import { useMediaQuery } from 'react-responsive';
import { ORDER_COLUMNS, OrderActionButton, renderOrderCell } from '../components/OrderTableCells';
import ResponsiveTable from '../../../components/ui/ResponsiveTable';
import StatusChip from '../../../components/ui/StatusChip';
import { ArrowRight, Truck,ChevronRight, ChevronLeft } from 'lucide-react';
// Icons (still using MUI icons, but styled via CSS)
import { Search as SearchIcon, RemoveRedEye, ArrowForward } from '@mui/icons-material';
import { formatAmount, formatCount } from '../../../utils/format';

const AllOrders = () => {
  

    const navigate = useNavigate();
    const isMobile = useMediaQuery({ query: '(max-width: 768px)' });
    const isTablet = useMediaQuery({ query: '(max-width: 1024px)' });


       const [page, setPage] = useState(0);
        const [rowsPerPage, setRowsPerPage] = useState(10);

    const { data: orders = [], isLoading, isError, refetch } = useAllOrders(page,rowsPerPage);



    const handleTrackOrder = (orderId) => {
        navigate(`/track/order/${orderId}`);
    };

    const totalOrders = orders?.totalOrders;
    const totalPages = orders?.totalPages || orders?.totalOrders;

    const filteredOrders = Array.isArray(orders?.orders) ? orders?.orders : [] ;



    const handleNextAction = (row) => {
        const path = `/admin/order/status/${row.status}`;
        if (row.status) {
            navigate(path, { state: { key: row.status} });
        }
    };

    const renderCell = (key, row, _themeMode, _showNextArrow, index) =>
        renderOrderCell(key, row, {
            index,
            offset: page * rowsPerPage,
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
                <div className="mb-[16px]">
                    <h2 className="m-0 text-sm font-semibold text-primaryText">All Orders</h2>
                    <p className="m-0 mt-0.5 text-xs text-mutedText">
                        {typeof totalOrders === 'number' ? `${formatCount(totalOrders)} Orders` : `${filteredOrders.length} Orders On This Page`}
                    </p>
                </div>

                <ResponsiveTable
                    headers={ORDER_COLUMNS}
                    data={filteredOrders}
                    renderCell={renderCell}
                    actionColumn="actions"
                    isLoading={isLoading}
                    onRetry={refetch}
                    emptyMessage="No Orders Yet"
                    pagination={{
                        page,
                        pageSize: rowsPerPage,
                        total: typeof totalOrders === 'number' ? totalOrders : undefined,
                        totalPages: orders?.totalPages,
                        hasMore: typeof orders?.hasMore === 'boolean' ? orders.hasMore : undefined,
                        onPageChange: setPage,
                        onPageSizeChange: (n) => { setRowsPerPage(n); setPage(0); },
                        itemLabel: 'orders',
                    }}
                />
            </div>
        </div>
    );
};

export default AllOrders;