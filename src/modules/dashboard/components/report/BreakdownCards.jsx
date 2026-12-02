import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Gift, RotateCcw, Truck, Workflow } from 'lucide-react';
import { getStatusMeta } from '../../../orders/constants/statusMeta';
import { toNumber } from '../../../../utils/format';
import { count, money, moneyFull } from '../../utils/reportFormat';
import { MiniStat, RankList, ReportCard, Segmented } from './ReportParts';

const shareOf = (n, total) => (total ? `${((toNumber(n) / total) * 100).toFixed(0)}%` : '');

/** Orders in the range by their current status. Rows open that status list. */
export const OrderStatusCard = ({ rows = [], loading }) => {
    const navigate = useNavigate();
    const total = rows.reduce((s, r) => s + toNumber(r.orders), 0);
    return (
        <ReportCard icon={Workflow} title="Orders By Status" subtitle={`${count(total)} Orders In This Range`} loading={loading} empty={!rows.length} className="h-full">
            <RankList
                rows={rows.map((r) => {
                    const m = getStatusMeta(r.status);
                    return {
                        key: r.status,
                        label: m.label,
                        icon: m.icon,
                        tone: m.tone,
                        value: toNumber(r.orders),
                        display: count(r.orders),
                        sub: `${money(r.amount)} · ${shareOf(r.orders, total)}`,
                        title: moneyFull(r.amount),
                        onClick: () => navigate(`/admin/order/status/${r.status}`),
                    };
                })}
            />
        </ReportCard>
    );
};

/** Payment mode (orders and net sales) or payment status (orders and amount). */
export const PaymentCard = ({ byMode = [], byStatus = [], loading }) => {
    const [view, setView] = useState('mode');
    const rows = view === 'mode' ? byMode : byStatus;
    return (
        <ReportCard
            icon={CreditCard}
            tone="info"
            title="Payments"
            subtitle={view === 'mode' ? 'Net Sales By Payment Mode' : 'Orders By Payment Status'}
            actions={<Segmented options={[{ id: 'mode', label: 'Mode' }, { id: 'status', label: 'Status' }]} value={view} onChange={setView} />}
            loading={loading}
            empty={!rows.length}
            className="h-full"
        >
            <RankList
                rows={
                    view === 'mode'
                        ? byMode.map((r) => {
                              const m = getStatusMeta(r.paymentMode);
                              return {
                                  key: r.paymentMode,
                                  label: m.label,
                                  icon: m.icon,
                                  tone: m.tone,
                                  value: toNumber(r.netSales),
                                  display: money(r.netSales),
                                  title: moneyFull(r.netSales),
                                  sub: `${count(r.paidOrders)} / ${count(r.orders)} Paid`,
                              };
                          })
                        : byStatus.map((r) => {
                              const m = getStatusMeta(r.paymentStatus);
                              return {
                                  key: r.paymentStatus,
                                  label: m.label,
                                  icon: m.icon,
                                  tone: ['PAID', 'SUCCESS', 'CAPTURED'].includes(r.paymentStatus) ? 'success' : ['FAILED', 'FAILURE', 'AMOUNT_MISMATCH'].includes(r.paymentStatus) ? 'danger' : 'warning',
                                  value: toNumber(r.orders),
                                  display: count(r.orders),
                                  title: moneyFull(r.amount),
                                  sub: money(r.amount),
                              };
                          })
                }
            />
        </ReportCard>
    );
};

/** Where paid orders are in shipping, and how each courier is doing. */
export const FulfilmentCard = ({ data, loading }) => {
    const navigate = useNavigate();
    const f = data || {};
    const go = (s) => () => navigate(`/admin/order/status/${s}`);
    const tiles = [
        { label: 'To Process', value: count(f.toProcess), onClick: go('PLACED') },
        { label: 'Ready To Ship', value: count(f.readyToShip), onClick: go('READY_TO_SHIP') },
        { label: 'In Transit', value: count(f.inTransit), onClick: go('SHIPPED') },
        { label: 'Delivered', value: count(f.delivered), onClick: go('DELIVERED') },
        { label: 'Not Delivered', value: count(f.notDelivered), onClick: go('NOT_DELIVERED'), tone: toNumber(f.notDelivered) ? 'text-[var(--error-color)]' : undefined },
        { label: 'Returned', value: count(f.returned), onClick: go('RETURNED') },
    ];
    const couriers = f.byCourier || [];
    return (
        <ReportCard icon={Truck} tone="warning" title="Shipping And Delivery" subtitle="Paid Orders In This Range" loading={loading} empty={!data} className="h-full">
            <div className="grid grid-cols-2 gap-[8px] p-[16px] sm:grid-cols-3">
                {tiles.map((t) => <MiniStat key={t.label} {...t} />)}
            </div>
            <div className="grid grid-cols-3 gap-[8px] border-t border-border px-[16px] py-[12px] text-xs">
                <div><span className="block text-mutedText">Avg Days To Deliver</span><span className="font-semibold text-primaryText">{f.avgDaysToDeliver ?? '—'}</span></div>
                <div><span className="block text-mutedText">With Tracking No</span><span className="font-semibold text-primaryText">{count(f.withTrackingNo)}</span></div>
                <div><span className="block text-mutedText">Shipping Collected</span><span className="font-semibold text-primaryText" title={moneyFull(f.shippingFeeCollected)}>{money(f.shippingFeeCollected)}</span></div>
            </div>
            {couriers.length > 0 && (
                <div className="border-t border-border">
                    <p className="m-0 px-[16px] pt-[12px] text-xs font-semibold text-secondaryText">By Courier</p>
                    <RankList
                        rows={couriers.map((c) => ({
                            key: c.courier,
                            label: c.courier === 'NOT ASSIGNED' ? 'Not Assigned' : c.courier,
                            value: toNumber(c.orders),
                            display: count(c.orders),
                            sub: `${count(c.delivered)} Delivered`,
                        }))}
                    />
                </div>
            )}
        </ReportCard>
    );
};

/** Refunds by stage, plus combo sales. */
export const RefundsCombosCard = ({ refunds = [], combos, loading }) => {
    const navigate = useNavigate();
    const c = combos || {};
    return (
        <ReportCard icon={RotateCcw} tone="danger" title="Refunds And Combos" subtitle="Orders Placed In This Range" loading={loading} className="h-full">
            {refunds.length ? (
                <RankList
                    rows={refunds.map((r) => {
                        const m = getStatusMeta(r.refundStatus);
                        return {
                            key: r.refundStatus,
                            label: m.label,
                            icon: m.icon,
                            tone: m.tone,
                            value: toNumber(r.refunds),
                            display: count(r.refunds),
                            sub: money(r.amount),
                            title: moneyFull(r.amount),
                            onClick: () => navigate(`/admin/order/refund/status/${r.refundStatus}`),
                        };
                    })}
                />
            ) : (
                <p className="m-0 px-[16px] py-[12px] text-xs text-mutedText">No Refunds In This Range.</p>
            )}
            <div className="border-t border-border p-[16px]">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-secondaryText">
                    <Gift className="h-3.5 w-3.5" /> Combo Sales
                </div>
                <div className="grid grid-cols-3 gap-[8px]">
                    <MiniStat label="Orders" value={count(c.ordersWithCombo)} />
                    <MiniStat label="Items" value={count(c.comboItems)} />
                    <MiniStat label="Sales" value={money(c.comboItemSales)} />
                </div>
            </div>
        </ReportCard>
    );
};
