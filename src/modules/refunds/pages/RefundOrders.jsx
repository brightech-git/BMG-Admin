import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link, useLocation ,useParams} from 'react-router-dom';
import BackdropProgress from '../../../components/ui/BackdropProgress.jsx';
import Snackbar from '../../../components/ui/Snackbar.jsx';
import AdvancedTable from '../../../components/ui/ResponsiveTable.jsx';
import StatusChip from '../../../components/ui/StatusChip.jsx';
import NotificationTemplate from '../../../components/shared/NotificationTemplate.jsx';
import OrderStatusNotification from '../../../components/shared/OrderStatusNotification.jsx';

import {  useRefundOrdersByStatus ,useApproveRefund ,useBookRefundPickup ,useCompleteRefund ,useReceiveRefund ,useRejectRefund} from '../hooks/useRefundOrders.js';
import { useAddressQuery } from '../../address/hooks/useAddressQuery.js';


import { Truck, ChevronLeft, ChevronRight ,Edit2Icon , Search} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import RefundEditModal from '../components/RefundEditModal.jsx';
import { formatAmount, formatCount, formatDate, formatLabel, formatTime } from '../../../utils/format';
import { Button } from '../../../components/ui';
import { FilterBar, SearchInput, SelectInput } from '../../../components/form';

