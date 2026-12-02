// Keyboard shortcuts for the whole admin: listens for keys, runs actions, and the F1 panel where
// each person sees and changes their own keys. Mount once inside the signed-in layout.
//   window.dispatchEvent(new Event('admin:open-shortcuts'))  opens the panel from anywhere.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Compass, Keyboard, Pencil, RotateCcw, Search, Trash2, TriangleAlert, X } from 'lucide-react';
import { useAuth } from '../context/auth/authContext';
import { MyContext } from '../context/theme/themeContext';
import { MENU_CONFIG, filterMenuByIds, flattenMenu } from '../components/layout/menuConfig';
import { cn } from '../utils/cn';
import { toTitleCase } from '../utils/format';
import { BUILT_IN, COMMANDS, DEFAULT_PAGE_KEYS } from './defaults';
import { RESERVED, comboFromEvent, hasModifier, isFunctionKey, isTypingTarget, splitCombo } from './keys';
import { useShortcutStore } from './useShortcutStore';

export const OPEN_EVENT = 'admin:open-shortcuts';

// ── Page actions ────────────────────────────────────────────────────────────
const visible = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

/** The dialog or drawer in front, if one is open. */
const frontScope = () => {
    const dialogs = Array.from(document.querySelectorAll('[aria-modal="true"]:not([data-shortcuts-panel])')).filter(visible);
    return dialogs[dialogs.length - 1] || null;
};

/** Ctrl+S: press the marked save button, or submit the form, in the dialog in front or on the page. */
const runSave = () => {
    const dialog = frontScope();
    const scope = dialog || document.querySelector('main') || document.body;
    const markedAll = Array.from(scope.querySelectorAll('[data-shortcut="save"]')).filter(visible);
    const marked = markedAll.filter((b) => !b.disabled);
    if (marked.length) {
        marked[marked.length - 1].click();
        return true;
    }
    if (markedAll.length) return 'disabled';
    const active = document.activeElement;
    const forms = [active?.closest?.('form'), ...scope.querySelectorAll('form')].filter((f) => f && scope.contains(f) && visible(f));
    for (const form of forms) {
        const submit = form.querySelector('button[type="submit"],input[type="submit"]')
            || (form.id && document.querySelector(`button[type="submit"][form="${form.id}"]`));
        if (submit && submit.disabled) return 'disabled';
        if (submit) {
            if (form.requestSubmit) form.requestSubmit(submit.tagName === 'BUTTON' && submit.form === form ? submit : undefined);
            else submit.click();
            return true;
        }
    }
    return false;
};

const runPrint = () => {
    const btn = Array.from(document.querySelectorAll('[data-shortcut="print"]')).find((b) => visible(b) && !b.disabled);
    if (btn) {
        btn.click();
        return true;
    }
    return false;
};

const runFind = () => {
    const scope = frontScope() || document.querySelector('main') || document.body;
    const input = Array.from(scope.querySelectorAll('input[type="search"], input[placeholder*="Search" i], input[placeholder*="Order ID" i]'))
        .find((i) => visible(i) && !i.disabled);
    if (!input) return false;
    input.focus();
    input.select?.();
    return true;
};

// ── Small pieces ────────────────────────────────────────────────────────────
export const KeyCombo = ({ combo, muted, size = 'sm' }) => {
    if (!combo) return <span className="text-[11px] text-mutedText">No Key</span>;
    return (
        <span className="inline-flex items-center gap-1">
            {splitCombo(combo).map((k, i) => (
                <kbd
                    key={i}
                    className={cn(
                        'inline-flex min-w-[22px] items-center justify-center rounded-md border border-solid border-b-2 px-1.5 font-sans font-semibold',
                        size === 'sm' ? 'h-6 text-[11px]' : 'h-5 text-[10px]',
                        muted ? 'border-border bg-surface-muted text-mutedText' : 'border-border bg-surface text-primaryText shadow-[0_1px_0_var(--border-color)]'
                    )}
                >
                    {k}
                </kbd>
            ))}
        </span>
    );
};

