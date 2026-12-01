import { forwardRef } from 'react';
import { cn } from '../../utils/cn';
import { toApiDate } from '../../utils/format/date';
import { fieldClass } from './FormField';

/**
 * Date picker that always hands back yyyy-mm-dd (ready to post to the API).
 * `value` can be a Date, ISO string, yyyy-mm-dd or dd-mm-yyyy.
 * onChange(value: 'yyyy-mm-dd' | '')
 */
export const DateInput = forwardRef(function DateInput({ value, onChange, min, max, invalid, className, ...props }, ref) {
    return (
        <input
            ref={ref}
            type="date"
            value={toApiDate(value)}
            min={min ? toApiDate(min) : undefined}
            max={max ? toApiDate(max) : undefined}
            onChange={(e) => onChange?.(e.target.value)}
            className={fieldClass(invalid, cn('h-9', className))}
            {...props}
        />
    );
});

export default DateInput;
