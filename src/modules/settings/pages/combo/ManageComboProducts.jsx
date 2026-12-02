// Manage Combo Products: premium card grid with search and status filter.
// Click a card (or View Items) for the full item breakdown in a side drawer; Edit opens the combo form.
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    CircleCheck, CircleX, Edit2, Eye, Gem, IndianRupee, Layers3, Package, Percent, Plus, RefreshCw,
    Search, Tag, TrendingDown, Weight, X,
} from 'lucide-react';
import { useComboProcuts } from '../../hooks/useCombo';
import { getProductImages } from '../../../../utils/media';
import { formatAmount, formatWeight } from '../../../../utils/format';
import { Button } from '../../../../components/ui/Button';
import { Drawer } from '../../../../components/ui/Drawer';
import { Skeleton } from '../../../../components/ui/Skeleton';
import { cn } from '../../../../utils/cn';

const num = (v) => Number(v) || 0;
const isActive = (c) => String(c?.active).toUpperCase() === 'Y';
const availableOf = (c) => Math.max(0, (c.items?.length || 0) - num(c.unavailableCount));

const STATUS_TABS = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'inactive', label: 'Inactive' },
];

const ActivePill = ({ active, onDark }) => (
    <span
        className={cn(
            'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold',
            active
                ? 'bg-[color-mix(in_srgb,var(--success-color)_14%,transparent)] text-[var(--success-color)]'
                : 'bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)]',
            onDark && 'bg-white/90 backdrop-blur'
        )}
    >
        {active ? <CircleCheck className="h-3 w-3" /> : <CircleX className="h-3 w-3" />}
        {active ? 'Active' : 'Inactive'}
    </span>
);

/** Up to four item images in a collage. */
const Collage = ({ items = [] }) => {
    const imgs = items.map((i) => i.images?.[0]).filter(Boolean).slice(0, 4);
    if (!imgs.length) {
        return (
            <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,var(--primary-subtle),var(--surface-muted))] text-[var(--primary-color)] opacity-90">
                <Package className="h-10 w-10" strokeWidth={1.25} />
            </div>
        );
    }
    const layout = imgs.length === 1 ? 'grid-cols-1' : imgs.length === 2 ? 'grid-cols-2' : 'grid-cols-2 grid-rows-2';
    return (
        <div className={cn('grid h-full w-full gap-0.5 bg-[var(--border-color)]', layout)}>
            {imgs.map((src, i) => (
                <img
                    key={i}
                    src={getProductImages(src)}
                    alt=""
                    loading="lazy"
                    onError={(e) => { e.currentTarget.src = '/fallback.jpg'; }}
                    className={cn('h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]', imgs.length === 3 && i === 0 && 'row-span-2')}
                />
            ))}
        </div>
    );
};

const Stat = ({ label, value, tone }) => (
    <div className="min-w-[120px] rounded-xl border border-solid border-border bg-surface px-[14px] py-2.5">
        <p className="m-0 text-[11px] uppercase tracking-wide text-mutedText">{label}</p>
        <p className={cn('m-0 mt-0.5 text-sm font-semibold tabular-nums', tone || 'text-primaryText')}>{value}</p>
    </div>
);

