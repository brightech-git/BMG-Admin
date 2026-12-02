import { formatLabel } from '../../../utils/format';
import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import Snackbar from '../../../components/ui/Snackbar.jsx';
import UpdateStatusDrawer from '../components/UpdateStatusDrawer';
import OrderStatusFlowHost from '../components/OrderStatusFlowHost';
import { StatusPageHeader } from '../components/StatusPageHeader';
import { normalizeOrder, useOrderStatusFlow } from '../hooks/useOrderStatusFlow';
import { ORDER_COLUMNS, getOrderMenuItems, renderOrderCell } from '../components/OrderTableCells';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { ReportExporter, ReportExportButtons } from '../../../components/report';
import { searchAllOrders } from '../api/orderSearchService';
import { useOrderSearch } from '../hooks/useOrderSearch';
import { EMPTY_ORDER_FILTERS, LegacySearchNote, OrderFilters, describeOrderFilters, toOrderSearchParams } from '../components/OrderFilters';
import { ORDER_REPORT_COLUMNS, toOrderReportRows } from '../components/orderReport';
import AdvancedTable from '../../../components/ui/ResponsiveTable.jsx';

import { useUpdateOrderStatus } from '../hooks/useAllOrder.js';
import { useAddressQuery } from '../../address/hooks/useAddressQuery.js';
import { useLabelQuery } from '../hooks/useLabelQuery.js';




import { Download } from "lucide-react";
import { useOrderLabel } from '../../printing';


