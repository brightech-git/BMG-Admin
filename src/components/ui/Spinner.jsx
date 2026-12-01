import { cn } from '../../utils/cn';

const SIZES = { xs: 'h-3 w-3 border', sm: 'h-4 w-4 border-2', md: 'h-5 w-5 border-2', lg: 'h-8 w-8 border-[3px]' };

/** Small loading ring that takes the current text colour. */
export const Spinner = ({ size = 'sm', className }) => (
    <span
        role="status"
        aria-label="Loading"
        className={cn('inline-block animate-spin rounded-full border-current border-r-transparent', SIZES[size], className)}
    />
);

export default Spinner;
