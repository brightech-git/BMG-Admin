// Notification templates: list, send to all, and create / edit in a drawer.
import { useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { BellRing, Link2, Pencil, Plus, Send, Trash2, TriangleAlert } from "lucide-react";
import AdvancedTable from "../../../components/ui/ResponsiveTable";
import { useAllTemplates, useDeleteTemplate } from "../hooks/useNotificationTemplates";
import { usePushNotification } from "../hooks/useNotificationQuery";
import TemplateFormModal from "../components/TemplateFormModal";
import { IMAGE_BASE_URL } from "../../../utils/media";
import { Toast } from "../../../components/ui/Toast";
import { Button } from "../../../components/ui/Button";
import { Badge } from "../../../components/ui/Badge";
import { Modal } from "../../../components/ui/Modal";
import { ProductImage } from "../../../components/ui/ProductImage";
import { FormPage, SearchInput } from "../../../components/form";

const idOf = (row) => row?.Id ?? row?.id;
const imageOf = (row) => (Array.isArray(row?.ImageUrl) ? row.ImageUrl[0] : row?.ImageUrl);

const NotificationTemplatePage = () => {
    const { data: templates, isLoading, isError, error, refetch } = useAllTemplates();
    const deleteMutation = useDeleteTemplate();
    const pushMutation = usePushNotification();

    const [formOpen, setFormOpen] = useState(false);
    const [editTemplate, setEditTemplate] = useState(null);
    const [sendingId, setSendingId] = useState(null);
    const [toast, setToast] = useState(null);
    const [confirm, setConfirm] = useState(null); // { type: 'delete' | 'send', row }
    const [search, setSearch] = useState("");

    // Newest first.
    const allRows = useMemo(
        () => (Array.isArray(templates) ? templates : []).map((t, i) => ({ sno: i + 1, ...t })).reverse(),
        [templates]
    );
    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        const list = q
            ? allRows.filter((r) => [r.Title, r.Message, r.Temp_Key, r.Url].some((v) => String(v || "").toLowerCase().includes(q)))
            : allRows;
        return list.map((r, i) => ({ ...r, rowNo: i + 1 }));
    }, [allRows, search]);
    const bulkCount = allRows.filter((t) => !t.singleUser).length;

    const showToast = (message, type = "success") => setToast({ message, type });

    const openForm = (row = null) => {
        setEditTemplate(row);
        setFormOpen(true);
    };

    const doDelete = (row) => {
        deleteMutation.mutate(idOf(row), {
            onSuccess: () => {
                setConfirm(null);
                refetch();
                showToast("Template Deleted.", "success");
            },
            onError: (err) => {
                setConfirm(null);
                showToast(err?.message || "Could Not Delete The Template.", "error");
            },
        });
    };

    const doSend = (row) => {
        const id = idOf(row);
        setConfirm(null);
        setSendingId(id);
        pushMutation.mutate(
            { title: row.Title, message: row.Message, imageUrl: `${IMAGE_BASE_URL}${imageOf(row) || ""}`, url: row.Url },
            {
                onSuccess: () => {
                    setSendingId(null);
                    showToast("Notification Sent To All Customers.", "success");
                },
                onError: (err) => {
                    setSendingId(null);
                    showToast(err?.message || "Could Not Send The Notification.", "error");
                },
            }
        );
    };

    const headers = [
        { key: "rowNo", label: "S.No", align: "center" },
        { key: "Title", label: "Title" },
        { key: "Message", label: "Message" },
        { key: "Temp_Key", label: "Key" },
        { key: "ImageUrl", label: "Image", align: "center" },
        { key: "Url", label: "Redirect URL" },
        { key: "singleUser", label: "Audience", align: "center" },
        { key: "actions", label: "Actions", align: "center" },
    ];

    const renderCell = (key, row) => {
        switch (key) {
            case "rowNo":
                return <span className="text-mutedText">{row.rowNo}</span>;
            case "Title":
                return (
                    <span className="block max-w-[200px] truncate font-medium" title={row.Title}>
                        {row.Title || "—"}
                    </span>
                );
            case "Message":
                // One line only; the full message shows on hover.
                return (
                    <span className="block max-w-[320px] truncate text-secondaryText" title={row.Message}>
                        {row.Message || "—"}
                    </span>
                );
            case "Temp_Key":
                return <span className="font-mono text-secondaryText">{row.Temp_Key || "—"}</span>;
            case "ImageUrl":
                return (
                    <span className="inline-flex justify-center">
                        <ProductImage src={imageOf(row)} alt={row.Title || "Template"} size="sm" />
                    </span>
                );
            case "Url":
                return row.Url ? (
                    <a
                        href={row.Url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={row.Url}
                        className="inline-flex max-w-[220px] items-center gap-1 text-[var(--primary-color)] hover:underline"
                    >
                        <Link2 className="h-3 w-3 shrink-0" />
                        <span className="truncate">{row.Url}</span>
                    </a>
                ) : (
                    <span className="text-mutedText">—</span>
                );
            case "singleUser":
                return row.singleUser ? <Badge tone="neutral">Single User</Badge> : <Badge tone="primary">All Customers</Badge>;
            case "actions": {
                const sending = sendingId === idOf(row);
                return (
                    <div className="flex items-center justify-center gap-1">
                        {!row.singleUser && (
                            <Button
                                variant="soft"
                                size="xs"
                                loading={sending}
                                disabled={!!sendingId}
                                onClick={() => setConfirm({ type: "send", row })}
                                icon={<Send className="h-3 w-3" />}
                            >
                                {sending ? "Sending…" : "Send"}
                            </Button>
                        )}
                        <Button variant="ghost" size="icon" title="Edit" aria-label="Edit" onClick={() => openForm(row)} icon={<Pencil className="h-4 w-4" />} />
                        {!row.singleUser && (
                            <Button
                                variant="danger-ghost"
                                size="icon"
                                title="Delete"
                                aria-label="Delete"
                                onClick={() => setConfirm({ type: "delete", row })}
                                icon={<Trash2 className="h-4 w-4" />}
                            />
                        )}
                    </div>
                );
            }
            default:
                return row[key];
        }
    };

    const confirmRow = confirm?.row;
    const isDeleteConfirm = confirm?.type === "delete";

    return (
        <FormPage
            title="Notification Templates"
            subtitle="Create Templates And Send Notifications To Customers."
            icon={BellRing}
            badge={
                <>
                    <Badge tone="primary">{allRows.length} Templates</Badge>
                    <Badge tone="neutral">{bulkCount} Send To All</Badge>
                </>
            }
            actions={
                <Button size="sm" onClick={() => openForm(null)} icon={<Plus className="h-4 w-4" />}>
                    Create Template
                </Button>
            }
            className="!max-w-none"
        >
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>

            <section className="rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                <div className="mb-[12px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h2 className="m-0 text-sm font-semibold text-primaryText">Saved Templates</h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">Hover A Message To Read All Of It.</p>
                    </div>
                    <SearchInput value={search} onChange={setSearch} placeholder="Search Title, Message Or Key" className="w-full sm:w-[280px]" />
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
                    emptyMessage={search ? "No Templates Match Your Search." : "No Notification Templates Yet."}
                />
            </section>

            <TemplateFormModal
                open={formOpen}
                editData={editTemplate}
                onClose={() => setFormOpen(false)}
                onSuccess={() => {
                    setFormOpen(false);
                    refetch();
                    showToast(editTemplate ? "Template Updated." : "Template Created.", "success");
                }}
                tempCollection={allRows}
            />

            <Modal
                open={!!confirm}
                onClose={() => !deleteMutation.isPending && setConfirm(null)}
                dismissible={!deleteMutation.isPending}
                size="sm"
                title={isDeleteConfirm ? "Delete This Template?" : "Send To All Customers?"}
                footer={
                    <div className="flex w-full justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setConfirm(null)} disabled={deleteMutation.isPending}>
                            Cancel
                        </Button>
                        {isDeleteConfirm ? (
                            <Button variant="danger" size="sm" autoFocus loading={deleteMutation.isPending} onClick={() => doDelete(confirmRow)} icon={<Trash2 className="h-3.5 w-3.5" />}>
                                Delete
                            </Button>
                        ) : (
                            <Button size="sm" autoFocus onClick={() => doSend(confirmRow)} icon={<Send className="h-3.5 w-3.5" />}>
                                Send Now
                            </Button>
                        )}
                    </div>
                }
            >
                <div className="flex items-start gap-[12px]">
                    <span
                        className={
                            isDeleteConfirm
                                ? "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--error-color)_12%,transparent)] text-[var(--error-color)]"
                                : "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-color)]"
                        }
                    >
                        {isDeleteConfirm ? <TriangleAlert className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 text-sm">
                        <p className="m-0 font-medium text-primaryText">{confirmRow?.Title}</p>
                        <p className="m-0 mt-0.5 line-clamp-3 text-xs text-secondaryText">{confirmRow?.Message}</p>
                        <p className="m-0 mt-2 text-xs text-mutedText">
                            {isDeleteConfirm ? "This Cannot Be Undone." : "Every Customer With Notifications On Gets This Right Away."}
                        </p>
                    </div>
                </div>
            </Modal>
        </FormPage>
    );
};

export default NotificationTemplatePage;
