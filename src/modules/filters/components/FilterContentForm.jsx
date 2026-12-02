// Add / edit one filter content (a value customers can pick under a filter key, e.g. Metal → Gold).
// Used as a full page (/admin/filter/add) and as a drawer on Manage Filter Content.
//   <FilterContentForm variant="drawer" open={open} initialData={row | null} onClose={…} onSaved={…} />
import { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, Filter, Hash, KeyRound, RotateCcw, Save, SlidersHorizontal, Tag, Type, X } from "lucide-react";
import { useGetAllFilterContents, useCreateFilterContent, useUpdateFilterContent } from "../../../hooks/useFilterContent";
import { useGetAllFilterSettings } from "../../../hooks/useFilterSetting";
import { Button } from "../../../components/ui/Button";
import {
    FormAlert, FormField, FormSection, FormShell, SearchSelect, TextInput, ToggleField, useEnterToNext,
} from "../../../components/form";

const FORM_ID = "filter-content-form";

const EMPTY = {
    filterTitle: "",
    filterValue: "",
    filterKeyId: null,
    isActive: true,
    min: null,
    max: null,
    step: null,
    displayOrder: 1,
};

const numOrNull = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
const listOf = (res, ...keys) => {
    for (const k of keys) if (Array.isArray(res?.[k])) return res[k];
    return Array.isArray(res) ? res : [];
};

