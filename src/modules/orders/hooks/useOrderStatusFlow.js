// The whole "change order status" flow, shared by the status list page and the order detail page:
// DTDC consignment (Packing -> Ready To Ship), the status update API, the progress backdrop
// and the push notification to the customer. Logic moved as-is from AllOrdersByStatus.jsx.
import { useMemo, useRef, useState } from 'react';
import { useUpdateOrderStatus } from './useAllOrder';
import { useCreateConsignment } from './useCreateConsignment';
import { useAddressQuery } from '../../address/hooks/useAddressQuery';
import { getImage } from '../../../utils/media';

// Some APIs send the address as a JSON string.
const addressOf = (a) => {
    if (!a || typeof a !== 'string') return a;
    try {
        return JSON.parse(a);
    } catch {
        return null;
    }
};

/** Same field names whatever the API sent (camelCase or snake_case). */
export const normalizeOrder = (raw = {}) => {
    const order = { ...raw, address: addressOf(raw.address) };
    return {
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
        courierName: order.courierName || order.courier_name || '',
        invoiceNo: order.invoiceNo || order.invoice_no || '',
        pincode: order.pincode || '',
        originAddress: order.originAddress || order.origin_address || null,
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
    };
};

/** Next steps an admin can move an order to from each status. Cancel is offered separately. */
export const NEXT_STATUS = {
    PLACED: [{ value: 'IN_PROCESSING', label: 'Quality Check', hint: 'Check The Pieces Before Packing.' }],
    IN_PROCESSING: [{ value: 'PACKING', label: 'Packing', hint: 'Pieces Passed The Check And Are Being Packed.' }],
    PACKING: [{ value: 'READY_TO_SHIP', label: 'Ready To Ship', hint: 'Creates The DTDC Consignment And Shipping Label.' }],
};
export const CANCELLABLE = ['PLACED', 'IN_PROCESSING', 'PACKING'];

const notificationStatus = {
    placed: { current: 'placed', next: 'in_processing' },
    in_processing: { current: 'in_processing', next: 'packing' },
    packing: { current: 'packing', next: 'ready_to_ship' },
    ready_to_ship: { current: 'ready_to_ship', next: 'shipped' },
    shipped: { current: 'shipped', next: 'in_transit' },
    in_transit: { current: 'in_transit', next: 'out_for_delivery' },
    out_for_delivery: { current: 'out_for_delivery', next: 'delivered' },
    delivered: { current: 'delivered', next: null },
    cancelled: { current: 'cancelled', next: null },
    pending: { current: 'pending', next: 'in_processing' },
};

export const buildNotificationPayload = (selectedOrder, tempKey) => {
    if (!selectedOrder) return null;

    const formattedTime = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    const status = selectedOrder.status?.toLowerCase()?.trim();
    const currentStatus = notificationStatus[status]?.current || status;

    const userName = selectedOrder?.user_name?.toUpperCase();
    const userId = selectedOrder?.address?.customerId;
    const orderId = selectedOrder?.order_id || selectedOrder?.id;
    const imageUrl = getImage(selectedOrder?.orderItems?.[0]?.image_path) || null;
    const trackingNumber =
        selectedOrder?.courierTrackingId && selectedOrder.courierTrackingId !== 'N/A' ? selectedOrder.courierTrackingId : null;
    const totalAmount = selectedOrder?.total_amount || 0;

    if (!tempKey) {
        switch (status) {
            case 'pending': tempKey = 'order-pending'; break;
            case 'placed': tempKey = 'order-placed'; break;
            case 'shipped': tempKey = 'order-shipped'; break;
            case 'delivered': tempKey = 'order-delivered'; break;
            case 'cancelled': tempKey = 'order-cancel'; break;
            default:
                console.warn('⚠️ Unknown order status, notification skipped:', status);
                return null;
        }
    }

    return {
        userId,
        tempKey,
        imageUrl,
        data: { orderId, status, userName, totalAmount, trackingNumber, formattedTime, currentStatus },
    };
};

const buildConsignment = (order, origin) => {
    const consignment = {
        customer_code: 'EO2243',
        service_type_id: 'B2C SMART EXPRESS',
        load_type: 'NON-DOCUMENT',
        description: order.orderItems.map((i) => i.product_name).join(', '),
        dimension_unit: 'cm',
        length: '3',
        width: '5',
        height: '3',
        weight: '5',
        declared_value: order.total_amount.toString(),
        num_pieces: order.orderItems.length.toString(),
        origin_details: {
            name: origin.name,
            phone: origin.phone,
            alternate_phone: origin.alternatePhone || '',
            address_line_1: origin.addressLine1,
            address_line_2: origin.addressLine2 || '',
            pincode: origin.pincode,
            city: origin.city,
            state: origin.state,
            country: 'India',
        },
        destination_details: {
            name: order.address.name,
            phone: order.address.phone,
            alternate_phone: order.address.alternatePhone || order.address.phone,
            address_line_1: order.address.addressLine,
            address_line_2: order.address.landmark || '',
            pincode: order.address.pincode,
            city: order.address.city,
            state: order.address.state,
            country: 'India',
        },
        return_details: {
            name: origin.name,
            phone: origin.phone,
            alternate_phone: origin.alternatePhone || '',
            address_line_1: origin.addressLine1,
            address_line_2: origin.addressLine2 || '',
            pincode: origin.pincode,
            city: origin.city,
            state: origin.state,
            country: 'India',
        },
        customer_reference_number: order.order_id,
        commodity_id: 'COM005',
        is_risk_surcharge_applicable: false,
        invoice_number: `INV${order.order_id}`,
        invoice_date: new Date().toISOString().split('T')[0],
        pieces_detail: order.orderItems.map((it) => ({
            description: it.product_name,
            declared_value: it.price.toString(),
            weight: '5',
            length: '30',
            width: '20',
            height: '15',
        })),
    };
    if (order?.payment_mode?.toLowerCase() !== 'online') {
        consignment.cod_collection_mode = 'cash';
        consignment.cod_amount = order.total_amount.toString();
    }
    return consignment;
};

