// Order detail page: /admin/track/order/:orderId
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Ban, CalendarDays, Download, Printer, RefreshCw, Tag, TriangleAlert } from 'lucide-react';
import { useOrderLabel } from '../../printing';
import { Button } from '../../../components/ui/Button';
import { Skeleton } from '../../../components/ui/Skeleton';
import { cn } from '../../../utils/cn';
import { formatDate, formatTime } from '../../../utils/format';
import { useOrderDetail } from '../hooks/useOrderDetail';
import { CANCELLABLE, NEXT_STATUS, normalizeOrder, useOrderStatusFlow } from '../hooks/useOrderStatusFlow';
import { useLabelQuery } from '../hooks/useLabelQuery';
import UpdateStatusDrawer from '../components/UpdateStatusDrawer';
import OrderStatusFlowHost from '../components/OrderStatusFlowHost';
import Snackbar from '../../../components/ui/Snackbar';
import { buildOrderDetail, normStatus, TERMINAL } from '../components/detail/orderDetailModel';
import {
    AddressPanel, CopyButton, CustomerPanel, ItemsPanel, OrderProgress, OriginIcon, PaymentPanel, PaymentPill,
    ShipmentPanel, StatusPill, SummaryPanel, TimelinePanel,
} from '../components/detail/OrderDetailParts';


const PageSkeleton = () => (
    <div className="space-y-[16px]">
        <Skeleton className="h-[92px] rounded-2xl" />
        <Skeleton className="h-[76px] rounded-2xl" />
        <div className="grid gap-[16px] lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-[16px]">
                <Skeleton className="h-[260px] rounded-2xl" />
                <Skeleton className="h-[180px] rounded-2xl" />
            </div>
            <div className="space-y-[16px]">
                <Skeleton className="h-[220px] rounded-2xl" />
                <Skeleton className="h-[200px] rounded-2xl" />
            </div>
        </div>
    </div>
);

