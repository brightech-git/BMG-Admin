// Searchable select. Type to filter, arrows to move, Enter to pick (then Enter moves to the next field).
//
//   <SearchSelect options={[{ value: 1, label: 'Ring' }]} value={id} onChange={(value, option) => setId(value)} />
//
// options can be objects or strings; use getOptionLabel / getOptionValue for other shapes.
// onChange gets (value, option); clearing gives ('', null).
import { forwardRef, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { fieldClass } from './FormField';
import { Popover } from './Popover';

const defLabel = (o) => (o && typeof o === 'object' ? String(o.label ?? o.name ?? o.value ?? '') : String(o ?? ''));
const defValue = (o) => (o && typeof o === 'object' ? o.value ?? o.id : o);

export const SearchSelect = forwardRef(function SearchSelect(
    {
        options = [],
        value,
        onChange,
        getOptionLabel = defLabel,
        getOptionValue = defValue,
        renderOption,
        placeholder = 'Select',
        emptyText = 'No Matches',
        icon: Icon,
        disabled,
        invalid,
        clearable = true,
        loading,
        id,
        className,
        maxHeight = 260,
        ...rest
    },
    ref
) {
    const autoId = useId();
    const inputId = id || autoId;
    const listId = `${inputId}-list`;
    const anchorRef = useRef(null);
    const inputRef = useRef(null);
    const listRef = useRef(null);
    useImperativeHandle(ref, () => inputRef.current);

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const [width, setWidth] = useState(0);

    const selected = useMemo(
        () => options.find((o) => String(getOptionValue(o)) === String(value ?? '')) ?? null,
        [options, value, getOptionValue]
    );
    const selectedLabel = selected ? getOptionLabel(selected) : '';
    const hasValue = value !== undefined && value !== null && value !== '';

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter((o) => getOptionLabel(o).toLowerCase().includes(q));
    }, [options, query, getOptionLabel]);

    const openList = () => {
        if (disabled) return;
        setWidth(anchorRef.current?.offsetWidth || 0);
        const idx = selected ? options.indexOf(selected) : 0;
        setActive(Math.max(0, idx));
        setOpen(true);
    };
    const close = () => {
        setOpen(false);
        setQuery('');
    };
    const pick = (o) => {
        onChange?.(getOptionValue(o), o);
        close();
    };
    const clear = (e) => {
        e.stopPropagation();
        onChange?.('', null);
        setQuery('');
        inputRef.current?.focus();
    };

    useEffect(() => {
        if (active >= filtered.length) setActive(Math.max(0, filtered.length - 1));
    }, [filtered.length, active]);

    useEffect(() => {
        if (!open) return;
        listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
    }, [active, open]);

    const onKeyDown = (e) => {
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                if (!open) openList();
                else setActive((a) => Math.min(a + 1, filtered.length - 1));
                break;
            case 'ArrowUp':
                e.preventDefault();
                if (!open) openList();
                else setActive((a) => Math.max(a - 1, 0));
                break;
            case 'Home':
                if (open) { e.preventDefault(); setActive(0); }
                break;
            case 'End':
                if (open) { e.preventDefault(); setActive(filtered.length - 1); }
                break;
            case 'Enter':
                e.preventDefault();
                if (open) {
                    if (filtered[active]) pick(filtered[active]);
                    else e.nativeEvent.enterHandled = true;
                }
                // Closed: let the form move to the next field.
                break;
            case 'Escape':
                if (open) { e.preventDefault(); e.stopPropagation(); close(); }
                break;
            case 'Tab':
                if (open) close();
                break;
            case 'Backspace':
                if (!query && hasValue && clearable && !open) onChange?.('', null);
                break;
            default:
        }
    };

    return (
        <div ref={anchorRef} className={cn('relative', className)}>
            {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mutedText" />}
            <input
                ref={inputRef}
                id={inputId}
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={open && filtered[active] ? `${listId}-${active}` : undefined}
                autoComplete="off"
                disabled={disabled}
                value={open ? query : selectedLabel}
                placeholder={open && selectedLabel ? selectedLabel : placeholder}
                onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                    if (!open) openList();
                }}
                onClick={() => (open ? null : openList())}
                onKeyDown={onKeyDown}
                className={fieldClass(invalid, cn('h-9 cursor-pointer !pr-14 focus:cursor-text', Icon && '!pl-9'))}
                {...rest}
            />
            <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center gap-0.5">
                {clearable && hasValue && !disabled && (
                    <button
                        type="button"
                        tabIndex={-1}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={clear}
                        aria-label="Clear"
                        className="pointer-events-auto inline-flex h-6 w-6 items-center justify-center rounded-md border-0 bg-transparent text-mutedText hover:bg-surface-muted hover:text-primaryText"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                )}
                <ChevronDown className={cn('h-4 w-4 text-mutedText transition-transform', open && 'rotate-180')} />
            </div>

            <Popover open={open} anchorRef={anchorRef} onClose={close} className="!p-1">
                <div style={{ width: Math.max(width, 200) - 10 }}>
                    {query && (
                        <div className="flex items-center gap-1.5 px-2 pb-1 pt-1 text-xs text-mutedText">
                            <Search className="h-3 w-3" />
                            {filtered.length} {filtered.length === 1 ? 'Match' : 'Matches'}
                        </div>
                    )}
                    <ul ref={listRef} id={listId} role="listbox" className="m-0 list-none overflow-y-auto p-0" style={{ maxHeight }}>
                        {loading ? (
                            <li className="px-2.5 py-2 text-xs text-mutedText">Loading…</li>
                        ) : filtered.length === 0 ? (
                            <li className="px-2.5 py-2 text-xs text-mutedText">{emptyText}</li>
                        ) : (
                            filtered.map((o, i) => {
                                const isSel = selected && String(getOptionValue(o)) === String(value);
                                return (
                                    <li
                                        key={`${getOptionValue(o)}-${i}`}
                                        id={`${listId}-${i}`}
                                        data-index={i}
                                        role="option"
                                        aria-selected={!!isSel}
                                        onMouseDown={(e) => e.preventDefault()}
                                        onMouseEnter={() => setActive(i)}
                                        onClick={() => pick(o)}
                                        className={cn(
                                            'flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm',
                                            i === active ? 'bg-[var(--primary-soft)] text-[var(--primary-color)]' : 'text-primaryText',
                                            isSel && 'font-medium'
                                        )}
                                    >
                                        <span className="min-w-0 truncate">{renderOption ? renderOption(o) : getOptionLabel(o)}</span>
                                        {isSel && <Check className="h-3.5 w-3.5 shrink-0" />}
                                    </li>
                                );
                            })
                        )}
                    </ul>
                </div>
            </Popover>
        </div>
    );
});

export default SearchSelect;
