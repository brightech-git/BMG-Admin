import { cn } from '../../utils/cn';
import { initials } from '../../utils/format/string';

const SIZES = { sm: 'h-7 w-7 text-xs', md: 'h-9 w-9 text-sm' };

/** Round avatar with the person's initials. */
export const Avatar = ({ name, size = 'sm', className }) => (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-[var(--primary-color)]', SIZES[size], className)}>
        {initials(name) || '?'}
    </span>
);

export default Avatar;