const Flash = ({ flash }) => createPortal(
    <AnimatePresence>
        {flash && (
            <motion.div
                key={flash.at}
                initial={{ opacity: 0, y: -10, x: "-50%" }}
                animate={{ opacity: 1, y: 0, x: '-50%' }}
                exit={{ opacity: 0, y: -8, x: "-50%" }}
                className="pointer-events-none fixed top-[76px] left-1/2 z-[1700] inline-flex items-center gap-2 rounded-full border border-solid border-border bg-surface px-[12px] py-1.5 shadow-[0_16px_40px_-16px_rgba(8,12,20,0.45)]"
            >
                <KeyCombo combo={flash.combo} size="xs" />
                <span className={cn('text-xs font-medium', flash.warn ? 'text-[var(--warning-color)]' : 'text-primaryText')}>{flash.label}</span>
            </motion.div>
        )}
    </AnimatePresence>,
    document.body
);

// ── Main ────────────────────────────────────────────────────────────────────
const KeyboardShortcuts = () => {
    const navigate = useNavigate();
    const { user, path } = useAuth() || {};
    const { setIsSidebarOpen, themeMode, setModePreference } = useContext(MyContext) || {};
    const userKey = user?.employeeId || user?.userName || user?.name || 'default';
    const { overrides, setKey, setMany, resetAll } = useShortcutStore(userKey);

    const [open, setOpen] = useState(false);
    const [flash, setFlash] = useState(null);
    const [editing, setEditing] = useState(null); // { kind, id }
    const editingRef = useRef(null);
    editingRef.current = editing;
    const openRef = useRef(false);
    openRef.current = open;

    const show = useCallback((combo, label, warn) => {
        setFlash({ combo, label, warn, at: Date.now() });
    }, []);
    useEffect(() => {
        if (!flash) return undefined;
        const t = setTimeout(() => setFlash(null), 1400);
        return () => clearTimeout(t);
    }, [flash]);

    // Pages this person can open. Home (/admin) is always there.
    const pages = useMemo(() => {
        const allowed = filterMenuByIds(Array.isArray(path) ? path : [], MENU_CONFIG);
        return flattenMenu(allowed)
            .filter((p) => p.path)
            .map((p) => ({
                id: p.id,
                label: p.id === 'dashboard' ? 'Home' : toTitleCase(p.title),
                group: p.id === 'dashboard' ? 'Home' : (p.ancestors || []).map((a) => toTitleCase(a.title)).join(' › '),
                path: p.path,
            }));
    }, [path]);

    const resolved = useMemo(() => {
        const pick = (kind, id, def) => (Object.prototype.hasOwnProperty.call(overrides[kind], id) ? overrides[kind][id] : def ?? null);
        const commands = COMMANDS.map((c) => ({ ...c, kind: 'commands', combo: pick('commands', c.id, c.combo), defaultCombo: c.combo }));
        const pageRows = pages.map((p) => ({ ...p, kind: 'pages', icon: Compass, combo: pick('pages', p.id, DEFAULT_PAGE_KEYS[p.id]), defaultCombo: DEFAULT_PAGE_KEYS[p.id] ?? null }));
        const owner = {};
        [...commands, ...pageRows].forEach((r) => { if (r.combo) owner[r.combo] = r; });
        return { commands, pages: pageRows, owner };
    }, [overrides, pages]);

    const run = useCallback((row, e) => {
        if (row.kind === 'pages') {
            navigate(row.path);
            show(row.combo, `Opening ${row.label}`);
            return true;
        }
        switch (row.id) {
            case 'help':
                setOpen((v) => !v);
                return true;
            case 'save': {
                const r = runSave();
                if (r === true) show(row.combo, 'Saving…');
                else show(row.combo, r === 'disabled' ? 'Fill In The Required Fields First' : 'Nothing To Save Here', true);
                return true;
            }
            case 'print':
                if (runPrint()) { show(row.combo, 'Print / Export'); return true; }
                return false; // let the browser print
            case 'find':
                if (runFind()) return true;
                show(row.combo, 'No Search Box On This Page', true);
                return true;
            case 'back':
                navigate(-1);
                show(row.combo, 'Back');
                return true;
            case 'sidebar':
                setIsSidebarOpen?.((v) => !v);
                return true;
            case 'theme': {
                const next = themeMode === 'dark' ? 'light' : 'dark';
                setModePreference?.(next);
                show(row.combo, next === 'dark' ? 'Dark Mode' : 'Light Mode');
                return true;
            }
            default:
                return false;
        }
    }, [navigate, show, setIsSidebarOpen, themeMode, setModePreference]);

    // Global listener.
    useEffect(() => {
        const onKey = (e) => {
            if (editingRef.current || e.repeat) return;
            const combo = comboFromEvent(e);
            if (!combo) return;
            const row = resolved.owner[combo];
            if (!row) return;
            // While typing, plain keys belong to the field. F-keys and Ctrl/Alt combos still work.
            if (isTypingTarget(e.target) && !hasModifier(combo) && !isFunctionKey(combo)) return;
            // With the panel open only F1 / Esc act.
            if (openRef.current && row.id !== 'help') return;
            const handled = run(row, e);
            if (handled !== false) {
                e.preventDefault();
                e.stopPropagation();
            }
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [resolved, run]);

    useEffect(() => {
        const onOpen = () => setOpen(true);
        window.addEventListener(OPEN_EVENT, onOpen);
        return () => window.removeEventListener(OPEN_EVENT, onOpen);
    }, []);

    return (
        <>
            <ShortcutPanel
                open={open}
                onClose={() => { setOpen(false); setEditing(null); }}
                resolved={resolved}
                editing={editing}
                setEditing={setEditing}
                setKey={setKey}
                setMany={setMany}
                resetAll={resetAll}
                userName={user?.name || user?.userName}
            />
            <Flash flash={flash} />
        </>
    );
};

// ── Panel ───────────────────────────────────────────────────────────────────
const TABS = [
    { id: 'commands', label: 'Actions' },
    { id: 'pages', label: 'Pages' },
    { id: 'builtin', label: 'Built In' },
];

const KeyCapture = ({ row, owner, onCancel, onSet, onClear }) => {
    const [pending, setPending] = useState(null); // { combo, conflict, error }

    useEffect(() => {
        const onKey = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.key === 'Escape') return onCancel();
            if ((e.key === 'Backspace' || e.key === 'Delete') && !e.ctrlKey && !e.altKey) return onClear();
            const combo = comboFromEvent(e);
            if (!combo) return;
            if (RESERVED[combo]) return setPending({ combo, error: `${combo} Is Kept For ${RESERVED[combo]}.` });
            if (!hasModifier(combo) && !isFunctionKey(combo) && combo !== '/') {
                return setPending({ combo, error: 'Use An F Key, Or Hold Ctrl Or Alt With A Key.' });
            }
            const other = owner[combo];
            if (other && !(other.kind === row.kind && other.id === row.id)) return setPending({ combo, conflict: other });
            onSet(combo);
        };
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [owner, row, onCancel, onSet, onClear]);

    return (
        <div className="mt-2 rounded-xl border border-dashed border-[var(--primary-color)] bg-[var(--primary-subtle)] px-[12px] py-2.5">
            {!pending ? (
                <p className="m-0 flex items-center gap-2 text-xs text-primaryText">
                    <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--primary-color)] opacity-60" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--primary-color)]" />
                    </span>
                    Press The New Keys Now. <span className="text-mutedText">Esc Cancels · Backspace Removes The Key</span>
                </p>
            ) : pending.error ? (
                <p className="m-0 flex items-center gap-2 text-xs text-[var(--error-color)]">
                    <TriangleAlert className="h-3.5 w-3.5 shrink-0" /> <KeyCombo combo={pending.combo} size="xs" /> {pending.error} Try Another.
                </p>
            ) : (
                <div className="flex flex-wrap items-center gap-2 text-xs text-primaryText">
                    <TriangleAlert className="h-3.5 w-3.5 shrink-0 text-[var(--warning-color)]" />
                    <KeyCombo combo={pending.combo} size="xs" />
                    <span>Is Used By <strong>{pending.conflict.label}</strong>.</span>
                    <span className="ml-auto flex gap-1.5">
                        <button type="button" onClick={() => setPending(null)} className="rounded-md border border-solid border-border bg-surface px-2 py-1 text-[11px] text-secondaryText hover:text-primaryText">Try Another</button>
                        <button type="button" onClick={() => onSet(pending.combo, pending.conflict)} className="rounded-md border-0 bg-[var(--primary-color)] px-2 py-1 text-[11px] font-medium text-white">Move It Here</button>
                    </span>
                </div>
            )}
        </div>
    );
};

