import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { Card, CardHeader, IconTile, Skeleton } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { formatAmount, formatCompact, formatCount, formatDate } from '../../../utils/format';

const METRICS = [
    { id: 'value', label: 'Order value' },
    { id: 'orders', label: 'Orders' },
];

const shortDay = (d) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}`;

const ChartTooltip = ({ active, payload, metric }) => {
    if (!active || !payload?.length) return null;
    const row = payload[0].payload;
    return (
        <div className="rounded-lg border border-border bg-surface px-[12px] py-2 text-xs shadow-lg">
            <p className="m-0 font-medium text-mutedText">{formatDate(row.day)}</p>
            <p className="m-0 mt-1 flex items-center gap-1.5 font-semibold text-primaryText">
                <span className="h-2 w-2 rounded-full bg-[var(--primary-color)]" />
                {metric === 'value' ? formatAmount(row.value) : `${formatCount(row.orders)} orders`}
            </p>
            {metric === 'value' && <p className="m-0 mt-0.5 text-mutedText">{formatCount(row.orders)} orders</p>}
        </div>
    );
};

export const Segmented = ({ options, value, onChange, className }) => (
    <div className={cn('inline-flex rounded-lg border border-border bg-surface-muted p-0.5', className)}>
        {options.map((o) => (
            <button
                key={o.id}
                type="button"
                onClick={() => onChange(o.id)}
                className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    value === o.id ? 'bg-surface text-primaryText shadow-sm' : 'text-mutedText hover:text-primaryText'
                )}
            >
                {o.label}
            </button>
        ))}
    </div>
);

/** Daily order value or order count for the chosen range. One series, one axis. */
const SalesTrendCard = ({ data, days, onDaysChange, loading }) => {
    const [metric, setMetric] = useState('value');
    const key = metric === 'value' ? 'value' : 'orders';
    const many = data.length > 14;
    const axis = { fontSize: 11, fill: 'var(--muted-text-color)' };

    return (
        <Card className="flex h-full flex-col">
            <CardHeader
                icon={<IconTile icon={TrendingUp} size="sm" />}
                title="Sales trend"
                subtitle="Cancelled orders are left out of order value"
                actions={
                    <Segmented
                        options={[{ id: 7, label: '7D' }, { id: 30, label: '30D' }, { id: 90, label: '90D' }]}
                        value={days}
                        onChange={onDaysChange}
                    />
                }
            />
            <div className="flex items-center justify-between px-[16px] pt-[12px]">
                <Segmented options={METRICS} value={metric} onChange={setMetric} />
            </div>
            <div className="h-[280px] px-2 pb-[12px] pt-2">
                {loading ? (
                    <Skeleton className="m-2 h-[230px]" />
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        {metric === 'value' ? (
                            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="dashValueFill" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="var(--primary-color)" stopOpacity={0.22} />
                                        <stop offset="100%" stopColor="var(--primary-color)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid vertical={false} stroke="var(--border-color)" strokeDasharray="3 3" />
                                <XAxis dataKey="day" tickFormatter={shortDay} tick={axis} axisLine={false} tickLine={false} minTickGap={16} />
                                <YAxis tickFormatter={(v) => formatCompact(v)} tick={axis} axisLine={false} tickLine={false} width={44} />
                                <Tooltip content={<ChartTooltip metric="value" />} cursor={{ stroke: 'var(--border-color)', strokeWidth: 1 }} />
                                <Area
                                    type="monotone"
                                    dataKey={key}
                                    stroke="var(--primary-color)"
                                    strokeWidth={2}
                                    fill="url(#dashValueFill)"
                                    dot={false}
                                    activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card-background-color)', fill: 'var(--primary-color)' }}
                                />
                            </AreaChart>
                        ) : (
                            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barCategoryGap={many ? 2 : 10}>
                                <CartesianGrid vertical={false} stroke="var(--border-color)" strokeDasharray="3 3" />
                                <XAxis dataKey="day" tickFormatter={shortDay} tick={axis} axisLine={false} tickLine={false} minTickGap={16} />
                                <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} width={32} />
                                <Tooltip content={<ChartTooltip metric="orders" />} cursor={{ fill: 'var(--surface-muted)' }} />
                                <Bar dataKey={key} fill="var(--primary-color)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                            </BarChart>
                        )}
                    </ResponsiveContainer>
                )}
            </div>
        </Card>
    );
};

export default SalesTrendCard;
