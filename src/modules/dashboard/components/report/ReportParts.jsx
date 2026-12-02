// Small building blocks shared by the dashboard report cards.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardHeader, EmptyState, IconTile, Skeleton } from '../../../../components/ui';
import { cn } from '../../../../utils/cn';
import { formatCompact, toNumber } from '../../../../utils/format';

export const axisTick = { fontSize: 11, fill: 'var(--muted-text-color)' };

/** Pill switch: [{ id, label }]. */
export const Segmented = ({ options, value, onChange, className, size = 'sm' }) => (
    <div role="tablist" className={cn('inline-flex max-w-full overflow-x-auto rounded-lg border border-border bg-surface-muted p-0.5', className)}>
        {options.map((o) => (
            <button
                key={o.id}
                type="button"
                role="tab"
                aria-selected={value === o.id}
                onClick={() => onChange(o.id)}
                className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors',
                    size === 'md' ? 'px-[12px] py-1.5 text-sm' : 'px-2.5 py-1 text-xs',
                    value === o.id ? 'bg-surface text-primaryText shadow-sm' : 'text-mutedText hover:text-primaryText'
                )}
            >
                {o.icon}
                {o.label}
            </button>
        ))}
    </div>
);

/** Card with the standard header and a body that shows skeletons while loading. */
export const ReportCard = ({ icon, tone = 'primary', title, subtitle, actions, loading, empty, emptyTitle = 'No Data For These Dates', className, bodyClassName, children }) => (
    <Card className={cn('flex min-w-0 flex-col', className)}>
        <CardHeader icon={icon ? <IconTile icon={icon} tone={tone} size="sm" /> : null} title={title} subtitle={subtitle} actions={actions} />
        <div className={cn('flex-1', bodyClassName)}>
            {loading ? (
                <div className="space-y-2 p-[16px]">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-7" />)}</div>
            ) : empty ? (
                <EmptyState title={emptyTitle} description="Try A Wider Date Range." />
            ) : (
                children
            )}
        </div>
    </Card>
);

/**
 * Ranked rows with a share bar: [{ key, label, sub, value, display, onClick, icon, tone }].
 * The bar length is value / largest value.
 */
export const RankList = ({ rows, className }) => {
    const max = Math.max(1, ...rows.map((r) => toNumber(r.value)));
    return (
        <ul className={cn('m-0 list-none divide-y divide-border p-0', className)}>
            {rows.map((r, i) => {
                const Row = r.onClick ? 'button' : 'div';
                return (
                    <li key={r.key ?? i}>
                        <Row
                            type={r.onClick ? 'button' : undefined}
                            onClick={r.onClick}
                            title={r.title}
                            className={cn('flex w-full items-center gap-[12px] px-[16px] py-2.5 text-left', r.onClick && 'hover:bg-surface-muted')}
                        >
                            {r.icon ? <IconTile icon={r.icon} tone={r.tone || 'neutral'} size="sm" /> : (
                                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface-muted text-xs font-semibold text-secondaryText">{i + 1}</span>
                            )}
                            <span className="min-w-0 flex-1">
                                <span className="flex items-baseline justify-between gap-2">
                                    <span className="truncate text-xs font-medium text-primaryText">{r.label}</span>
                                    <span className="shrink-0 text-xs font-semibold tabular-nums text-primaryText">{r.display ?? r.value}</span>
                                </span>
                                <span className="mt-1 flex items-center gap-2">
                                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                                        <span className="block h-full rounded-full bg-[var(--primary-color)]" style={{ width: `${Math.max(2, (toNumber(r.value) / max) * 100)}%` }} />
                                    </span>
                                    {r.sub && <span className="shrink-0 text-xs text-mutedText">{r.sub}</span>}
                                </span>
                            </span>
                        </Row>
                    </li>
                );
            })}
        </ul>
    );
};

/** Label / value pair in a soft tile. */
export const MiniStat = ({ label, value, hint, tone, onClick, className }) => {
    const Tag = onClick ? 'button' : 'div';
    return (
        <Tag
            type={onClick ? 'button' : undefined}
            onClick={onClick}
            className={cn('min-w-0 rounded-lg border border-border bg-surface-muted px-[12px] py-2.5 text-left', onClick && 'transition-colors hover:border-[var(--primary-color)]', className)}
        >
            <span className="block truncate text-xs text-mutedText">{label}</span>
            <span className={cn('mt-0.5 block truncate text-sm font-semibold tabular-nums text-primaryText', tone)}>{value}</span>
            {hint && <span className="mt-0.5 block truncate text-xs text-mutedText">{hint}</span>}
        </Tag>
    );
};

const BarTip = ({ active, payload, format }) => {
    if (!active || !payload?.length) return null;
    const row = payload[0].payload;
    return (
        <div className="rounded-lg border border-border bg-surface px-[12px] py-2 text-xs shadow-lg">
            <p className="m-0 font-medium text-mutedText">{row.label}</p>
            {format(row).map((line) => (
                <p key={line} className="m-0 mt-0.5 font-semibold text-primaryText">{line}</p>
            ))}
        </div>
    );
};

/** One-series bar chart. data: [{ label, value, ... }], tip(row) -> [lines]. */
export const SimpleBars = ({ data, tip, height = 200, compact = false }) => (
    <div style={{ height }} className="px-2 pb-2 pt-[12px]">
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }} barCategoryGap={data.length > 16 ? 2 : 8}>
                <CartesianGrid vertical={false} stroke="var(--border-color)" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={8} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} width={40} allowDecimals={false} tickFormatter={compact ? (v) => formatCompact(v) : undefined} />
                <Tooltip content={<BarTip format={tip} />} cursor={{ fill: 'var(--surface-muted)' }} />
                <Bar dataKey="value" fill="var(--primary-color)" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
        </ResponsiveContainer>
    </div>
);