const ComboCard = ({ combo, onView, onEdit }) => {
    const items = combo.items || [];
    const total = items.length;
    const available = availableOf(combo);
    const discount = num(combo.totalDiscount);
    const pct = total ? Math.round((available / total) * 100) : 0;
    return (
        <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-[var(--primary-subtle)] hover:shadow-[0_20px_40px_-24px_rgba(16,24,40,0.35)]">
            <button type="button" onClick={onView} className="relative block aspect-[16/10] w-full overflow-hidden border-0 bg-transparent p-0 text-left" aria-label={`View ${combo.comboName}`}>
                <Collage items={items} />
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                <span className="absolute left-2.5 top-2.5"><ActivePill active={isActive(combo)} onDark /></span>
                {discount > 0 && (
                    <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--primary-color)] px-2 py-0.5 text-[11px] font-semibold text-white shadow">
                        <TrendingDown className="h-3 w-3" /> Save {formatAmount(discount)}
                    </span>
                )}
                <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                    <Layers3 className="h-3 w-3" /> {total} {total === 1 ? 'Item' : 'Items'}
                </span>
            </button>

            <div className="flex flex-1 flex-col px-[16px] py-[14px]">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="m-0 truncate text-sm font-semibold text-primaryText" title={combo.comboName}>{combo.comboName}</h3>
                        <p className="m-0 mt-0.5 truncate font-mono text-[11px] text-mutedText">{combo.comboCode || `#${combo.comboId}`}</p>
                    </div>
                    <div className="shrink-0 text-right">
                        <p className="m-0 text-sm font-semibold tabular-nums text-[var(--primary-color)]">{formatAmount(combo.comboPrice)}</p>
                        {num(combo.totalGrandTotal) > num(combo.comboPrice) && (
                            <p className="m-0 text-[11px] tabular-nums text-mutedText line-through">{formatAmount(combo.totalGrandTotal)}</p>
                        )}
                    </div>
                </div>

                {/* Item names */}
                <p className="m-0 mt-2 line-clamp-1 text-xs text-secondaryText" title={items.map((i) => i.itemName).join(', ')}>
                    {items.map((i) => i.itemName).filter(Boolean).join(' · ') || 'No Items'}
                </p>

                {/* Availability */}
                <div className="mt-[12px]">
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="text-mutedText">In Stock</span>
                        <span className={cn('font-medium tabular-nums', available < total ? 'text-[var(--warning-color)]' : 'text-[var(--success-color)]')}>
                            {available}/{total}
                        </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                        <div
                            className={cn('h-full rounded-full', available < total ? 'bg-[var(--warning-color)]' : 'bg-[var(--success-color)]')}
                            style={{ width: `${pct}%` }}
                        />
                    </div>
                </div>

                <div className="mt-auto flex items-center gap-2 pt-[14px]">
                    <Button variant="outline" size="sm" className="flex-1" onClick={onView} icon={<Eye className="h-3.5 w-3.5" />}>View Items</Button>
                    <Button variant="soft" size="sm" className="flex-1" onClick={onEdit} icon={<Edit2 className="h-3.5 w-3.5" />}>Edit</Button>
                </div>
            </div>
        </article>
    );
};

const Breakdown = ({ combo }) => {
    const rows = [
        ['Gross', combo.totalGross],
        ['Making Charges', combo.totalMc],
        ['Stone', combo.totalStone],
        ['GST', combo.totalGst],
    ];
    return (
        <div className="overflow-hidden rounded-2xl border border-solid border-border">
            <div className="divide-y divide-[var(--border-color)]">
                {rows.map(([l, v]) => (
                    <div key={l} className="flex items-center justify-between px-[14px] py-2 text-xs">
                        <span className="text-mutedText">{l}</span>
                        <span className="tabular-nums text-primaryText">{formatAmount(v)}</span>
                    </div>
                ))}
                {num(combo.totalDiscount) > 0 && (
                    <div className="flex items-center justify-between px-[14px] py-2 text-xs">
                        <span className="text-mutedText">Discount</span>
                        <span className="tabular-nums text-[var(--success-color)]">− {formatAmount(combo.totalDiscount)}</span>
                    </div>
                )}
                <div className="flex items-center justify-between px-[14px] py-2 text-xs">
                    <span className="text-mutedText">Grand Total</span>
                    <span className="font-medium tabular-nums text-primaryText">{formatAmount(combo.totalGrandTotal)}</span>
                </div>
            </div>
            <div className="flex items-center justify-between bg-[var(--primary-soft)] px-[14px] py-2.5">
                <span className="text-sm font-semibold text-primaryText">Combo Price</span>
                <span className="text-sm font-semibold tabular-nums text-[var(--primary-color)]">{formatAmount(combo.comboPrice)}</span>
            </div>
        </div>
    );
};

const Chip = ({ icon: Icon, label, value }) => (
    <span className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px]">
        <Icon className="h-3 w-3 text-mutedText" />
        <span className="text-mutedText">{label}</span>
        <span className="font-medium text-primaryText">{value}</span>
    </span>
);

