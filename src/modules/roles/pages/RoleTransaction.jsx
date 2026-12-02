// Role Transaction: pick a role, tick the pages it can open, and save.
// Pages the role already has are ticked and locked in the tree; they are switched off or removed in the table.
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronRight, FileText, KeyRound, Layers, LayoutGrid, RotateCcw, Save, Shield, Trash2, TriangleAlert } from 'lucide-react';
import { useRoleMaster } from '../hooks/useRoleMaster';
import { useRolePermissionView } from '../hooks/useRolePermission';
import { useRoleTransaction } from '../hooks/useRoleTransaction';
import { titleOf } from '../utils/menuTitles';
import AdvancedTable from '../../../components/ui/ResponsiveTable';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { FormField, FormPage, SearchInput, SearchSelect, ToggleField } from '../../../components/form';
import { cn } from '../../../utils/cn';

const listOf = (res) => (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []);
const isOn = (v) => v === true || v === 'Y' || v === 'y';

const Check = ({ checked, indeterminate, disabled, onChange, label }) => (
    <input
        type="checkbox"
        aria-label={label}
        className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--primary-color)] disabled:cursor-not-allowed"
        checked={checked}
        disabled={disabled}
        ref={(el) => el && (el.indeterminate = !!indeterminate)}
        onChange={onChange}
    />
);

