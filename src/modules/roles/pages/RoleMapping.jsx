// Role Mapping: which role each admin user has. List, with add / edit in a right-side drawer.
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Link2, Pencil, Plus, RotateCcw, Save, Shield, Trash2, TriangleAlert, User, UserCheck, X } from 'lucide-react';
import { useRoleMapping } from '../hooks/useRoleMapping';
import { useRoleMaster } from '../hooks/useRoleMaster';
import { useEmployees } from '../hooks/useEmployees';
import AdvancedTable from '../../../components/ui/ResponsiveTable';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import {
    FormAlert, FormField, FormPage, FormSection, FormShell, SearchInput, SearchSelect, useEnterToNext,
} from '../../../components/form';

const FORM_ID = 'role-mapping-form';
const listOf = (res) => (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []);
const EMPTY = { userId: '', roleId: '' };

const MappingDrawer = ({ open, mapping, mappings, userOptions, roleOptions, usersLoading, rolesLoading, onClose, onSaved }) => {
    const { createRoleMapping, updateRoleMapping } = useRoleMapping();
    const enterNav = useEnterToNext();
    const isEdit = !!mapping;
    const saving = createRoleMapping.isPending || updateRoleMapping.isPending;

    const [form, setForm] = useState(EMPTY);
    const [error, setError] = useState('');

    const fill = () => {
        setForm(mapping ? { userId: String(mapping.userId ?? ''), roleId: String(mapping.roleId ?? '') } : EMPTY);
        setError('');
    };
    useEffect(() => {
        if (open) fill();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, mapping]);

    // A user can hold one role only.
    const existing = form.userId ? mappings.find((m) => String(m.userId) === form.userId && m.id !== mapping?.id) : null;

    const handleSubmit = (e) => {
        e?.preventDefault?.();
        if (saving) return;
        setError('');
        if (!form.userId) return setError('Select The User.');
        if (!form.roleId) return setError('Select The Role.');
        if (existing) return setError(`This User Already Has ${existing.roleName ? `The Role ${existing.roleName}` : 'A Role'}. Edit That Row Instead.`);

        const cbs = {
            onSuccess: () => onSaved?.(isEdit ? 'Role Mapping Updated.' : 'Role Mapping Saved.'),
            onError: (err) => setError(err?.message || 'Could Not Save The Role Mapping.'),
        };
        if (isEdit) updateRoleMapping.mutate({ id: mapping.id, data: form }, cbs);
        else createRoleMapping.mutate(form, cbs);
    };

    return (
        <FormShell
            variant="drawer"
            open={open}
            onClose={() => !saving && onClose?.()}
            busy={saving}
            size="md"
            title={isEdit ? 'Change Role' : 'Map A Role'}
            subtitle="Give An Admin User One Role."
            icon={Link2}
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
                    {saving ? 'Saving…' : isEdit ? 'Update Mapping' : 'Save Mapping'}
                </Button>
            }
        >
            {error && (
                <FormAlert type="error" onClose={() => setError('')}>
                    {error}
                </FormAlert>
            )}
            <FormSection icon={UserCheck} title="User And Role" subtitle="The User Sees Only The Pages Of This Role.">
                <FormField
                    label="User"
                    htmlFor="rmap-user"
                    required
                    error={existing ? `Already Mapped To ${existing.roleName || 'A Role'}.` : undefined}
                    hint={isEdit ? 'The User Cannot Be Changed Here.' : undefined}
                >
                    <SearchSelect
                        id="rmap-user"
                        autoFocus={!isEdit}
                        options={userOptions}
                        value={form.userId}
                        onChange={(v) => setForm((p) => ({ ...p, userId: v ? String(v) : '' }))}
                        placeholder="Search Users"
                        emptyText="No Users Found"
                        loading={usersLoading}
                        disabled={saving || isEdit}
                        invalid={!!existing}
                        icon={User}
                        renderOption={(o) => (
                            <span className="flex items-center gap-2">
                                <span className="truncate">{o.label}</span>
                                {o.mappedRole && <span className="ml-auto shrink-0 text-[11px] text-mutedText">{o.mappedRole}</span>}
                            </span>
                        )}
                    />
                </FormField>
                <FormField label="Role" htmlFor="rmap-role" required>
                    <SearchSelect
                        id="rmap-role"
                        autoFocus={isEdit}
                        options={roleOptions}
                        value={form.roleId}
                        onChange={(v) => setForm((p) => ({ ...p, roleId: v ? String(v) : '' }))}
                        placeholder="Search Roles"
                        emptyText="No Roles Found"
                        loading={rolesLoading}
                        disabled={saving}
                        icon={Shield}
                    />
                </FormField>
            </FormSection>
        </FormShell>
    );
};

