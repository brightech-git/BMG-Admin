// Role Permission: the modules, sub modules and pages that can be given to a role.
// Everything is picked from the sidebar menu (menuConfig), so names always match the menu ids.
// Tabs: Modules, Sub Modules, Pages, and a read-only View of the whole tree.
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronRight, Eye, FileText, Layers, LayoutGrid, Plus, Save, Trash2, TriangleAlert, X } from 'lucide-react';
import { MENU_CONFIG } from '../../../components/layout/menuConfig';
import { useModules, useSubModules, useContents, useRolePermissionView } from '../hooks/useRolePermission';
import AdvancedTable from '../../../components/ui/ResponsiveTable';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { FormAlert, FormField, FormPage, FormSection, FormShell, SearchInput, SearchSelect, SelectInput, useEnterToNext } from '../../../components/form';
import { cn } from '../../../utils/cn';
import { titleOf } from '../utils/menuTitles';

// ── Menu helpers ────────────────────────────────────────────────────────────
const menuNode = (id) => MENU_CONFIG.find((m) => m.id === id);
const subGroupsOf = (moduleName) => (menuNode(moduleName)?.children ?? []).filter((c) => c.children?.length);
const directPagesOf = (moduleName) => {
    const m = menuNode(moduleName);
    if (!m) return [];
    if (!m.children && m.path) return [m];
    return (m.children ?? []).filter((c) => c.path);
};
const pagesOfGroup = (moduleName, subName) => (subGroupsOf(moduleName).find((s) => s.id === subName)?.children ?? []).filter((c) => c.path);

const listOf = (res) => (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []);
const isActive = (v) => v === undefined || v === null || v === true || v === 'Y';

// A name with its menu id under it.
const NameCell = ({ id, strong = true }) => (
    <span className="block min-w-0">
        <span className={cn('block max-w-[260px] truncate', strong && 'font-medium')} title={titleOf(id)}>{titleOf(id)}</span>
        <span className="block max-w-[260px] truncate font-mono text-[11px] text-mutedText">{id}</span>
    </span>
);

// ── Tick list used in the drawers ───────────────────────────────────────────
const TickList = ({ options, selected, onChange, disabled, emptyText }) => {
    const free = options.filter((o) => !o.added);
    const allOn = free.length > 0 && free.every((o) => selected.includes(o.value));
    const flip = (v) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);

    if (!options.length) return <p className="m-0 rounded-xl border border-dashed border-border px-[12px] py-[16px] text-center text-xs text-mutedText">{emptyText}</p>;

    return (
        <div className="overflow-hidden rounded-xl border border-border">
            <label className={cn('flex cursor-pointer items-center gap-2 border-b border-border bg-surface-muted px-[12px] py-2 text-xs font-medium text-secondaryText', (!free.length || disabled) && 'cursor-not-allowed opacity-60')}>
                <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--primary-color)]"
                    checked={allOn}
                    disabled={!free.length || disabled}
                    onChange={() => onChange(allOn ? [] : free.map((o) => o.value))}
                />
                Select All {free.length ? `(${free.length})` : ''}
                <span className="ml-auto text-mutedText">{selected.length} Selected</span>
            </label>
            <div className="max-h-[320px] overflow-y-auto">
                {options.map((o) => (
                    <label
                        key={o.value}
                        className={cn(
                            'flex items-center gap-2 border-b border-border px-[12px] py-2 text-sm last:border-b-0',
                            o.added || disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-surface-muted',
                            selected.includes(o.value) && 'bg-[var(--primary-soft)]'
                        )}
                    >
                        <input
                            type="checkbox"
                            className="h-4 w-4 accent-[var(--primary-color)]"
                            checked={o.added || selected.includes(o.value)}
                            disabled={o.added || disabled}
                            onChange={() => flip(o.value)}
                        />
                        <span className={cn('min-w-0 flex-1 truncate', o.added && 'text-mutedText')}>{o.label}</span>
                        <span className="shrink-0 font-mono text-[11px] text-mutedText">{o.value}</span>
                        {o.added && <Badge tone="success">Added</Badge>}
                    </label>
                ))}
            </div>
        </div>
    );
};

// Saves the picked names one by one, then reports how many went through.
const saveAll = async (names, mutateAsync) => {
    let ok = 0;
    let lastError = null;
    for (const name of names) {
        try {
            await mutateAsync({ name, displayOrder: 1, active: true });
            ok += 1;
        } catch (e) {
            lastError = e;
        }
    }
    return { ok, failed: names.length - ok, lastError };
};