// ── Permission tree ─────────────────────────────────────────────────────────
// selected: new ticks. saved: content ids the role already has (ticked and locked).
const PermissionTree = ({ tree, selected, saved, onChange, disabled }) => {
    const [open, setOpen] = useState({});
    const flip = (k) => setOpen((p) => ({ ...p, [k]: !p[k] }));
    const has = (id) => selected.includes(id) || saved.has(id);

    const toggleLeaf = (id) => {
        if (disabled || saved.has(id)) return;
        onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
    };
    const toggleGroup = (ids) => {
        if (disabled) return;
        const free = ids.filter((id) => !saved.has(id));
        if (!free.length) return;
        const allOn = free.every((id) => selected.includes(id));
        onChange(allOn ? selected.filter((id) => !free.includes(id)) : [...new Set([...selected, ...free])]);
    };
    const groupState = (ids) => {
        const n = ids.filter(has).length;
        return { all: ids.length > 0 && n === ids.length, some: n > 0 && n < ids.length, n, locked: ids.every((id) => saved.has(id)) };
    };

    const Leaf = ({ c }) => {
        const isSaved = saved.has(c.id);
        return (
            <label
                className={cn(
                    'flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm',
                    isSaved ? 'cursor-not-allowed text-mutedText' : 'cursor-pointer text-primaryText hover:bg-surface-muted',
                    selected.includes(c.id) && 'bg-[var(--primary-soft)]'
                )}
            >
                <Check checked={has(c.id)} disabled={disabled || isSaved} onChange={() => toggleLeaf(c.id)} label={titleOf(c.name)} />
                <span className="min-w-0 flex-1 truncate" title={c.name}>{titleOf(c.name)}</span>
                {isSaved && <Badge tone="success">Saved</Badge>}
                {selected.includes(c.id) && <Badge tone="primary">New</Badge>}
            </label>
        );
    };

    if (!tree.length) return <p className="m-0 py-[16px] text-center text-xs text-mutedText">No Pages Yet. Add Them In Role Permission.</p>;

    return (
        <div className="space-y-2">
            {tree.map((m) => {
                const subs = m.subModulel ?? [];
                const direct = m.moduleContent ?? [];
                const ids = [...direct.map((c) => c.id), ...subs.flatMap((s) => (s.moduleContent ?? []).map((c) => c.id))];
                const g = groupState(ids);
                const isOpen = !!open[`m${m.id}`];
                return (
                    <div key={m.id} className="overflow-hidden rounded-xl border border-border">
                        <div className="flex items-center gap-2 bg-surface-muted px-[12px] py-2">
                            {ids.length > 0 && <Check checked={g.all} indeterminate={g.some} disabled={disabled || g.locked} onChange={() => toggleGroup(ids)} label={`All Of ${titleOf(m.name)}`} />}
                            <button type="button" onClick={() => flip(`m${m.id}`)} className="flex min-w-0 flex-1 items-center gap-2 border-0 bg-transparent p-0 text-left">
                                <Layers className="h-4 w-4 shrink-0 text-[var(--primary-color)]" />
                                <span className="min-w-0 flex-1 truncate text-sm font-medium text-primaryText">{titleOf(m.name)}</span>
                                <span className="shrink-0 text-xs text-mutedText">
                                    {g.n}/{ids.length}
                                </span>
                                {isOpen ? <ChevronDown className="h-4 w-4 shrink-0 text-mutedText" /> : <ChevronRight className="h-4 w-4 shrink-0 text-mutedText" />}
                            </button>
                        </div>
                        {isOpen && (
                            <div className="space-y-1.5 bg-surface px-2 py-2">
                                {subs.map((s) => {
                                    const sIds = (s.moduleContent ?? []).map((c) => c.id);
                                    const sg = groupState(sIds);
                                    const sOpen = open[`s${s.id}`] ?? true;
                                    return (
                                        <div key={s.id} className="overflow-hidden rounded-lg border border-border">
                                            <div className="flex items-center gap-2 px-2 py-1.5">
                                                {sIds.length > 0 && <Check checked={sg.all} indeterminate={sg.some} disabled={disabled || sg.locked} onChange={() => toggleGroup(sIds)} label={`All Of ${titleOf(s.name)}`} />}
                                                <button type="button" onClick={() => flip(`s${s.id}`)} className="flex min-w-0 flex-1 items-center gap-2 border-0 bg-transparent p-0 text-left">
                                                    <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-mutedText" />
                                                    <span className="min-w-0 flex-1 truncate text-sm text-secondaryText">{titleOf(s.name)}</span>
                                                    <span className="shrink-0 text-xs text-mutedText">
                                                        {sg.n}/{sIds.length}
                                                    </span>
                                                    {sOpen ? <ChevronDown className="h-4 w-4 shrink-0 text-mutedText" /> : <ChevronRight className="h-4 w-4 shrink-0 text-mutedText" />}
                                                </button>
                                            </div>
                                            {sOpen && sIds.length > 0 && (
                                                <div className="grid gap-0.5 border-t border-border px-1 py-1">
                                                    {(s.moduleContent ?? []).map((c) => <Leaf key={c.id} c={c} />)}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                                {direct.length > 0 && (
                                    <div className="grid gap-0.5">
                                        {direct.map((c) => <Leaf key={c.id} c={c} />)}
                                    </div>
                                )}
                                {!ids.length && <p className="m-0 px-2 py-1 text-xs text-mutedText">No Pages Under This Module.</p>}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

// ── Page ────────────────────────────────────────────────────────────────────
const RoleTransactionPage = () => {
    const { getRoles } = useRoleMaster();
    const viewQuery = useRolePermissionView();

    const [roleId, setRoleId] = useState('');
    const [selected, setSelected] = useState([]);
    const [active, setActive] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState('');
    const [toDelete, setToDelete] = useState(null);
    const [togglingId, setTogglingId] = useState(null);
    const [toast, setToast] = useState(null);

    const { create, getByRoleId, delete: deleteTran, toggle } = useRoleTransaction(roleId);

    const roles = useMemo(() => listOf(getRoles.data), [getRoles.data]);
    const roleOptions = roles.map((r) => ({ value: String(r.roleid), label: r.rolename }));
    const role = roles.find((r) => String(r.roleid) === roleId) || null;

    const tree = useMemo(() => listOf(viewQuery.data), [viewQuery.data]);
    const records = useMemo(() => (roleId ? listOf(getByRoleId.data) : []), [roleId, getByRoleId.data]);
    const saved = useMemo(() => new Set(records.map((r) => r.contentid)), [records]);
    const totalPages = useMemo(() => tree.reduce((n, m) => n + (m.moduleContent ?? []).length + (m.subModulel ?? []).reduce((k, s) => k + (s.moduleContent ?? []).length, 0), 0), [tree]);

    // content id -> where it sits in the tree, for the save payload.
    const detailOf = useMemo(() => {
        const map = {};
        tree.forEach((m) => {
            (m.moduleContent ?? []).forEach((c) => {
                map[c.id] = { moduleid: m.id, modulename: m.name, submoduleid: null, submodulename: null, contentid: c.id, contentname: c.name };
            });
            (m.subModulel ?? []).forEach((s) =>
                (s.moduleContent ?? []).forEach((c) => {
                    map[c.id] = { moduleid: m.id, modulename: m.name, submoduleid: s.id, submodulename: s.name, contentid: c.id, contentname: c.name };
                })
            );
        });
        return map;
    }, [tree]);

    useEffect(() => {
        setSelected([]);
        setSearch('');
    }, [roleId]);

    const handleSave = async () => {
        if (!role || !selected.length || saving) return;
        const payload = selected
            .filter((id) => detailOf[id] && !saved.has(id))
            .map((id) => ({ roleid: Number(role.roleid), rolename: role.rolename, ...detailOf[id], active }));
        if (!payload.length) return;
        setSaving(true);
        try {
            await create.mutateAsync(payload);
            setToast({ type: 'success', message: `${payload.length} Page${payload.length > 1 ? 's' : ''} Given To ${role.rolename}.` });
            setSelected([]);
        } catch (e) {
            setToast({ type: 'error', message: e?.message || 'Could Not Save The Pages.' });
        } finally {
            setSaving(false);
        }
    };

    const handleToggle = (row) => {
        setTogglingId(row.sno);
        toggle.mutate(row.sno, {
            onSuccess: () => setToast({ type: 'success', message: `${titleOf(row.contentname)} ${isOn(row.active) ? 'Switched Off' : 'Switched On'}.` }),
            onError: (e) => setToast({ type: 'error', message: e?.message || 'Could Not Change The Status.' }),
            onSettled: () => setTogglingId(null),
        });
    };

    const confirmDelete = () => {
        if (!toDelete) return;
        deleteTran.mutate(toDelete.sno, {
            onSuccess: () => {
                setToast({ type: 'success', message: 'Page Removed From The Role.' });
                setToDelete(null);
            },
            onError: (e) => {
                setToast({ type: 'error', message: e?.message || 'Could Not Remove The Page.' });
                setToDelete(null);
            },
        });
    };

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return records
            .filter((r) => !q || [r.contentname, r.modulename, r.submodulename].some((v) => v && (titleOf(v).toLowerCase().includes(q) || v.toLowerCase().includes(q))))
            .map((r, i) => ({ ...r, rowNo: i + 1 }));
    }, [records, search]);
    const activeCount = records.filter((r) => isOn(r.active)).length;

    const headers = [
        { key: 'rowNo', label: 'S.No', align: 'center' },
        { key: 'contentname', label: 'Page' },
        { key: 'modulename', label: 'Module' },
        { key: 'submodulename', label: 'Sub Module' },
        { key: 'active', label: 'Status', align: 'center' },
        { key: 'actions', label: 'Actions', align: 'center' },
    ];

    const renderCell = (key, row) => {
        switch (key) {
            case 'rowNo':
                return <span className="text-mutedText">{row.rowNo}</span>;
            case 'contentname':
                return <span className="block max-w-[220px] truncate font-medium" title={row.contentname}>{titleOf(row.contentname)}</span>;
            case 'modulename':
                return <Badge tone="primary">{titleOf(row.modulename)}</Badge>;
            case 'submodulename':
                return row.submodulename ? <Badge tone="info">{titleOf(row.submodulename)}</Badge> : <span className="text-mutedText">—</span>;
            case 'active':
                return (
                    <button
                        type="button"
                        title={isOn(row.active) ? 'Click To Switch Off' : 'Click To Switch On'}
                        disabled={togglingId === row.sno}
                        onClick={() => handleToggle(row)}
                        className="border-0 bg-transparent p-0 disabled:opacity-50"
                    >
                        {isOn(row.active) ? <Badge tone="success" dot>Active</Badge> : <Badge tone="neutral" dot>Inactive</Badge>}
                    </button>
                );
            case 'actions':
                return (
                    <div className="flex justify-center">
                        <Button variant="danger-ghost" size="icon" title="Remove" aria-label="Remove" onClick={() => setToDelete(row)} icon={<Trash2 className="h-4 w-4" />} />
                    </div>
                );
            default:
                return row[key] ?? '—';
        }
    };

    return (
        <FormPage
            title="Role Transaction"
            subtitle="Pick A Role And Tick The Pages It Can Open."
            icon={KeyRound}
            badge={
                role ? (
                    <>
                        <Badge tone="primary">{records.length} Of {totalPages} Pages</Badge>
                        <Badge tone="success">{activeCount} Active</Badge>
                    </>
                ) : (
                    <Badge tone="neutral">{roles.length} Roles</Badge>
                )
            }
            className="!max-w-none"
        >
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>

            <section className="rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                <div className="grid gap-[12px] sm:grid-cols-[minmax(0,320px)_1fr] sm:items-end">
                    <FormField label="Role" htmlFor="rt-role" required>
                        <SearchSelect
                            id="rt-role"
                            autoFocus
                            options={roleOptions}
                            value={roleId}
                            onChange={(v) => setRoleId(v ? String(v) : '')}
                            placeholder="Search Roles"
                            emptyText="No Roles Found"
                            loading={getRoles.isLoading}
                            disabled={saving}
                            icon={Shield}
                        />
                    </FormField>
                    <p className="m-0 pb-2 text-xs text-mutedText">
                        {role ? `${role.rolename} Has ${records.length} Page${records.length === 1 ? '' : 's'}. Tick More Below And Save.` : 'Pick A Role To See And Change Its Pages.'}
                    </p>
                </div>
            </section>

            {role && (
                <div className="grid gap-[16px] xl:grid-cols-[minmax(0,420px)_1fr]">
                    <section className="flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                        <div className="mb-[12px] flex items-start justify-between gap-2">
                            <div className="min-w-0">
                                <h2 className="m-0 text-sm font-semibold text-primaryText">Give Pages</h2>
                                <p className="m-0 mt-0.5 text-xs text-mutedText">Saved Pages Are Locked. Tick A Module To Take All Its Pages.</p>
                            </div>
                            {selected.length > 0 && <Badge tone="primary">{selected.length} New</Badge>}
                        </div>
                        <div className="max-h-[520px] min-h-0 flex-1 overflow-y-auto pr-0.5">
                            {viewQuery.isLoading ? (
                                <p className="m-0 py-[16px] text-center text-xs text-mutedText">Loading Pages…</p>
                            ) : (
                                <PermissionTree tree={tree} selected={selected} saved={saved} onChange={setSelected} disabled={saving || getByRoleId.isLoading} />
                            )}
                        </div>
                        <div className="mt-[12px] space-y-2 border-t border-border pt-[12px]">
                            <ToggleField
                                label="Active"
                                description={active ? 'The New Pages Work Right Away.' : 'The New Pages Are Saved Switched Off.'}
                                checked={active}
                                onChange={setActive}
                                disabled={saving}
                            />
                            <div className="flex justify-end gap-2">
                                <Button variant="outline" size="sm" onClick={() => setSelected([])} disabled={saving || !selected.length} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                                    Clear
                                </Button>
                                <Button size="sm" onClick={handleSave} loading={saving} disabled={!selected.length} icon={<Save className="h-4 w-4" />}>
                                    {saving ? 'Saving…' : selected.length ? `Save ${selected.length} Page${selected.length > 1 ? 's' : ''}` : 'Save Pages'}
                                </Button>
                            </div>
                        </div>
                    </section>

                    <section className="min-w-0 rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                        <div className="mb-[12px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <h2 className="m-0 flex items-center gap-1.5 text-sm font-semibold text-primaryText">
                                    <FileText className="h-4 w-4 text-[var(--primary-color)]" />
                                    Pages Of {role.rolename}
                                </h2>
                                <p className="m-0 mt-0.5 text-xs text-mutedText">Click A Status To Switch It On Or Off.</p>
                            </div>
                            <SearchInput value={search} onChange={setSearch} placeholder="Search Page Or Module" className="w-full sm:w-[240px]" />
                        </div>
                        <AdvancedTable
                            headers={headers}
                            data={rows}
                            isLoading={getByRoleId.isLoading}
                            isError={getByRoleId.isError}
                            error={getByRoleId.error}
                            onRetry={getByRoleId.refetch}
                            renderCell={renderCell}
                            actionColumn="actions"
                            emptyMessage={search ? 'No Pages Match.' : 'This Role Has No Pages Yet.'}
                        />
                    </section>
                </div>
            )}

            <Modal
                open={!!toDelete}
                onClose={() => !deleteTran.isPending && setToDelete(null)}
                dismissible={!deleteTran.isPending}
                size="sm"
                title="Remove This Page From The Role?"
                footer={
                    <div className="flex w-full justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setToDelete(null)} disabled={deleteTran.isPending}>
                            Cancel
                        </Button>
                        <Button variant="danger" size="sm" autoFocus loading={deleteTran.isPending} onClick={confirmDelete} icon={<Trash2 className="h-3.5 w-3.5" />}>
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
                        <p className="m-0 font-medium text-primaryText">
                            {toDelete && `${role?.rolename} → ${titleOf(toDelete.contentname)}`}
                        </p>
                        <p className="m-0 mt-1 text-xs text-mutedText">Users With This Role Can No Longer Open It. Switching It Off Keeps It For Later.</p>
                    </div>
                </div>
            </Modal>
        </FormPage>
    );
};

export default RoleTransactionPage;
