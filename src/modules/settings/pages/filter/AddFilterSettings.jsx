// Add / edit a filter setting (a filter customers use on the products page): /admin/filter/setting/add.
// Edit mode comes from location.state { mode: 'edit', filterData }.
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowUpDown, Filter, KeyRound, RotateCcw, Save, SlidersHorizontal, Tag, X } from "lucide-react";
import {
    useGetAllFilterSettings,
    useCreateFilterSetting,
    useUpdateFilterSetting,
} from "../../../../hooks/useFilterSetting";
import { Button } from "../../../../components/ui/Button";
import {
    FormActions, FormAlert, FormField, FormPage, FormSection, TextInput, ToggleField, useEnterToNext,
} from "../../../../components/form";

const EMPTY_FORM = {
    filterLabel: "",
    filterKey: "",
    order: "",
    isActive: true,
    isUsed: false,
    range: false,
    isHome: false,
    isDirect: false,
};

const AddFilterSetting = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const stateData = location.state || {};
    const mode = stateData.mode || "add";
    const isEdit = mode === "edit";
    const initialData = stateData.filterData || null;
    const enterNav = useEnterToNext();

    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const { data: filterSettings } = useGetAllFilterSettings();
    const filterSettingsList = useMemo(
        () => (Array.isArray(filterSettings?.data) ? filterSettings.data : []),
        [filterSettings?.data]
    );

    const createMutation = useCreateFilterSetting();
    const updateMutation = useUpdateFilterSetting();
    const isSubmitting = createMutation.isPending || updateMutation.isPending;

    useEffect(() => {
        if (isEdit && initialData) {
            setForm({
                filterLabel: initialData.filterLabel || "",
                filterKey: initialData.filterKey || "",
                order: initialData.displayOrder || "",
                isActive: initialData.isActive ?? true,
                isUsed: initialData.isUsed ?? false,
                range: initialData.isRange ?? false,
                isHome: initialData.isHomeFitler ?? false,
                isDirect: initialData.directUse ?? false,
            });
        }
    }, [isEdit, initialData]);

    const key = form.filterKey.trim().toLowerCase();
    const isDuplicate = !!key && filterSettingsList.some(
        (item) => String(item.filterKey || "").toLowerCase() === key && item.id !== initialData?.id
    );
    const hasSpace = /\s/.test(form.filterKey.trim());
    const keyError = hasSpace ? "No Spaces Allowed In The Key." : isDuplicate ? "This Key Is Already Used." : undefined;

    const setField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

    const resetForm = () => {
        setForm(EMPTY_FORM);
        setError("");
        setSuccess("");
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (!form.filterLabel.trim()) return setError("Enter The Filter Label.");
        if (!form.filterKey.trim()) return setError("Enter The Filter Key.");
        if (hasSpace) return setError("The Filter Key Cannot Contain Spaces.");
        if (isDuplicate) return setError("This Filter Key Already Exists.");
        if (!form.order) return setError("Enter The Display Order.");

        const payload = { ...form, filterKey: form.filterKey.replace(/\s+/g, "") };
        const onError = (err) =>
            setError(err?.response?.data?.message || err?.message || (isEdit ? "Could Not Update The Filter." : "Could Not Create The Filter."));

        if (isEdit && initialData) {
            updateMutation.mutate(
                { id: initialData.id, data: payload },
                {
                    onSuccess: () => {
                        setSuccess("Filter Setting Updated.");
                        setTimeout(() => navigate(-1), 900);
                    },
                    onError,
                }
            );
        } else {
            createMutation.mutate(payload, {
                onSuccess: () => {
                    setSuccess("Filter Setting Created.");
                    setForm(EMPTY_FORM);
                    setTimeout(() => navigate(-1), 900);
                },
                onError,
            });
        }
    };

    return (
        <FormPage
            title={isEdit ? "Edit Filter Setting" : "Add Filter Setting"}
            subtitle="A Filter Customers Use To Narrow Down Products."
            icon={Filter}
            badge={isEdit && initialData?.id ? <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-secondaryText">#{initialData.id}</span> : null}
            onBack={() => navigate(-1)}
        >
            <form onSubmit={handleSubmit} onKeyDown={enterNav} noValidate className="grid gap-[16px]">
                {(error || success) && (
                    <FormAlert type={error ? "error" : "success"} onClose={() => { setError(""); setSuccess(""); }}>
                        {error || success}
                    </FormAlert>
                )}

                <div className="grid items-start gap-[16px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                    <FormSection icon={Tag} title="Filter Details" subtitle="The Name Customers See And The Key The Website Uses.">
                        <FormField label="Filter Label" htmlFor="fs-label" required hint="Shown To Customers, E.g. Category Or Price.">
                            <TextInput
                                id="fs-label"
                                icon={Tag}
                                autoFocus
                                value={form.filterLabel}
                                onChange={(e) => setField("filterLabel", e.target.value)}
                                placeholder="E.g. Category"
                                disabled={isSubmitting}
                            />
                        </FormField>

                        <FormField
                            label="Filter Key"
                            htmlFor="fs-key"
                            required
                            error={keyError}
                            hint="Unique, No Spaces. For A Range Filter, Use Min And Max In The Key."
                        >
                            <TextInput
                                id="fs-key"
                                icon={KeyRound}
                                value={form.filterKey}
                                onChange={(e) => setField("filterKey", e.target.value)}
                                placeholder="E.g. category"
                                disabled={isSubmitting}
                                invalid={!!keyError}
                                autoComplete="off"
                                spellCheck={false}
                            />
                        </FormField>

                        <FormField label="Display Order" htmlFor="fs-order" required hint="Lower Numbers Show First.">
                            <TextInput
                                id="fs-order"
                                icon={ArrowUpDown}
                                type="number"
                                min={0}
                                value={form.order}
                                onChange={(e) => setField("order", e.target.value)}
                                placeholder="E.g. 1"
                                disabled={isSubmitting}
                            />
                        </FormField>
                    </FormSection>

                    <FormSection icon={SlidersHorizontal} title="Options" subtitle="Space Toggles A Switch, Enter Moves On.">
                        <div className="grid gap-[12px] sm:grid-cols-2">
                            <ToggleField
                                label="Active"
                                description={form.isActive ? "Customers Can See This Filter." : "Hidden From Customers."}
                                checked={form.isActive}
                                onChange={(v) => setField("isActive", v)}
                                disabled={isSubmitting}
                            />
                            <ToggleField
                                label="Home Page"
                                description={form.isHome ? "Shown On The Home Page." : "Not Shown On The Home Page."}
                                checked={form.isHome}
                                onChange={(v) => setField("isHome", v)}
                                disabled={isSubmitting}
                            />
                            <ToggleField
                                label="Input Field"
                                description="Pick This Filter While Uploading Images."
                                checked={form.isUsed}
                                onChange={(v) => setField("isUsed", v)}
                                disabled={isSubmitting}
                            />
                            <ToggleField
                                label="Range Type"
                                description={form.range ? "Takes A Min And Max Value." : "Takes A Single Value."}
                                checked={form.range}
                                onChange={(v) => setField("range", v)}
                                disabled={isSubmitting}
                            />
                            <ToggleField
                                label="Direct Filter"
                                description="Use The Filter Key Instead Of The Filter Id."
                                checked={form.isDirect}
                                onChange={(v) => setField("isDirect", v)}
                                disabled={isSubmitting}
                                className="sm:col-span-2"
                            />
                        </div>
                    </FormSection>
                </div>

                <FormActions
                    className="mt-0"
                    left={
                        <>
                            {!isEdit && (
                                <Button variant="outline" size="sm" onClick={resetForm} disabled={isSubmitting} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                                    Clear
                                </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} disabled={isSubmitting} icon={<X className="h-3.5 w-3.5" />}>
                                Cancel
                            </Button>
                        </>
                    }
                >
                    <Button type="submit" loading={isSubmitting} icon={<Save className="h-4 w-4" />}>
                        {isSubmitting ? (isEdit ? "Updating…" : "Saving…") : isEdit ? "Update Filter" : "Save Filter"}
                    </Button>
                </FormActions>
            </form>
        </FormPage>
    );
};

export default AddFilterSetting;
