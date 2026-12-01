import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * One row of filters above a table. Children are the controls; `chips` lists what is applied.
 * <FilterBar onClear={reset} chips={[{ key: 'q', label: 'Search: ravi', onRemove: () => setQ('') }]} actions={<Button…/>}>
 *   <SearchInput … /> <DateRangePicker … /> <SelectInput … />
 * </FilterBar>
 */
export const FilterBar = ({ children, actions, chips = [], onClear, className }) => (
    <div className={cn('flex flex-col gap-2', className)}>
        <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
            <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center [&>*]:sm:min-w-[11rem]">{children}</div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
        {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-mutedText">Filters:</span>
                {chips.map((c) => (
                    <span key={c.key} className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] py-0.5 pl-2.5 pr-1 text-xs font-medium text-[var(--primary-color)]">
                        {c.label}
                        {c.onRemove && (
                            <button type="button" onClick={c.onRemove} className="inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-[var(--primary-subtle)]" aria-label={`Remove ${c.label}`}>
                                <X className="h-3 w-3" />
                            </button>
                        )}
                    </span>
                ))}
                {onClear && (
                    <button type="button" onClick={onClear} className="ml-1 text-xs font-medium text-mutedText hover:text-primaryText hover:underline">
                        Clear All
                    </button>
                )}
            </div>
        )}
    </div>
);

export default FilterBar;
