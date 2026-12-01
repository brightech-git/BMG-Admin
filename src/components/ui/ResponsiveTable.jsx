import { toTitleCase } from '../../utils/format/string';
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox, RefreshCw, TriangleAlert } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Pagination } from './Pagination';

const ALIGN = { left: 'text-left', center: 'text-center', right: 'text-right' };
const JUSTIFY = { left: 'justify-start', center: 'justify-center', right: 'justify-end' };

/**
 * The shared data table. Every list screen uses it, so its look follows the theme.
 *
 * headers: [{ key, label, align?: 'left'|'center'|'right', width?, sortable?, className?, headerClassName? }]
 * data: rows; renderCell(key, row, themeMode, showNextArrow, index) returns what to show in a cell.
 *
 * Styling hooks
 *   className        outer card
 *   headerClassName  extra classes for the <thead> row
 *   bodyClassName    extra classes for the <tbody>
 *   rowClassName     string, or (row, index) => string (rowClass is the old name)
 *   cellClassName    extra classes for every <td>
 *   dense / striped  tighter rows / zebra rows
 *
 * Totals
 *   totals={{ amount: '₹1,20,000.00', qty: 12 }}  shows a footer row; totalsLabel (default 'Total')
 *   spans the columns before the first total.
 *
 * Pagination
 *   pagination={{ page, pageSize, total | totalPages | hasMore, onPageChange, onPageSizeChange, itemLabel }}
 *
 * Sorting (optional): sort={{ key, dir: 'asc'|'desc' }} onSortChange={(next) => …}
 * The older colour props (headerBg, headerText, rowBg, …) are ignored so every table matches the theme.
 */
