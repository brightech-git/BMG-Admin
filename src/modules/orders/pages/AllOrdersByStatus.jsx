import { formatAmount, formatCount, formatDate, formatLabel, formatTime } from '../../../utils/format';
import { Button } from '../../../components/ui';
import { FilterBar, SearchInput, SelectInput } from '../../../components/form';
import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link, useLocation ,useParams} from 'react-router-dom';

import BackdropProgress from '../../../components/ui/BackdropProgress.jsx';
import Snackbar from '../../../components/ui/Snackbar.jsx';
import EditStatusModalTailwind from '../components/EditStatusModalTailwind.jsx';
import { ORDER_COLUMNS, OrderActionButton, renderOrderCell } from '../components/OrderTableCells';
import AdvancedTable from '../../../components/ui/ResponsiveTable.jsx';
import StatusChip from '../../../components/ui/StatusChip.jsx';
import NotificationTemplate from '../../../components/shared/NotificationTemplate.jsx';
import OrderStatusNotification from '../../../components/shared/OrderStatusNotification.jsx';

import { useUpdateOrderStatus, useOrdersByStatus ,useTrackOrder} from '../hooks/useAllOrder.js';
import { useCreateConsignment } from '../hooks/useCreateConsignment.js';
import { useAddressQuery } from '../../address/hooks/useAddressQuery.js';
import { useLabelQuery } from '../hooks/useLabelQuery.js';




