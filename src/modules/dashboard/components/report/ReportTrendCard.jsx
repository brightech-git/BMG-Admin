import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { formatCompact, toNumber } from '../../../../utils/format';
import { count, moneyFull, periodLabel } from '../../utils/reportFormat';
import { axisTick, ReportCard, Segmented } from './ReportParts';

const METRICS = [
    { id: 'netSales', label: 'Net Sales' },
    { id: 'orders', label: 'Orders' },
    { id: 'paidOrders', label: 'Paid Orders' },
    { id: 'cancelledOrders', label: 'Cancelled' },
];

const TrendTip = ({ active, payload, metric }) => {
    if (!active || !payload?.length) return null;
    const r = payload[0].payload;
    return (
        <div className="rounded-lg border border-border bg-surface px-[12px] py-2 text-xs shadow-lg">
            <p className="m-0 font-medium text-mutedText">{r.long}</p>
            <p className="m-0 mt-1 flex items-center gap-1.5 font-semibold text-primaryText">
                <span className="h-2 w-2 rounded-full bg-[var(--primary-color)]" />
                {metric === 'netSales' ? moneyFull(r.netSales) : `${count(r[metric])} ${METRICS.find((m) => m.id === metric)?.label}`}
            </p>
            <p className="m-0 mt-0.5 text-mutedText">
                {count(r.orders)} Orders · {count(r.paidOrders)} Paid{toNumber(r.cancelledOrders) ? ` · ${count(r.cancelledOrders)} Cancelled` : ''}
            </p>
        </div>
    );
};

/** Daily (or monthly for ranges over 92 days) sales and order counts. One series at a time. */
const ReportTrendCard = ({ trend = [], granularity, loading }) => {
    const [metric, setMetric] = useState('netSales');
    const data = useMemo(
        () => trend.map((t) => ({ ...t, label: periodLabel(t.period), long: periodLabel(t.period, true), [metric]: toNumber(t[metric]) })),
        [trend, metric]
    );
    const total = data.reduce((s, r) => s + toNumber(r[metric]), 0);
    const best = data.reduce((b, r) => (toNumber(r[metric]) > toNumber(b?.[metric]) ? r : b), null);
    const isMoney = metric === 'netSales';

    return (
        <ReportCard
            icon={TrendingUp}
            title="Sales Trend"
            subtitle={granularity === 'MONTH' ? 'Month By Month' : 'Day By Day'}
            actions={<Segmented options={METRICS} value={metric} onChange={setMetric} />}
            loading={loading}
            empty={!data.length}
            className="h-full"
        >
            <div className="flex flex-wrap gap-x-[16px] gap-y-1 px-[16px] pt-[12px] text-xs">
                <span className="text-mutedText">
                    Total <span className="font-semibold text-primaryText">{isMoney ? moneyFull(total) : count(total)}</span>
                </span>
                {best && toNumber(best[metric]) > 0 && (
                    <span className="text-mutedText">
                        Best {granularity === 'MONTH' ? 'Month' : 'Day'} <span className="font-semibold text-primaryText">{best.long}</span> ({isMoney ? moneyFull(best[metric]) : count(best[metric])})
                    </span>
                )}
            </div>
            <div className="h-[280px] px-2 pb-[12px] pt-2">
                <ResponsiveContainer width="100%" height="100%">
                    {isMoney ? (
                        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="reportTrendFill" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="var(--primary-color)" stopOpacity={0.22} />
                                    <stop offset="100%" stopColor="var(--primary-color)" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} stroke="var(--border-color)" strokeDasharray="3 3" />
                            <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={16} />
                            <YAxis tickFormatter={(v) => formatCompact(v)} tick={axisTick} axisLine={false} tickLine={false} width={44} />
                            <Tooltip content={<TrendTip metric={metric} />} cursor={{ stroke: 'var(--border-color)', strokeWidth: 1 }} />
                            <Area
                                type="monotone"
                                dataKey={metric}
                                stroke="var(--primary-color)"
                                strokeWidth={2}
                                fill="url(#reportTrendFill)"
                                dot={false}
                                activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card-background-color)', fill: 'var(--primary-color)' }}
                            />
                        </AreaChart>
                    ) : (
                        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barCategoryGap={data.length > 14 ? 2 : 10}>
                            <CartesianGrid vertical={false} stroke="var(--border-color)" strokeDasharray="3 3" />
                            <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={16} />
                            <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={32} />
                            <Tooltip content={<TrendTip metric={metric} />} cursor={{ fill: 'var(--surface-muted)' }} />
                            <Bar
                                dataKey={metric}
                                fill={metric === 'cancelledOrders' ? 'var(--error-color)' : 'var(--primary-color)'}
                                radius={[4, 4, 0, 0]}
                                maxBarSize={28}
                            />
                        </BarChart>
                    )}
                </ResponsiveContainer>
            </div>
        </ReportCard>
    );
};

export default ReportTrendCard;
