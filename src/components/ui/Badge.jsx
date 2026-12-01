import { cn } from '../../utils/cn';

const TONES = {
    neutral: 'bg-surface-muted text-secondaryText',
    primary: 'bg-primary-soft text-[var(--primary-color)]',
    success: 'bg-[color-mix(in_srgb,var(--success-color)_12%,transparent)] text-[var(--success-color)]',
    warning: 'bg-[color-mix(in_srgb,var(--warning-color)_14%,transparent)] text-[var(--warning-color)]',
    danger: 'bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)]',
    info: 'bg-[color-mix(in_srgb,var(--info-color)_12%,transparent)] text-[var(--info-color)]',
};

/** Small pill label. <Badge tone="success" dot>Delivered</Badge> */
export const Badge = ({ tone = 'neutral', dot = false, className, children }) => (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', TONES[tone], className)}>
        {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
        {children}
    </span>
);

export default Badge;