const AdvancedTable = ({
    headers = [],
    data = [],
    isLoading = false,
    isError = false,
    error = null,
    onRetry,
    alignments = {},
    renderCell = null,
    themeMode = 'light',
    showNextArrow = false,
    actionColumn = 'tracking',
    maxHeight = '600px',
    onScrollEnd = () => {},
    scrollEndThreshold = 100,
    hasMore = false,
    isLoadingMore = false,
    emptyMessage = '',
    emptyDescription = '',
    className,
    headerClassName,
    bodyClassName,
    rowClassName,
    rowClass,
    cellClassName,
    dense = false,
    striped = false,
    onRowClick,
    totals,
    totalsLabel = 'Total',
    pagination,
    sort,
    onSortChange,
    skeletonRows = 6,
    caption,
}) => {
    const columns = headers.filter((h) => {
        if (actionColumn === 'tracking' && h.key === 'actions') return false;
        if (actionColumn === 'actions' && h.key === 'tracking') return false;
        return true;
    });

    const alignOf = (h) => {
        if (h.align) return h.align;
        if (alignments[h.key]) return alignments[h.key];
        if (h.key === 'sno') return 'center';
        if (['actions', 'tracking', 'status'].includes(h.key)) return 'center';
        return typeof data?.[0]?.[h.key] === 'number' ? 'right' : 'left';
    };

    const rowCls = rowClassName ?? rowClass;
    const pad = dense ? 'px-[12px] py-2' : 'px-[16px] py-[12px]';

    const handleScroll = (e) => {
        if (!hasMore || isLoadingMore) return;
        const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
        if (scrollHeight - (scrollTop + clientHeight) <= scrollEndThreshold) onScrollEnd();
    };

    const toggleSort = (h) => {
        if (!h.sortable || !onSortChange) return;
        const dir = sort?.key === h.key && sort.dir === 'asc' ? 'desc' : 'asc';
        onSortChange({ key: h.key, dir });
    };

    const hasTotals = totals && Object.keys(totals).length > 0;

    return (
        <div className={cn('w-full overflow-hidden rounded-xl border border-border bg-surface', className)}>
            <div className="overflow-auto" style={{ maxHeight }} onScroll={handleScroll}>
                <table className="w-full min-w-full border-separate border-spacing-0 text-xs">
                    {caption && <caption className="sr-only">{caption}</caption>}
                    <thead className="sticky top-0 z-[5]">
                        <tr className={cn('bg-gray-100', headerClassName)}>
                            {columns.map((h) => {
                                const a = alignOf(h);
                                const active = sort?.key === h.key;
                                const SortIcon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
                                return (
                                    <th
                                        key={h.key}
                                        scope="col"
                                        style={h.width ? { width: h.width } : undefined}
                                        aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                                        className={cn(
                                            pad,
                                            'whitespace-nowrap border-b border-border font-semibold text-secondaryText',
                                            ALIGN[a],
                                            h.headerClassName
                                        )}
                                    >
                                        <span
                                            onClick={() => toggleSort(h)}
                                            className={cn(
                                                'inline-flex w-full items-center gap-1.5',
                                                JUSTIFY[a],
                                                h.sortable && onSortChange && 'cursor-pointer select-none hover:text-primaryText',
                                                active && 'text-[var(--primary-color)]'
                                            )}
                                        >
                                            {typeof h.label === 'string' ? toTitleCase(h.label) : h.label}
                                            {h.sortable && onSortChange && <SortIcon className="h-3 w-3 opacity-70" />}
                                        </span>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>

                    <tbody className={bodyClassName}>
                        {isLoading &&
                            Array.from({ length: skeletonRows }).map((_, i) => (
                                <tr key={`sk-${i}`}>
                                    {columns.map((h) => (
                                        <td key={h.key} className={cn(pad, 'border-b border-border')}>
                                            <span className="block h-3.5 animate-pulse rounded bg-surface-muted" style={{ width: `${50 + ((i * 7 + h.key.length * 13) % 45)}%` }} />
                                        </td>
                                    ))}
                                </tr>
                            ))}

                        {!isLoading && isError && (
                            <tr>
                                <td colSpan={columns.length} className="px-[16px] py-10">
                                    <div className="flex flex-col items-center gap-2 text-center">
                                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)]">
                                            <TriangleAlert className="h-5 w-5" />
                                        </span>
                                        <p className="m-0 text-sm font-semibold text-primaryText">Could Not Load The Data</p>
                                        <p className="m-0 text-xs text-mutedText">{error?.message || 'Please try again.'}</p>
                                        {onRetry && (
                                            <button type="button" onClick={onRetry} className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-[12px] text-xs font-medium text-primaryText hover:bg-surface-muted">
                                                <RefreshCw className="h-3.5 w-3.5" /> Try again
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        )}

                        {!isLoading && !isError && data.length === 0 && (
                            <tr>
                                <td colSpan={columns.length} className="px-[16px] py-12">
                                    <div className="flex flex-col items-center gap-2 text-center">
                                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-mutedText">
                                            <Inbox className="h-5 w-5" />
                                        </span>
                                        <p className="m-0 text-sm font-semibold text-primaryText">{emptyMessage || 'No Records Found'}</p>
                                        {emptyDescription && <p className="m-0 text-xs text-mutedText">{emptyDescription}</p>}
                                        {onRetry && (
                                            <button type="button" onClick={onRetry} className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--primary-color)] hover:underline">
                                                <RefreshCw className="h-3 w-3" /> Refresh
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        )}

                        {!isLoading &&
                            !isError &&
                            data.map((row, i) => (
                                <tr
                                    key={row.id ?? row.key ?? i}
                                    onClick={onRowClick ? () => onRowClick(row, i) : undefined}
                                    className={cn(
                                        'transition-colors hover:bg-[var(--primary-subtle)]',
                                        striped && i % 2 === 1 && 'bg-[color-mix(in_srgb,var(--surface-muted)_55%,transparent)]',
                                        onRowClick && 'cursor-pointer',
                                        typeof rowCls === 'function' ? rowCls(row, i) : rowCls
                                    )}
                                >
                                    {columns.map((h) => (
                                        <td
                                            key={h.key}
                                            className={cn(
                                                pad,
                                                'border-b border-border align-middle text-primaryText',
                                                ALIGN[alignOf(h)],
                                                h.className,
                                                cellClassName
                                            )}
                                        >
                                            {renderCell ? renderCell(h.key, row, themeMode, showNextArrow, i) : row[h.key]}
                                        </td>
                                    ))}
                                </tr>
                            ))}

                        {isLoadingMore && (
                            <tr>
                                <td colSpan={columns.length} className="px-[16px] py-[12px] text-center text-mutedText">
                                    <span className="inline-flex items-center gap-2">
                                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[var(--primary-color)] border-t-transparent" />
                                        Loading more…
                                    </span>
                                </td>
                            </tr>
                        )}
                    </tbody>

                    {hasTotals && !isLoading && !isError && data.length > 0 && (
                        <tfoot className="sticky bottom-0 z-[4]">
                            <tr className="bg-[var(--primary-soft)]">
                                {(() => {
                                    // The label spans every column before the first one that has a total.
                                    const has = (h) => Object.prototype.hasOwnProperty.call(totals, h.key);
                                    const first = columns.findIndex(has);
                                    const span = first > 0 ? first : 0;
                                    const cells = [];
                                    if (span) {
                                        cells.push(
                                            <td key="__label" colSpan={span} className={cn(pad, 'whitespace-nowrap border-t border-border font-semibold text-primaryText text-left')}>
                                                {totalsLabel}
                                            </td>
                                        );
                                    }
                                    columns.slice(span).forEach((h) => {
                                        cells.push(
                                            <td key={h.key} className={cn(pad, 'whitespace-nowrap border-t border-border font-semibold text-primaryText', ALIGN[alignOf(h)])}>
                                                {has(h) ? totals[h.key] : null}
                                            </td>
                                        );
                                    });
                                    return cells;
                                })()}
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>

            {pagination && (
                <div className="border-t border-border px-[16px] py-[12px]">
                    <Pagination {...pagination} />
                </div>
            )}
        </div>
    );
};

export default AdvancedTable;
