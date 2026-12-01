import { useRef, useState } from 'react';
import { CalendarRange, ChevronDown } from 'lucide-react';
import { subDays, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { cn } from '../../utils/cn';
import { formatDate, toApiDate, toDate } from '../../utils/format/date';
import { fieldClass } from './FormField';
import { Calendar, startOfDay } from './Calendar';
import { Popover } from './Popover';

export const DATE_PRESETS = [
    { id: 'today', label: 'Today', range: () => [new Date(), new Date()] },
    { id: 'yesterday', label: 'Yesterday', range: () => [subDays(new Date(), 1), subDays(new Date(), 1)] },
    { id: '7d', label: 'Last 7 Days', range: () => [subDays(new Date(), 6), new Date()] },
    { id: '30d', label: 'Last 30 Days', range: () => [subDays(new Date(), 29), new Date()] },
    { id: 'month', label: 'This Month', range: () => [startOfMonth(new Date()), new Date()] },
    { id: 'lastMonth', label: 'Last Month', range: () => [startOfMonth(subMonths(new Date(), 1)), endOfMonth(subMonths(new Date(), 1))] },
];

/**
 * Pick a from–to range with quick presets.
 * value: { from: 'yyyy-mm-dd', to: 'yyyy-mm-dd' }  onChange({ from, to })
 */
export const DateRangePicker = ({ value, onChange, max = new Date(), min, presets = DATE_PRESETS, className, align = 'start' }) => {
    const anchor = useRef(null);
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState({ start: null, end: null, hover: null });
    const from = toDate(value?.from);
    const to = toDate(value?.to);

    const openPanel = () => {
        setDraft({ start: from, end: to, hover: null });
        setOpen(true);
    };
    const apply = (a, b) => {
        onChange?.({ from: toApiDate(a), to: toApiDate(b) });
        setOpen(false);
    };
    const pickDay = (d) => {
        if (!draft.start || draft.end) return setDraft({ start: d, end: null, hover: null });
        const [a, b] = d < draft.start ? [d, draft.start] : [draft.start, d];
        setDraft({ start: a, end: b, hover: null });
        apply(a, b);
    };
    const activePreset = presets.find((p) => {
        const [a, b] = p.range();
        return from && to && toApiDate(a) === toApiDate(from) && toApiDate(b) === toApiDate(to);
    });

    return (
        <div className={cn('relative', className)}>
            <button
                ref={anchor}
                type="button"
                onClick={() => (open ? setOpen(false) : openPanel())}
                className={fieldClass(false, cn('flex h-9 items-center gap-2 text-left', open && 'border-[var(--primary-color)] ring-2 ring-[var(--focus-ring)]'))}
            >
                <CalendarRange className="h-4 w-4 shrink-0 text-mutedText" />
                <span className={cn('flex-1 truncate', !from && 'text-mutedText')}>
                    {activePreset ? activePreset.label : from ? `${formatDate(from)} – ${formatDate(to || from)}` : 'Select Dates'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-mutedText" />
            </button>
            <Popover open={open} anchorRef={anchor} onClose={() => setOpen(false)} align={align} className='bg-white'>
                <div className="flex flex-col gap-[12px] sm:flex-row">
                    <div className="flex flex-wrap gap-1 sm:w-32 sm:flex-col sm:border-r sm:border-border sm:pr-3">
                        {presets.map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => apply(...p.range())}
                                className={cn(
                                    'rounded-md px-2 py-1.5 text-left text-xs transition-colors',
                                    activePreset?.id === p.id ? 'bg-[var(--primary-soft)] font-semibold text-[var(--primary-color)]' : 'text-secondaryText hover:bg-surface-muted hover:text-primaryText'
                                )}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                    <div>
                        <Calendar
                            range={{ start: draft.start, end: draft.end, hover: draft.start && !draft.end ? draft.hover : null }}
                            onSelect={pickDay}
                            onHover={(d) => draft.start && !draft.end && setDraft((s) => ({ ...s, hover: d }))}
                            min={toDate(min)}
                            max={max ? startOfDay(toDate(max)) : null}
                            initialMonth={draft.start || to || new Date()}
                        />
                        <p className="m-0 mt-2 border-t border-border pt-2 text-xs text-mutedText">
                            {draft.start && !draft.end ? 'Now Pick The End Date' : 'Pick A Start Date'}
                        </p>
                    </div>
                </div>
            </Popover>
        </div>
    );
};

export default DateRangePicker;
