import { useNavigate } from 'react-router-dom';
import { CreditCard, IndianRupee, Package, Receipt, ShoppingBag, Users } from 'lucide-react';
import { StatCard } from '../../../../components/ui';
import { formatWeight, toNumber } from '../../../../utils/format';
import { changeOf, count, money, moneyFull, pct } from '../../utils/reportFormat';
import { MiniStat } from './ReportParts';

/** Headline numbers for the range, each compared with the same number of days just before it. */
const ReportKpis = ({ report, loading }) => {
    const navigate = useNavigate();
    const s = report?.summary || {};
    const cmp = report?.comparison;
    const cust = report?.customers || {};
    const vs = cmp?.previousFromDate ? 'Vs Previous Period' : undefined;

    const cards = [
        {
            label: 'Net Sales',
            value: <span title={moneyFull(s.netSales)}>{money(s.netSales)}</span>,
            icon: IndianRupee,
            tone: 'primary',
            change: changeOf(cmp, 'netSales'),
            hint: vs || 'Paid, Not Cancelled',
        },
        {
            label: 'Orders',
            value: count(s.totalOrders),
            icon: ShoppingBag,
            tone: 'info',
            change: changeOf(cmp, 'totalOrders'),
            hint: `${count(s.netPaidOrders)} Paid`,
            onClick: () => navigate('/admin/AllOrderPage'),
        },
        {
            label: 'Average Order Value',
            value: <span title={moneyFull(s.averageOrderValue)}>{money(s.averageOrderValue)}</span>,
            icon: Receipt,
            tone: 'neutral',
            change: changeOf(cmp, 'averageOrderValue'),
            hint: vs,
        },
        {
            label: 'Items Sold',
            value: count(s.itemsSold),
            icon: Package,
            tone: 'warning',
            change: changeOf(cmp, 'itemsSold'),
            hint: toNumber(s.netWeightSold) ? formatWeight(s.netWeightSold) : vs,
        },
        {
            label: 'Paying Customers',
            value: count(s.uniqueCustomers),
            icon: Users,
            tone: 'success',
            change: changeOf(cmp, 'uniqueCustomers'),
            hint: cust.newCustomers !== undefined ? `${count(cust.newCustomers)} New · ${count(cust.returningCustomers)} Returning` : vs,
        },
        {
            label: 'Payment Success',
            value: pct(s.paymentSuccessRate),
            icon: CreditCard,
            tone: 'info',
            hint: `${count(s.paymentFailed)} Failed · ${count(s.paymentPending)} Pending`,
        },
    ];

    const health = [
        { label: 'Gross Order Value', value: money(s.grossOrderValue), hint: 'All Orders' },
        { label: 'Shipping Fees', value: money(s.shippingFees) },
        { label: 'Delivered', value: count(s.deliveredOrders), hint: `${pct(s.deliveryRate)} Of Paid`, onClick: () => navigate('/admin/order/status/DELIVERED') },
        { label: 'Cancelled', value: count(s.cancelledOrders), hint: `${pct(s.cancellationRate)} Of Orders`, onClick: () => navigate('/admin/order/status/CANCELLED') },
        { label: 'Returned / Refunded', value: count(s.returnedOrders), onClick: () => navigate('/admin/order/status/RETURNED') },
        { label: 'Amount Mismatch', value: count(s.amountMismatch), tone: toNumber(s.amountMismatch) ? 'text-[var(--error-color)]' : undefined },
    ];

    return (
        <div className="flex flex-col gap-[12px]">
            <div className="grid min-w-0 grid-cols-2 gap-[12px] md:grid-cols-3 xl:grid-cols-6">
                {cards.map((c) => (
                    <StatCard key={c.label} {...c} loading={loading} />
                ))}
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-[8px] sm:grid-cols-3 xl:grid-cols-6">
                {health.map((h) => (
                    <MiniStat key={h.label} {...h} value={loading ? '…' : h.value} />
                ))}
            </div>
        </div>
    );
};

export default ReportKpis;