const ShortcutPanel = ({ open, onClose, resolved, editing, setEditing, setKey, setMany, resetAll, userName }) => {
    const [tab, setTab] = useState('commands');
    const [query, setQuery] = useState('');
    const [confirmReset, setConfirmReset] = useState(false);

    useEffect(() => {
        if (!open) return undefined;
        setQuery('');
        setConfirmReset(false);
        const onKey = (e) => { if (e.key === 'Escape' && !editing) onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, editing, onClose]);

    const rows = useMemo(() => {
        const list = tab === 'commands' ? resolved.commands : tab === 'pages' ? resolved.pages : BUILT_IN.map((b) => ({ ...b, kind: 'builtin' }));
        const q = query.trim().toLowerCase();
        if (!q) return list;
        return list.filter((r) => `${r.label} ${r.group || ''} ${r.hint || ''} ${r.combo || ''}`.toLowerCase().includes(q));
    }, [tab, query, resolved]);

    const changed = Object.keys(resolved.commands.reduce((a, c) => (c.combo !== c.defaultCombo ? { ...a, [c.id]: 1 } : a), {})).length
        + resolved.pages.filter((p) => p.combo !== p.defaultCombo).length;
    const assignedPages = resolved.pages.filter((p) => p.combo).length;

    const setFor = (row, combo, conflict) => {
        const changes = [{ kind: row.kind, id: row.id, combo }];
        if (conflict) changes.push({ kind: conflict.kind, id: conflict.id, combo: null });
        setMany(changes);
        setEditing(null);
    };

    return createPortal(
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[1600] flex items-end justify-center sm:items-center sm:p-[16px]">
                    <motion.div className="absolute inset-0 bg-[rgba(8,12,20,0.55)] backdrop-blur-[6px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Keyboard Shortcuts"
                        data-shortcuts-panel=""
                        initial={{ opacity: 0, y: 20, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 12, scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="relative flex max-h-[90vh] w-full max-w-[780px] flex-col overflow-hidden rounded-t-[20px] border border-border bg-surface shadow-[0_32px_80px_-24px_rgba(8,12,20,0.55)] sm:rounded-[20px]"
                    >
                        <header className={`relative overflow-hidden ${tab === "pages" ? "h-[400px]" : "h-[120px]"} border-b border-border px-[20px] pb-[12px] pt-[16px] `} style={{ background: 'linear-gradient(135deg, var(--primary-subtle), var(--card-background-color) 65%)' }}>
                            <div className="flex items-start gap-[12px]">
                                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--primary-color),color-mix(in_srgb,var(--primary-color)_68%,black))] text-white shadow-[0_10px_24px_-12px_var(--primary-color)]">
                                    <Keyboard className="h-5 w-5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <h2 className="m-0 text-sm font-semibold text-primaryText">Keyboard Shortcuts</h2>
                                    <p className="m-0 mt-0.5 text-xs text-mutedText">Make The Admin Work Your Way. Click Change On Any Row And Press The Keys You Want.</p>
                                </div>
                                <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 inline-flex h-8 w-8 items-center justify-center rounded-lg border-0 bg-transparent text-mutedText hover:bg-surface-muted hover:text-primaryText">
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                            <div className="mt-[14px] mb-5 flex flex-wrap items-center justify-between gap-2">
                                <div className="inline-flex rounded-lg bg-surface-muted p-0.5">
                                    {TABS.map((t) => (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => { setTab(t.id); setEditing(null); }}
                                            className={cn('rounded-md border-0 px-[12px] py-1.5 text-xs font-medium transition', tab === t.id ? 'bg-surface text-primaryText shadow-sm' : 'bg-transparent text-mutedText hover:text-primaryText')}
                                        >
                                            {t.label}
                                            {t.id === 'pages' && <span className="ml-1 text-[10px] text-mutedText">{assignedPages}/{resolved.pages.length}</span>}
                                        </button>
                                    ))}
                                </div>
                                <div className="relative w-full sm:w-[240px]">
                                    <Search className="pointer-events-none absolute left-[10px] top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mutedText" />
                                    <input
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                        placeholder="Find A Shortcut"
                                        className="h-8 w-full rounded-lg border border-solid border-border bg-surface pl-[30px] pr-2 text-xs text-primaryText outline-none placeholder:text-mutedText focus:border-[var(--primary-color)]"
                                    />
                                </div>
                            </div>
                        </header>

                        <div className="min-h-0 overflow-y-auto px-[12px] py-1 sm:px-[16px]">
                            {tab === 'pages' && !query && (
                                <p className="m-0 px-1 py-2 text-[11px] text-mutedText">Give Any Page You Use Often Its Own Key, For Example F2 To Open Tag Image Updater.</p>
                            )}
                            {rows.length === 0 && <p className="m-0 px-1 py-[24px] text-center text-xs text-mutedText">No Shortcuts Match.</p>}
                            <ul className="m-0 list-none divide-y divide-[var(--border-color)] p-0">
                                {rows.map((row) => {
                                    const Icon = row.icon || Compass;
                                    const isEditing = editing && editing.kind === row.kind && editing.id === row.id;
                                    const custom = row.kind !== 'builtin' && row.combo !== row.defaultCombo;
                                    return (
                                        <li key={`${row.kind}-${row.id}`} className={cn('px-1 py-2.5', isEditing && 'rounded-xl')}>
                                            <div className="flex items-center gap-[12px]">
                                                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-secondaryText">
                                                    <Icon className="h-4 w-4" />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="flex items-center gap-1.5 text-sm text-primaryText">
                                                        <span className="truncate">{row.label}</span>
                                                        {custom && <span className="shrink-0 rounded-full bg-[var(--primary-soft)] px-1.5 text-[10px] font-semibold text-[var(--primary-color)]">Yours</span>}
                                                    </span>
                                                    {(row.hint || row.group) && <span className="block truncate text-[11px] text-mutedText">{row.hint || row.group}</span>}
                                                </span>
                                                <KeyCombo combo={row.combo} muted={row.kind === 'builtin'} />
                                                {row.kind !== 'builtin' && (
                                                    <span className="flex shrink-0 items-center gap-0.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditing(isEditing ? null : { kind: row.kind, id: row.id })}
                                                            title="Change Key"
                                                            className={cn('inline-flex h-7 items-center gap-1 rounded-md border-0 px-2 text-[11px] font-medium transition', isEditing ? 'bg-[var(--primary-color)] text-white' : 'bg-transparent text-[var(--primary-color)] hover:bg-[var(--primary-soft)]')}
                                                        >
                                                            {isEditing ? <X className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
                                                            {isEditing ? 'Cancel' : row.combo ? 'Change' : 'Set Key'}
                                                        </button>
                                                        {custom && !isEditing && (
                                                            <button type="button" title="Back To Default" onClick={() => setKey(row.kind, row.id, undefined)} className="inline-flex h-7 w-7 items-center justify-center rounded-md border-0 bg-transparent text-mutedText hover:bg-surface-muted hover:text-primaryText">
                                                                <RotateCcw className="h-3 w-3" />
                                                            </button>
                                                        )}
                                                        {row.combo && !isEditing && row.id !== 'help' && (
                                                            <button type="button" title="Remove Key" onClick={() => setKey(row.kind, row.id, null)} className="inline-flex h-7 w-7 items-center justify-center rounded-md border-0 bg-transparent text-mutedText hover:bg-[color-mix(in_srgb,var(--error-color)_10%,transparent)] hover:text-[var(--error-color)]">
                                                                <Trash2 className="h-3 w-3" />
                                                            </button>
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                            {isEditing && (
                                                <KeyCapture
                                                    row={row}
                                                    owner={resolved.owner}
                                                    onCancel={() => setEditing(null)}
                                                    onClear={() => setFor(row, null)}
                                                    onSet={(combo, conflict) => setFor(row, combo, conflict)}
                                                />
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>

                        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-[color-mix(in_srgb,var(--surface-muted)_60%,var(--card-background-color))] px-[16px] py-2.5 sm:px-[20px]">
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-mutedText">
                                <Check className="h-3 w-3 text-[var(--success-color)]" />
                                Saved Automatically{userName ? ` For ${toTitleCase(userName)}` : ''} On This Browser
                            </span>
                            {changed > 0 && (
                                confirmReset ? (
                                    <span className="flex items-center gap-1.5 text-[11px] text-secondaryText">
                                        Reset {changed} {changed === 1 ? 'Change' : 'Changes'}?
                                        <button type="button" onClick={() => setConfirmReset(false)} className="rounded-md border border-solid border-border bg-surface px-2 py-1 text-[11px]">No</button>
                                        <button type="button" onClick={() => { resetAll(); setConfirmReset(false); setEditing(null); }} className="rounded-md border-0 bg-[var(--error-color)] px-2 py-1 text-[11px] font-medium text-white">Reset</button>
                                    </span>
                                ) : (
                                    <button type="button" onClick={() => setConfirmReset(true)} className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[11px] font-medium text-secondaryText hover:text-primaryText">
                                        <RotateCcw className="h-3 w-3" /> Reset All To Default
                                    </button>
                                )
                            )}
                        </footer>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default KeyboardShortcuts;
