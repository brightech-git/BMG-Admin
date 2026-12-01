import { useMemo } from 'react';
import { subDays } from 'date-fns';
import { useAllOrderSummary, useOrdersByDateRange } from '../../orders/hooks/useAllOrder';
import { toApiDate, toDate, toNumber } from '../../../utils/format';

const sortBySeq = (list) => [...(Array.isArray(list) ? list : [])].sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));

/**
 * Everything the dashboard shows, from two APIs:
 * - /order/status-summary  -> headline counts, status pipeline, refunds
 * - orders by date range   -> daily order value / order count and the recent orders list
 */
export const useDashboardData = (days = 7) => {
    const summaryQuery = useAllOrderSummary();
    const end = useMemo(() => new Date(), []); // fixed for the session; Refresh refetches
    const start = useMemo(() => subDays(end, days - 1), [end, days]);
    const ordersQuery = useOrdersByDateRange(toApiDate(start), toApiDate(end));

    const summary = summaryQuery.data;
    const orders = useMemo(() => (Array.isArray(ordersQuery.data) ? ordersQuery.data : []), [ordersQuery.data]);

    const headline = useMemo(() => sortBySeq(summary?.meta), [summary]);
    const pipeline = useMemo(() => sortBySeq(summary?.cards), [summary]);
    const refunds = useMemo(() => sortBySeq(summary?.refundSummary), [summary]);

    const trend = useMemo(() => {
        const byDay = new Map();
        for (let i = 0; i < days; i += 1) {
            const d = subDays(end, days - 1 - i);
            byDay.set(toApiDate(d), { date: toApiDate(d), day: d, value: 0, orders: 0 });
        }
        orders.forEach((o) => {
            const key = toApiDate(toDate(o.orderTime));
            const row = byDay.get(key);
            if (!row) return;
            row.orders += 1;
            if (String(o.status).toUpperCase() !== 'CANCELLED') row.value += toNumber(o.totalAmount);
        });
        return [...byDay.values()];
    }, [orders, days, end]);

    const totals = useMemo(() => {
        const valid = orders.filter((o) => String(o.status).toUpperCase() !== 'CANCELLED');
        const value = valid.reduce((s, o) => s + toNumber(o.totalAmount), 0);
        const payment = orders.reduce((acc, o) => {
            const k = String(o.paymentMode || 'Other').toUpperCase();
            acc[k] = (acc[k] || 0) + 1;
            return acc;
        }, {});
        return {
            value,
            count: orders.length,
            average: valid.length ? value / valid.length : 0,
            customers: new Set(orders.map((o) => o.contact || o.customerName)).size,
            payment,
        };
    }, [orders]);

    const recent = useMemo(
        () => [...orders].sort((a, b) => (toDate(b.orderTime)?.getTime() || 0) - (toDate(a.orderTime)?.getTime() || 0)).slice(0, 8),
        [orders]
    );

    return {
        headline, pipeline, refunds, trend, totals, recent,
        totalInPipeline: pipeline.reduce((s, c) => s + toNumber(c.count), 0),
        isLoading: summaryQuery.isLoading,
        ordersLoading: ordersQuery.isLoading,
        isError: summaryQuery.isError,
        updatedAt: summaryQuery.dataUpdatedAt,
        isFetching: summaryQuery.isFetching || ordersQuery.isFetching,
        refetch: () => Promise.all([summaryQuery.refetch(), ordersQuery.refetch()]),
    };
};
