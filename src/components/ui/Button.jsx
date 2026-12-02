import { forwardRef } from 'react';
import { cn } from '../../utils/cn';
import { Spinner } from './Spinner';

const VARIANTS = {
    primary: 'bg-[var(--primary-color)] text-white hover:bg-primary-hover shadow-sm',
    secondary: 'bg-surface-muted text-primaryText hover:bg-primary-subtle',
    outline: 'border border-border bg-surface text-primaryText hover:bg-surface-muted',
    ghost: 'text-secondaryText hover:bg-surface-muted hover:text-primaryText',
    soft: 'bg-primary-soft text-[var(--primary-color)] hover:bg-primary-subtle',
    danger: 'bg-[var(--error-color)] text-white hover:opacity-90 shadow-sm',
    'danger-ghost': 'text-[var(--error-color)] hover:bg-[color-mix(in_srgb,var(--error-color)_10%,transparent)]',
};

const SIZES = {
    xs: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
    sm: 'h-8 px-[12px] text-xs gap-1.5 rounded-md',
    md: 'h-9 px-[16px] text-sm gap-2 rounded-lg',
    icon: 'h-8 w-8 rounded-md',
};

/**
 * <Button variant="primary|secondary|outline|ghost|soft|danger|danger-ghost" size="xs|sm|md|icon" icon={<Plus />} loading>
 */
export const Button = forwardRef(function Button(
    { variant = 'primary', size = 'md', icon, iconRight, loading = false, disabled, className, children, type = 'button', ...props },
    ref
) {
    return (
        <button
            ref={ref}
            type={type}
            disabled={disabled || loading}
            className={cn(
                'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                'disabled:cursor-not-allowed disabled:opacity-50',
                VARIANTS[variant],
                SIZES[size],
                className
            )}
            {...props}
        >
            {loading ? <Spinner size="xs" /> : icon}
            {children}
            {!loading && iconRight}
        </button>
    );
});

export default Button;
