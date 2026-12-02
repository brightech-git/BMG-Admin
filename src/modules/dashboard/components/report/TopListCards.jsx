import { useMemo, useState } from 'react';
import { ArrowUpRight, Clock3, Crown, Gem, MapPin } from 'lucide-react';
import { Button } from '../../../../components/ui';
import { formatWeight, toNumber, toTitleCase } from '../../../../utils/format';
import { count, hourLabel, money, moneyFull } from '../../utils/reportFormat';
import { RankList, ReportCard, Segmented, SimpleBars } from './ReportParts';

const FullReport = ({ onClick }) =>
    onClick ? (
        <Button variant="outline" size="sm" iconRight={<ArrowUpRight className="h-3.5 w-3.5" />} onClick={onClick}>
            Full Report
        </Button>
    ) : null;

/** Best selling products or sub items by sales. */
export const TopProductsCard = ({ products = [], subItems = [], loading, onOpenReport }) => {
    const [view, setView] = useState('item');
    const rows = view === 'item' ? products : subItems;
    return (
        <ReportCard
            icon={Gem}
            title="Top Products"
            subtitle="By Sales, Paid Orders"
            actions={
                <>
                    <Segmented options={[{ id: 'item', label: 'Product' }, { id: 'sub', label: 'Sub Item' }]} value={view} onChange={setView} />
                    <FullReport onClick={onOpenReport} />
                </>
            }
            loading={loading}
            empty={!rows.length}
            className="h-full"
        >
            <RankList
                rows={rows.map((r) => ({
                    key: r.itemId ?? r.subItemId,
                    label: toTitleCase(String((view === 'item' ? r.productName : r.subItemName) || `#${r.itemId ?? r.subItemId}`).toLowerCase()),
                    value: toNumber(r.sales),
                    display: money(r.sales),
                    title: moneyFull(r.sales),
                    sub: [`${count(r.quantity)} Qty`, `${count(r.orders)} Orders`, toNumber(r.netWeight) ? formatWeight(r.netWeight) : null].filter(Boolean).join(' · '),
                }))}
            />
        </ReportCard>
    );
};

/** Customers who spent the most in the range. */
export const TopCustomersCard = ({ rows = [], loading, onOpenReport }) => (
    <ReportCard
        icon={Crown}
        tone="warning"
        title="Top Customers"
        subtitle="By Net Sales"
        actions={<FullReport onClick={onOpenReport} />}
        loading={loading}
        empty={!rows.length}
        className="h-full"
    >
        <RankList
            rows={rows.map((r) => ({
                key: r.mobileNo,
                label: r.customerName ? toTitleCase(String(r.customerName).toLowerCase()) : r.mobileNo,
                value: toNumber(r.netSales),
                display: money(r.netSales),
                title: moneyFull(r.netSales),
                sub: `${r.mobileNo || ''} · ${count(r.orders)} Orders`,
            }))}
        />
    </ReportCard>
);

const PLACE_VIEWS = [
    { id: 'topStates', key: 'state', label: 'State' },
    { id: 'topCities', key: 'city', label: 'City' },
    { id: 'topPincodes', key: 'pincode', label: 'Pincode' },
];

/** Where sales come from: state, city or pincode. */
export const PlacesCard = ({ report, loading }) => {
    const [view, setView] = useState('topStates');
    const cfg = PLACE_VIEWS.find((p) => p.id === view);
    const rows = report?.[view] || [];
    return (
        <ReportCard
            icon={MapPin}
            tone="success"
            title="Top Locations"
            subtitle="Net Sales By Delivery Address"
            actions={<Segmented options={PLACE_VIEWS} value={view} onChange={setView} />}
            loading={loading}
            empty={!rows.length}
            className="h-full"
        >
            <RankList
                rows={rows.map((r) => {
                    const name = r[cfg.key];
                    return {
                        key: name,
                        label: name === 'UNKNOWN' ? 'Not Given' : cfg.key === 'pincode' ? name : toTitleCase(String(name).toLowerCase()),
                        value: toNumber(r.netSales),
                        display: money(r.netSales),
                        title: moneyFull(r.netSales),
                        sub: `${count(r.orders)} Orders`,
                    };
                })}
            />
        </ReportCard>
    );
};

const DAY_SHORT = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' };

/** When customers order: by hour of day or by weekday. */
export const TimingCard = ({ byHour = [], byDay = [], loading }) => {
    const [view, setView] = useState('hour');
    const [measure, setMeasure] = useState('orders');
    const data = useMemo(() => {
        if (view === 'hour') {
            const map = new Map(byHour.map((h) => [toNumber(h.hour), h]));
            return Array.from({ length: 24 }, (_, h) => {
                const r = map.get(h) || {};
                return { label: hourLabel(h), orders: toNumber(r.orders), netSales: toNumber(r.netSales) };
            });
        }
        return byDay.map((d) => ({ label: DAY_SHORT[String(d.day).trim()] || d.day, full: d.day, orders: toNumber(d.orders), netSales: toNumber(d.netSales) }));
    }, [view, byHour, byDay]);
    const chart = data.map((d) => ({ ...d, value: d[measure] }));
    const peak = chart.reduce((b, r) => (r.value > (b?.value ?? 0) ? r : b), null);

    return (
        <ReportCard
            icon={Clock3}
            tone="info"
            title="When Orders Come In"
            subtitle={peak ? `Busiest: ${peak.full || peak.label}` : 'By Order Time'}
            actions={
                <>
                    <Segmented options={[{ id: 'orders', label: 'Orders' }, { id: 'netSales', label: 'Sales' }]} value={measure} onChange={setMeasure} />
                    <Segmented options={[{ id: 'hour', label: 'Hour' }, { id: 'day', label: 'Weekday' }]} value={view} onChange={setView} />
                </>
            }
            loading={loading}
            empty={!data.some((d) => d.orders)}
            className="h-full"
        >
            <SimpleBars
                data={chart}
                height={230}
                compact={measure === 'netSales'}
                tip={(r) => [`${count(r.orders)} Orders`, `${moneyFull(r.netSales)} Net Sales`]}
            />
        </ReportCard>
    );
};
