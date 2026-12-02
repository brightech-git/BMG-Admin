// User Master: the admin users list, with Add User in a right-side drawer.
// The backend has no working update or delete for users yet, so the list is read-only.
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, KeyRound, Plus, RotateCcw, Save, User, UserCog, Users, X } from 'lucide-react';
import { useEmployees } from '../hooks/useEmployees';
import AdvancedTable from '../../../components/ui/ResponsiveTable';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Toast } from '../../../components/ui/Toast';
import { ReportExporter, ReportExportButtons, makeReportColumns } from '../../../components/report';
import {
    FormAlert, FormField, FormPage, FormSection, FormShell, SearchInput, TextInput, ToggleField, useEnterToNext,
} from '../../../components/form';

const FORM_ID = 'user-master-form';
const EMPTY = { name: '', password: '', active: true };

const listOf = (res) => (Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []);
const isActive = (v) => v === true || v === 'Y' || v === 'y';

const REPORT_COLUMNS = makeReportColumns([
    { id: 'sno', label: 'S.No', render: 'number' },
    { id: 'name', label: 'User Name' },
    { id: 'roleName', label: 'Role' },
    { id: 'status', label: 'Status' },
]);

const AddUserDrawer = ({ open, users, onClose, onSaved }) => {
    const { create, creating } = useEmployees();
    const enterNav = useEnterToNext();
    const [form, setForm] = useState(EMPTY);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');

    const reset = () => {
        setForm(EMPTY);
        setShowPassword(false);
        setError('');
    };
    useEffect(() => {
        if (open) reset();
    }, [open]);

    const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));
    const name = form.name.trim();
    const nameTaken = !!name && users.some((u) => String(u.name || '').trim().toLowerCase() === name.toLowerCase());
    const passwordShort = !!form.password && form.password.length < 6;

    const handleSubmit = (e) => {
        e?.preventDefault?.();
        if (creating) return;
        setError('');
        if (!name) return setError('Enter The User Name.');
        if (name.length < 3) return setError('The User Name Needs At Least 3 Characters.');
        if (nameTaken) return setError('This User Name Is Already Taken.');
        if (!form.password) return setError('Enter A Password.');
        if (passwordShort) return setError('The Password Needs At Least 6 Characters.');

        create(
            { name, password: form.password, active: form.active ? 'Y' : 'N' },
            {
                onSuccess: () => onSaved?.(`User ${name} Created.`),
                onError: (err) => setError(err?.message || 'Could Not Create The User.'),
            }
        );
    };

    return (
        <FormShell
            variant="drawer"
            open={open}
            onClose={() => !creating && onClose?.()}
            busy={creating}
            size="md"
            title="Add User"
            subtitle="A Login For The Admin Panel. Give It A Role In Role Mapping."
            icon={UserCog}
            formId={FORM_ID}
            onSubmit={handleSubmit}
            onKeyDown={enterNav}
            left={
                <>
                    <Button variant="outline" size="sm" onClick={reset} disabled={creating} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                        Clear
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onClose} disabled={creating} icon={<X className="h-3.5 w-3.5" />}>
                        Cancel
                    </Button>
                </>
            }
            submit={
                <Button type="submit" form={FORM_ID} size="sm" loading={creating} icon={<Save className="h-4 w-4" />}>
                    {creating ? 'Saving…' : 'Create User'}
                </Button>
            }
        >
            {error && (
                <FormAlert type="error" onClose={() => setError('')}>
                    {error}
                </FormAlert>
            )}
            <FormSection icon={User} title="Login Details" subtitle="The User Signs In With These.">
                <FormField label="User Name" htmlFor="um-name" required error={nameTaken ? 'This Name Is Already Taken.' : undefined} hint="At Least 3 Characters.">
                    <TextInput id="um-name" icon={User} autoFocus autoComplete="off" value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="E.g. Ramesh" disabled={creating} invalid={nameTaken} />
                </FormField>
                <FormField label="Password" htmlFor="um-pass" required error={passwordShort ? 'At Least 6 Characters.' : undefined} hint="At Least 6 Characters.">
                    <div className="relative">
                        <TextInput
                            id="um-pass"
                            icon={KeyRound}
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={form.password}
                            onChange={(e) => setField('password', e.target.value)}
                            placeholder="Password"
                            disabled={creating}
                            invalid={passwordShort}
                            className="!pr-10"
                        />
                        <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setShowPassword((s) => !s)}
                            aria-label={showPassword ? 'Hide Password' : 'Show Password'}
                            title={showPassword ? 'Hide Password' : 'Show Password'}
                            className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md border-0 bg-transparent p-0 text-mutedText hover:bg-surface-muted hover:text-primaryText"
                        >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>
                </FormField>
                <ToggleField
                    label="Active"
                    description={form.active ? 'The User Can Sign In.' : 'The User Cannot Sign In.'}
                    checked={form.active}
                    onChange={(v) => setField('active', v)}
                    disabled={creating}
                />
            </FormSection>
        </FormShell>
    );
};

