import { cn } from '../../utils/cn';

const TONES = {
    primary: 'bg-primary-soft text-[var(--primary-color)]',
    neutral: 'bg-surface-muted text-secondaryText',
    success: 'bg-[color-mix(in_srgb,var(--success-color)_12%,transparent)] text-[var(--success-color)]',
    warning: 'bg-[color-mix(in_srgb,var(--warning-color)_14%,transparent)] text-[var(--warning-color)]',
    danger: 'bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)]',
    info: 'bg-[color-mix(in_srgb,var(--info-color)_12%,transparent)] text-[var(--info-color)]',
};
const SIZES = { sm: 'h-8 w-8 rounded-lg [&>svg]:h-4 [&>svg]:w-4', md: 'h-10 w-10 rounded-xl [&>svg]:h-5 [&>svg]:w-5' };

/** Rounded square holding an icon. <IconTile icon={ShoppingBag} tone="primary" /> */
export const IconTile = ({ icon: Icon, tone = 'primary', size = 'md', className }) => (
    <span className={cn('inline-flex shrink-0 items-center justify-center', TONES[tone], SIZES[size], className)}>
        {Icon ? <Icon strokeWidth={1.8} /> : null}
    </span>
);

export default IconTile;