function TrackOrder() {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const { tracking, invoice, isLoading, isError, invoiceError, isFetching, refetch } = useOrderDetail(orderId);

    useEffect(() => {
        if (!orderId) navigate('/admin/AllOrderPage', { replace: true });
    }, [orderId, navigate]);

    const order = useMemo(() => buildOrderDetail(orderId, tracking, invoice), [orderId, tracking, invoice]);
    const status = normStatus(order.status);
    const canUpdate = Boolean(NEXT_STATUS[status]?.length);
    const canCancel = CANCELLABLE.includes(status);

    // Same shape the status list page uses, so the shared status flow (consignment, API, notification) works here too.
    const flowOrder = useMemo(() => {
        if (!tracking && !invoice) return null;
        const address = tracking?.delivery_address || invoice?.address || null;
        return normalizeOrder({
            orderId: order.orderId,
            customerName: order.customer.name,
            contact: order.customer.mobile,
            email: order.customer.email,
            totalAmount: order.summary.total,
            status: order.status,
            orderTime: order.orderTime,
            paymentMode: order.payment.mode,
            paymentStatus: order.payment.status,
            courierTrackingId: order.shipment.trackingId,
            courierName: order.shipment.courier,
            invoiceNo: order.shipment.invoiceNo,
            originAddress: invoice?.origin_address || null,
            address: address ? { ...address, customerId: address.customerId || order.customer.id } : null,
            orderItems: tracking?.items || invoice?.items || [],
        });
    }, [tracking, invoice, order]);

    const [drawer, setDrawer] = useState({ open: false, mode: 'update' });
    const orderLabel = useOrderLabel();
    const [snackbar, setSnackbar] = useState({ open: false, message: '', type: 'info' });
    const notify = (message, type = 'info') => setSnackbar({ open: true, message, type });
    const statusFlow = useOrderStatusFlow({
        notify,
        onDone: () => {
            setDrawer((d) => ({ ...d, open: false }));
            refetch();
        },
    });
    const openDrawer = (mode) => {
        statusFlow.clearError();
        setDrawer({ open: true, mode });
    };

    const isLabelStep = status === 'READY_TO_SHIP' && !!order.shipment.trackingId;
    const { data: labelUrl } = useLabelQuery(
        { reference_number: order.shipment.trackingId || 'NA', label_code: 'SHIP_LABEL_4X6', label_format: 'pdf' },
        { enabled: isLabelStep }
    );
    const downloadLabel = () => {
        if (!labelUrl) return;
        const link = document.createElement('a');
        link.href = labelUrl;
        link.target = '_blank';
        link.download = `label_${order.shipment.trackingId}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="mx-auto max-w-[1400px] px-2 pb-[20px] pt-[16px] sm:px-[16px]">
            {/* Header */}
            <div className="mb-[16px] rounded-2xl border border-border bg-surface px-[16px] py-[16px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="flex flex-col gap-[12px] lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-[12px]">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            aria-label="Go Back"
                            className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-secondaryText transition hover:bg-surface-muted hover:text-primaryText print:hidden"
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </button>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <h1 className="m-0 truncate text-sm font-semibold text-primaryText">
                                    Order <span className="font-mono">{order.orderId}</span>
                                </h1>
                                <CopyButton value={order.orderId} label="Copy Order ID" />
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-[12px] gap-y-1.5 text-xs text-mutedText">
                                {order.orderTime && (
                                    <span className="inline-flex items-center gap-1">
                                        <CalendarDays className="h-3.5 w-3.5" />
                                        Placed {formatDate(order.orderTime)}, {formatTime(order.orderTime)}
                                    </span>
                                )}
                                {!isLoading && <span>{order.productCount} {order.productCount === 1 ? 'Item' : 'Items'}</span>}
                                {!isLoading && <StatusPill status={order.status} />}
                                {!isLoading && <PaymentPill status={order.payment.status} />}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 print:hidden">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={refetch}
                            icon={<RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />}
                        >
                            Refresh
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => window.print()} icon={<Printer className="h-3.5 w-3.5" />}>
                            Print
                        </Button>
                        {flowOrder && !['CANCELLED', 'PENDING'].includes(status) && (
                            <Button variant="outline" size="sm" onClick={() => orderLabel.open(flowOrder)} icon={<Tag className="h-3.5 w-3.5" />}>
                                Order Label
                            </Button>
                        )}
                        {isLabelStep && (
                            <Button variant="outline" size="sm" onClick={downloadLabel} disabled={!labelUrl} icon={<Download className="h-3.5 w-3.5" />}>
                                Shipping Label
                            </Button>
                        )}
                        {canCancel && !isLoading && (
                            <Button
                                variant="danger-ghost"
                                size="sm"
                                onClick={() => openDrawer('cancel')}
                                icon={<Ban className="h-3.5 w-3.5" />}
                            >
                                Cancel Order
                            </Button>
                        )}
                        {canUpdate && !isLoading && (
                            <Button size="sm" onClick={() => openDrawer('update')} iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
                                Update Status
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {isLoading ? (
                <PageSkeleton />
            ) : isError ? (
                <div className="flex flex-col items-center rounded-2xl border border-border bg-surface px-[16px] py-[40px] text-center">
                    <span className="mb-[12px] inline-flex h-10 w-10 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)]">
                        <TriangleAlert className="h-5 w-5" />
                    </span>
                    <p className="m-0 text-sm font-semibold text-primaryText">Could Not Load This Order</p>
                    <p className="m-0 mt-1 text-xs text-mutedText">Check The Order ID Or Try Again.</p>
                    <Button className="mt-[16px]" size="sm" onClick={refetch} icon={<RefreshCw className="h-3.5 w-3.5" />}>
                        Try Again
                    </Button>
                </div>
            ) : (
                <>
                    <div className="mb-[16px]">
                        <OrderProgress status={order.status} />
                    </div>

                    {invoiceError && (
                        <div className="mb-[16px] flex items-center gap-2 rounded-xl border border-solid border-[color-mix(in_srgb,var(--warning-color)_30%,transparent)] bg-[color-mix(in_srgb,var(--warning-color)_10%,transparent)] px-[12px] py-2 text-xs text-[var(--warning-color)]">
                            <TriangleAlert className="h-3.5 w-3.5 shrink-0" />
                            Payment And Customer Details Could Not Be Loaded. Items And Timeline Are Shown.
                        </div>
                    )}

                    <div className="grid items-start gap-[16px] lg:grid-cols-[minmax(0,1fr)_360px]">
                        {/* Left */}
                        <div className="min-w-0 space-y-[16px]">
                            <ItemsPanel groups={order.groups} count={order.productCount} />
                            <div className="grid gap-[16px] md:grid-cols-2">
                                <AddressPanel title="Delivery Address" address={order.deliveryAddress} />
                                <AddressPanel title="Ship From" icon={OriginIcon} address={order.originAddress} emptyText="No Pickup Address Set" />
                            </div>
                            <TimelinePanel history={order.history} />
                        </div>

                        {/* Right */}
                        <div className="min-w-0 space-y-[16px] lg:sticky lg:top-[16px]">
                            <SummaryPanel summary={order.summary} productCount={order.productCount} />
                            <PaymentPanel payment={order.payment} />
                            <CustomerPanel customer={order.customer} />
                            {!TERMINAL.includes(status) || order.shipment.trackingId ? <ShipmentPanel shipment={order.shipment} /> : null}
                        </div>
                    </div>
                </>
            )}

            <UpdateStatusDrawer
                open={drawer.open && !!flowOrder}
                onClose={() => setDrawer((d) => ({ ...d, open: false }))}
                order={flowOrder}
                mode={drawer.mode}
                onSubmit={(next, remarks, media) => statusFlow.submit(flowOrder, { status: next, remarks, ...media })}
                submitting={statusFlow.submitting}
                error={statusFlow.error}
                labelReady={!!labelUrl}
                onDownloadLabel={downloadLabel}
            />
            {orderLabel.element}
            <OrderStatusFlowHost flow={statusFlow} notify={notify} />
            <Snackbar open={snackbar.open} message={snackbar.message} type={snackbar.type} onClose={() => setSnackbar((p) => ({ ...p, open: false }))} />
        </div>
    );
}

export default TrackOrder;