import { Bell, TrainTrackIcon, Truck, Download, Search, Pencil } from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import { getImage } from '../../../utils/media.js';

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

    const [statusUpdated, setStatusUpdated] = useState(false);
    const [sendPendingNotification , setSendPendingNotification] = useState(false);

    const [snackbar, setSnackbar] = useState({
        open: false,
        message: "",
        type: "info"
    });

    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    
    const [inputSearch, setInputSearch] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");

    const [selectedOrder, setSelectedOrder] = useState(null);

    console.log(selectedOrder,'selectedOrder')
    const [openEditModal, setOpenEditModal] = useState(false);

    const [searchScope, setSearchScope] = useState("PAGE"); // PAGE | ALL
    const [appliedFilter, setAppliedFilter] = useState(null);


    const [notificationPayload, setNotificationPayload] = useState(null);
    
    const [editForm, setEditForm] = useState({
        status: '',
        remarks: '',
        paymentMode: '',
        paymentStatus: '',
    });
    const [formError, setFormError] = useState('');
    const [progress, setProgress] = useState(0);
    const [showBackdrop, setShowBackdrop] = useState(false);

    const status = orderStatus || "PENDING";

    const { data, isLoading, isError, error, refetch } = useOrdersByStatus(status, page, rowsPerPage, appliedSearch);

    console.log(data,'orderstatusdata')

    const createConsignmentMutation = useCreateConsignment();
    const updateOrderStatus = useUpdateOrderStatus();
    const { useGetAllAddresses } = useAddressQuery();
    const { data: addressesData } = useGetAllAddresses();


    const addresses = Array.isArray(addressesData) ? addressesData : [];

    const currentPage = page + 1;               // for UI (1-based)
    const totalPages = data?.totalPages ?? 1;
    const hasMorePage = data?.hasMore ?? false;
    const totalOrdersByStatus = data?.totalByStatus ?? 1;


    const notificationStatus = {
        placed: {
            current: "placed",
            next: "in_processing",
        },
        in_processing: {
            current: "in_processing",
            next: "packing",
        },
        packing: {
            current: "packing",
            next: "ready_to_ship",
        },
        ready_to_ship: {
            current: "ready_to_ship",
            next: "shipped",
        },
        shipped: {
            current: "shipped",
            next: "in_transit",
        },
        in_transit: {
            current: "in_transit",
            next: "out_for_delivery",
        },
        out_for_delivery: {
            current: "out_for_delivery",
            next: "delivered",
        },

        delivered: {
            current: "delivered",
            next: null,
        },
        cancelled: {
            current: "cancelled",
            next: null,
        },
        pending: {
            current: "pending",
            next: "in_processing", // or whatever makes sense in your flow
        },
    }; 

    // Find default origin address safely
    const defaultOriginAddress = useMemo(() => {
        if (!addresses.length) return null;

        // If default address is stored as default: true
        return addresses.find(a => a.isDefault === true) || null;

        // If your backend uses default === false for default (rare case)
        // return addresses.find(a => a.default === false) || null;
    }, [addresses]);

    const handleSnackbarClose = () => setSnackbar(prev => ({ ...prev, open: false }));

    const normalizeOrder = (order = {}) => ({
        id: order.order_id || order.orderId || 'N/A',
        order_id: order.order_id || order.orderId || 'N/A',
        user_name: order.user_name || order.customerName || 'N/A',
        contact: order.contact || 'N/A',
        email: order.email || 'N/A',
        total_amount: parseFloat(order.total_amount || order.totalAmount || order.amount || 0),
        status: order.status || 'PENDING',
        order_time: order.order_time || order.orderTime || order.date || 'N/A',
        payment_mode: order.paymentMode || order.payment_mode || 'payment',
        payment_status: order.paymentStatus || order.payment_status || 'N/A',
        courierTrackingId: order.courierTrackingId || 'N/A',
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
        orderItems: (order.orderItems || []).map((item) => ({
            product_name: item.product_name || item.productName || 'N/A',
            quantity: item.quantity || 0,
            price: parseFloat(item.price || 0),
            sno: item.sno || 'N/A',
            tagno: item.tagno || 'N/A',
            item_id: item.item_id || item.itemid || 'N/A',
            image_path: item.imagePath || item.image_path || null,
        })),
    });

    const orders = useMemo(() => {
        return (data?.orders || []).map(normalizeOrder);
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

    const handleSearch = () => {
        if (!inputSearch.trim()) return;

        setPage(0);

        if (searchScope === "ALL") {
            setRowsPerPage(orders?.totalByStatus || 1000);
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
        setOpenEditModal(true);
        //Notification
        
       
       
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

    // ────────────────────────────────────────────────────────────────
    // MAIN SUBMIT – Consignment + Label + Status Update
    // ────────────────────────────────────────────────────────────────
    const buildConsignment = (order, origin) => {
        const consignment = {
            customer_code: "EO2243",
            service_type_id: "B2C SMART EXPRESS",
            load_type: "NON-DOCUMENT",

            // PRODUCT DESCRIPTION
            description: order.orderItems.map(i => i.product_name).join(", "),

            dimension_unit: "cm",

            // REQUIRED TOP-LEVEL DIMENSIONS (must be present)
            length: "3",
            width: "5",
            height: "3",

            // REQUIRED TOP-LEVEL WEIGHT
            weight: "5",

            declared_value: order.total_amount.toString(),
            num_pieces: order.orderItems.length.toString(),
          
            origin_details: {
                name: origin.name,
                phone: origin.phone,
                alternate_phone: origin.alternatePhone || "",
                address_line_1: origin.addressLine1,
                address_line_2: origin.addressLine2 || "",
                pincode: origin.pincode,
                city: origin.city,
                state: origin.state,
                country: "India",
            },

            destination_details: {
                name: order.address.name,
                phone: order.address.phone,
                alternate_phone: order.address.alternatePhone || order.address.phone,
                address_line_1: order.address.addressLine,
                address_line_2: order.address.landmark || "",
                pincode: order.address.pincode,
                city: order.address.city,
                state: order.address.state,
                country: "India",
            },

            return_details: {
                name: origin.name,
                phone: origin.phone,
                alternate_phone: origin.alternatePhone || "",
                address_line_1: origin.addressLine1,
                address_line_2: origin.addressLine2 || "",
                pincode: origin.pincode,
                city: origin.city,
                state: origin.state,
                country: "India",
            },

            customer_reference_number: order.order_id,
            commodity_id: "COM005",
            is_risk_surcharge_applicable: false,

            invoice_number: `INV${order.order_id}`,
            invoice_date: new Date().toISOString().split("T")[0],

            // ITEM-WISE DETAILS
            pieces_detail: order.orderItems.map((it) => ({
                description: it.product_name,
                declared_value: it.price.toString(),
                weight: "5",
                length: "30",
                width: "20",
                height: "15",
            })),
        };
        console.log(order.payment_mode ,'paymentmode')

        if (order?.payment_mode?.toLowerCase() !== "online") {
            consignment.cod_collection_mode = "cash";
            consignment.cod_amount = order.total_amount.toString();
        }
        

        return consignment;
    };



    const handleEditSubmit = async (formData) => {
        const currentStatus = selectedOrder.status?.toUpperCase();
        const newStatus = formData.status?.toUpperCase();

        if (!newStatus) {
            setSnackbar({ open: true, message: "Status is required.", type: "error" });
            return;
        }

        if (newStatus === "CANCELLED" && !formData.remarks?.trim()) {
            setFormError("Remarks are required when cancelling an order.");
            return;
        }

        if (currentStatus === newStatus) {
            setFormError("Please change the order status.");
            return;
        }

        setShowBackdrop(true);
        setProgress(0);
        let progressInterval;

        try {
            const payload = {
                orderId: selectedOrder.order_id,
                newStatus: newStatus,
                remarks: formData.remarks,
                paymentMode: editForm.paymentMode,
                paymentStatus: editForm.paymentStatus,
            };

            // Simulate progress
            progressInterval = setInterval(() => {
                setProgress(prev => Math.min(Math.floor(prev + Math.random() * 5), 90));
            }, 150);

            // ── CANCELLED ───────────────────────
            if (newStatus === "CANCELLED") {
                await updateOrderStatus.mutateAsync(payload);
                clearInterval(progressInterval);
                setProgress(100);
                setSnackbar({ open: true, message: "Order cancelled successfully!", type: "success" });

                // Build notification with updated status
                const notiPayload = buildNotificationPayload(
                    selectedOrder, // ensure payload reflects new status
                    "order-cancel"
                );
                setNotificationPayload(notiPayload);
                setStatusUpdated(true);

                setTimeout(() => {
                    setShowBackdrop(false);
                    setSnackbar({ open: true, message: "Notification sent to the user successfully!", type: "success" });
                    refetch();
                    handleCloseEditModal();
                    setStatusUpdated(false);
                }, 600);

                return; // ✅ important: stop further execution
            }

            // ── PACKING → READY_TO_SHIP: Create Consignment ─────────────
            if (currentStatus === "PACKING" && newStatus === "READY_TO_SHIP") {
                if (!defaultOriginAddress) throw new Error("Default origin address not found.");

                const consignment = buildConsignment(selectedOrder, defaultOriginAddress);
                const consignmentPayload = { consignments: [consignment] };

                const consignmentResponse = await createConsignmentMutation.mutateAsync(consignmentPayload);
                const result = consignmentResponse?.data?.[0];
                if (!result?.success || !result?.reference_number) {
                    throw new Error(result?.message || "Consignment creation failed");
                }

                setSnackbar({
                    open: true,
                    message: `Consignment created & Label generated`,
                    type: "success",
                });
            }

            // ── FINAL: Update Order Status ───────────────────────
            await updateOrderStatus.mutateAsync(payload);
            clearInterval(progressInterval);
            setProgress(100);

            // Build notification payload for normal updates
            const notiPayload = buildNotificationPayload(selectedOrder,
                "order-status-update"
            );
            setNotificationPayload(notiPayload);

            setStatusUpdated(true);
            setSnackbar({ open: true, message: "Order updated successfully!", type: "success" });

            setTimeout(() => {
                setShowBackdrop(false);
                setSnackbar({ open: true, message: "Notification sent to the user successfully!", type: "success" });
                refetch();
                handleCloseEditModal();
                setStatusUpdated(false);
            }, 600);

        } catch (err) {
            clearInterval(progressInterval);
            setProgress(0);
            setShowBackdrop(false);
            setSnackbar({ open: true, message: `Failed: ${err.message}`, type: "error" });
            setStatusUpdated(false);
        }
    };



    const buildNotificationPayload = (selectedOrder, tempKey) => {
        if (!selectedOrder) return null;

        const formattedTime = new Date().toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
        console.log(selectedOrder,'selectedOrder')
        
        const status = selectedOrder.status?.toLowerCase()?.trim();
        const currentStatus = notificationStatus[status]?.current || status;

        const userName = selectedOrder?.user_name?.toUpperCase();
        const userId = selectedOrder?.address?.customerId;
        const orderId = selectedOrder?.order_id || selectedOrder?.id;
        const imageUrl = getImage(selectedOrder?.orderItems?.[0]?.image_path) || null;
        const trackingNumber =
            selectedOrder?.courierTrackingId &&
                selectedOrder.courierTrackingId !== "N/A"
                ? selectedOrder.courierTrackingId
                : null;
        const totalAmount = selectedOrder?.total_amount || 0;

        // ✅ Determine tempKey based on status if not explicitly passed
        if (!tempKey) {
            switch (status) {
                case "pending":
                    tempKey = "order-pending";
                    break;

                case "placed":
                    tempKey = "order-placed";
                    break;

                case "shipped":
                    tempKey = "order-shipped";
                    break;

                case "delivered":
                    tempKey = "order-delivered";
                    break;
                case "cancelled":
                    tempKey = "order-cancel";

                default:
                    console.warn("⚠️ Unknown order status, notification skipped:", status);
                    return null;
            }
        }

        return {
            userId,
            tempKey,
            imageUrl,
            data: {
                orderId,
                status,
                userName,
                totalAmount,
                trackingNumber, // optional, handled in template
                formattedTime,
                currentStatus
            },
        };
    };



    
   
    // Status options based on current status
    const getStatusOptions = () => {
        const statusFlow = {
            'PLACED': [
                { value: 'IN_PROCESSING', label: 'Move To Quality Check' },
                { value: 'CANCELLED', label: 'Cancel Order' },
            ],
            'IN_PROCESSING': [
                { value: 'PACKING', label: 'Move To Packing' },
                { value: 'CANCELLED', label: 'Cancel Order' },
            ],
            'PACKING': [
                { value: 'READY_TO_SHIP', label: 'Move To Ready To Ship' },
                { value: 'CANCELLED', label: 'Cancel Order' },
            ],

        };

        return statusFlow[status] || [];
    };

  
    console.log(selectedOrder?.status || null, 'console')
    console.log(notificationStatus[selectedOrder?.status?.toLowerCase()]?.current || null ,'currentStatus')
  
    const NON_EDITABLE_STATUSES = ["shipped", "cancelled", "delivered", "pending", "returned", "refunded"];
    const sendNotificationIcon = ["pending"];

    const renderOrderActions = (order) => (
        <>
            {!NON_EDITABLE_STATUSES.includes(order.status.toLowerCase()) && (
                <OrderActionButton icon={Pencil} label="Edit Order" tone="primary" onClick={() => handleEditOrder(order)} />
            )}
            <OrderActionButton icon={Truck} label="Track Order" onClick={() => handleTrackOrder(order)} />
            {sendNotificationIcon.includes(order.status.toLowerCase()) && (
                <OrderActionButton
                    icon={Bell}
                    label="Send Notification"
                    onClick={() => {
                        const payload = buildNotificationPayload(order);
                        if (!payload) return;
                        setSelectedOrder(order);
                        setNotificationPayload(payload);
                        setSendPendingNotification(true);
                    }}
                />
            )}
        </>
    );

    const renderCell = (key, order, _themeMode, _showNextArrow, index) =>
        renderOrderCell(key, order, {
            index,
            offset: page * rowsPerPage,
            actions: renderOrderActions,
            onStatusClick: NON_EDITABLE_STATUSES.includes(String(order.status).toLowerCase()) ? undefined : handleEditOrder,
        });

  
    return (
        <div className="max-w-8xl mx-auto bg-background font-primary  mt-[20px] overflow-auto">
            <div className="mb-[16px] ml-2 rounded-xl border border-border bg-surface p-[12px] sm:ml-[16px] sm:p-[16px]">
                {/* Title */}
                <div className="mb-[16px] flex flex-wrap items-end justify-between gap-[12px]">
                    <div>
                        <h2 className="m-0 text-sm font-semibold capitalize text-primaryText">
                            {formatLabel(status)} Orders
                        </h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">
                            {formatCount(totalOrdersByStatus)} Orders In This Status
                        </p>
                    </div>
                </div>

                {/* Filters */}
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
                        aria-label="Search In"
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

                {/* Table */}
                <AdvancedTable
                    headers={ORDER_COLUMNS}
                    data={orders}
                    renderCell={renderCell}
                    isLoading={isLoading}
                    isError={isError}
                    error={error}
                    onRetry={refetch}
                    emptyMessage={appliedFilter ? 'No Orders Match Your Search' : `No ${formatLabel(status)} Orders`}
                    actionColumn="actions"
                    pagination={{
                        page,
                        pageSize: rowsPerPage,
                        total: typeof totalOrdersByStatus === 'number' ? totalOrdersByStatus : undefined,
                        totalPages,
                        hasMore: hasMorePage,
                        onPageChange: setPage,
                        onPageSizeChange: (n) => { setRowsPerPage(n); setPage(0); },
                        pageSizeOptions: [10, 25, 50, 100],
                        itemLabel: 'orders',
                    }}
                />
            </div>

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

            {/* Modals */}
            {selectedOrder && (
                <>               
                    <EditStatusModalTailwind
                        open={openEditModal}
                        onClose={handleCloseEditModal}
                        orderData={selectedOrder}
                        onSubmit={handleEditSubmit}
                        isLoading={updateOrderStatus.isLoading}
                        statusOptions={getStatusOptions()}
                        itemTableColumns={[
                            { key: "sno", label: "S.NO", align: "left" },
                            { key: "product", label: "Product", align: "left" },
                            { key: "price", label: "Price", align: "right" },
                            { key: "tagno", label: "Tag No", align: "center" }
                        ]}
                        itemTableData={selectedOrder?.orderItems || []}
                        userTableColumns={[]}
                        userTableData={selectedOrder || []}
                        errorMessage={formError}
                        downloadLabel={downloadLabel}
                        onDownload={handleDownloadLabel}
                    />
                   
                    {selectedOrder && notificationPayload && (
                        <NotificationTemplate
                            payload={notificationPayload}
                            onSuccess={() =>
                                setSnackbar({
                                    open: true,
                                    message: "Notification sent",
                                    type: "success",
                                })
                            }
                            onClose={() => setSendPendingNotification(false)}
                            trigger={sendPendingNotification || statusUpdated}
                            key={`${selectedOrder.order_id}-${notificationPayload.tempKey}`}
                        />
                    )}

                 
                </>
            )}
        </div>
    );
};


const EditIcon = ({ className }) => (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
    </svg>
);

const SearchIcon = ({ className }) => (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
    </svg>
);

export default AllOrdersByStatus;