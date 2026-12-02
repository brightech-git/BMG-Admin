// Filters for the order lists, backed by GET /order/admin-search.
// A quick search row (with the field to search in) plus a "Filters" drawer with every filter the API has,
// and chips for what is applied.
//
//   const [filters, setFilters] = useState(EMPTY_ORDER_FILTERS);
//   <OrderFilters value={filters} onChange={setFilters} lockedStatus="PLACED" hideDates />
//   useOrderSearch({ ...toOrderSearchParams(filters), status: 'PLACED', page, size })
import { useEffect, useMemo, useState } from 'react';
import {
    ArrowDownUp, CalendarDays, CreditCard, Filter, Gem, Hash, IndianRupee, Mail, MapPin, Package, Phone, RotateCcw, Search, Tag, Truck, User, X,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import {
    DatePicker, DateRangePicker, FilterBar, FormField, FormSection, FormShell, SearchInput, SearchSelect, SelectInput, TextInput, useEnterToNext,
} from '../../../components/form';
import { useItemNames, useSubItems } from '../../../hooks/useItemNames';
import { formatAmount, formatDate } from '../../../utils/format';
import { getStatusMeta } from '../constants/statusMeta';
import { cn } from '../../../utils/cn';

export const ORDER_STATUSES = [
    'PENDING', 'PLACED', 'IN_PROCESSING', 'PACKING', 'READY_TO_SHIP', 'SHIPPED', 'IN_TRANSIT',
    'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURNED', 'REFUNDED',
];
const PAYMENT_TYPES = ['ONLINE', 'COD', 'RAZORPAY', 'UPI', 'CARD'];
const PAYMENT_STATUSES = ['SUCCESS', 'PAID', 'PENDING', 'FAILURE', 'AMOUNT_MISMATCH'];

const SORT_OPTIONS = [
    { value: 'orderTime', label: 'Order Date' },
    { value: 'amount', label: 'Amount' },
    { value: 'customerName', label: 'Customer Name' },
    { value: 'orderId', label: 'Order ID' },
    { value: 'status', label: 'Status' },
];

const SEARCH_FIELDS = [
    { value: 'auto', label: 'Any Field' },
    { value: 'orderId', label: 'Order ID' },
    { value: 'mobileNo', label: 'Mobile' },
    { value: 'customerName', label: 'Name' },
    { value: 'email', label: 'Email' },
    { value: 'tagNo', label: 'Tag No' },
    { value: 'courierNo', label: 'Courier / AWB No' },
    { value: 'productName', label: 'Product' },
];
const FIELD_LABEL = Object.fromEntries(SEARCH_FIELDS.map((f) => [f.value, f.label]));

export const EMPTY_ORDER_FILTERS = {
    q: '',
    qField: 'auto',
    orderId: '',
    mobileNo: '',
    customerName: '',
    email: '',
    pincode: '',
    courierNo: '',
    itemId: '',
    itemName: '',
    subItemId: '',
    subItemName: '',
    tagNo: '',
    productName: '',
    status: [],
    paymentType: [],
    paymentStatus: [],
    fromDate: '',
    toDate: '',
    asOnDate: '',
    minAmount: '',
    maxAmount: '',
    sortBy: 'orderTime',
    sortDir: 'desc',
};

/** Which field "Any Field" means for a typed word: digits → mobile, @ → email, letters+digits → order id, else name. */
export const guessSearchField = (q) => {
    const t = String(q || '').trim();
    if (!t) return null;
    if (t.includes('@')) return 'email';
    if (/^\+?[\d\s-]{6,}$/.test(t)) return 'mobileNo';
    if (/\d/.test(t) && !/\s/.test(t)) return 'orderId';
    return 'customerName';
};

/** Filters → query params for searchOrders (page, size and any fixed status are added by the page). */
export const toOrderSearchParams = (f) => {
    const p = {
        orderId: f.orderId,
        mobileNo: f.mobileNo,
        customerName: f.customerName,
        email: f.email,
        pincode: f.pincode,
        courierNo: f.courierNo,
        itemId: f.itemId,
        subItemId: f.subItemId,
        tagNo: f.tagNo,
        productName: f.productName,
        status: f.status,
        paymentType: f.paymentType,
        paymentStatus: f.paymentStatus,
        fromDate: f.fromDate,
        toDate: f.toDate,
        asOnDate: f.asOnDate,
        minAmount: f.minAmount,
        maxAmount: f.maxAmount,
        sortBy: f.sortBy,
        sortDir: f.sortDir,
    };
    const q = String(f.q || '').trim();
    const field = f.qField === 'auto' ? guessSearchField(q) : f.qField;
    if (q && field && !p[field]) p[field] = field === 'mobileNo' ? q.replace(/\D/g, '') : q;
    return p;
};

/** How many filters in the drawer are set (not the quick search, not the locked ones). */
const countSet = (f, { lockedStatus, hideDates }) =>
    [
        f.orderId, f.mobileNo, f.customerName, f.email, f.pincode, f.courierNo, f.itemId, f.subItemId, f.tagNo, f.productName,
        !lockedStatus && f.status.length, f.paymentType.length, f.paymentStatus.length,
        !hideDates && (f.fromDate || f.toDate), f.asOnDate, f.minAmount, f.maxAmount,
        f.sortBy !== 'orderTime' || f.sortDir !== 'desc',
    ].filter(Boolean).length;

const label = (s) => getStatusMeta(s).label;

/** Chips for the applied filters; each removes its own filter. */
const chipsFor = (f, set, { lockedStatus, hideDates }) => {
    const c = [];
    const clear = (patch) => () => set({ ...f, ...patch });
    if (String(f.q || '').trim()) {
        const field = f.qField === 'auto' ? guessSearchField(f.q) : f.qField;
        c.push({ key: 'q', label: `${FIELD_LABEL[field] || 'Search'}: ${f.q.trim()}`, onRemove: clear({ q: '' }) });
    }
    const text = [
        ['orderId', 'Order ID'], ['mobileNo', 'Mobile'], ['customerName', 'Name'], ['email', 'Email'], ['pincode', 'Pincode'],
        ['courierNo', 'Courier No'], ['tagNo', 'Tag No'], ['productName', 'Product'],
    ];
    text.forEach(([k, l]) => f[k] && c.push({ key: k, label: `${l}: ${f[k]}`, onRemove: clear({ [k]: '' }) }));
    if (f.itemId) c.push({ key: 'item', label: `Item: ${f.itemName || f.itemId}`, onRemove: clear({ itemId: '', itemName: '', subItemId: '', subItemName: '' }) });
    if (f.subItemId) c.push({ key: 'sub', label: `Sub Item: ${f.subItemName || f.subItemId}`, onRemove: clear({ subItemId: '', subItemName: '' }) });
    if (!lockedStatus && f.status.length) c.push({ key: 'status', label: `Status: ${f.status.map(label).join(', ')}`, onRemove: clear({ status: [] }) });
    if (f.paymentType.length) c.push({ key: 'pt', label: `Payment: ${f.paymentType.map(label).join(', ')}`, onRemove: clear({ paymentType: [] }) });
    if (f.paymentStatus.length) c.push({ key: 'ps', label: `Payment Status: ${f.paymentStatus.map(label).join(', ')}`, onRemove: clear({ paymentStatus: [] }) });
    if (!hideDates && (f.fromDate || f.toDate)) {
        const t = f.fromDate && f.toDate ? (f.fromDate === f.toDate ? formatDate(f.fromDate) : `${formatDate(f.fromDate)} To ${formatDate(f.toDate)}`) : f.fromDate ? `From ${formatDate(f.fromDate)}` : `Till ${formatDate(f.toDate)}`;
        c.push({ key: 'dates', label: t, onRemove: clear({ fromDate: '', toDate: '' }) });
    }
    if (f.asOnDate) c.push({ key: 'ason', label: `As On ${formatDate(f.asOnDate)}`, onRemove: clear({ asOnDate: '' }) });
    if (f.minAmount || f.maxAmount) {
        const t = f.minAmount && f.maxAmount ? `${formatAmount(f.minAmount)} – ${formatAmount(f.maxAmount)}` : f.minAmount ? `Above ${formatAmount(f.minAmount)}` : `Up To ${formatAmount(f.maxAmount)}`;
        c.push({ key: 'amt', label: `Amount: ${t}`, onRemove: clear({ minAmount: '', maxAmount: '' }) });
    }
    if (f.sortBy !== 'orderTime' || f.sortDir !== 'desc') {
        c.push({ key: 'sort', label: `Sort: ${SORT_OPTIONS.find((o) => o.value === f.sortBy)?.label || 'Order Date'} ${f.sortDir === 'asc' ? '↑' : '↓'}`, onRemove: clear({ sortBy: 'orderTime', sortDir: 'desc' }) });
    }
    return c;
};

// ── Multi pick as toggle pills ──────────────────────────────────────────────
const PillPicker = ({ options, value, onChange, disabled }) => (
    <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
            const on = value.includes(o);
            const m = getStatusMeta(o);
            const Icon = m.icon;
            return (
                <button
                    key={o}
                    type="button"
                    aria-pressed={on}
                    disabled={disabled}
                    onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
                    className={cn(
                        'inline-flex items-center gap-1 rounded-full border border-solid px-2.5 py-1 text-xs font-medium transition',
                        on
                            ? 'border-[var(--primary-color)] bg-[var(--primary-soft)] text-[var(--primary-color)]'
                            : 'border-border bg-surface text-secondaryText hover:border-[var(--primary-subtle)] hover:text-primaryText'
                    )}
                >
                    {Icon && <Icon className="h-3 w-3" />}
                    {o === 'COD' ? 'COD' : m.label}
                </button>
            );
        })}
    </div>
);

