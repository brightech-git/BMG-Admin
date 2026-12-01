import { toTitleCase } from '../../utils/format/string';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatCount } from '../../utils/format';

const base =
    'inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-40';
const idle = 'border-border bg-surface text-secondaryText hover:border-[var(--primary-color)] hover:text-[var(--primary-color)]';
const btn = `${base} ${idle}`;
const activeBtn = `${base} border-[var(--primary-color)] bg-[var(--primary-color)] text-white shadow-sm`;

/** 1 … 4 5 [6] 7 8 … 20 */
const pageWindow = (current, total, span = 1) => {
    const pages = new Set([1, total, current]);
    for (let i = 1; i <= span; i += 1) {
        pages.add(current - i);
        pages.add(current + i);
    }
    const list = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
    const out = [];
    list.forEach((p, i) => {
        if (i && p - list[i - 1] === 2) out.push(p - 1);
        else if (i && p - list[i - 1] > 2) out.push(`gap-${p}`);
        out.push(p);
    });
    return out;
};

/**
 * Table pagination. `page` is 0-based, like the API.
 *
 * <Pagination page={page} pageSize={rows} total={243} onPageChange={setPage} onPageSizeChange={setRows} itemLabel="orders" />
 *
 * - total or totalPages: when known, shows "Showing 11–20 of 243", page numbers and a go-to-page box.
 * - hasMore: for APIs that only say whether a next page exists.
 */
export const Pagination = ({
    page = 0,
    pageSize = 10,
    total,
    totalPages: totalPagesProp,
    hasMore,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [10, 25, 50, 100],
    itemLabel = 'records',
    showGoTo = true,
    className,
}) => {
    const totalPages = Math.max(1, totalPagesProp ?? (typeof total === 'number' ? Math.ceil(total / pageSize) : page + (hasMore ? 2 : 1)));
    const current = page + 1;
    const canNext = typeof hasMore === 'boolean' ? hasMore || current < (totalPagesProp ?? 0) : current < totalPages;
    const known = typeof total === 'number' || typeof totalPagesProp === 'number';
    const from = total === 0 ? 0 : page * pageSize + 1;
    const to = typeof total === 'number' ? Math.min(total, (page + 1) * pageSize) : (page + 1) * pageSize;

    const [goTo, setGoTo] = useState('');
    useEffect(() => setGoTo(''), [page]);
    const go = (p) => onPageChange?.(Math.min(Math.max(0, p), totalPages - 1));
    const submitGoTo = (e) => {
        e.preventDefault();
        const n = parseInt(goTo, 10);
        if (Number.isFinite(n)) go(n - 1);
    };

    return (
        <div className={cn('flex flex-col gap-[12px] text-xs text-secondaryText lg:flex-row lg:items-center lg:justify-between', className)}>
            <p className="m-0">
                {typeof total === 'number' ? (
                    <>
                        Showing <span className="font-semibold text-primaryText">{formatCount(from)}–{formatCount(to)}</span> Of{' '}
                        <span className="font-semibold text-primaryText">{formatCount(total)}</span> {toTitleCase(itemLabel)}
                    </>
                ) : (
                    <>
                        Page <span className="font-semibold text-primaryText">{current}</span>
                        {known && <> Of <span className="font-semibold text-primaryText">{totalPages}</span></>}
                    </>
                )}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {onPageSizeChange && (
                    <label className="m-0 inline-flex items-center gap-2">
                        Rows Per Page
                        <select
                            value={pageSize}
                            onChange={(e) => onPageSizeChange(Number(e.target.value))}
                            className="h-8 rounded-md border border-border bg-surface px-2 text-xs font-medium text-primaryText focus:border-[var(--primary-color)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                        >
                            {pageSizeOptions.map((n) => (
                                <option key={n} value={n}>{n}</option>
                            ))}
                        </select>
                    </label>
                )}

                <nav className="inline-flex items-center gap-1" aria-label="Pagination">
                    {known && (
                        <button type="button" className={btn} onClick={() => go(0)} disabled={page === 0} aria-label="First page">
                            <ChevronsLeft className="h-3.5 w-3.5" />
                        </button>
                    )}
                    <button type="button" className={btn} onClick={() => go(page - 1)} disabled={page === 0} aria-label="Previous page">
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Prev</span>
                    </button>

                    {known ? (
                        pageWindow(current, totalPages).map((p) =>
                            typeof p === 'string' ? (
                                <span key={p} className="px-1 text-mutedText">…</span>
                            ) : (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => go(p - 1)}
                                    aria-current={p === current ? 'page' : undefined}
                                    className={cn(
                                        p === current ? activeBtn : btn,
                                        p !== current && Math.abs(p - current) > 1 && p !== 1 && p !== totalPages && 'hidden sm:inline-flex'
                                    )}
                                >
                                    {p}
                                </button>
                            )
                        )
                    ) : (
                        <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-md bg-[var(--primary-color)] px-2 font-semibold text-white">
                            {current}
                        </span>
                    )}

                    <button type="button" className={btn} onClick={() => go(page + 1)} disabled={!canNext} aria-label="Next page">
                        <span className="hidden sm:inline">Next</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    {known && (
                        <button type="button" className={btn} onClick={() => go(totalPages - 1)} disabled={current >= totalPages} aria-label="Last page">
                            <ChevronsRight className="h-3.5 w-3.5" />
                        </button>
                    )}
                </nav>

                {showGoTo && known && totalPages > 1 && (
                    <form onSubmit={submitGoTo} className="inline-flex items-center gap-2">
                        Go To
                        <input
                            type="number"
                            min={1}
                            max={totalPages}
                            value={goTo}
                            onChange={(e) => setGoTo(e.target.value)}
                            placeholder={String(current)}
                            aria-label="Go To Page"
                            className="h-8 w-14 rounded-md border border-border bg-surface px-2 text-center text-xs text-primaryText [appearance:textfield] focus:border-[var(--primary-color)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <button type="submit" className={cn(btn, 'px-[12px]')}>Go</button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default Pagination;
