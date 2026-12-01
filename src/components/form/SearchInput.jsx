import { forwardRef } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { fieldClass } from './FormField';

/** Search box with icon and clear button. Press Enter to call onSearch. */
export const SearchInput = forwardRef(function SearchInput({ value, onChange, onSearch, onClear, placeholder = 'Search…', className, ...props }, ref) {
    return (
        <div className={cn('relative', className)}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedText" />
            <input
                ref={ref}
                type="search"
                value={value}
                onChange={(e) => onChange?.(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onSearch?.(value)}
                placeholder={placeholder}
                className={fieldClass(false, 'h-9 !pl-9 !pr-8 [&::-webkit-search-cancel-button]:hidden')}
                {...props}
            />
            {value && (
                <button
                    type="button"
                    onClick={() => (onClear ? onClear() : onChange?.(''))}
                    className="absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-mutedText hover:bg-surface-muted hover:text-primaryText"
                    aria-label="Clear search"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
            )}
        </div>
    );
});

export default SearchInput;