const RoleMapping = () => {
    const { getRoleMappings, deleteRoleMapping } = useRoleMapping();
    const { getRoles } = useRoleMaster();
    const { getAll: employees, getLoading: usersLoading } = useEmployees();
    const { isLoading, isError, error, refetch } = getRoleMappings;

    const [search, setSearch] = useState('');
    const [drawer, setDrawer] = useState({ open: false, mapping: null });
    const [toDelete, setToDelete] = useState(null);
    const [toast, setToast] = useState(null);

    const mappings = useMemo(() => listOf(getRoleMappings.data), [getRoleMappings.data]);
    const users = useMemo(() => listOf(employees.data), [employees.data]);

    const userOptions = useMemo(() => {
        const roleOf = new Map(mappings.map((m) => [String(m.userId), m.roleName]));
        return users.map((u) => ({ value: String(u.id), label: u.name, mappedRole: roleOf.get(String(u.id)) }));
    }, [users, mappings]);

    const roleOptions = useMemo(
        () => listOf(getRoles.data).map((r) => ({ value: String(r.roleid ?? r.id), label: r.rolename ?? r.roleName })),
        [getRoles.data]
    );

    const unmapped = users.filter((u) => !mappings.some((m) => String(m.userId) === String(u.id))).length;

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return mappings
            .filter((m) => !q || [m.userName, m.roleName].some((v) => String(v ?? '').toLowerCase().includes(q)))
            .map((m, i) => ({ ...m, sno: i + 1 }));
    }, [mappings, search]);

    const confirmDelete = () => {
        if (!toDelete) return;
        deleteRoleMapping.mutate(toDelete.id, {
            onSuccess: () => {
                setToast({ type: 'success', message: 'Role Mapping Removed.' });
                setToDelete(null);
            },
            onError: (err) => {
                setToast({ type: 'error', message: err?.message || 'Could Not Remove The Role Mapping.' });
                setToDelete(null);
            },
        });
    };

    const headers = [
        { key: 'sno', label: 'S.No', align: 'center' },
        { key: 'userName', label: 'User' },
        { key: 'roleName', label: 'Role' },
        { key: 'actions', label: 'Actions', align: 'center' },
    ];

    const renderCell = (key, row) => {
        switch (key) {
            case 'sno':
                return <span className="text-mutedText">{row.sno}</span>;
            case 'userName':
                return <span className="block max-w-[260px] truncate font-medium" title={row.userName}>{row.userName || '—'}</span>;
            case 'roleName':
                return row.roleName ? <Badge tone="primary">{row.roleName}</Badge> : '—';
            case 'actions':
                return (
                    <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="icon" title="Change Role" aria-label="Change Role" onClick={() => setDrawer({ open: true, mapping: row })} icon={<Pencil className="h-4 w-4" />} />
                        <Button variant="danger-ghost" size="icon" title="Remove" aria-label="Remove" onClick={() => setToDelete(row)} icon={<Trash2 className="h-4 w-4" />} />
                    </div>
                );
            default:
                return row[key] ?? '—';
        }
    };

    return (
        <FormPage
            title="Role Mapping"
            subtitle="Which Role Each Admin User Has."
            icon={Link2}
            badge={
                <>
                    <Badge tone="primary">{mappings.length} Mapped</Badge>
                    {unmapped > 0 && <Badge tone="warning">{unmapped} Without A Role</Badge>}
                </>
            }
            actions={
                <Button size="sm" onClick={() => setDrawer({ open: true, mapping: null })} icon={<Plus className="h-4 w-4" />}>
                    Map A Role
                </Button>
            }
            className="!max-w-none"
        >
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>

            <section className="rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                <div className="mb-[12px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h2 className="m-0 text-sm font-semibold text-primaryText">Mapped Users</h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">
                            {rows.length === mappings.length ? `${mappings.length} Users` : `Showing ${rows.length} Of ${mappings.length}`}
                        </p>
                    </div>
                    <SearchInput value={search} onChange={setSearch} placeholder="Search User Or Role" className="w-full sm:w-[260px]" />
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
                    emptyMessage={search ? 'No Mappings Match.' : 'No Users Mapped Yet.'}
                />
            </section>

            <MappingDrawer
                open={drawer.open}
                mapping={drawer.mapping}
                mappings={mappings}
                userOptions={userOptions}
                roleOptions={roleOptions}
                usersLoading={usersLoading}
                rolesLoading={getRoles.isLoading}
                onClose={() => setDrawer((d) => ({ ...d, open: false }))}
                onSaved={(msg) => {
                    setDrawer((d) => ({ ...d, open: false }));
                    setToast({ type: 'success', message: msg });
                }}
            />

            <Modal
                open={!!toDelete}
                onClose={() => !deleteRoleMapping.isPending && setToDelete(null)}
                dismissible={!deleteRoleMapping.isPending}
                size="sm"
                title="Remove This Role Mapping?"
                footer={
                    <div className="flex w-full justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setToDelete(null)} disabled={deleteRoleMapping.isPending}>
                            Cancel
                        </Button>
                        <Button variant="danger" size="sm" autoFocus loading={deleteRoleMapping.isPending} onClick={confirmDelete} icon={<Trash2 className="h-3.5 w-3.5" />}>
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
                            {toDelete?.userName} → {toDelete?.roleName}
                        </p>
                        <p className="m-0 mt-1 text-xs text-mutedText">The User Is Left Without A Role Until You Map One Again.</p>
                    </div>
                </div>
            </Modal>
        </FormPage>
    );
};

export default RoleMapping;