const DrawerFooterLeft = ({ onClose, busy }) => (
    <Button variant="ghost" size="sm" onClick={onClose} disabled={busy} icon={<X className="h-3.5 w-3.5" />}>
        Cancel
    </Button>
);

// ── Add Modules drawer ──────────────────────────────────────────────────────
const AddModulesDrawer = ({ open, modules, onClose, onSaved }) => {
    const { create } = useModules();
    const [picked, setPicked] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        if (open) {
            setPicked([]);
            setError('');
        }
    }, [open]);

    const added = new Set(modules.map((m) => m.name));
    const options = MENU_CONFIG.map((m) => ({ value: m.id, label: m.title, added: added.has(m.id) }));

    const submit = async (e) => {
        e?.preventDefault?.();
        if (busy) return;
        if (!picked.length) return setError('Tick At Least One Module.');
        setBusy(true);
        setError('');
        const r = await saveAll(picked, create.mutateAsync);
        setBusy(false);
        if (r.failed) setError(`${r.ok} Added, ${r.failed} Failed. ${r.lastError?.message || ''}`.trim());
        if (r.ok) onSaved?.(`${r.ok} Module${r.ok > 1 ? 's' : ''} Added.`, !r.failed);
    };

    return (
        <FormShell
            variant="drawer"
            open={open}
            onClose={() => !busy && onClose()}
            busy={busy}
            size="md"
            title="Add Modules"
            subtitle="Tick The Sidebar Modules That Roles Can Be Given."
            icon={Layers}
            formId="perm-module-form"
            onSubmit={submit}
            left={<DrawerFooterLeft onClose={onClose} busy={busy} />}
            submit={
                <Button type="submit" form="perm-module-form" size="sm" loading={busy} disabled={!picked.length} icon={<Save className="h-4 w-4" />}>
                    {busy ? 'Saving…' : picked.length ? `Add ${picked.length} Module${picked.length === 1 ? '' : 's'}` : 'Add Modules'}
                </Button>
            }
        >
            {error && <FormAlert type="error" onClose={() => setError('')}>{error}</FormAlert>}
            <FormSection icon={Layers} title="Modules" subtitle="Modules Already Added Are Ticked And Locked.">
                <TickList options={options} selected={picked} onChange={setPicked} disabled={busy} emptyText="No Modules In The Menu." />
            </FormSection>
        </FormShell>
    );
};

// ── Add Sub Modules drawer ──────────────────────────────────────────────────
const AddSubModulesDrawer = ({ open, modules, onClose, onSaved }) => {
    const enterNav = useEnterToNext();
    const [moduleId, setModuleId] = useState('');
    const [picked, setPicked] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        if (open) {
            setModuleId('');
            setPicked([]);
            setError('');
        }
    }, [open]);

    const parent = modules.find((m) => String(m.id) === moduleId) || null;
    const { getAll, create } = useSubModules(parent?.id || null);
    const added = new Set(listOf(getAll.data).map((s) => s.name));

    // Only modules that have sub groups in the menu.
    const moduleOptions = modules
        .filter((m) => subGroupsOf(m.name).length)
        .map((m) => ({ value: String(m.id), label: titleOf(m.name) }));
    const options = parent ? subGroupsOf(parent.name).map((s) => ({ value: s.id, label: s.title, added: added.has(s.id) })) : [];

    const submit = async (e) => {
        e?.preventDefault?.();
        if (busy) return;
        if (!parent) return setError('Select The Parent Module.');
        if (!picked.length) return setError('Tick At Least One Sub Module.');
        setBusy(true);
        setError('');
        const r = await saveAll(picked, create.mutateAsync);
        setBusy(false);
        if (r.failed) setError(`${r.ok} Added, ${r.failed} Failed. ${r.lastError?.message || ''}`.trim());
        if (r.ok) onSaved?.(`${r.ok} Sub Module${r.ok > 1 ? 's' : ''} Added.`, !r.failed);
    };

    return (
        <FormShell
            variant="drawer"
            open={open}
            onClose={() => !busy && onClose()}
            busy={busy}
            size="md"
            title="Add Sub Modules"
            subtitle="Groups Inside A Module, E.g. Settings → Banner Settings."
            icon={LayoutGrid}
            formId="perm-sub-form"
            onSubmit={submit}
            onKeyDown={enterNav}
            left={<DrawerFooterLeft onClose={onClose} busy={busy} />}
            submit={
                <Button type="submit" form="perm-sub-form" size="sm" loading={busy} disabled={!picked.length} icon={<Save className="h-4 w-4" />}>
                    {busy ? 'Saving…' : 'Add Sub Modules'}
                </Button>
            }
        >
            {error && <FormAlert type="error" onClose={() => setError('')}>{error}</FormAlert>}
            <FormSection icon={LayoutGrid} title="Sub Modules" subtitle="Pick The Module, Then Tick Its Groups.">
                <FormField label="Parent Module" htmlFor="perm-sub-parent" required hint={!moduleOptions.length ? 'Add A Module With Groups (E.g. Settings) First.' : undefined}>
                    <SearchSelect
                        id="perm-sub-parent"
                        autoFocus
                        options={moduleOptions}
                        value={moduleId}
                        onChange={(v) => {
                            setModuleId(v ? String(v) : '');
                            setPicked([]);
                        }}
                        placeholder="Search Modules"
                        emptyText="No Modules With Groups"
                        disabled={busy}
                        icon={Layers}
                    />
                </FormField>
                {parent && (
                    <TickList options={options} selected={picked} onChange={setPicked} disabled={busy || getAll.isLoading} emptyText="This Module Has No Groups In The Menu." />
                )}
            </FormSection>
        </FormShell>
    );
};