/**
 * const flow = useOrderStatusFlow({ notify: (message, type) => ..., onDone: () => refetch() });
 * await flow.submit(order, { status: 'PACKING', remarks: '' })  -> true when it worked
 * Render <OrderStatusFlowHost flow={flow} notify={...} /> once on the page for the backdrop and notification.
 */
export const useOrderStatusFlow = ({ notify = () => {}, onDone = () => {} } = {}) => {
    const createConsignmentMutation = useCreateConsignment();
    const updateOrderStatus = useUpdateOrderStatus();
    const { useGetAllAddresses } = useAddressQuery();
    const { data: addressesData } = useGetAllAddresses();

    const defaultOriginAddress = useMemo(() => {
        const addresses = Array.isArray(addressesData) ? addressesData : [];
        return addresses.find((a) => a.isDefault === true) || null;
    }, [addressesData]);

    const [progress, setProgress] = useState(0);
    const [showBackdrop, setShowBackdrop] = useState(false);
    const [notificationPayload, setNotificationPayload] = useState(null);
    const [notificationOrderId, setNotificationOrderId] = useState(null);
    const [trigger, setTrigger] = useState(false);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    // What the progress dialog shows: the order, from/to, which steps run, and the step running now.
    const [job, setJob] = useState(null);
    const [stage, setStage] = useState('');
    const timer = useRef(null);

    /** Sends a notification for the order's current status (used by the "Send Notification" button). */
    const sendNotification = (order, tempKey) => {
        const payload = buildNotificationPayload(order, tempKey);
        if (!payload) return false;
        setNotificationOrderId(order.order_id);
        setNotificationPayload(payload);
        setTrigger(true);
        return true;
    };

    const submit = async (order, { status, remarks, images = [], videos = [] }) => {
        setError('');
        const currentStatus = order.status?.toUpperCase();
        const newStatus = status?.toUpperCase();

        if (!newStatus) {
            setError('Pick The Next Status.');
            return false;
        }
        if (newStatus === 'CANCELLED' && !remarks?.trim()) {
            setError('Add A Reason Before Cancelling The Order.');
            return false;
        }
        if (currentStatus === newStatus) {
            setError('Please Change The Order Status.');
            return false;
        }

        const hasMediaFiles = images.length + videos.length > 0;
        const makesConsignment = newStatus === 'READY_TO_SHIP' && currentStatus === 'PACKING';
        setJob({
            orderId: order.order_id,
            customer: order.user_name,
            from: currentStatus,
            to: newStatus,
            media: images.length + videos.length,
            consignment: makesConsignment,
        });
        setStage(makesConsignment ? 'consignment' : hasMediaFiles ? 'upload' : 'update');
        setSubmitting(true);
        setShowBackdrop(true);
        setProgress(0);
        clearInterval(timer.current);
        timer.current = setInterval(() => {
            setProgress((prev) => Math.min(Math.floor(prev + Math.random() * 5), 90));
        }, 150);

        try {
            const hasMedia = images.length + videos.length > 0;
            const payload = {
                orderId: order.order_id,
                newStatus,
                remarks,
                images,
                videos,
                // With photos or videos the bar follows the real upload instead of guessing.
                onUploadProgress: hasMedia
                    ? (pct) => {
                          clearInterval(timer.current);
                          setProgress(Math.min(95, pct));
                          if (pct >= 100) setStage('update');
                      }
                    : undefined,
            };

            if (newStatus !== 'CANCELLED' && currentStatus === 'PACKING' && newStatus === 'READY_TO_SHIP') {
                if (!defaultOriginAddress) throw new Error('Default origin address not found.');
                if (!order.address?.name || !order.address?.pincode) throw new Error('Delivery address is missing on this order, so the consignment cannot be created.');
                const consignment = buildConsignment(order, defaultOriginAddress);
                const consignmentResponse = await createConsignmentMutation.mutateAsync({ consignments: [consignment] });
                const result = consignmentResponse?.data?.[0];
                if (!result?.success || !result?.reference_number) {
                    throw new Error(result?.message || 'Consignment creation failed');
                }
                notify('Consignment Created & Label Generated', 'success');
                setStage(hasMedia ? 'upload' : 'update');
            }

            await updateOrderStatus.mutateAsync(payload);
            clearInterval(timer.current);
            setProgress(100);
            setStage('done');

            const cancelled = newStatus === 'CANCELLED';
            notify(cancelled ? 'Order Cancelled Successfully' : 'Order Updated Successfully', 'success');
            setNotificationOrderId(order.order_id);
            setNotificationPayload(buildNotificationPayload(order, cancelled ? 'order-cancel' : 'order-status-update'));
            setTrigger(true);

            await new Promise((r) => setTimeout(r, 1300));
            setShowBackdrop(false);
            setSubmitting(false);
            onDone(order, newStatus);
            return true;
        } catch (err) {
            clearInterval(timer.current);
            setProgress(0);
            setShowBackdrop(false);
            setSubmitting(false);
            setStage('');
            setError(err.message);
            notify(`Failed: ${err.message}`, 'error');
            return false;
        }
    };

    return {
        submit,
        sendNotification,
        submitting,
        error,
        clearError: () => setError(''),
        progress,
        showBackdrop,
        job,
        stage,
        notificationPayload,
        notificationOrderId,
        trigger,
        resetTrigger: () => setTrigger(false),
    };
};