const ItemRow = ({ item }) => {
    const image = item.images?.[0];
    return (
        <div className="flex gap-[12px] rounded-xl border border-solid border-border p-2.5">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                {image ? (
                    <img src={getProductImages(image)} alt={item.itemName} className="h-full w-full object-cover" onError={(e) => { e.currentTarget.src = '/fallback.jpg'; }} />
                ) : (
                    <span className="flex h-full w-full items-center justify-center text-mutedText"><Package className="h-6 w-6" strokeWidth={1.5} /></span>
                )}
                {num(item.qty) > 1 && (
                    <span className="absolute right-1 top-1 rounded-full bg-black/65 px-1.5 text-[10px] font-semibold text-white">×{item.qty}</span>
                )}
            </div>
            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-medium text-primaryText" title={item.itemName}>{item.itemName}</p>
                        <p className="m-0 truncate text-[11px] text-mutedText">{item.subItemName}</p>
                    </div>
                    <div className="shrink-0 text-right">
                        <p className="m-0 text-sm font-semibold tabular-nums text-primaryText">{formatAmount(item.finalAmount ?? item.grandTotal)}</p>
                        {item.available ? (
                            <span className="text-[11px] text-[var(--success-color)]">In Stock</span>
                        ) : (
                            <span className="text-[11px] text-[var(--error-color)]">Unavailable</span>
                        )}
                    </div>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                    <Chip icon={Tag} label="Tag" value={item.tagNo || '—'} />
                    <Chip icon={Weight} label="Gross" value={formatWeight(item.grsWt)} />
                    <Chip icon={Weight} label="Net" value={formatWeight(item.netWt)} />
                    {item.purity != null && <Chip icon={Gem} label="Purity" value={`${item.purity}%`} />}
                    {item.rate != null && <Chip icon={IndianRupee} label="Rate" value={formatAmount(item.rate)} />}
                    {item.gstPer != null && <Chip icon={Percent} label="GST" value={`${item.gstPer}%`} />}
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-1 text-[11px]">
                    <span className="text-mutedText">Gross <span className="block font-medium tabular-nums text-secondaryText">{formatAmount(item.grossAmount)}</span></span>
                    <span className="text-mutedText">Making <span className="block font-medium tabular-nums text-secondaryText">{formatAmount(item.makingCharges)}</span></span>
                    <span className="text-mutedText">GST <span className="block font-medium tabular-nums text-secondaryText">{formatAmount(item.gstAmount)}</span></span>
                </div>
            </div>
        </div>
    );
};

const LoadingGrid = () => (
    <div className="grid gap-[16px] sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-border bg-surface">
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="space-y-2 p-[16px]">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-8 w-full" />
                </div>
            </div>
        ))}
    </div>
);