// ── Drawer with every filter ────────────────────────────────────────────────
const FORM_ID = 'order-filter-form';

const OrderFilterDrawer = ({ open, value, onApply, onClose, lockedStatus, hideDates }) => {
    const enterNav = useEnterToNext();
    const [d, setD] = useState(value);
    useEffect(() => {
        if (open) setD(value);
    }, [open, value]);
    const set = (k, v) => setD((p) => ({ ...p, [k]: v }));

    const { items, loading: itemsLoading } = useItemNames();
    const itemOptions = useMemo(
        () => (Array.isArray(items) ? items : items?.data ?? []).map((i) => ({ value: String(i.ITEMID ?? i.itemId ?? i.id), label: i.ITEMNAME ?? i.itemName ?? i.name })),
        [items]
    );
    const { data: subData, isLoading: subLoading } = useSubItems(d.itemId || null);
    const subOptions = useMemo(
        () => (Array.isArray(subData) ? subData : subData?.data ?? []).map((s) => ({ value: String(s.subItemId ?? s.SUBITEMID ?? s.id), label: s.subItemName ?? s.SUBITEMNAME ?? s.name })),
        [subData]
    );

    const amountBad = d.minAmount !== '' && d.maxAmount !== '' && Number(d.minAmount) > Number(d.maxAmount);
    const reset = () =>
        setD({ ...EMPTY_ORDER_FILTERS, q: value.q, qField: value.qField, ...(hideDates ? { fromDate: value.fromDate, toDate: value.toDate } : {}) });

    const submit = (e) => {
        e?.preventDefault?.();
        if (amountBad) return;
        onApply(d);
    };

    return (
        <FormShell
            variant="drawer"
            open={open}
            onClose={onClose}
            size="md"
            title="Filter Orders"
            subtitle="Every Filter Is Optional. They All Apply Together."
            icon={Filter}
            formId={FORM_ID}
            onSubmit={submit}
            onKeyDown={enterNav}
            left={
                <>
                    <Button variant="outline" size="sm" onClick={reset} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                        Reset All
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onClose} icon={<X className="h-3.5 w-3.5" />}>
                        Cancel
                    </Button>
                </>
            }
            submit={
                <Button type="submit" form={FORM_ID} size="sm" disabled={amountBad} icon={<Filter className="h-4 w-4" />}>
                    Apply Filters
                </Button>
            }
        >
            <FormSection icon={User} title="Customer">
                <div className="grid gap-[12px] sm:grid-cols-2">
                    <FormField label="Customer Name" htmlFor="of-name">
                        <TextInput id="of-name" icon={User} autoFocus value={d.customerName} onChange={(e) => set('customerName', e.target.value)} placeholder="Part Of The Name" />
                    </FormField>
                    <FormField label="Mobile" htmlFor="of-mobile">
                        <TextInput id="of-mobile" icon={Phone} inputMode="tel" value={d.mobileNo} onChange={(e) => set('mobileNo', e.target.value.replace(/[^\d+\s-]/g, ''))} placeholder="Any Part Of The Number" />
                    </FormField>
                    <FormField label="Email" htmlFor="of-email">
                        <TextInput id="of-email" icon={Mail} value={d.email} onChange={(e) => set('email', e.target.value)} placeholder="Part Of The Email" />
                    </FormField>
                    <FormField label="Pincode" htmlFor="of-pin">
                        <TextInput id="of-pin" icon={MapPin} inputMode="numeric" maxLength={6} value={d.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} placeholder="Delivery Pincode" />
                    </FormField>
                </div>
            </FormSection>

            <FormSection icon={Package} title="Order">
                <div className="grid gap-[12px] sm:grid-cols-2">
                    <FormField label="Order ID" htmlFor="of-oid">
                        <TextInput id="of-oid" icon={Hash} value={d.orderId} onChange={(e) => set('orderId', e.target.value)} placeholder="Part Of The Order ID" />
                    </FormField>
                    <FormField label="Courier / AWB No" htmlFor="of-awb">
                        <TextInput id="of-awb" icon={Truck} value={d.courierNo} onChange={(e) => set('courierNo', e.target.value)} placeholder="Full Tracking Number" />
                    </FormField>
                    <FormField label="Min Amount" htmlFor="of-min">
                        <TextInput id="of-min" icon={IndianRupee} type="number" min={0} value={d.minAmount} onChange={(e) => set('minAmount', e.target.value)} placeholder="From" invalid={amountBad} />
                    </FormField>
                    <FormField label="Max Amount" htmlFor="of-max" error={amountBad ? 'Must Be More Than Min Amount.' : undefined}>
                        <TextInput id="of-max" icon={IndianRupee} type="number" min={0} value={d.maxAmount} onChange={(e) => set('maxAmount', e.target.value)} placeholder="To" invalid={amountBad} />
                    </FormField>
                </div>
                {!lockedStatus && (
                    <FormField label="Status" hint={d.status.length ? `${d.status.length} Picked` : 'Pick One Or More. None Means All.'}>
                        <PillPicker options={ORDER_STATUSES} value={d.status} onChange={(v) => set('status', v)} />
                    </FormField>
                )}
            </FormSection>

            <FormSection icon={Gem} title="Product" subtitle="Orders With At Least One Matching Item.">
                <div className="grid gap-[12px] sm:grid-cols-2">
                    <FormField label="Item" htmlFor="of-item">
                        <SearchSelect
                            id="of-item"
                            options={itemOptions}
                            value={d.itemId}
                            onChange={(v, o) => setD((p) => ({ ...p, itemId: v ? String(v) : '', itemName: o?.label || '', subItemId: '', subItemName: '' }))}
                            placeholder="Search Items"
                            emptyText="No Items Found"
                            loading={itemsLoading}
                            icon={Gem}
                        />
                    </FormField>
                    <FormField label="Sub Item" htmlFor="of-sub" hint={!d.itemId ? 'Pick The Item First.' : undefined}>
                        <SearchSelect
                            id="of-sub"
                            options={subOptions}
                            value={d.subItemId}
                            onChange={(v, o) => setD((p) => ({ ...p, subItemId: v ? String(v) : '', subItemName: o?.label || '' }))}
                            placeholder="Search Sub Items"
                            emptyText="No Sub Items"
                            loading={!!d.itemId && subLoading}
                            disabled={!d.itemId}
                            icon={Gem}
                        />
                    </FormField>
                    <FormField label="Tag No" htmlFor="of-tag">
                        <TextInput id="of-tag" icon={Tag} value={d.tagNo} onChange={(e) => set('tagNo', e.target.value)} placeholder="Exact Tag Number" />
                    </FormField>
                    <FormField label="Product Name" htmlFor="of-prod">
                        <TextInput id="of-prod" icon={Package} value={d.productName} onChange={(e) => set('productName', e.target.value)} placeholder="Part Of The Product Name" />
                    </FormField>
                </div>
            </FormSection>

            {/* <FormSection icon={CreditCard} title="Payment">
                <FormField label="Payment Mode">
                    <PillPicker options={PAYMENT_TYPES} value={d.paymentType} onChange={(v) => set('paymentType', v)} />
                </FormField>
                <FormField label="Payment Status">
                    <PillPicker options={PAYMENT_STATUSES} value={d.paymentStatus} onChange={(v) => set('paymentStatus', v)} />
                </FormField>
            </FormSection> */}

            <FormSection icon={CalendarDays} title="Dates">
                <div className="grid gap-[12px] sm:grid-cols-2">
                    {!hideDates && (
                        <FormField label="Order Date" hint="Indian Dates. Leave Empty For All.">
                            <DateRangePicker value={{ from: d.fromDate, to: d.toDate }} onChange={(r) => setD((p) => ({ ...p, fromDate: r?.from || '', toDate: r?.to || r?.from || '' }))} />
                        </FormField>
                    )}
                    <FormField label="As On Date" htmlFor="of-ason" hint="Orders Placed Up To The End Of This Day.">
                        <DatePicker id="of-ason" value={d.asOnDate} onChange={(v) => set('asOnDate', v || '')} clearable max={new Date()} placeholder="Pick A Date" />
                    </FormField>
                </div>
            </FormSection>

            <FormSection icon={ArrowDownUp} title="Sort">
                <div className="grid gap-[12px] sm:grid-cols-2">
                    <FormField label="Sort By" htmlFor="of-sort">
                        <SelectInput id="of-sort" options={SORT_OPTIONS} value={d.sortBy} onChange={(v) => set('sortBy', v)} />
                    </FormField>
                    <FormField label="Order" htmlFor="of-dir">
                        <SelectInput
                            id="of-dir"
                            options={[
                                { value: 'desc', label: d.sortBy === 'orderTime' ? 'Newest First' : 'High To Low / Z To A' },
                                { value: 'asc', label: d.sortBy === 'orderTime' ? 'Oldest First' : 'Low To High / A To Z' },
                            ]}
                            value={d.sortDir}
                            onChange={(v) => set('sortDir', v)}
                        />
                    </FormField>
                </div>
            </FormSection>
        </FormShell>
    );
};