const FilterContentForm = ({ variant = "page", open = true, initialData = null, onClose, onSaved }) => {
    const isEdit = !!initialData;
    const enterNav = useEnterToNext();

    const [form, setForm] = useState(EMPTY);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const { data: filterSettings, isLoading: keysLoading } = useGetAllFilterSettings();
    const keyOptions = useMemo(
        () =>
            listOf(filterSettings, "data").map((item) => ({
                label: item.filterKey || item.filterLabel || `Key ${item.id}`,
                value: String(item.id),
                id: item.id,
                isRange: !!item.isRange,
                filterLabel: item.filterLabel,
            })),
        [filterSettings]
    );
    const selectedKey = keyOptions.find((o) => form.filterKeyId != null && Number(o.id) === Number(form.filterKeyId)) || null;
    const isRangeType = !!selectedKey?.isRange;

    const { data: contentData } = useGetAllFilterContents();
    const contents = useMemo(() => listOf(contentData, "filters", "data"), [contentData]);

    const createMutation = useCreateFilterContent();
    const updateMutation = useUpdateFilterContent();
    const isSubmitting = createMutation.isPending || updateMutation.isPending;

    const fill = (d) => {
        setForm(
            d
                ? {
                      filterTitle: d.filterTitle || "",
                      filterValue: d.filterValue || "",
                      filterKeyId: d.filterId ?? d.filterKeyId ?? null,
                      isActive: d.isActive ?? true,
                      min: d.min ?? null,
                      max: d.max ?? null,
                      step: d.step ?? null,
                      displayOrder: d.displayOrder || 1,
                  }
                : EMPTY
        );
        setError("");
        setSuccess("");
    };

    useEffect(() => {
        if (open) fill(initialData);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, initialData]);

    const setField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

    const handleKeySelect = (_v, option) => {
        setForm((prev) => ({
            ...prev,
            filterKeyId: option ? option.id : null,
            min: null,
            max: null,
            step: null,
            filterValue: "",
        }));
    };

    // Same key with the same value (or range) already saved.
    const valueText = isRangeType ? `${form.min ?? ""}-${form.max ?? ""}` : form.filterValue.trim();
    const isDuplicate =
        !!form.filterKeyId &&
        !!valueText &&
        contents.some(
            (c) =>
                Number(c.filterId ?? c.filterKeyId) === Number(form.filterKeyId) &&
                String(c.filterValue || "").trim().toLowerCase() === valueText.toLowerCase() &&
                c.id !== initialData?.id
        );
    const rangeBad = isRangeType && form.min !== null && form.max !== null && form.min >= form.max;

    const handleSubmit = (e) => {
        e?.preventDefault?.();
        setError("");
        setSuccess("");
        if (!form.filterKeyId) return setError("Select The Filter Key.");
        if (!form.filterTitle.trim()) return setError("Enter The Filter Title.");
        if (isRangeType) {
            if (form.min === null || form.max === null) return setError("Enter The Min And Max Values.");
            if (rangeBad) return setError("Min Must Be Less Than Max.");
        } else if (!form.filterValue.trim()) {
            return setError("Enter The Filter Value.");
        }
        if (isDuplicate) return setError("This Value Already Exists For This Filter Key.");

        const payload = {
            filterTitle: form.filterTitle.trim(),
            filterKeyId: form.filterKeyId,
            isActive: form.isActive,
            displayOrder: form.displayOrder || 1,
        };
        if (isRangeType) {
            payload.min = form.min;
            payload.max = form.max;
            payload.step = form.step || 1;
            payload.filterValue = `${form.min}-${form.max}`;
        } else {
            payload.filterValue = form.filterValue.trim();
        }

        const done = (msg) => () => {
            setSuccess(msg);
            if (!isEdit) setForm((prev) => ({ ...EMPTY, filterKeyId: prev.filterKeyId, displayOrder: (Number(prev.displayOrder) || 0) + 1 }));
            onSaved?.(msg);
        };
        const fail = (err) => setError(err?.response?.data?.message || err?.message || "Could Not Save The Filter Content.");

        if (isEdit) updateMutation.mutate({ id: initialData.id, data: payload }, { onSuccess: done("Filter Content Updated."), onError: fail });
        else createMutation.mutate(payload, { onSuccess: done("Filter Content Created. Add The Next One."), onError: fail });
    };

    return (
        <FormShell
            variant={variant}
            open={open}
            onClose={() => !isSubmitting && onClose?.()}
            busy={isSubmitting}
            size="md"
            title={isEdit ? "Edit Filter Content" : "Add Filter Content"}
            subtitle="A Value Customers Can Pick Under A Filter, E.g. Metal → Gold."
            icon={Filter}
            formId={FORM_ID}
            onSubmit={handleSubmit}
            onKeyDown={enterNav}
            left={
                <>
                    <Button variant="outline" size="sm" onClick={() => fill(initialData)} disabled={isSubmitting} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                        {isEdit ? "Reset" : "Clear"}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting} icon={<X className="h-3.5 w-3.5" />}>
                        Cancel
                    </Button>
                </>
            }
            submit={
                <Button type="submit" form={FORM_ID} size={variant === "drawer" ? "sm" : "md"} loading={isSubmitting} icon={<Save className="h-4 w-4" />}>
                    {isSubmitting ? "Saving…" : isEdit ? "Update Content" : "Save Content"}
                </Button>
            }
        >
            {(error || success) && (
                <FormAlert type={error ? "error" : "success"} onClose={() => { setError(""); setSuccess(""); }}>
                    {error || success}
                </FormAlert>
            )}

            <FormSection icon={SlidersHorizontal} title="Filter Content" subtitle="Pick The Key First; Range Keys Ask For Min And Max.">
                <FormField label="Filter Key" htmlFor="fc-key" required hint={selectedKey ? (isRangeType ? "Range Key: Enter Min And Max." : "Single Value Key.") : undefined}>
                    <SearchSelect
                        id="fc-key"
                        autoFocus={!isEdit}
                        options={keyOptions}
                        value={selectedKey ? selectedKey.value : ""}
                        onChange={handleKeySelect}
                        placeholder="Search Filter Keys"
                        emptyText="No Filter Keys Found"
                        loading={keysLoading}
                        disabled={isSubmitting}
                        icon={KeyRound}
                        renderOption={(o) => (
                            <span className="flex items-center gap-2">
                                <span className="truncate">{o.label}</span>
                                {o.isRange && <span className="shrink-0 rounded-full bg-[var(--primary-soft)] px-1.5 text-[11px] text-[var(--primary-color)]">Range</span>}
                            </span>
                        )}
                    />
                </FormField>

                <FormField label="Filter Title" htmlFor="fc-title" required hint="Shown To Customers.">
                    <TextInput id="fc-title" icon={Type} autoFocus={isEdit} value={form.filterTitle} onChange={(e) => setField("filterTitle", e.target.value)} placeholder="E.g. Gold" disabled={isSubmitting} />
                </FormField>

                {isRangeType ? (
                    <div className="grid gap-[12px] sm:grid-cols-3">
                        <FormField label="Min Value" htmlFor="fc-min" required>
                            <TextInput id="fc-min" icon={Hash} type="number" step="any" min={0} value={form.min ?? ""} onChange={(e) => setField("min", numOrNull(e.target.value))} placeholder="Min" disabled={isSubmitting} invalid={rangeBad} />
                        </FormField>
                        <FormField label="Max Value" htmlFor="fc-max" required error={rangeBad ? "Must Be More Than Min." : undefined}>
                            <TextInput id="fc-max" icon={Hash} type="number" step="any" value={form.max ?? ""} onChange={(e) => setField("max", numOrNull(e.target.value))} placeholder="Max" disabled={isSubmitting} invalid={rangeBad} />
                        </FormField>
                        <FormField label="Step" htmlFor="fc-step" hint="Default 1.">
                            <TextInput id="fc-step" icon={Hash} type="number" step="any" min={0} value={form.step ?? ""} onChange={(e) => setField("step", numOrNull(e.target.value))} placeholder="1" disabled={isSubmitting} />
                        </FormField>
                    </div>
                ) : (
                    <FormField label="Filter Value" htmlFor="fc-value" required error={isDuplicate ? "This Value Already Exists For This Key." : undefined} hint="What The Website Filters By.">
                        <TextInput id="fc-value" icon={Tag} value={form.filterValue} onChange={(e) => setField("filterValue", e.target.value)} placeholder="E.g. gold" disabled={isSubmitting} invalid={isDuplicate} />
                    </FormField>
                )}

                <FormField label="Display Order" htmlFor="fc-order" hint="Lower Numbers Show First.">
                    <TextInput id="fc-order" icon={ArrowUpDown} type="number" min={1} step={1} value={form.displayOrder ?? ""} onChange={(e) => setField("displayOrder", numOrNull(e.target.value))} disabled={isSubmitting} />
                </FormField>

                <ToggleField
                    label="Active"
                    description={form.isActive ? "Customers Can Pick This Value." : "Hidden From Customers."}
                    checked={form.isActive}
                    onChange={(v) => setField("isActive", v)}
                    disabled={isSubmitting}
                />
            </FormSection>
        </FormShell>
    );
};

export default FilterContentForm;
