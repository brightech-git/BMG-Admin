import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const sameDay = (a, b) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * Month grid. Weeks start on Monday.
 * value: Date | null, or range: { start, end } with hoverDate for the range preview.
 */
export const Calendar = ({ value, range, onSelect, min, max, initialMonth, onHover }) => {
    const seed = initialMonth || value || range?.start || new Date();
    const [view, setView] = useState(new Date(seed.getFullYear(), seed.getMonth(), 1));
    const today = startOfDay(new Date());
    const minD = min ? startOfDay(min) : null;
    const maxD = max ? startOfDay(max) : null;

    const days = useMemo(() => {
        const first = new Date(view.getFullYear(), view.getMonth(), 1);
        const offset = (first.getDay() + 6) % 7;
        return Array.from({ length: 42 }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i - offset + 1));
    }, [view]);

    const years = useMemo(() => {
        const y = new Date().getFullYear();
        return Array.from({ length: 16 }, (_, i) => y - 10 + i);
    }, []);

    const move = (n) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));
    const rs = range?.start ? startOfDay(range.start) : null;
    const re = range?.end ? startOfDay(range.end) : null;

    return (
        <div className="w-[17rem] select-none">
            <div className="mb-2 flex items-center justify-between gap-1">
                <button type="button" onClick={() => move(-1)} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-secondaryText hover:bg-surface-muted" aria-label="Previous month">
                    <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1">
                    <select
                        value={view.getMonth()}
                        onChange={(e) => setView(new Date(view.getFullYear(), Number(e.target.value), 1))}
                        className="h-7 rounded-md border-0 bg-transparent px-1 text-xs font-semibold text-primaryText hover:bg-surface-muted focus:outline-none"
                        aria-label="Month"
                    >
                        {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
                    </select>
                    <select
                        value={view.getFullYear()}
                        onChange={(e) => setView(new Date(Number(e.target.value), view.getMonth(), 1))}
                        className="h-7 rounded-md border-0 bg-transparent px-1 text-xs font-semibold text-primaryText hover:bg-surface-muted focus:outline-none"
                        aria-label="Year"
                    >
                        {years.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                </div>
                <button type="button" onClick={() => move(1)} className="inline-flex h-7 w-7 items-center justify-center rounded-md text-secondaryText hover:bg-surface-muted" aria-label="Next month">
                    <ChevronRight className="h-4 w-4" />
                </button>
            </div>
            <div className="grid grid-cols-7 gap-y-0.5 text-center">
                {WEEK.map((w) => (
                    <span key={w} className="py-1 text-[11px] font-medium text-mutedText">{w}</span>
                ))}
                {days.map((d) => {
                    const out = d.getMonth() !== view.getMonth();
                    const disabled = (minD && d < minD) || (maxD && d > maxD);
                    const selected = sameDay(d, value) || sameDay(d, rs) || sameDay(d, re);
                    const end = range?.end || range?.hover;
                    const inRange = rs && end && d > rs && d < startOfDay(end);
                    return (
                        <button
                            key={d.toISOString()}
                            type="button"
                            disabled={disabled}
                            onClick={() => onSelect(d)}
                            onMouseEnter={onHover ? () => onHover(d) : undefined}
                            className={cn(
                                'mx-auto inline-flex h-8 w-8 items-center justify-center rounded-md text-xs transition-colors',
                                out ? 'text-[var(--muted-text-color)] opacity-60' : 'text-primaryText',
                                !selected && !disabled && 'hover:bg-[var(--primary-subtle)]',
                                inRange && 'w-full rounded-none bg-[var(--primary-soft)]',
                                sameDay(d, today) && !selected && 'font-semibold text-[var(--primary-color)] ring-1 ring-inset ring-[var(--primary-color)]',
                                selected && 'bg-[var(--primary-color)] font-semibold text-white',
                                disabled && 'cursor-not-allowed opacity-30'
                            )}
                        >
                            {d.getDate()}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default Calendar;
