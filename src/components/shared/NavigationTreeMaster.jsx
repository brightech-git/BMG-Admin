// Header / footer menu builder. The list of saved menus is on the page; adding or editing a menu
// tree opens in a right-side drawer. Used by HeaderTreePage and FooterTreePage.
import { useEffect, useMemo, useState } from "react";
import {
    AlertTriangle, ArrowUpDown, Check, CornerDownRight, Layers, LayoutList, Link2, Pencil, Plus,
    RotateCcw, Save, Tag, Tags, Trash2, X,
} from "lucide-react";

import BannerTable from "../ui/DataTable";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import {
    FormAlert, FormField, FormPage, FormShell, SearchInput, SearchSelect, TextInput, ToggleField, useEnterToNext,
} from "../form";
import { useItemNames, useSubItems } from "../../hooks/useItemNames";

// ─── Tree helpers ─────────────────────────────────────────────────────────────

const DEFAULT_LINK_BASE = "products-page";
const MAX_DEPTH = 4;
const FORM_ID = "nav-tree-form";

const emptyNode = () => ({
    label: "",
    link: DEFAULT_LINK_BASE,
    displayOrder: 1,
    active: true,
    subLayers: [],
});

// A link is stored as "<base>?itemId=<id>&subItemId=<id>". These helpers keep the base path
// (usually "products-page", but editable) in sync with the item / sub item pickers.
function parseLinkParams(link) {
    if (!link) return { base: "", itemId: "", subItemId: "" };
    const [base, query] = link.split("?");
    const params = new URLSearchParams(query || "");
    return {
        base: base || "",
        itemId: params.get("itemId") || "",
        subItemId: params.get("subItemId") || "",
    };
}

function buildLink(base, itemId, subItemId) {
    const path = base || DEFAULT_LINK_BASE;
    if (!itemId) return path;
    const params = new URLSearchParams();
    params.set("itemId", itemId);
    if (subItemId) params.set("subItemId", subItemId);
    return `${path}?${params.toString()}`;
}

function assignLayers(node, depth = 1) {
    return {
        ...node,
        layer: depth,
        subLayers: node.subLayers.map((c) => assignLayers(c, depth + 1)),
    };
}

function updateAt(node, path, patch) {
    if (path.length === 0) return { ...node, ...patch };
    const [i, ...rest] = path;
    return {
        ...node,
        subLayers: node.subLayers.map((c, idx) => (idx === i ? updateAt(c, rest, patch) : c)),
    };
}

function addChildAt(node, path) {
    if (path.length === 0) return { ...node, subLayers: [...node.subLayers, emptyNode()] };
    const [i, ...rest] = path;
    return {
        ...node,
        subLayers: node.subLayers.map((c, idx) => (idx === i ? addChildAt(c, rest) : c)),
    };
}

function removeAt(node, path) {
    if (path.length === 1)
        return { ...node, subLayers: node.subLayers.filter((_, idx) => idx !== path[0]) };
    const [i, ...rest] = path;
    return {
        ...node,
        subLayers: node.subLayers.map((c, idx) => (idx === i ? removeAt(c, rest) : c)),
    };
}

function responseToNode(r) {
    return {
        label: r.label,
        link: r.link,
        displayOrder: r.displayOrder ?? 1,
        active: r.active ?? true,
        subLayers: (r.subLayers ?? []).map(responseToNode),
    };
}

// First node (depth-first) with a missing label or link, as a readable "Layer 2" style name.
function findMissing(node, depth = 0) {
    if (!node.label.trim()) return { depth, field: "Label" };
    if (!String(node.link || "").trim()) return { depth, field: "Link / URL" };
    for (const child of node.subLayers) {
        const miss = findMissing(child, depth + 1);
        if (miss) return miss;
    }
    return null;
}

const countNodes = (node) => 1 + node.subLayers.reduce((n, c) => n + countNodes(c), 0);

