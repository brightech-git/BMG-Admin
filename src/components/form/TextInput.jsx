import { forwardRef } from 'react';
import { cn } from '../../utils/cn';
import { fieldClass } from './FormField';

/** Text input with an optional leading icon. Works with plain onChange(e). */
export const TextInput = forwardRef(function TextInput({ icon: Icon, invalid, className, ...props }, ref) {
    return (
        <div className="relative">
            {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedText" />}
            <input ref={ref} className={fieldClass(invalid, cn('h-9', Icon && '!pl-9', className))} {...props} />
        </div>
    );
});

/** Multi-line text input. */
export const TextArea = forwardRef(function TextArea({ invalid, rows = 3, className, ...props }, ref) {
    return <textarea ref={ref} rows={rows} className={fieldClass(invalid, cn('py-2', className))} {...props} />;
});

export default TextInput;
