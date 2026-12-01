import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Card } from './Card';
import { IconTile } from './IconTile';
import { Skeleton } from './Skeleton';

/**
 * KPI card: label, big value, optional icon, change % and footnote.
 * <StatCard label="Revenue" value={formatAmount(x)} icon={IndianRupee} change={12.4} hint="vs last week" />
 */
export const StatCard = ({ label, value, icon, tone = 'primary', change, hint, loading = false, onClick, className }) => {
    const up = typeof change === 'number' && change >= 0;
    return (
        <Card
            onClick={onClick}
            className={cn('p-[16px]', onClick && 'cursor-pointer transition-shadow hover:shadow-md', className)}
        >
            <div className="flex items-start justify-between gap-[12px]">
                <div className="min-w-0">
                    <p className="m-0 text-xs font-medium leading-snug text-mutedText">{label}</p>
                    {loading ? (
                        <Skeleton className="mt-2 h-6 w-24" />
                    ) : (
                        <p className="m-0 mt-1.5 truncate text-xl font-semibold tracking-tight text-primaryText">{value}</p>
                    )}
                </div>
                {icon && <IconTile icon={icon} tone={tone} />}
            </div>
            {(typeof change === 'number' || hint) && (
                <div className="mt-[12px] flex items-center gap-1.5 text-xs">
                    {typeof change === 'number' && (
                        <span className={cn('inline-flex items-center gap-0.5 font-medium', up ? 'text-[var(--success-color)]' : 'text-[var(--error-color)]')}>
                            {up ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                            {Math.abs(change).toFixed(1)}%
                        </span>
                    )}
                    {hint && <span className="truncate text-mutedText">{hint}</span>}
                </div>
            )}
        </Card>
    );
};

export default StatCard;
