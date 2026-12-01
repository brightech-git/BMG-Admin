import { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';
import { fieldClass } from './FormField';

/**
 * Styled native select. options: [{ value, label }] or strings.
 * onChange gets the value (not the event).
 */
export const SelectInput = forwardRef(function SelectInput({ value, onChange, options = [], placeholder, invalid, className, ...props }, ref) {
    return (
        <div className={cn('relative', className)}>
            <select
                ref={ref}
                value={value ?? ''}
                onChange={(e) => onChange?.(e.target.value)}
                className={fieldClass(invalid, 'h-9 appearance-none !pr-8')}
                {...props}
            >
                {placeholder && <option value="">{placeholder}</option>}
                {options.map((o) => {
                    const opt = typeof o === 'object' ? o : { value: o, label: o };
                    return <option key={opt.value} value={opt.value}>{opt.label}</option>;
                })}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedText" />
        </div>
    );
});

export default SelectInput;