const ManageUserMaster = () => {
    const { getAll, refresh } = useEmployees();
    const { isLoading, isError, error } = getAll;

    const [search, setSearch] = useState('');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [reportOpen, setReportOpen] = useState(false);
    const [toast, setToast] = useState(null);

    const users = useMemo(() => listOf(getAll.data), [getAll.data]);
    const activeCount = users.filter((u) => isActive(u.active)).length;

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return users
            .filter((u) => !q || [u.name, u.roleName].some((v) => String(v ?? '').toLowerCase().includes(q)))
            .map((u, i) => ({ ...u, sno: i + 1 }));
    }, [users, search]);

    const headers = [
        { key: 'sno', label: 'S.No', align: 'center' },
        { key: 'name', label: 'User Name' },
        { key: 'roleName', label: 'Role' },
        { key: 'active', label: 'Status', align: 'center' },
    ];

    const renderCell = (key, row) => {
        switch (key) {
            case 'sno':
                return <span className="text-mutedText">{row.sno}</span>;
            case 'name':
                return <span className="block max-w-[260px] truncate font-medium" title={row.name}>{row.name || '—'}</span>;
            case 'roleName':
                return row.roleName ? <Badge tone="primary">{row.roleName}</Badge> : <span className="text-xs text-mutedText">No Role Yet</span>;
            case 'active':
                return isActive(row.active) ? <Badge tone="success" dot>Active</Badge> : <Badge tone="neutral" dot>Inactive</Badge>;
            default:
                return row[key] ?? '—';
        }
    };

    const reportRows = rows.map((r) => ({ sno: r.sno, name: r.name, roleName: r.roleName || '', status: isActive(r.active) ? 'Active' : 'Inactive' }));

    return (
        <FormPage
            title="User Master"
            subtitle="The People Who Can Sign In To The Admin Panel."
            icon={Users}
            badge={
                <>
                    <Badge tone="primary">{users.length} Users</Badge>
                    <Badge tone="success">{activeCount} Active</Badge>
                </>
            }
            actions={
                <>
                    <ReportExportButtons onOpen={() => setReportOpen(true)} disabled={isLoading || !rows.length} />
                    <Button size="sm" onClick={() => setDrawerOpen(true)} icon={<Plus className="h-4 w-4" />}>
                        Add User
                    </Button>
                </>
            }
            className="!max-w-none"
        >
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>

            <section className="rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                <div className="mb-[12px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h2 className="m-0 text-sm font-semibold text-primaryText">Users</h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">
                            {rows.length === users.length ? `${users.length} Users` : `Showing ${rows.length} Of ${users.length}`}
                        </p>
                    </div>
                    <SearchInput value={search} onChange={setSearch} placeholder="Search Name Or Role" className="w-full sm:w-[260px]" />
                </div>
                <AdvancedTable
                    headers={headers}
                    data={rows}
                    isLoading={isLoading}
                    isError={isError}
                    error={error}
                    onRetry={refresh}
                    renderCell={renderCell}
                    emptyMessage={search ? 'No Users Match.' : 'No Users Yet.'}
                />
            </section>

            <AddUserDrawer
                open={drawerOpen}
                users={users}
                onClose={() => setDrawerOpen(false)}
                onSaved={(msg) => {
                    setDrawerOpen(false);
                    refresh();
                    setToast({ type: 'success', message: msg });
                }}
            />

            <ReportExporter open={reportOpen} onClose={() => setReportOpen(false)} label="User Master" subtitle={search ? `Search: "${search}"` : ''} columns={REPORT_COLUMNS} rows={reportRows} />
        </FormPage>
    );
};

export default ManageUserMaster;
