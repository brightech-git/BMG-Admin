import { useRef, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatDate, toApiDate, toDate } from '../../utils/format/date';
import { fieldClass } from './FormField';
import { Calendar } from './Calendar';
import { Popover } from './Popover';

/**
 * Themed date picker. Shows dd-mm-yyyy, hands back yyyy-mm-dd (ready to post).
 * <DatePicker value={from} onChange={setFrom} min={…} max={…} clearable />
 */
export const DatePicker = ({
    value,
    onChange,
    min,
    max,
    placeholder = 'dd-mm-yyyy',
    clearable = false,
    disabled = false,
    invalid = false,
    className,
    id,
    onOpen,
}) => {
    const anchor = useRef(null);
    const [open, setOpen] = useState(false);
    const date = toDate(value);
    const minD = toDate(min);
    const maxD = toDate(max);

    const pick = (d) => {
        onChange?.(toApiDate(d));
        setOpen(false);
    };

    return (
        <div className={cn('relative', className)}>
            <button
                id={id}
                ref={anchor}
                type="button"
                data-enter-stop=""
                disabled={disabled}
                onClick={() => {
                    setOpen((o) => !o);
                    if (!open) onOpen?.();
                }}
                className={fieldClass(invalid, cn('flex h-9 items-center gap-2 text-left', open && 'border-[var(--primary-color)] ring-2 ring-[var(--focus-ring)]'))}
            >
                <CalendarDays className="h-4 w-4 shrink-0 text-mutedText" />
                <span className={cn('flex-1 truncate', !date && 'text-mutedText')}>{date ? formatDate(date) : placeholder}</span>
            </button>
            {clearable && date && !disabled && (
                <button
                    type="button"
                    onClick={() => onChange?.('')}
                    className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-mutedText hover:bg-surface-muted hover:text-primaryText"
                    aria-label="Clear date"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
            )}
            <Popover open={open} anchorRef={anchor} onClose={() => setOpen(false)}>
                <Calendar value={date} onSelect={pick} min={minD} max={maxD} />
                <div className="mt-2 flex justify-between border-t border-border pt-2">
                    <button type="button" onClick={() => pick(new Date())} className="text-xs font-medium text-[var(--primary-color)] hover:underline">
                        Today
                    </button>
                    {clearable && (
                        <button type="button" onClick={() => { onChange?.(''); setOpen(false); }} className="text-xs text-mutedText hover:text-primaryText">
                            Clear
                        </button>
                    )}
                </div>
            </Popover>
        </div>
    );
};

export default DatePicker;