// ── The bar above the table ─────────────────────────────────────────────────
export const OrderFilters = ({ value, onChange, lockedStatus, hideDates = false, leading, className }) => {
    const [text, setText] = useState(value.q || '');
    const [field, setField] = useState(value.qField || 'auto');
    const [drawerOpen, setDrawerOpen] = useState(false);
    useEffect(() => {
        setText(value.q || '');
        setField(value.qField || 'auto');
    }, [value.q, value.qField]);

    const opts = { lockedStatus, hideDates };
    const chips = chipsFor(value, onChange, opts);
    const setCount = countSet(value, opts);
    const guess = field === 'auto' ? guessSearchField(text) : null;

    const applySearch = () => onChange({ ...value, q: text.trim(), qField: field });
    const clearSearch = () => {
        setText('');
        onChange({ ...value, q: '' });
    };
    const clearAll = () => onChange({ ...EMPTY_ORDER_FILTERS, ...(hideDates ? { fromDate: value.fromDate, toDate: value.toDate } : {}) });

    return (
        <>
            <FilterBar
                className={className}
                chips={chips}
                onClear={chips.length ? clearAll : undefined}
                actions={
                    <>
                        <Button size="md" icon={<Search className="h-4 w-4" />} onClick={applySearch} disabled={!text.trim() && !value.q}>
                            Search
                        </Button>
                        <Button variant="outline" size="md" icon={<Filter className="h-4 w-4" />} onClick={() => setDrawerOpen(true)}>
                            Filters
                            {setCount > 0 && (
                                <span className="ml-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--primary-color)] px-1 text-[11px] font-semibold text-white">{setCount}</span>
                            )}
                        </Button>
                    </>
                }
            >
                {leading}
                <SelectInput className="sm:w-40" value={field} onChange={setField} options={SEARCH_FIELDS} aria-label="Search In" />
                <SearchInput
                    className="sm:w-80"
                    value={text}
                    onChange={setText}
                    onSearch={applySearch}
                    onClear={clearSearch}
                    placeholder="Order ID, Mobile, Name, Email…"
                    title={guess && text.trim() ? `Searching By ${FIELD_LABEL[guess]}` : undefined}
                />
            </FilterBar>
            <OrderFilterDrawer
                open={drawerOpen}
                value={value}
                lockedStatus={lockedStatus}
                hideDates={hideDates}
                onClose={() => setDrawerOpen(false)}
                onApply={(next) => {
                    onChange(next);
                    setDrawerOpen(false);
                }}
            />
        </>
    );
};

/** Shown when the server has no admin-search yet and the old endpoints answered. */
export const LegacySearchNote = ({ show }) =>
    show ? (
        <p className="m-0 mb-[12px] rounded-lg border border-solid border-[color-mix(in_srgb,var(--warning-color)_30%,transparent)] bg-[color-mix(in_srgb,var(--warning-color)_10%,transparent)] px-[12px] py-2 text-xs text-primaryText">
            The Server Does Not Have The New Order Search Yet, So Only The Status, Date And One Search Word Are Used. The Other Filters Start Working Once The Backend Update Is Live.
        </p>
    ) : null;

/** One line describing the applied filters, for the Print / Export subtitle. */
export const describeOrderFilters = (value, opts = {}) =>
    chipsFor(value, () => {}, opts)
        .map((c) => c.label)
        .join(' · ');

export default OrderFilters;