function flattenNodes(nodes, depth = 0) {
    return nodes.flatMap((node) => [
        {
            id: node.id,
            label: node.label,
            link: node.link,
            layer: node.layer ?? depth + 1,
            depth,
            active: node.active,
            hasChildren: (node.subLayers ?? []).length > 0,
            isRoot: depth === 0,
            _raw: node,
        },
        ...flattenNodes(node.subLayers ?? [], depth + 1),
    ]);
}

// ─── Layer colours (theme tokens, so every theme and dark mode works) ─────────

const LAYER_TONES = ["var(--primary-color)", "var(--info-color)", "var(--success-color)", "var(--warning-color)"];
const layerTone = (depth) => LAYER_TONES[depth] ?? "var(--muted-text-color)";
const tint = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

// ─── Tree node editor (recursive) ─────────────────────────────────────────────

function TreeNodeEditor({ node, path, depth, itemOptions, itemsLoading, onUpdate, onAddChild, onRemove, disabled }) {
    const tone = layerTone(depth);
    const isRoot = depth === 0;
    const key = path.length ? path.join("-") : "root";
    const [itemId, setItemId] = useState("");
    const [subItemId, setSubItemId] = useState("");

    const { data: subitems, isFetching: subLoading } = useSubItems(itemId);

    // Keep the pickers in sync with the node's link (loading a row for edit, or a typed link).
    useEffect(() => {
        const parsed = parseLinkParams(node.link);
        setItemId(parsed.itemId);
        setSubItemId(parsed.subItemId);
    }, [node.link]);

    const subItemOptions = useMemo(
        () => (Array.isArray(subitems) ? subitems : []).map((s) => ({ label: s.subItemName, value: String(s.subItemId) })),
        [subitems]
    );

    const handleSelectItem = (val) => {
        const v = val ? String(val) : "";
        setItemId(v);
        setSubItemId("");
        const { base } = parseLinkParams(node.link);
        onUpdate(path, { link: buildLink(base, v, "") });
    };

    const handleSelectSubItem = (val) => {
        const v = val ? String(val) : "";
        setSubItemId(v);
        const { base } = parseLinkParams(node.link);
        onUpdate(path, { link: buildLink(base, itemId, v) });
    };

    return (
        <div>
            <div
                className="mb-[12px] overflow-hidden rounded-xl border border-solid border-border bg-surface"
                style={{ borderLeft: `3px solid ${tone}` }}
            >
                <div className="flex items-center gap-2 border-b border-border px-[6px] py-2" style={{ background: tint(tone, 7) }}>
                    <span className="inline-flex h-5 items-center rounded-full px-2 text-xs font-semibold" style={{ color: tone, background: tint(tone, 14) }}>
                        Layer {depth + 1}
                    </span>
                    <span className="min-w-0 truncate text-xs text-mutedText">
                        {node.label.trim() || (isRoot ? "Main Menu Item" : "Sub Menu Item")}
                    </span>
                    {!isRoot && (
                        <Button
                            variant="danger-ghost"
                            size="xs"
                            className="ml-auto"
                            onClick={() => onRemove(path)}
                            disabled={disabled}
                            icon={<X className="h-3.5 w-3.5" />}
                        >
                            Remove
                        </Button>
                    )}
                </div>

                <div className="flex  flex-col gap-[12px] p-[12px]">
                    <FormField label="Label" htmlFor={`nt-label-${key}`} required>
                        <TextInput
                            id={`nt-label-${key}`}
                            icon={Tag}
                            autoFocus={isRoot}
                            value={node.label}
                            onChange={(e) => onUpdate(path, { label: e.target.value })}
                            placeholder={isRoot ? "E.g. Gold" : "E.g. Rings"}
                            disabled={disabled}
                        />
                    </FormField>

                    <FormField label="Item Category" htmlFor={`nt-item-${key}`} hint="Fills The Link For You.">
                        <SearchSelect
                            id={`nt-item-${key}`}
                            options={itemOptions}
                            value={itemId}
                            onChange={handleSelectItem}
                            placeholder="Search Item Categories"
                            emptyText="No Item Categories Found"
                            loading={itemsLoading}
                            disabled={disabled}
                            icon={Tags}
                        />
                    </FormField>

                    {itemId && (
                        <FormField label="Sub Item" htmlFor={`nt-sub-${key}`}>
                            <SearchSelect
                                id={`nt-sub-${key}`}
                                options={subItemOptions}
                                value={subItemId}
                                onChange={handleSelectSubItem}
                                placeholder="Search Sub Items"
                                emptyText="No Sub Items Found"
                                loading={subLoading}
                                disabled={disabled}
                                icon={Layers}
                            />
                        </FormField>
                    )}

                    <FormField label="Link / URL" htmlFor={`nt-link-${key}`} required>
                        <TextInput
                            id={`nt-link-${key}`}
                            icon={Link2}
                            value={node.link}
                            onChange={(e) => onUpdate(path, { link: e.target.value })}
                            placeholder="E.g. products-page"
                            disabled={disabled}
                        />
                    </FormField>

                    <FormField label="Display Order" htmlFor={`nt-order-${key}`}>
                        <TextInput
                            id={`nt-order-${key}`}
                            icon={ArrowUpDown}
                            type="number"
                            min={0}
                            value={String(node.displayOrder ?? "")}
                            onChange={(e) => onUpdate(path, { displayOrder: Number(e.target.value) || 0 })}
                            disabled={disabled}
                        />
                    </FormField>

                    <div className={itemId ? "" : "sm:col-span-2"}>
                        <ToggleField
                            label="Active"
                            description={node.active ? "Shown On The Website." : "Hidden From The Website."}
                            checked={!!node.active}
                            onChange={(v) => onUpdate(path, { active: v })}
                            disabled={disabled}
                        />
                    </div>
                </div>

                {depth < MAX_DEPTH - 1 && (
                    <div className="px-[12px] pb-[12px]">
                        <button
                            type="button"
                            onClick={() => onAddChild(path)}
                            disabled={disabled}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed bg-transparent px-2.5 py-1 text-xs font-medium transition hover:opacity-80 disabled:opacity-50"
                            style={{ borderColor: tint(tone, 55), color: tone }}
                        >
                            <Plus className="h-3.5 w-3.5" /> Add Sub Menu (Layer {depth + 2})
                        </button>
                    </div>
                )}
            </div>

            {node.subLayers.length > 0 && (
                <div className="ml-[6px] border-0 border-l-2 border-solid pl-[8px] sm:ml-[12px] sm:pl-[8px]" style={{ borderColor: tint(tone, 30) }}>
                    {node.subLayers.map((child, i) => (
                        <TreeNodeEditor
                            key={i}
                            node={child}
                            path={[...path, i]}
                            depth={depth + 1}
                            itemOptions={itemOptions}
                            itemsLoading={itemsLoading}
                            onUpdate={onUpdate}
                            onAddChild={onAddChild}
                            onRemove={onRemove}
                            disabled={disabled}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

// ─── Cell renderers ────────────────────────────────────────────────────────────

function LabelCell({ row }) {
    return (
        <div className="flex items-center gap-1.5" style={{ paddingLeft: row.depth * 18 }}>
            {row.depth > 0 && <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-mutedText" />}
            <span className="h-[7px] w-[7px] shrink-0 rounded-full" style={{ background: layerTone(row.depth) }} />
            <span className={`text-xs text-primaryText ${row.isRoot ? "font-semibold" : "font-medium"}`}>{row.label}</span>
        </div>
    );
}

function LayerBadge({ row }) {
    const tone = layerTone(row.depth);
    return (
        <span className="inline-flex rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color: tone, background: tint(tone, 12) }}>
            Layer {row.layer}
        </span>
    );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function NavigationTreeMaster({
    title = "Header Management",
    description = "Build And Manage The Website's Header Menus",
    useGetAll,
    useCreate,
    useUpdate,
    useDelete,
}) {
    const [tree, setTree] = useState(emptyNode());
    const [editId, setEditId] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [formError, setFormError] = useState("");
    const [search, setSearch] = useState("");
    const enterNav = useEnterToNext();

    const { data: apiData, isLoading, refetch } = useGetAll();
    const records = useMemo(() => {
        const list = apiData?.data ?? apiData ?? [];
        return Array.isArray(list) ? list : [];
    }, [apiData]);

    const createMutation = useCreate();
    const updateMutation = useUpdate();
    const deleteMutation = useDelete();

    // Item names are loaded once here and shared by every layer in the drawer.
    const { items, loading: itemsLoading } = useItemNames();
    const itemOptions = useMemo(
        () => (items || []).map((i) => ({ label: i.ITEMNAME, value: String(i.ITEMID) })),
        [items]
    );

    const isEdit = editId !== null;
    const isSaving = createMutation.isPending || updateMutation.isPending;
    const noun = title.split(" ")[0];

    const openNew = () => {
        setTree(emptyNode());
        setEditId(null);
        setFormError("");
        setDrawerOpen(true);
    };

    const closeDrawer = () => {
        if (isSaving) return;
        setDrawerOpen(false);
        setFormError("");
    };

    const resetForm = () => {
        setTree(editId !== null ? responseToNode(records.find((r) => r.id === editId) ?? emptyNode()) : emptyNode());
        setFormError("");
    };

    const handleUpdate = (path, patch) => setTree((prev) => updateAt(prev, path, patch));
    const handleAddChild = (path) => setTree((prev) => addChildAt(prev, path));
    const handleRemove = (path) => setTree((prev) => removeAt(prev, path));

    const handleSave = (e) => {
        e?.preventDefault?.();
        const miss = findMissing(tree);
        if (miss) return setFormError(`Fill The ${miss.field} On Layer ${miss.depth + 1}.`);
        setFormError("");
        const payload = assignLayers(tree);
        const done = {
            onSuccess: () => {
                setDrawerOpen(false);
                setTree(emptyNode());
                setEditId(null);
                refetch?.();
            },
            onError: (err) => setFormError(err?.response?.data?.message || err?.response?.data?.error || err?.message || "Could Not Save. Try Again."),
        };
        if (isEdit) updateMutation.mutate({ id: editId, data: payload }, done);
        else createMutation.mutate(payload, done);
    };

    const handleEdit = (row) => {
        setTree(responseToNode(row._raw));
        setEditId(row._raw.id);
        setFormError("");
        setDrawerOpen(true);
    };

    const handleDelete = (row) => {
        if (row.hasChildren) return;
        if (!window.confirm(`Delete "${row.label}"?`)) return;
        deleteMutation.mutate(row.id, { onSuccess: () => refetch() });
    };

    const flatRows = useMemo(() => flattenNodes(records), [records]);
    const filteredRows = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return flatRows;
        return flatRows.filter((r) => r.label?.toLowerCase().includes(q) || r.link?.toLowerCase().includes(q));
    }, [flatRows, search]);

    const headers = [
        { key: "index", label: "S.No", align: "center" },
        { key: "label", label: "Label" },
        { key: "link", label: "Link" },
        { key: "layer", label: "Layer", align: "center" },
        { key: "active", label: "Status", align: "center" },
        { key: "actions", label: "Actions", align: "center" },
    ];

    const renderCell = (key, row, index) => {
        switch (key) {
            case "index":
                return <span className="text-xs text-mutedText">{index + 1}</span>;
            case "label":
                return <LabelCell row={row} />;
            case "link":
                return (
                    <span className="inline-flex items-center gap-1 text-xs text-secondaryText">
                        <Link2 className="h-3 w-3 shrink-0 text-mutedText" /> {row.link}
                    </span>
                );
            case "layer":
                return <LayerBadge row={row} />;
            case "active":
                return row.active !== false ? (
                    <Badge tone="success"><Check className="h-3 w-3" /> Active</Badge>
                ) : (
                    <Badge tone="neutral"><X className="h-3 w-3" /> Inactive</Badge>
                );
            case "actions":
                return (
                    <div className="flex items-center justify-center gap-1.5">
                        {row.isRoot && (
                            <Button variant="outline" size="xs" onClick={() => handleEdit(row)} icon={<Pencil className="h-3 w-3" />}>
                                Edit
                            </Button>
                        )}
                        {row.hasChildren ? (
                            <span title="Delete All Sub Menus First, Then This One.">
                                <Badge tone="warning"><AlertTriangle className="h-3 w-3" /> Delete Sub Menus First</Badge>
                            </span>
                        ) : (
                            <Button
                                variant="danger-ghost"
                                size="xs"
                                onClick={() => handleDelete(row)}
                                disabled={deleteMutation.isPending}
                                icon={<Trash2 className="h-3 w-3" />}
                            >
                                Delete
                            </Button>
                        )}
                    </div>
                );
            default:
                return row[key];
        }
    };

    return (
        <FormPage
            title={title}
            subtitle={description}
            icon={LayoutList}
            badge={<Badge tone="primary">{flatRows.length} {flatRows.length === 1 ? "Item" : "Items"}</Badge>}
            actions={
                <Button size="sm" onClick={openNew} icon={<Plus className="h-4 w-4" />}>
                    Add {noun} Menu
                </Button>
            }
            className="!max-w-none"
        >
            <section className="rounded-2xl border border-border bg-surface p-[12px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-[16px]">
                <div className="mb-[12px] flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h2 className="m-0 text-sm font-semibold text-primaryText">Saved {noun} Menus</h2>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">Edit A Main Menu To Change Its Whole Tree. Delete Sub Menus Before Their Parent.</p>
                    </div>
                    <SearchInput value={search} onChange={setSearch} placeholder="Search Label Or Link" className="w-full sm:w-[260px]" />
                </div>
                <BannerTable
                    headers={headers}
                    data={filteredRows}
                    renderCell={(key, row) => renderCell(key, row, filteredRows.indexOf(row))}
                    emptyMessage={search ? "No Menus Match Your Search." : `No ${noun} Menus Yet. Use Add ${noun} Menu To Create One.`}
                    loading={isLoading}
                />
            </section>

            <FormShell
                variant="drawer"
                open={drawerOpen}
                onClose={closeDrawer}
                busy={isSaving}
                title={isEdit ? `Edit ${noun} Menu` : `Add ${noun} Menu`}
                subtitle={`Build The Whole Menu Tree Here (Up To ${MAX_DEPTH} Layers) And Save It At Once. ${countNodes(tree)} ${countNodes(tree) === 1 ? "Item" : "Items"}.`}
                formId={FORM_ID}
                onSubmit={handleSave}
                onKeyDown={enterNav}
                left={
                    <>
                        <Button variant="outline" size="sm" onClick={resetForm} disabled={isSaving} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                            Reset
                        </Button>
                        <Button variant="ghost" size="sm" onClick={closeDrawer} disabled={isSaving} icon={<X className="h-3.5 w-3.5" />}>
                            Cancel
                        </Button>
                    </>
                }
                submit={
                    <Button type="submit" form={FORM_ID} size="sm" loading={isSaving} icon={<Save className="h-4 w-4" />}>
                        {isSaving ? "Saving…" : isEdit ? `Update ${noun} Menu` : `Save ${noun} Menu`}
                    </Button>
                }
                size="md"
            >
                {formError && (
                    <FormAlert type="error" onClose={() => setFormError("")}>
                        {formError}
                    </FormAlert>
                )}
                <TreeNodeEditor
                    node={tree}
                    path={[]}
                    depth={0}
                    itemOptions={itemOptions}
                    itemsLoading={itemsLoading}
                    onUpdate={handleUpdate}
                    onAddChild={handleAddChild}
                    onRemove={handleRemove}
                    disabled={isSaving}
                />
            </FormShell>
        </FormPage>
    );
}
