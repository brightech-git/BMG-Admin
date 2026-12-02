// Manage filter content: the list, with add / edit in a right-side drawer.
import { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Pencil, Plus, SlidersHorizontal, Trash2, TriangleAlert } from 'lucide-react';
import { useGetAllFilterContents, useDeleteFilterContent } from '../../../hooks/useFilterContent';
import AdvancedTable from '../../../components/ui/ResponsiveTable';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { FormPage, SearchInput, SelectInput } from '../../../components/form';
import FilterContentForm from '../components/FilterContentForm';

const displayValueOf = (c) => {
    if (c.isRange) {
        const step = c.step ? ` (Step ${c.step})` : '';
        return `${c.min ?? '?'} – ${c.max ?? '?'}${step}`;
    }
    return c.filterValue || '—';
};

const ManageFilterContent = () => {
    const { data, isLoading, isError, error, refetch } = useGetAllFilterContents();
    const deleteMutation = useDeleteFilterContent();

    const [search, setSearch] = useState('');
    const [keyFilter, setKeyFilter] = useState('');
    const [drawer, setDrawer] = useState({ open: false, row: null });
    const [toDelete, setToDelete] = useState(null);
    const [toast, setToast] = useState(null);

    const contents = useMemo(() => (Array.isArray(data?.filters) ? data.filters : Array.isArray(data?.data) ? data.data : []), [data]);

    const keyOptions = useMemo(() => {
        const keys = [...new Set(contents.map((c) => c.filterKey).filter(Boolean))].sort();
        return [{ value: '', label: 'All Keys' }, ...keys.map((k) => ({ value: k, label: k }))];
    }, [contents]);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return contents
            .filter((c) => !keyFilter || c.filterKey === keyFilter)
            .filter((c) => !q || [c.filterKey, c.filterTitle, c.filterValue].some((v) => String(v ?? '').toLowerCase().includes(q)))
            .map((c, i) => ({ ...c, sno: i + 1, displayValue: displayValueOf(c) }));
    }, [contents, search, keyFilter]);

    const activeCount = contents.filter((c) => c.isActive).length;

    const confirmDelete = () => {
        if (!toDelete) return;
        deleteMutation.mutate(toDelete.id, {
            onSuccess: () => {
                setToast({ type: 'success', message: 'Filter Content Deleted.' });
                setToDelete(null);
                refetch();
            },
            onError: () => {
                setToast({ type: 'error', message: 'Could Not Delete The Filter Content.' });
                setToDelete(null);
            },
        });
    };

    const headers = [
        { key: 'sno', label: 'S.No', align: 'center' },
        { key: 'filterKey', label: 'Filter Key' },
        { key: 'filterTitle', label: 'Filter Title' },
        { key: 'displayValue', label: 'Value / Range' },
        { key: 'displayOrder', label: 'Order', align: 'center' },
        { key: 'isActive', label: 'Status', align: 'center' },
        { key: 'actions', label: 'Actions', align: 'center' },
    ];

    const renderCell = (key, row) => {
        switch (key) {
            case 'sno':
                return <span className="text-mutedText">{row.sno}</span>;
            case 'filterKey':
                return <span className="font-mono text-secondaryText">{row.filterKey || '—'}</span>;
            case 'filterTitle':
                return <span className="block max-w-[260px] truncate font-medium" title={row.filterTitle}>{row.filterTitle || '—'}</span>;
            case 'displayValue':
                return (
                    <span className="inline-flex max-w-[280px] items-center gap-1.5">
                        {row.isRange && <Badge tone="info">Range</Badge>}
                        <span className="truncate" title={row.displayValue}>{row.displayValue}</span>
                    </span>
                );
            case 'isActive':
                return row.isActive ? <Badge tone="success" dot>Active</Badge> : <Badge tone="neutral" dot>Inactive</Badge>;
            case 'actions':
                return (
                    <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="icon" title="Edit" aria-label="Edit" onClick={() => setDrawer({ open: true, row })} icon={<Pencil className="h-4 w-4" />} />
                        <Button variant="danger-ghost" size="icon" title="Delete" aria-label="Delete" onClick={() => setToDelete(row)} icon={<Trash2 className="h-4 w-4" />} />
                    </div>
                );
            default:
                return row[key] ?? '—';
        }
    };

    return (
        <FormPage
            title="Manage Filter Content"
            subtitle="The Values Customers Pick Under Each Filter On The Products Page."
            icon={SlidersHorizontal}
            badge={
                <>
                    <Badge tone="primary">{contents.length} Values</Badge>
                    <Badge tone="success">{activeCount} Active</Badge>
                </>
            }
            actions={
                <Button size="sm" onClick={() => setDrawer({ open: true, row: null })} icon={<Plus className="h-4 w-4" />}>
                    Add Filter Content
                </Button>
            }
            className="!max-w-none"
        >
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>

            <section className="rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                <div className="mb-[12px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h2 className="m-0 text-sm font-semibold text-primaryText">Filter Values</h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">
                            {rows.length === contents.length ? `${contents.length} Values` : `Showing ${rows.length} Of ${contents.length}`}
                        </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <SelectInput options={keyOptions} value={keyFilter} onChange={setKeyFilter} className="sm:w-[180px]" aria-label="Filter Key" />
                        <SearchInput value={search} onChange={setSearch} placeholder="Search Key, Title Or Value" className="w-full sm:w-[260px]" />
                    </div>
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
                    emptyMessage={search || keyFilter ? 'No Values Match.' : 'No Filter Content Yet.'}
                />
            </section>

            <FilterContentForm
                variant="drawer"
                open={drawer.open}
                initialData={drawer.row}
                onClose={() => setDrawer((d) => ({ ...d, open: false }))}
                onSaved={(msg) => {
                    refetch();
                    // Edits close the drawer; adds keep it open for the next value.
                    if (drawer.row) {
                        setDrawer((d) => ({ ...d, open: false }));
                        setToast({ type: 'success', message: msg });
                    }
                }}
            />

            <Modal
                open={!!toDelete}
                onClose={() => !deleteMutation.isPending && setToDelete(null)}
                dismissible={!deleteMutation.isPending}
                size="sm"
                title="Delete This Filter Value?"
                footer={
                    <div className="flex w-full justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setToDelete(null)} disabled={deleteMutation.isPending}>
                            Cancel
                        </Button>
                        <Button variant="danger" size="sm" autoFocus loading={deleteMutation.isPending} onClick={confirmDelete} icon={<Trash2 className="h-3.5 w-3.5" />}>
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
                        <p className="m-0 font-medium text-primaryText">
                            {toDelete?.filterKey} → {toDelete?.filterTitle}
                        </p>
                        <p className="m-0 mt-1 text-xs text-mutedText">It Is Removed From The Filter List. This Cannot Be Undone.</p>
                    </div>
                </div>
            </Modal>
        </FormPage>
    );
};

export default ManageFilterContent;