// ── Add Pages drawer ────────────────────────────────────────────────────────
const AddPagesDrawer = ({ open, modules, tree, onClose, onSaved }) => {
    const enterNav = useEnterToNext();
    const [moduleId, setModuleId] = useState('');
    const [subId, setSubId] = useState('');
    const [picked, setPicked] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        if (open) {
            setModuleId('');
            setSubId('');
            setPicked([]);
            setError('');
        }
    }, [open]);

    const parent = modules.find((m) => String(m.id) === moduleId) || null;
    const { getAll: subQuery } = useSubModules(parent?.id || null);
    const subs = listOf(subQuery.data);
    const sub = subs.find((s) => String(s.id) === subId) || null;
    const { createWithParent, createWithSub } = useContents({ moduleId: parent?.id || null, subModuleId: sub?.id || null });

    const directPages = parent ? directPagesOf(parent.name) : [];
    const needsSub = !!parent && subs.length > 0 && directPages.length === 0;

    // Pages already saved, from the tree.
    const node = parent ? tree.find((m) => String(m.id) === String(parent.id)) : null;
    const savedList = sub ? (node?.subModulel ?? []).find((s) => String(s.id) === String(sub.id))?.moduleContent : node?.moduleContent;
    const savedNames = new Set((savedList ?? []).map((c) => c.name));
    const pages = !parent ? [] : sub ? pagesOfGroup(parent.name, sub.name) : directPages;
    const options = pages.map((p) => ({ value: p.id, label: p.title, added: savedNames.has(p.id) }));

    const submit = async (e) => {
        e?.preventDefault?.();
        if (busy) return;
        if (!parent) return setError('Select The Module.');
        if (needsSub && !sub) return setError('Select The Sub Module.');
        if (!picked.length) return setError('Tick At Least One Page.');
        setBusy(true);
        setError('');
        const r = await saveAll(picked, (sub ? createWithSub : createWithParent).mutateAsync);
        setBusy(false);
        if (r.failed) setError(`${r.ok} Added, ${r.failed} Failed. ${r.lastError?.message || ''}`.trim());
        if (r.ok) onSaved?.(`${r.ok} Page${r.ok > 1 ? 's' : ''} Added.`, !r.failed);
    };

    return (
        <FormShell
            variant="drawer"
            open={open}
            onClose={() => !busy && onClose()}
            busy={busy}
            size="md"
            title="Add Pages"
            subtitle="The Pages A Role Can Open, Under A Module Or Sub Module."
            icon={FileText}
            formId="perm-page-form"
            onSubmit={submit}
            onKeyDown={enterNav}
            left={<DrawerFooterLeft onClose={onClose} busy={busy} />}
            submit={
                <Button type="submit" form="perm-page-form" size="sm" loading={busy} disabled={!picked.length} icon={<Save className="h-4 w-4" />}>
                    {busy ? 'Saving…' : 'Add Pages'}
                </Button>
            }
        >
            {error && <FormAlert type="error" onClose={() => setError('')}>{error}</FormAlert>}
            <FormSection icon={FileText} title="Pages" subtitle="Pick The Module (And Sub Module), Then Tick The Pages.">
                <FormField label="Module" htmlFor="perm-page-module" required>
                    <SearchSelect
                        id="perm-page-module"
                        autoFocus
                        options={modules.map((m) => ({ value: String(m.id), label: titleOf(m.name) }))}
                        value={moduleId}
                        onChange={(v) => {
                            setModuleId(v ? String(v) : '');
                            setSubId('');
                            setPicked([]);
                        }}
                        placeholder="Search Modules"
                        emptyText="No Modules Added Yet"
                        disabled={busy}
                        icon={Layers}
                    />
                </FormField>
                {parent && subs.length > 0 && (
                    <FormField label="Sub Module" htmlFor="perm-page-sub" required={needsSub} hint={needsSub ? undefined : 'Leave Empty For The Pages Directly Under The Module.'}>
                        <SearchSelect
                            id="perm-page-sub"
                            options={subs.map((s) => ({ value: String(s.id), label: titleOf(s.name) }))}
                            value={subId}
                            onChange={(v) => {
                                setSubId(v ? String(v) : '');
                                setPicked([]);
                            }}
                            placeholder="Search Sub Modules"
                            emptyText="No Sub Modules"
                            loading={subQuery.isLoading}
                            disabled={busy}
                            icon={LayoutGrid}
                        />
                    </FormField>
                )}
                {parent && (!needsSub || sub) && (
                    <TickList options={options} selected={picked} onChange={setPicked} disabled={busy} emptyText="No Pages Found For This Selection In The Menu." />
                )}
                {needsSub && !sub && <p className="m-0 text-xs text-mutedText">Select A Sub Module To See Its Pages.</p>}
            </FormSection>
        </FormShell>
    );
};