const RefundOrdersManagement= () => {
    
    const { orderStatus }= useParams();
    const navigate = useNavigate();


    // Redirect if orderStatus is not present
    useEffect(() => {
        if (!orderStatus) {
            navigate('/', { replace: true });
        }
    }, [orderStatus, navigate]);

   

    const [snackbar, setSnackbar] = useState({
        open: false,
        message: "",
        type: "info"
    });

    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [inputSearch, setInputSearch] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");

    // Add these state variables
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);

    // Import your mutations
    const approveRefund = useApproveRefund();
    const rejectRefund = useRejectRefund();
    const bookPickup = useBookRefundPickup();
    const receiveRefund = useReceiveRefund();
    const completeRefund = useCompleteRefund();

    const [searchScope, setSearchScope] = useState("PAGE"); // PAGE | ALL
    const [appliedFilter, setAppliedFilter] = useState(null);


    const [notificationPayload, setNotificationPayload] = useState(null);
  
    const [progress, setProgress] = useState(0);
    const [showBackdrop, setShowBackdrop] = useState(false);

    const status = orderStatus || "PENDING";

    const { data, isLoading, isError, error, refetch } = useRefundOrdersByStatus(status, page, rowsPerPage, appliedSearch);


    // const updateOrderStatus = useUpdateOrderStatus();
  

    const currentPage = page + 1;               // for UI (1-based)
    const totalPages = data?.totalPages ?? 1;
    const hasMorePage = data?.hasMore ?? false;
    const totalOrdersByStatus = data?.totalByStatus ?? 1;


    const handleSnackbarClose = () => setSnackbar(prev => ({ ...prev, open: false }));

    const normalizeOrder = (order = {}) => ({
        id: order.order_id || order.orderId || 'N/A',
        order_id: order.order_id || order.orderId || 'N/A',
        user_name: order.user_name || order.customerName || 'N/A',
        contact: order.contact || order.customerPhone || 'N/A',
        email: order.email || 'N/A',
        total_amount: parseFloat(order.totalReturnAmount || order.totalAmount || order.amount || 0),
        status: order.status || 'PENDING',
        order_time: order.order_time || order.orderTime || order.date || 'N/A',
        payment_mode: order.paymentMode || order.payment_mode || 'payment',
        payment_status: order.paymentStatus || order.payment_status || 'N/A',
        courierTrackingId: order.courierTrackingId || 'N/A',
        return_id: order.returnId|| '',
        address: order.address ? {
            addressLine: order.address.addressLine || '',
            alternatePhone: order.address.alternatePhone || '',
            city: order.address.city || '',
            state: order.address.state || '',
            pincode: order.address.pincode || '',
            locality: order.address.locality || '',
            landmark: order.address.landmark || '',
            companyName: order.address.companyName || '',
            name: order.address.name || '',
            phone: order.address.phone || '',
            gstNumber: order.address.gstNumber || '',
            id: order.address.id || '',
            isDefault: order.address.isDefault || false,
            customerId: order.address.customerId || '',
        } : {},
        orderItems: (order.orderItems || order.items || []).map((item) => ({
            product_name: item.product_name || item.productName || 'N/A',
            quantity: item.quantity || item.qty||0,
            price: parseFloat(item.price || 0),
            sno: item.sno || 'N/A',
            tagno: item.tagno || 'N/A',
            item_id: item.item_id || item.itemid || 'N/A',
            image_path: item.image_path || item.imagePath || null,
        })),
        reason:order.reason,
        updatedDate: order.updatedAt,
    });

    const refundOrders = useMemo(() => {
        return (data?.requests || []).map(normalizeOrder);
    }, [data]);

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10));
    };
    const handleChangePage = (dir) => {
        setPage((prev) => {
            if (dir === "next" && hasMorePage) {
                return prev + 1;
            }
            if (dir === "prev" && prev > 0) {
                return prev - 1;
            }
            return prev;
        });
    };


   

    const handleSearch = () => {
        if (!inputSearch.trim()) return;

        setPage(0);

        if (searchScope === "ALL") {
            setRowsPerPage(refundOrders?.totalByStatus || 1000);
        } else {
            setRowsPerPage(10);
        }

        setAppliedSearch(inputSearch); // 🔥 API TRIGGER

        setAppliedFilter({
            term: inputSearch,
            scope: searchScope === "ALL" ? "All Orders" : "This Page",
        });
    };
    const handleClearsearch = () => {
        setInputSearch("");
        setAppliedSearch("");
        setAppliedFilter(null);
        setPage(0);
        setRowsPerPage(10);
    };

    // Update handleEditOrder
    const handleEditOrder = (order) => {
        setSelectedOrder(order);
        setShowEditModal(true);
    };


    // Handle status update
    const handleStatusUpdate = async (newStatus, data = {}) => {
        if (!selectedOrder) return;

        setShowBackdrop(true);
        setProgress(0);
        let progressInterval = setInterval(() => {
            setProgress(prev => Math.min(prev + Math.random() * 10, 90));
        }, 200);

        try {
            console.log(selectedOrder,'selectedOrder');
         
            const requestId = selectedOrder.return_id;

            switch (newStatus) {
                case 'APPROVED':
                    await approveRefund.mutateAsync(requestId);
                    break;
                case 'REJECTED':
                    await rejectRefund.mutateAsync({ requestId, reason: data.reason });
                    break;
                case 'BOOKED':
                    await bookPickup.mutateAsync(requestId);
                    break;
                case 'RECEIVED':
                    await receiveRefund.mutateAsync(requestId);
                    break;
                case 'REFUNDED':
                    await completeRefund.mutateAsync(requestId);
                    break;
            }

            clearInterval(progressInterval);
            setProgress(100);

            setTimeout(() => {
                setShowBackdrop(false);
                setProgress(0);
                setShowEditModal(false);
                setSelectedOrder(null);
                setSnackbar({
                    open: true,
                    message: `Order ${newStatus.toLowerCase()} successfully!`,
                    type: "success"
                });
            }, 500);

        } catch (error) {
            clearInterval(progressInterval);
            setShowBackdrop(false);
            setSnackbar({
                open: true,
                message: `Failed: ${error.message}`,
                type: "error"
            });
        }
    };


    const handleTrackOrder = (order) =>{
        setSelectedOrder(order);
        const OrderId = order.order_id;
        navigate(`/track/order/${OrderId}`);

    }


    const getRefundHeaders = (status) => {
        const baseHeaders = [
            { key: "order_id", label: "Order ID", align: "left" },
            { key: "customer", label: "Customer", align: "left" },
            { key: "amount", label: "Amount", align: "right" },
            { key: "status", label: "Status", align: "center" },
        ];

        switch (status) {
            case "REQUESTED":
                return [
                    ...baseHeaders,
                    { key: "reason", label: "Reason", align: "center" },
                    { key: "requested_date", label: "Requested Date", align: "left" },
                    { key: "actions", label: "Actions", align: "center" }, // Approve / Reject
                ];

            case "APPROVED":
                return [
                    ...baseHeaders,
                    { key: "reason", label: "Reason", align: "center" },
                    { key: "approvedAt", label: "Approved Date", align: "left" },
                    { key: "actions", label: "Actions", align: "center" }, // Mark as Received
                ];

            case "RECEIVED":
                return [
                    ...baseHeaders,
                    { key: "rejectedAt", label: "Received Date", align: "left" },
                    { key: "actions", label: "Actions", align: "center" }, // Refund button
                ];

            case "REFUNDED":
                return [
                    ...baseHeaders,
                    { key: "refund_date", label: "Refunded Date", align: "left" },
                    { key: "refund_mode", label: "Refund Mode", align: "center" },
                ];

            case "REJECTED":
                return [
                    ...baseHeaders,
                    { key: "reason", label: "Reject Reason", align: "center" },
                    { key: "rejectedAt", label: "Rejected Date", align: "left" },
                ];

            case "CANCELLED":
                return [
                    ...baseHeaders,
                    { key: "cancelled_date", label: "Cancelled Date", align: "left" },
                ];

            default:
                return baseHeaders;
        }
    };
    const orderHeaders = useMemo(() => {
        return getRefundHeaders(status);
    }, [status]);

    const NON_EDITABLE_STATUSES = ["rejected", "returned", "refunded" , "cancelled"];

    
    const formattedOrders = refundOrders.map(order => ({
        order_id: (
            <span className="text-xs font-semibold text-primaryText">
                {order.order_id}
            </span>
        ),
        customer: (
            <div className="min-w-[120px]">
                <div className="text-xs font-semibold text-primaryText">{order.user_name}</div>
                <div className="text-xs text-secondaryText">{order.contact}</div>
            </div>
        ),
        amount: (
            <span className="text-xs font-semibold text-primaryText">
                {formatAmount(order.total_amount)}
            </span>
        ),
        status: (
            <StatusChip
                status={order?.status}
                size="small"
                onClick={() => handleEditOrder(order)}
            />
        ),
        order_date: (
            <div className="min-w-[100px]">
                <div className="text-xs font-medium text-primaryText">
                    {formatDate(order.order_time)}
                </div>
                <div className="text-xs text-secondaryText">
                    {formatTime(order.order_time)}
                </div>
            </div>
        ),
        payment_mode: (
            <span className="text-xs px-2 py-1 rounded align_center text-black font-semibold">

                <StatusChip status={order.payment_mode} size='small' />
            </span>
        ),
        reason: order.reason && (
            <div className="min-w-[120px]">
                <div className="text-xs font-medium text-primaryText">{order.reason}</div>
            </div>
        ),
        actions: (
            <div className="flex items-center justify-center gap-1">
              

                {/* EDIT ORDER */}
                {!NON_EDITABLE_STATUSES.includes(order.status.toLowerCase()) && (
                    <div className="relative group inline-flex">
                        <button
                            onClick={() => handleEditOrder(order)}
                            className="btn-icon-warning p-1 rounded-md transition-colors"
                        >
                            <Edit2Icon className="w-4 h-4" />
                        </button>
                        <span className="tooltip">Edit Order</span>
                    </div>
                )}

                {/* TRACK ORDER */}
                <div className="relative group inline-flex">
                    <button
                        onClick={() => handleTrackOrder(order)}
                        className="btn-icon-warning p-1 rounded-md transition-colors"
                    >
                        <Truck className="w-4 h-4" />
                    </button>
                    <span className="tooltip">Track Order</span>
                </div>

              
            </div>
        )

    }));

  
    return (
        <div className="max-w-8xl mx-auto bg-background font-primary  mt-[20px] overflow-auto">
            <div className="mb-[16px] ml-2 rounded-xl border border-border bg-surface p-[12px] sm:ml-[16px] sm:p-[16px]">
                <div className="mb-[16px] flex flex-wrap items-end justify-between gap-[12px]">
                    <div>
                        <h2 className="m-0 text-sm font-semibold text-primaryText">{formatLabel(status)} refunds</h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">{formatCount(totalOrdersByStatus)} Refund Orders In This Stage</p>
                    </div>
                </div>

                <FilterBar
                    className="mb-[12px]"
                    chips={appliedFilter ? [{ key: 'q', label: `"${appliedFilter.term}" · ${appliedFilter.scope}`, onRemove: handleClearsearch }] : []}
                    onClear={appliedFilter ? handleClearsearch : undefined}
                    actions={
                        <Button size="md" icon={<Search className="h-4 w-4" />} onClick={handleSearch} disabled={!inputSearch.trim()}>
                            Search
                        </Button>
                    }
                >
                    <SelectInput
                        className="sm:w-40"
                        value={searchScope}
                        onChange={setSearchScope}
                        options={[{ value: 'PAGE', label: 'This Page' }, { value: 'ALL', label: 'All Orders' }]}
                        aria-label="Search in"
                    />
                    <SearchInput
                        className="sm:w-80"
                        value={inputSearch}
                        onChange={setInputSearch}
                        onSearch={handleSearch}
                        onClear={handleClearsearch}
                        placeholder="Search By Name, Mobile, Order ID"
                    />
                </FilterBar>

                <AdvancedTable
                    headers={orderHeaders}
                    data={formattedOrders}
                    isLoading={isLoading}
                    isError={isError}
                    error={error}
                    onRetry={refetch}
                    emptyMessage={appliedFilter ? 'No Refunds Match Your Search' : 'No Refund Orders In This Stage'}
                    alignments={{
                        amount: "right",
                        status: "center",
                        actions: "center",
                        payment_mode: "left",
                    }}
                    actionColumn="actions"
                    pagination={{
                        page,
                        pageSize: rowsPerPage,
                        total: typeof totalOrdersByStatus === 'number' ? totalOrdersByStatus : undefined,
                        totalPages,
                        hasMore: hasMorePage,
                        onPageChange: setPage,
                        onPageSizeChange: (n) => { setRowsPerPage(n); setPage(0); },
                        itemLabel: 'refunds',
                    }}
                />
            </div>

            {/* Edit Modal */}
            {showEditModal && selectedOrder && (
                <RefundEditModal
                    order={selectedOrder}
                    currentStatus={status}
                    onUpdate={handleStatusUpdate}
                    onClose={() => {
                        setShowEditModal(false);
                        setSelectedOrder(null);
                    }}
                />
            )}

            {/* Backdrop and Snackbar */}
            <BackdropProgress
                open={showBackdrop}
                title="Updating Order"
                body="Please wait while we update the order status."
                progress={progress}
            />

            <Snackbar
                open={snackbar.open}
                message={snackbar.message}
                type={snackbar.type}
                onClose={handleSnackbarClose}
            />

            
        </div>
    );
};



export default RefundOrdersManagement;