function ManageCombo() {
    const navigate = useNavigate();
    const { data: comboProducts, isLoading, isError, refetch, isFetching } = useComboProcuts();
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState('all');
    const [viewing, setViewing] = useState(null);

    const combos = useMemo(
        () => (Array.isArray(comboProducts) ? comboProducts : comboProducts?.data || []),
        [comboProducts]
    );

    const counts = useMemo(() => ({
        all: combos.length,
        active: combos.filter(isActive).length,
        inactive: combos.filter((c) => !isActive(c)).length,
    }), [combos]);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        return combos.filter((c) => {
            if (status === 'active' && !isActive(c)) return false;
            if (status === 'inactive' && isActive(c)) return false;
            if (!q) return true;
            return [c.comboName, c.comboCode, c.comboId, ...(c.items || []).flatMap((i) => [i.itemName, i.tagNo, i.tagKey])]
                .some((v) => String(v ?? '').toLowerCase().includes(q));
        });
    }, [combos, query, status]);

    const totalValue = combos.filter(isActive).reduce((s, c) => s + num(c.comboPrice), 0);
    const short = combos.filter((c) => num(c.unavailableCount) > 0).length;
    const handleEdit = (row) => navigate('/admin/combo/add', { state: row });

    return (
        <div className="mx-auto w-full max-w-[1280px] px-2 pb-[24px] pt-[16px] sm:px-[16px]">
            {/* Header */}
            <section className="mb-[16px] overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="relative px-[16px] py-[16px] sm:px-[20px]" style={{ background: 'linear-gradient(120deg, var(--primary-subtle) 0%, var(--card-background-color) 60%)' }}>
                    <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-[var(--primary-soft)] opacity-70 blur-3xl" />
                    <div className="relative flex flex-wrap items-center justify-between gap-[12px]">
                        <div className="flex items-center gap-[12px]">
                            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--primary-color),color-mix(in_srgb,var(--primary-color)_68%,black))] text-white shadow-[0_10px_24px_-12px_var(--primary-color)]">
                                <Layers3 className="h-5 w-5" />
                            </span>
                            <div>
                                <h1 className="m-0 text-sm font-semibold text-primaryText">Combo Products</h1>
                                <p className="m-0 mt-0.5 text-xs text-mutedText">Bundled Pieces Sold Together At One Price</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={() => refetch()} loading={isFetching && !isLoading} icon={<RefreshCw className="h-3.5 w-3.5" />}>Refresh</Button>
                            <Button size="sm" onClick={() => navigate('/admin/combo/add')} icon={<Plus className="h-3.5 w-3.5" />}>Add Combo</Button>
                        </div>
                    </div>
                    <div className="relative mt-[16px] flex flex-wrap gap-2">
                        <Stat label="Combos" value={counts.all} />
                        <Stat label="Active" value={counts.active} tone="text-[var(--success-color)]" />
                        <Stat label="Active Value" value={formatAmount(totalValue)} />
                        <Stat label="Short On Stock" value={short} tone={short ? 'text-[var(--warning-color)]' : undefined} />
                    </div>
                </div>

                {/* Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-[16px] py-2.5 sm:px-[20px]">
                    <div className="inline-flex rounded-lg bg-surface-muted p-0.5">
                        {STATUS_TABS.map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => setStatus(t.key)}
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-md border-0 px-[12px] py-1.5 text-xs font-medium transition',
                                    status === t.key ? 'bg-surface text-primaryText shadow-sm' : 'bg-transparent text-mutedText hover:text-primaryText'
                                )}
                            >
                                {t.label}
                                <span className="rounded-full bg-[var(--primary-soft)] px-1.5 text-[10px] font-semibold tabular-nums text-[var(--primary-color)]">{counts[t.key]}</span>
                            </button>
                        ))}
                    </div>
                    <div className="relative w-full sm:w-[300px]">
                        <Search className="pointer-events-none absolute left-[10px] top-1/2 h-4 w-4 -translate-y-1/2 text-mutedText" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search Combo, Code, Item Or Tag"
                            className="h-9 w-full rounded-lg border border-solid border-border bg-surface pl-[32px] pr-[30px] text-sm text-primaryText outline-none transition placeholder:text-mutedText focus:border-[var(--primary-color)] focus:ring-2 focus:ring-[var(--focus-ring)]"
                        />
                        {query && (
                            <button type="button" onClick={() => setQuery('')} aria-label="Clear Search" className="absolute right-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md border-0 bg-transparent text-mutedText hover:text-primaryText">
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {/* Body */}
            {isLoading ? (
                <LoadingGrid />
            ) : isError ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-solid border-[color-mix(in_srgb,var(--error-color)_28%,transparent)] bg-[color-mix(in_srgb,var(--error-color)_6%,transparent)] px-[16px] py-[32px] text-center">
                    <CircleX className="h-8 w-8 text-[var(--error-color)]" />
                    <p className="m-0 text-sm font-semibold text-primaryText">Could Not Load Combo Products</p>
                    <Button variant="outline" size="sm" onClick={() => refetch()} icon={<RefreshCw className="h-3.5 w-3.5" />}>Try Again</Button>
                </div>
            ) : !shown.length ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-surface px-[16px] py-[40px] text-center">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-muted text-mutedText"><Package className="h-6 w-6" /></span>
                    <p className="m-0 text-sm font-semibold text-primaryText">{combos.length ? 'No Combos Match' : 'No Combo Products Yet'}</p>
                    <p className="m-0 text-xs text-mutedText">{combos.length ? 'Try Another Search Or Filter.' : 'Create Your First Combo To Sell Pieces Together.'}</p>
                    {!combos.length && <Button size="sm" onClick={() => navigate('/admin/combo/add')} icon={<Plus className="h-3.5 w-3.5" />}>Add Combo</Button>}
                </div>
            ) : (
                <div className="grid gap-[16px] sm:grid-cols-2 xl:grid-cols-3">
                    {shown.map((c) => (
                        <ComboCard key={c.comboId} combo={c} onView={() => setViewing(c)} onEdit={() => handleEdit(c)} />
                    ))}
                </div>
            )}

            {/* Details drawer */}
            <Drawer
                open={!!viewing}
                onClose={() => setViewing(null)}
                size="lg"
                title={viewing?.comboName}
                subtitle={viewing ? `${viewing.comboCode || `#${viewing.comboId}`} · ${viewing.items?.length || 0} Items` : undefined}
                footer={viewing && (
                    <>
                        <Button variant="outline" size="md" onClick={() => setViewing(null)}>Close</Button>
                        <Button size="md" onClick={() => handleEdit(viewing)} icon={<Edit2 className="h-4 w-4" />}>Edit Combo</Button>
                    </>
                )}
            >
                {viewing && (
                    <div className="space-y-[16px]">
                        <div className="relative aspect-[16/7] overflow-hidden rounded-2xl">
                            <Collage items={viewing.items} />
                            <span className="absolute left-2.5 top-2.5"><ActivePill active={isActive(viewing)} onDark /></span>
                        </div>
                        <Breakdown combo={viewing} />
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <p className="m-0 text-sm font-semibold text-primaryText">Items In This Combo</p>
                                <span className="text-xs text-mutedText">{availableOf(viewing)}/{viewing.items?.length || 0} In Stock</span>
                            </div>
                            <div className="space-y-2">
                                {(viewing.items || []).map((item, i) => <ItemRow key={`${item.tagKey}-${i}`} item={item} />)}
                            </div>
                        </div>
                    </div>
                )}
            </Drawer>
        </div>
    );
}

export default ManageCombo;