const AllOrdersByStatus = () => {
    
    const { orderStatus }= useParams();
    const navigate = useNavigate();


    // Redirect if orderStatus is not present
    useEffect(() => {
        if (!orderStatus) {
            navigate('/', { replace: true });
        }
    }, [orderStatus, navigate]);

    const [downloadLabel, setDownloadLabel] =useState(false)


    const [snackbar, setSnackbar] = useState({
        open: false,
        message: "",
        type: "info"
    });

    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    
    const [filters, setFilters] = useState(EMPTY_ORDER_FILTERS);

    const [selectedOrder, setSelectedOrder] = useState(null);

    console.log(selectedOrder,'selectedOrder')
    const [openEditModal, setOpenEditModal] = useState(false);

    const [reportOpen, setReportOpen] = useState(false);


    
    const [editForm, setEditForm] = useState({
        status: '',
        remarks: '',
        paymentMode: '',
        paymentStatus: '',
    });
    const [formError, setFormError] = useState('');

    const status = orderStatus || "PENDING";

    // Status comes from the page; every other filter from the filter bar.
    const searchParams = useMemo(() => ({ ...toOrderSearchParams(filters), status: [status] }), [filters, status]);
    const { data, isLoading, isFetching, isError, error, refetch } = useOrderSearch({ ...searchParams, page, size: rowsPerPage });
    const filterText = describeOrderFilters(filters, { lockedStatus: status });

    // A new status starts on page 1 with no filters.
    useEffect(() => {
        setFilters(EMPTY_ORDER_FILTERS);
        setPage(0);
    }, [status]);

    console.log(data,'orderstatusdata')

    const updateOrderStatus = useUpdateOrderStatus();
    const [drawerMode, setDrawerMode] = useState('update');
    const notify = (message, type = 'info') => setSnackbar({ open: true, message, type });
    const statusFlow = useOrderStatusFlow({
        notify,
        onDone: () => {
            refetch();
            handleCloseEditModal();
        },
    });
    const { useGetAllAddresses } = useAddressQuery();
    const { data: addressesData } = useGetAllAddresses();


    const addresses = Array.isArray(addressesData) ? addressesData : [];

    const totalPages = data?.totalPages ?? 1;
    const totalOrdersByStatus = data?.totalOrders;




    const handleSnackbarClose = () => setSnackbar(prev => ({ ...prev, open: false }));

    const orders = useMemo(() => {
        return (data?.orders || []).map(normalizeOrder);
    }, [data]);

    const labelPayload = {
        reference_number: selectedOrder?.courierTrackingId || 'NA',
        label_code: "SHIP_LABEL_4X6",
        label_format: "pdf"
    };

    const {
        data: labelData,
        isLoading: isLabelLoading,
        isError: isLabelError,
        error: labelError,
    } = useLabelQuery(labelPayload, {
        enabled: status?.toLowerCase() === "ready_to_ship" && !!selectedOrder?.courierTrackingId,
    });

    console.log(labelData,'labelData')

   
    useEffect(()=>{
        if (status.toLowerCase() === 'ready_to_ship') {
          setDownloadLabel(true);
        }
        else{
            setDownloadLabel(false)
        }
    },[status,orderStatus]);

const handleDownloadLabel = () => {


    console.log('triggers');

    if (!labelData) return;
    window.open(labelData, "_blank");
    const link = document.createElement("a");
    link.href = labelData;
    link.download = `label_${labelPayload.reference_number}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

    const handleEditOrder = (order) => {
        setSelectedOrder(order);
        setEditForm({
            status: status,
            remarks: '',
            paymentMode: order.paymentMode || order.payment_mode || 'ONLINE',
            paymentStatus: order.paymentStatus || order.payment_status || 'PENDING',
        });
        setDrawerMode('update');
        statusFlow.clearError();
        setOpenEditModal(true);
        //Notification
        
       
       
    };

    const handleCancelOrder = (order) => {
        handleEditOrder(order);
        setDrawerMode('cancel');
    };

    const handleTrackOrder = (order) =>{
        setSelectedOrder(order);
        const OrderId = order.order_id;
        navigate(`/admin/track/order/${OrderId}`);

    }

    
    const handleCloseEditModal = () => {
        setOpenEditModal(false);
        setSelectedOrder(null);
        setEditForm({
            status: '',
            remarks: '',
            paymentMode: '',
            paymentStatus: ''
        });
        setFormError('');
    };

    // Status change (consignment, status API, notification) lives in useOrderStatusFlow.
    const handleEditSubmit = async (nextStatus, remarks, media) => {
        if (!selectedOrder) return;
        await statusFlow.submit(selectedOrder, { status: nextStatus, remarks, ...media });
    };

    console.log(selectedOrder?.status || null, 'console')
  
    const NON_EDITABLE_STATUSES = ["shipped", "cancelled", "delivered", "pending", "returned", "refunded"];
    const sendNotificationIcon = ["pending"];

    const orderLabel = useOrderLabel();

    const renderOrderActions = (order) => (
        <ActionMenu
            items={[
                ...getOrderMenuItems(order, {
                    onView: handleTrackOrder,
                    onLabel: orderLabel.open,
                    onUpdate: NON_EDITABLE_STATUSES.includes(String(order.status).toLowerCase()) ? undefined : handleEditOrder,
                    onCancel: handleCancelOrder,
                    onNotify: sendNotificationIcon.includes(String(order.status).toLowerCase()) ? statusFlow.sendNotification : undefined,
                }),
                { label: 'Shipping Label', icon: Download, onClick: () => handleEditOrder(order), hidden: String(order.status).toUpperCase() !== 'READY_TO_SHIP' },
            ]}
        />
    );

    const renderCell = (key, order, _themeMode, _showNextArrow, index) =>
        renderOrderCell(key, order, {
            index,
            offset: page * rowsPerPage,
            actions: renderOrderActions,
            onStatusClick: NON_EDITABLE_STATUSES.includes(String(order.status).toLowerCase()) ? undefined : handleEditOrder,
        });

  
    return (
        <div className="max-w-8xl mx-auto bg-background font-primary  overflow-auto">
            <div className="mb-[16px] ml-2 sm:ml-[16px]">
                <StatusPageHeader
                    status={status}
                    total={typeof totalOrdersByStatus === 'number' ? totalOrdersByStatus : undefined}
                    amount={typeof data?.totalAmount === 'number' ? data.totalAmount : undefined}
                    filtered={!!filterText}
                    actions={<ReportExportButtons onOpen={() => setReportOpen(true)} disabled={isLoading || !orders.length} />}
                />
              <div className="rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                {/* Filters */}
                <OrderFilters
                    className="mb-[12px]"
                    value={filters}
                    lockedStatus={status}
                    onChange={(next) => {
                        setFilters(next);
                        setPage(0);
                    }}
                />
                <LegacySearchNote show={data?.legacy && !!filterText} />

                {/* Table */}
                <AdvancedTable
                    headers={ORDER_COLUMNS}
                    data={orders}
                    renderCell={renderCell}
                    onRowClick={(order) => handleTrackOrder(order)}
                    isLoading={isLoading || (isFetching && !orders.length)}
                    isError={isError}
                    error={error}
                    onRetry={refetch}
                    emptyMessage={filterText ? 'No Orders Match These Filters' : `No ${formatLabel(status)} Orders`}
                    actionColumn="actions"
                    pagination={{
                        page,
                        pageSize: rowsPerPage,
                        total: typeof totalOrdersByStatus === 'number' ? totalOrdersByStatus : undefined,
                        totalPages,
                        onPageChange: setPage,
                        onPageSizeChange: (n) => { setRowsPerPage(n); setPage(0); },
                        pageSizeOptions: [10, 25, 50, 100],
                        itemLabel: 'orders',
                    }}
                />
              </div>
            </div>

            <OrderStatusFlowHost flow={statusFlow} notify={notify} />
            {orderLabel.element}

            <ReportExporter
                open={reportOpen}
                onClose={() => setReportOpen(false)}
                label={`${formatLabel(status)} Orders`}
                subtitle={filterText || undefined}
                columns={ORDER_REPORT_COLUMNS}
                loadRows={async () => toOrderReportRows(await searchAllOrders(searchParams))}
            />
            <Snackbar
                open={snackbar.open}
                message={snackbar.message}
                type={snackbar.type}
                onClose={handleSnackbarClose}
            />

            <UpdateStatusDrawer
                open={openEditModal && !!selectedOrder}
                onClose={handleCloseEditModal}
                order={selectedOrder}
                mode={drawerMode}
                onSubmit={handleEditSubmit}
                submitting={statusFlow.submitting}
                error={statusFlow.error}
                labelReady={!!labelData}
                onDownloadLabel={handleDownloadLabel}
            />
        </div>
    );
};


export default AllOrdersByStatus;