// ── View tab ────────────────────────────────────────────────────────────────
const ViewTree = ({ tree, isLoading }) => {
    const [open, setOpen] = useState({});
    const flip = (k) => setOpen((p) => ({ ...p, [k]: !p[k] }));
    const allOpen = tree.length > 0 && tree.every((m) => open[`m${m.id}`]);

    if (isLoading) return <p className="m-0 py-[16px] text-center text-xs text-mutedText">Loading…</p>;
    if (!tree.length) return <p className="m-0 py-[16px] text-center text-xs text-mutedText">Nothing Added Yet.</p>;

    const Leaf = ({ c }) => (
        <span className="inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1 text-xs text-secondaryText" title={c.name}>
            <FileText className="h-3.5 w-3.5 shrink-0 text-mutedText" />
            <span className="truncate">{titleOf(c.name)}</span>
        </span>
    );

    return (
        <div className="space-y-2">
            <div className="flex justify-end">
                <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setOpen(allOpen ? {} : Object.fromEntries(tree.flatMap((m) => [[`m${m.id}`, true], ...(m.subModulel ?? []).map((s) => [`s${s.id}`, true])])))}
                >
                    {allOpen ? 'Collapse All' : 'Expand All'}
                </Button>
            </div>
            {tree.map((m) => {
                const subs = m.subModulel ?? [];
                const direct = m.moduleContent ?? [];
                const count = direct.length + subs.reduce((n, s) => n + (s.moduleContent ?? []).length, 0);
                const isOpen = !!open[`m${m.id}`];
                return (
                    <div key={m.id} className="overflow-hidden rounded-xl border border-border">
                        <button type="button" onClick={() => flip(`m${m.id}`)} className="flex w-full items-center gap-[12px] border-0 bg-surface px-[12px] py-2.5 text-left hover:bg-surface-muted">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary-color)]">
                                <Layers className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-primaryText">{titleOf(m.name)}</span>
                                <span className="block text-xs text-mutedText">
                                    {subs.length ? `${subs.length} Sub Module${subs.length > 1 ? 's' : ''} · ` : ''}
                                    {count} Page{count === 1 ? '' : 's'}
                                </span>
                            </span>
                            {!isActive(m.active) && <Badge tone="neutral">Inactive</Badge>}
                            {isOpen ? <ChevronDown className="h-4 w-4 text-mutedText" /> : <ChevronRight className="h-4 w-4 text-mutedText" />}
                        </button>
                        {isOpen && (
                            <div className="space-y-2 border-t border-border bg-surface-muted px-[12px] py-2.5">
                                {subs.map((s) => {
                                    const sOpen = !!open[`s${s.id}`];
                                    const leaves = s.moduleContent ?? [];
                                    return (
                                        <div key={s.id} className="overflow-hidden rounded-lg border border-border bg-surface">
                                            <button type="button" onClick={() => flip(`s${s.id}`)} className="flex w-full items-center gap-2 border-0 bg-transparent px-[12px] py-2 text-left hover:bg-surface-muted">
                                                <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-[var(--primary-color)]" />
                                                <span className="min-w-0 flex-1 truncate text-sm text-primaryText">{titleOf(s.name)}</span>
                                                <Badge tone="neutral">{leaves.length}</Badge>
                                                {sOpen ? <ChevronDown className="h-4 w-4 text-mutedText" /> : <ChevronRight className="h-4 w-4 text-mutedText" />}
                                            </button>
                                            {sOpen && (
                                                <div className="flex flex-wrap gap-1.5 border-t border-border px-[12px] py-2">
                                                    {leaves.length ? leaves.map((c) => <Leaf key={c.id} c={c} />) : <span className="text-xs text-mutedText">No Pages Yet.</span>}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                                {direct.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                        {direct.map((c) => <Leaf key={c.id} c={c} />)}
                                    </div>
                                )}
                                {!subs.length && !direct.length && <span className="text-xs text-mutedText">No Pages Yet.</span>}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

// ── Page ────────────────────────────────────────────────────────────────────
const TABS = [
    { id: 'modules', label: 'Modules', icon: Layers },
    { id: 'subs', label: 'Sub Modules', icon: LayoutGrid },
    { id: 'pages', label: 'Pages', icon: FileText },
    { id: 'view', label: 'View', icon: Eye },
];

const RolePermissionPage = () => {
    const { getAll: modulesQuery, delete: deleteModule } = useModules();
    const { delete: deleteSub } = useSubModules(null);
    const { delete: deletePage } = useContents({ moduleId: null, subModuleId: null });
    const viewQuery = useRolePermissionView();

    const [tab, setTab] = useState('modules');
    const [search, setSearch] = useState('');
    const [moduleFilter, setModuleFilter] = useState('');
    const [drawer, setDrawer] = useState(null); // 'modules' | 'subs' | 'pages'
    const [toDelete, setToDelete] = useState(null); // { kind, row }
    const [toast, setToast] = useState(null);

    const modules = useMemo(() => listOf(modulesQuery.data), [modulesQuery.data]);
    const tree = useMemo(() => listOf(viewQuery.data), [viewQuery.data]);

    const subRows = useMemo(
        () => tree.flatMap((m) => (m.subModulel ?? []).map((s) => ({ id: s.id, name: s.name, moduleName: m.name, pages: (s.moduleContent ?? []).length }))),
        [tree]
    );
    const pageRows = useMemo(
        () =>
            tree.flatMap((m) => [
                ...(m.moduleContent ?? []).map((c) => ({ id: c.id, name: c.name, moduleName: m.name, subName: null })),
                ...(m.subModulel ?? []).flatMap((s) => (s.moduleContent ?? []).map((c) => ({ id: c.id, name: c.name, moduleName: m.name, subName: s.name }))),
            ]),
        [tree]
    );
    const moduleRows = useMemo(
        () =>
            modules.map((m) => {
                const node = tree.find((t) => String(t.id) === String(m.id));
                const pages = (node?.moduleContent ?? []).length + (node?.subModulel ?? []).reduce((n, s) => n + (s.moduleContent ?? []).length, 0);
                return { ...m, subs: (node?.subModulel ?? []).length, pages };
            }),
        [modules, tree]
    );

    const filterRows = (rows, withModule) => {
        const q = search.trim().toLowerCase();
        return rows
            .filter((r) => !withModule || !moduleFilter || r.moduleName === moduleFilter)
            .filter((r) => !q || [r.name, titleOf(r.name), r.moduleName && titleOf(r.moduleName), r.subName && titleOf(r.subName)].some((v) => String(v ?? '').toLowerCase().includes(q)))
            .map((r, i) => ({ ...r, sno: i + 1 }));
    };

    const moduleFilterOptions = [{ value: '', label: 'All Modules' }, ...modules.map((m) => ({ value: m.name, label: titleOf(m.name) }))];

    const refreshAll = () => {
        modulesQuery.refetch();
        viewQuery.refetch();
    };

    const onSaved = (msg, close) => {
        refreshAll();
        setToast({ type: 'success', message: msg });
        if (close) setDrawer(null);
    };

    const deleting = deleteModule.isPending || deleteSub.isPending || deletePage.isPending;
    const confirmDelete = () => {
        if (!toDelete) return;
        const m = { module: deleteModule, sub: deleteSub, page: deletePage }[toDelete.kind];
        m.mutate(toDelete.row.id, {
            onSuccess: () => {
                setToast({ type: 'success', message: 'Removed.' });
                setToDelete(null);
                refreshAll();
            },
            onError: (err) => {
                setToast({ type: 'error', message: err?.message || 'Could Not Remove It. Remove What Is Under It First.' });
                setToDelete(null);
            },
        });
    };

    const deleteBtn = (kind, row) => (
        <div className="flex justify-center">
            <Button variant="danger-ghost" size="icon" title="Remove" aria-label="Remove" onClick={() => setToDelete({ kind, row })} icon={<Trash2 className="h-4 w-4" />} />
        </div>
    );

    const tables = {
        modules: {
            title: 'Modules',
            rows: filterRows(moduleRows, false),
            total: moduleRows.length,
            loading: modulesQuery.isLoading,
            isError: modulesQuery.isError,
            error: modulesQuery.error,
            retry: modulesQuery.refetch,
            add: 'Add Modules',
            headers: [
                { key: 'sno', label: 'S.No', align: 'center' },
                { key: 'name', label: 'Module' },
                { key: 'subs', label: 'Sub Modules', align: 'center' },
                { key: 'pages', label: 'Pages', align: 'center' },
                { key: 'active', label: 'Status', align: 'center' },
                { key: 'actions', label: 'Actions', align: 'center' },
            ],
            cell: (key, row) => {
                if (key === 'sno') return <span className="text-mutedText">{row.sno}</span>;
                if (key === 'name') return <NameCell id={row.name} />;
                if (key === 'active') return isActive(row.active) ? <Badge tone="success" dot>Active</Badge> : <Badge tone="neutral" dot>Inactive</Badge>;
                if (key === 'actions') return deleteBtn('module', row);
                return row[key] ?? '—';
            },
        },
        subs: {
            title: 'Sub Modules',
            rows: filterRows(subRows, true),
            total: subRows.length,
            loading: viewQuery.isLoading,
            isError: viewQuery.isError,
            error: viewQuery.error,
            retry: viewQuery.refetch,
            add: 'Add Sub Modules',
            headers: [
                { key: 'sno', label: 'S.No', align: 'center' },
                { key: 'name', label: 'Sub Module' },
                { key: 'moduleName', label: 'Module' },
                { key: 'pages', label: 'Pages', align: 'center' },
                { key: 'actions', label: 'Actions', align: 'center' },
            ],
            cell: (key, row) => {
                if (key === 'sno') return <span className="text-mutedText">{row.sno}</span>;
                if (key === 'name') return <NameCell id={row.name} />;
                if (key === 'moduleName') return <Badge tone="primary">{titleOf(row.moduleName)}</Badge>;
                if (key === 'actions') return deleteBtn('sub', row);
                return row[key] ?? '—';
            },
        },
        pages: {
            title: 'Pages',
            rows: filterRows(pageRows, true),
            total: pageRows.length,
            loading: viewQuery.isLoading,
            isError: viewQuery.isError,
            error: viewQuery.error,
            retry: viewQuery.refetch,
            add: 'Add Pages',
            headers: [
                { key: 'sno', label: 'S.No', align: 'center' },
                { key: 'name', label: 'Page' },
                { key: 'moduleName', label: 'Module' },
                { key: 'subName', label: 'Sub Module' },
                { key: 'actions', label: 'Actions', align: 'center' },
            ],
            cell: (key, row) => {
                if (key === 'sno') return <span className="text-mutedText">{row.sno}</span>;
                if (key === 'name') return <NameCell id={row.name} />;
                if (key === 'moduleName') return <Badge tone="primary">{titleOf(row.moduleName)}</Badge>;
                if (key === 'subName') return row.subName ? <Badge tone="info">{titleOf(row.subName)}</Badge> : <span className="text-mutedText">—</span>;
                if (key === 'actions') return deleteBtn('page', row);
                return row[key] ?? '—';
            },
        },
    };
    const t = tables[tab];
    const switchTab = (id) => {
        setTab(id);
        setSearch('');
        setModuleFilter('');
    };

    return (
        <FormPage
            title="Role Permission"
            subtitle="The Modules, Sub Modules And Pages That Roles Can Be Given."
            icon={Layers}
            badge={
                <>
                    <Badge tone="primary">{modules.length} Modules</Badge>
                    <Badge tone="neutral">{subRows.length} Sub Modules</Badge>
                    <Badge tone="success">{pageRows.length} Pages</Badge>
                </>
            }
            actions={
                t && (
                    <Button size="sm" onClick={() => setDrawer(tab)} icon={<Plus className="h-4 w-4" />}>
                        {t.add}
                    </Button>
                )
            }
            className="!max-w-none"
        >
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>

            <div role="tablist" className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1">
                {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={tab === id}
                        onClick={() => switchTab(id)}
                        className={cn(
                            'inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border-0 px-[12px] py-2 text-sm font-medium transition',
                            tab === id ? 'bg-[var(--primary-color)] text-white shadow-sm' : 'bg-transparent text-secondaryText hover:bg-surface-muted hover:text-primaryText'
                        )}
                    >
                        <Icon className="h-4 w-4" />
                        {label}
                    </button>
                ))}
            </div>

            <section className="rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                {t ? (
                    <>
                        <div className="mb-[12px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <h2 className="m-0 text-sm font-semibold text-primaryText">{t.title}</h2>
                                <p className="m-0 mt-0.5 text-xs text-mutedText">{t.rows.length === t.total ? `${t.total} ${t.title}` : `Showing ${t.rows.length} Of ${t.total}`}</p>
                            </div>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                {tab !== 'modules' && <SelectInput options={moduleFilterOptions} value={moduleFilter} onChange={setModuleFilter} className="sm:w-[180px]" aria-label="Module" />}
                                <SearchInput value={search} onChange={setSearch} placeholder={`Search ${t.title}`} className="w-full sm:w-[240px]" />
                            </div>
                        </div>
                        <AdvancedTable
                            headers={t.headers}
                            data={t.rows}
                            isLoading={t.loading}
                            isError={t.isError}
                            error={t.error}
                            onRetry={t.retry}
                            renderCell={t.cell}
                            actionColumn="actions"
                            emptyMessage={search || moduleFilter ? 'Nothing Matches.' : `No ${t.title} Added Yet.`}
                        />
                    </>
                ) : (
                    <>
                        <div className="mb-[12px] min-w-0">
                            <h2 className="m-0 text-sm font-semibold text-primaryText">Module Tree</h2>
                            <p className="m-0 mt-0.5 text-xs text-mutedText">Open A Module To See Its Sub Modules And Pages.</p>
                        </div>
                        <ViewTree tree={tree} isLoading={viewQuery.isLoading} />
                    </>
                )}
            </section>

            <AddModulesDrawer open={drawer === 'modules'} modules={modules} onClose={() => setDrawer(null)} onSaved={onSaved} />
            <AddSubModulesDrawer open={drawer === 'subs'} modules={modules} onClose={() => setDrawer(null)} onSaved={onSaved} />
            <AddPagesDrawer open={drawer === 'pages'} modules={modules} tree={tree} onClose={() => setDrawer(null)} onSaved={onSaved} />

            <Modal
                open={!!toDelete}
                onClose={() => !deleting && setToDelete(null)}
                dismissible={!deleting}
                size="sm"
                title={`Remove This ${{ module: 'Module', sub: 'Sub Module', page: 'Page' }[toDelete?.kind] || ''}?`}
                footer={
                    <div className="flex w-full justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setToDelete(null)} disabled={deleting}>
                            Cancel
                        </Button>
                        <Button variant="danger" size="sm" autoFocus loading={deleting} onClick={confirmDelete} icon={<Trash2 className="h-3.5 w-3.5" />}>
                            Remove
                        </Button>
                    </div>
                }
            >
                <div className="flex items-start gap-[12px]">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)]">
                        <TriangleAlert className="h-4 w-4" />
                    </span>
                    <div className="text-sm">
                        <p className="m-0 font-medium text-primaryText">{toDelete && titleOf(toDelete.row.name)}</p>
                        <p className="m-0 mt-1 text-xs text-mutedText">Roles Given It In Role Transaction Lose It Too. This Cannot Be Undone.</p>
                    </div>
                </div>
            </Modal>
        </FormPage>
    );
};

export default RolePermissionPage;
