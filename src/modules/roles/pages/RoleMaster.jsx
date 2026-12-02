// Role Master: the list of roles, with add / edit in a right-side drawer.
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Pencil, Plus, RotateCcw, Save, ShieldCheck, Shield, Trash2, TriangleAlert, X } from 'lucide-react';
import { useRoleMaster } from '../hooks/useRoleMaster';
import AdvancedTable from '../../../components/ui/ResponsiveTable';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { ReportExporter, ReportExportButtons, makeReportColumns } from '../../../components/report';
import {
    FormAlert, FormField, FormPage, FormSection, FormShell, SearchInput, TextInput, ToggleField, useEnterToNext,
} from '../../../components/form';

const FORM_ID = 'role-master-form';
const listOf = (res) => (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []);
const isActive = (v) => v === true || v === 'Y' || v === 'y';

const REPORT_COLUMNS = makeReportColumns([
    { id: 'sno', label: 'S.No', render: 'number' },
    { id: 'rolename', label: 'Role Name' },
    { id: 'status', label: 'Status' },
]);

const RoleDrawer = ({ open, role, roles, onClose, onSaved }) => {
    const { createRole, updateRole } = useRoleMaster();
    const enterNav = useEnterToNext();
    const isEdit = !!role;
    const saving = createRole.isPending || updateRole.isPending;

    const [name, setName] = useState('');
    const [active, setActive] = useState(true);
    const [error, setError] = useState('');

    const fill = () => {
        setName(role?.rolename || '');
        setActive(role ? isActive(role.active) : true);
        setError('');
    };
    useEffect(() => {
        if (open) fill();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, role]);

    const trimmed = name.trim();
    const taken = !!trimmed && roles.some((r) => r.roleid !== role?.roleid && String(r.rolename || '').trim().toLowerCase() === trimmed.toLowerCase());

    const handleSubmit = (e) => {
        e?.preventDefault?.();
        if (saving) return;
        setError('');
        if (!trimmed) return setError('Enter The Role Name.');
        if (trimmed.length < 3) return setError('The Role Name Needs At Least 3 Characters.');
        if (taken) return setError('This Role Already Exists.');

        const data = { rolename: trimmed, active: active ? 'Y' : 'N' };
        const cbs = {
            onSuccess: () => onSaved?.(isEdit ? 'Role Updated.' : `Role ${trimmed} Created.`),
            onError: (err) => setError(err?.message || 'Could Not Save The Role.'),
        };
        if (isEdit) updateRole.mutate({ id: role.roleid, data }, cbs);
        else createRole.mutate(data, cbs);
    };

    return (
        <FormShell
            variant="drawer"
            open={open}
            onClose={() => !saving && onClose?.()}
            busy={saving}
            size="md"
            title={isEdit ? 'Edit Role' : 'Add Role'}
            subtitle="A Role Groups The Pages A User Can Open."
            icon={ShieldCheck}
            formId={FORM_ID}
            onSubmit={handleSubmit}
            onKeyDown={enterNav}
            left={
                <>
                    <Button variant="outline" size="sm" onClick={fill} disabled={saving} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                        {isEdit ? 'Reset' : 'Clear'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onClose} disabled={saving} icon={<X className="h-3.5 w-3.5" />}>
                        Cancel
                    </Button>
                </>
            }
            submit={
                <Button type="submit" form={FORM_ID} size="sm" loading={saving} icon={<Save className="h-4 w-4" />}>
                    {saving ? 'Saving…' : isEdit ? 'Update Role' : 'Create Role'}
                </Button>
            }
        >
            {error && (
                <FormAlert type="error" onClose={() => setError('')}>
                    {error}
                </FormAlert>
            )}
            <FormSection icon={Shield} title="Role" subtitle="Pages For The Role Are Set In Role Transaction.">
                <FormField label="Role Name" htmlFor="rm-name" required error={taken ? 'This Role Already Exists.' : undefined} hint="At Least 3 Characters.">
                    <TextInput id="rm-name" icon={Shield} autoFocus autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} placeholder="E.g. Billing Staff" disabled={saving} invalid={taken} />
                </FormField>
                <ToggleField
                    label="Active"
                    description={active ? 'Users With This Role Can Sign In.' : 'The Role Is Switched Off.'}
                    checked={active}
                    onChange={setActive}
                    disabled={saving}
                />
            </FormSection>
        </FormShell>
    );
};

