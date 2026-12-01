// Order detail page: /admin/track/order/:orderId
import { useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, Printer, RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Skeleton } from '../../../components/ui/Skeleton';
import { cn } from '../../../utils/cn';
import { formatDate, formatTime } from '../../../utils/format';
import { useOrderDetail } from '../hooks/useOrderDetail';
import { buildOrderDetail, normStatus, TERMINAL } from '../components/detail/orderDetailModel';
import {
    AddressPanel, CopyButton, CustomerPanel, ItemsPanel, OrderProgress, OriginIcon, PaymentPanel, PaymentPill,
    ShipmentPanel, StatusPill, SummaryPanel, TimelinePanel,
} from '../components/detail/OrderDetailParts';

// Statuses where the order can still be moved on from the status list page.
const UPDATABLE = ['PLACED', 'IN_PROCESSING', 'PACKING', 'READY_TO_SHIP'];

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
    const canUpdate = UPDATABLE.includes(status);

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
                        {canUpdate && (
                            <Button
                                size="sm"
                                onClick={() => navigate(`/admin/order/status/${status}`, { state: { key: status } })}
                                iconRight={<ArrowRight className="h-3.5 w-3.5" />}
                            >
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
        </div>
    );
}

export default TrackOrder;
