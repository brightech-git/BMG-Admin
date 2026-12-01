import { cn } from '../../utils/cn';

/** Label + control + hint/error. Wrap any input: <FormField label="Name" required error={err}><TextInput … /></FormField> */
export const FormField = ({ label, htmlFor, required, hint, error, className, children }) => (
    <div className={cn('flex flex-col gap-1.5', className)}>
        {label && (
            <label htmlFor={htmlFor} className="m-0 text-xs font-medium text-secondaryText">
                {label}
                {required && <span className="ml-0.5 text-[var(--error-color)]">*</span>}
            </label>
        )}
        {children}
        {error ? (
            <p className="m-0 text-xs text-[var(--error-color)]">{error}</p>
        ) : (
            hint && <p className="m-0 text-xs text-mutedText">{hint}</p>
        )}
    </div>
);

/** Shared look for text inputs, selects and text areas. */
export const fieldClass = (invalid, extra) =>
    cn(
        'w-full rounded-lg border bg-surface px-[12px] text-sm text-primaryText placeholder:text-mutedText transition-colors',
        'focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:border-[var(--primary-color)]',
        'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70',
        invalid ? 'border-[var(--error-color)]' : 'border-border',
        extra
    );

export default FormField;