const ManageRoleMaster = () => {
    const { getRoles, deleteRole } = useRoleMaster();
    const { isLoading, isError, error, refetch } = getRoles;

    const [search, setSearch] = useState('');
    const [drawer, setDrawer] = useState({ open: false, role: null });
    const [toDelete, setToDelete] = useState(null);
    const [reportOpen, setReportOpen] = useState(false);
    const [toast, setToast] = useState(null);

    const roles = useMemo(() => listOf(getRoles.data), [getRoles.data]);
    const activeCount = roles.filter((r) => isActive(r.active)).length;

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return roles.filter((r) => !q || String(r.rolename ?? '').toLowerCase().includes(q)).map((r, i) => ({ ...r, sno: i + 1 }));
    }, [roles, search]);

    const confirmDelete = () => {
        if (!toDelete) return;
        deleteRole.mutate(toDelete.roleid, {
            onSuccess: () => {
                setToast({ type: 'success', message: 'Role Deleted.' });
                setToDelete(null);
            },
            onError: (err) => {
                setToast({ type: 'error', message: err?.message || 'Could Not Delete The Role.' });
                setToDelete(null);
            },
        });
    };

    const headers = [
        { key: 'sno', label: 'S.No', align: 'center' },
        { key: 'rolename', label: 'Role Name' },
        { key: 'active', label: 'Status', align: 'center' },
        { key: 'actions', label: 'Actions', align: 'center' },
    ];

    const renderCell = (key, row) => {
        switch (key) {
            case 'sno':
                return <span className="text-mutedText">{row.sno}</span>;
            case 'rolename':
                return <span className="block max-w-[320px] truncate font-medium" title={row.rolename}>{row.rolename || '—'}</span>;
            case 'active':
                return isActive(row.active) ? <Badge tone="success" dot>Active</Badge> : <Badge tone="neutral" dot>Inactive</Badge>;
            case 'actions':
                return (
                    <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="icon" title="Edit" aria-label="Edit" onClick={() => setDrawer({ open: true, role: row })} icon={<Pencil className="h-4 w-4" />} />
                        <Button variant="danger-ghost" size="icon" title="Delete" aria-label="Delete" onClick={() => setToDelete(row)} icon={<Trash2 className="h-4 w-4" />} />
                    </div>
                );
            default:
                return row[key] ?? '—';
        }
    };

    const reportRows = rows.map((r) => ({ sno: r.sno, rolename: r.rolename, status: isActive(r.active) ? 'Active' : 'Inactive' }));

    return (
        <FormPage
            title="Role Master"
            subtitle="The Roles You Give To Admin Users."
            icon={ShieldCheck}
            badge={
                <>
                    <Badge tone="primary">{roles.length} Roles</Badge>
                    <Badge tone="success">{activeCount} Active</Badge>
                </>
            }
            actions={
                <>
                    <ReportExportButtons onOpen={() => setReportOpen(true)} disabled={isLoading || !rows.length} />
                    <Button size="sm" onClick={() => setDrawer({ open: true, role: null })} icon={<Plus className="h-4 w-4" />}>
                        Add Role
                    </Button>
                </>
            }
            className="!max-w-none"
        >
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>

            <section className="rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                <div className="mb-[12px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h2 className="m-0 text-sm font-semibold text-primaryText">Roles</h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">
                            {rows.length === roles.length ? `${roles.length} Roles` : `Showing ${rows.length} Of ${roles.length}`}
                        </p>
                    </div>
                    <SearchInput value={search} onChange={setSearch} placeholder="Search Role Name" className="w-full sm:w-[260px]" />
                </div>
                <AdvancedTable
                    headers={headers}
                    data={rows}
                    isLoading={isLoading}
                    isError={isError}
                    error={error}
                    onRetry={refetch}
                    renderCell={renderCell}
                    actionColumn="actions"
                    emptyMessage={search ? 'No Roles Match.' : 'No Roles Yet.'}
                />
            </section>

            <RoleDrawer
                open={drawer.open}
                role={drawer.role}
                roles={roles}
                onClose={() => setDrawer((d) => ({ ...d, open: false }))}
                onSaved={(msg) => {
                    setDrawer((d) => ({ ...d, open: false }));
                    setToast({ type: 'success', message: msg });
                }}
            />

            <Modal
                open={!!toDelete}
                onClose={() => !deleteRole.isPending && setToDelete(null)}
                dismissible={!deleteRole.isPending}
                size="sm"
                title="Delete This Role?"
                footer={
                    <div className="flex w-full justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setToDelete(null)} disabled={deleteRole.isPending}>
                            Cancel
                        </Button>
                        <Button variant="danger" size="sm" autoFocus loading={deleteRole.isPending} onClick={confirmDelete} icon={<Trash2 className="h-3.5 w-3.5" />}>
                            Delete
                        </Button>
                    </div>
                }
            >
                <div className="flex items-start gap-[12px]">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)]">
                        <TriangleAlert className="h-4 w-4" />
                    </span>
                    <div className="text-sm">
                        <p className="m-0 font-medium text-primaryText">{toDelete?.rolename}</p>
                        <p className="m-0 mt-1 text-xs text-mutedText">Users Mapped To This Role Lose Its Pages. This Cannot Be Undone.</p>
                    </div>
                </div>
            </Modal>

            <ReportExporter open={reportOpen} onClose={() => setReportOpen(false)} label="Role Master" subtitle={search ? `Search: "${search}"` : ''} columns={REPORT_COLUMNS} rows={reportRows} />
        </FormPage>
    );
};

export default ManageRoleMaster;
