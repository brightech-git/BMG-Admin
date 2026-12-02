// Add / edit a banner setting (how a banner section looks on the website): /admin/banner/setting/add.
// Edit mode comes from location.state { mode: 'edit', data }.
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
    ArrowUpDown, Check, Columns3, Eye, Filter, Grid3X3, Image, Images, KeyRound, Layers3, LayoutTemplate,
    Monitor, Palette, Proportions, RotateCcw, Save, Settings2, Smartphone, SlidersHorizontal, Tablet, Type, X,
} from "lucide-react";
import { useCreateBannerSetting, useUpdateBannerSetting } from "../../hooks/useBannerSettings";
import { useGetAllFilterSettings } from "../../../../hooks/useFilterSetting";
import { parseLayoutString } from "../../../../utils/parseLayout";
import { cn } from "../../../../utils/cn";
import { Button } from "../../../../components/ui/Button";
import {
    FormActions, FormAlert, FormField, FormPage, FormSection, SearchSelect, SelectInput, TextArea, TextInput,
    ToggleField, useEnterToNext,
} from "../../../../components/form";

const BANNER_TYPES = [
    { id: "normal", label: "Normal Banner", icon: Image, description: "One Row Of Banners, No Sliding." },
    { id: "carousel", label: "Carousel", icon: Images, description: "A Sliding Strip, With Optional Auto Play." },
    { id: "grid", label: "Grid", icon: Grid3X3, description: "Set Columns For Desktop And Mobile." },
    { id: "category", label: "Category Banner", icon: Layers3, description: "A Grid Linked To A Filter Key." },
];

const INITIAL_FORM = {
    bannerType: "",
    imageKey: "",
    title: "",
    description: "",
    filterKey: "",
    backgroundColor: "#ffffff",
    defaultRatio: "16/9",
    mobileRatio: "4/3",
    gap: true,
    mobileGap: false,
    centered: true,
    full: false,
    isVisible: true,
    displayOrder: 0,
    desktopLayout: { columns: [], rows: "" },
    mobileLayout: { columns: [], rows: "" },
    autoscroll: false,
    scrollable: true,
    infinite: false,
    dots: false,
    visibleCount: { desktop: 3, tablet: 2, mobile: 1 },
    scrollInterval: 3000,
};

const COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10].map((n) => ({ value: n, label: `${n} ${n === 1 ? "Item" : "Items"}` }));
const INTERVAL_OPTIONS = [1000, 2000, 3000, 4000, 5000].map((ms) => ({ value: ms, label: `${ms / 1000} Seconds` }));

const parseVisibleCount = (value) => {
    if (!value) return INITIAL_FORM.visibleCount;
    try {
        let parsed = typeof value === "string" ? JSON.parse(value) : value;
        if (typeof parsed === "string") parsed = JSON.parse(parsed);
        return {
            desktop: Number(parsed.desktop ?? 3),
            tablet: Number(parsed.tablet ?? 2),
            mobile: Number(parsed.mobile ?? 1),
        };
    } catch {
        return INITIAL_FORM.visibleCount;
    }
};

const columnsToText = (columns) => (Array.isArray(columns) ? columns.join(",") : "");

const textToColumns = (value) =>
    value
        .split(",")
        .map((item) => Number(item.trim()))
        .filter((item) => !Number.isNaN(item) && item > 0);

const getTypeFromData = (data) => {
    if (data?.isCategory) return "category";
    if (data?.isGrid) return "grid";
    if (data?.scrollable || data?.autoscroll || data?.dots || data?.infinite) return "carousel";
    return "normal";
};

const HEX = /^#[0-9a-f]{6}$/i;

const AddBannerSetting = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const stateData = location.state || {};
    const mode = stateData.mode || "add";
    const isEdit = mode === "edit";
    const initialData = stateData.data || null;
    const enterNav = useEnterToNext();

    const [form, setForm] = useState(INITIAL_FORM);
    const [desktopColumnsText, setDesktopColumnsText] = useState("");
    const [mobileColumnsText, setMobileColumnsText] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const createMutation = useCreateBannerSetting();
    const updateMutation = useUpdateBannerSetting();
    const { data: filterSettings, isLoading: filtersLoading } = useGetAllFilterSettings();

    const isSubmitting = createMutation.isPending || updateMutation.isPending;
    const isGridType = form.bannerType === "grid" || form.bannerType === "category";
    const isCarouselType = form.bannerType === "carousel";
    const usesVisibleItems = form.bannerType === "normal" || form.bannerType === "carousel";
    const hasType = !!form.bannerType;

    const filterOptions = useMemo(() => {
        const list = Array.isArray(filterSettings?.data) ? filterSettings.data : [];
        return list.map((item) => ({
            label: item.filterKey || item.filterLabel || `Key ${item.id}`,
            value: String(item.id),
            id: item.id,
        }));
    }, [filterSettings?.data]);

    useEffect(() => {
        if (!isEdit || !initialData) return;

        const desktopLayout = parseLayoutString(initialData.desktopLayout);
        const mobileLayout = parseLayoutString(initialData.mobileLayout);
        const bannerType = getTypeFromData(initialData);

        setForm({
            ...INITIAL_FORM,
            bannerType,
            imageKey: initialData.imageKey || "",
            title: initialData.title || "",
            description: initialData.description || "",
            filterKey: initialData.filterKey || "",
            backgroundColor: initialData.backgroundColor || "#ffffff",
            defaultRatio: initialData.desktopRatio || initialData.defaultRatio || "16/9",
            mobileRatio: initialData.mobileRatio || "4/3",
            gap: initialData.gap ?? true,
            mobileGap: initialData.mobileGap ?? false,
            centered: initialData.centered ?? true,
            full: initialData.full ?? false,
            isVisible: initialData.isVisible ?? true,
            displayOrder: initialData.displayOrder || 0,
            desktopLayout,
            mobileLayout,
            autoscroll: initialData.autoscroll ?? false,
            scrollable: initialData.scrollable ?? bannerType === "carousel",
            infinite: initialData.infinite ?? false,
            dots: initialData.dots ?? false,
            visibleCount: parseVisibleCount(initialData.visibleCount),
            scrollInterval: initialData.scrollInterval || 3000,
        });
        setDesktopColumnsText(columnsToText(desktopLayout.columns));
        setMobileColumnsText(columnsToText(mobileLayout.columns));
    }, [isEdit, initialData]);

    const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

    const handleTypeSelect = (bannerType) => {
        setForm((prev) => ({
            ...prev,
            bannerType,
            scrollable: bannerType === "carousel",
            autoscroll: bannerType === "carousel" ? prev.autoscroll : false,
            infinite: bannerType === "carousel" ? prev.infinite : false,
            dots: bannerType === "carousel" ? prev.dots : false,
            desktopLayout: bannerType === "grid" || bannerType === "category" ? prev.desktopLayout : INITIAL_FORM.desktopLayout,
            mobileLayout: bannerType === "grid" || bannerType === "category" ? prev.mobileLayout : INITIAL_FORM.mobileLayout,
        }));
        setError("");
    };

    const handleVisibleCountChange = (device, value) =>
        setForm((prev) => ({ ...prev, visibleCount: { ...prev.visibleCount, [device]: Number(value) } }));

    const handleColumnsTextChange = (device, value) => {
        const columns = textToColumns(value);
        if (device === "desktop") {
            setDesktopColumnsText(value);
            setForm((prev) => ({ ...prev, desktopLayout: { ...prev.desktopLayout, columns } }));
        } else {
            setMobileColumnsText(value);
            setForm((prev) => ({ ...prev, mobileLayout: { ...prev.mobileLayout, columns } }));
        }
    };

    const resetForm = () => {
        setForm(INITIAL_FORM);
        setDesktopColumnsText("");
        setMobileColumnsText("");
        setError("");
        setSuccess("");
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (!form.bannerType) return setError("Choose A Banner Type.");
        if (!form.imageKey.trim()) return setError("Enter The Image Key.");
        if (!form.filterKey) return setError("Select A Filter Key.");
        if (isGridType && form.desktopLayout.columns.length === 0) return setError("Enter The Desktop Columns For A Grid Banner.");
        if (isGridType && form.mobileLayout.columns.length === 0) return setError("Enter The Mobile Columns For A Grid Banner.");

        const payload = {
            imageKey: form.imageKey.trim(),
            title: form.title.trim(),
            description: form.description.trim(),
            filterKey: form.filterKey,
            gap: form.gap,
            mobileGap: form.mobileGap,
            centered: form.centered,
            full: form.full,
            backgroundColor: form.backgroundColor,
            defaultRatio: form.defaultRatio,
            desktopRatio: form.defaultRatio,
            mobileRatio: form.mobileRatio,
            mobileRows: "",
            desktopColumns: "auto",
            isVisible: form.isVisible,
            isGrid: isGridType,
            isCategory: form.bannerType === "category",
            autoscroll: isCarouselType ? form.autoscroll : false,
            scrollable: isCarouselType ? form.scrollable : false,
            infinite: isCarouselType ? form.infinite : false,
            dots: isCarouselType ? form.dots : false,
            visibleCount: JSON.stringify(form.visibleCount),
            scrollInterval: Number(form.scrollInterval),
            displayOrder: Number(form.displayOrder),
            desktopLayout: isGridType ? form.desktopLayout : INITIAL_FORM.desktopLayout,
            mobileLayout: isGridType ? form.mobileLayout : INITIAL_FORM.mobileLayout,
        };

        const mutation = isEdit ? updateMutation : createMutation;
        const mutationPayload = isEdit && initialData ? { id: initialData.id, formData: payload } : payload;

        mutation.mutate(mutationPayload, {
            onSuccess: () => {
                setSuccess(isEdit ? "Banner Setting Updated." : "Banner Setting Created.");
                if (!isEdit) resetForm();
                setTimeout(() => navigate(-1), 900);
            },
            onError: (err) => setError(err?.response?.data?.message || err?.message || "Could Not Save The Banner Setting."),
        });
    };

    const selectedType = BANNER_TYPES.find((t) => t.id === form.bannerType);

    return (
        <FormPage
            title={isEdit ? "Edit Banner Setting" : "Add Banner Setting"}
            subtitle="Choose The Banner Type First, Then Fill Only The Settings It Needs."
            icon={LayoutTemplate}
            badge={selectedType && <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-xs font-medium text-[var(--primary-color)]">{selectedType.label}</span>}
            onBack={() => navigate(-1)}
        >
            <form onSubmit={handleSubmit} onKeyDown={enterNav} noValidate className="grid gap-[16px]">
                {(error || success) && (
                    <FormAlert type={error ? "error" : "success"} onClose={() => { setError(""); setSuccess(""); }}>
                        {error || success}
                    </FormAlert>
                )}

                <FormSection icon={LayoutTemplate} title="Banner Type" subtitle="Use The Arrow Keys Or Click A Card. Enter Moves On.">
                    <div role="radiogroup" aria-label="Banner Type" className="grid gap-[12px] sm:grid-cols-2 lg:grid-cols-4">
                        {BANNER_TYPES.map((type, i) => {
                            const Icon = type.icon;
                            const selected = form.bannerType === type.id;
                            const tabbable = hasType ? selected : i === 0;
                            return (
                                <label
                                    key={type.id}
                                    className={cn(
                                        "relative m-0 flex cursor-pointer flex-col gap-2 rounded-xl border border-solid p-[12px] transition",
                                        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--focus-ring)]",
                                        selected
                                            ? "border-[var(--primary-color)] bg-[var(--primary-soft)]"
                                            : "border-border bg-surface hover:bg-surface-muted",
                                        isSubmitting && "pointer-events-none opacity-60"
                                    )}
                                >
                                    <input
                                        type="radio"
                                        name="bannerType"
                                        value={type.id}
                                        checked={selected}
                                        tabIndex={tabbable ? 0 : -1}
                                        autoFocus={!isEdit && i === 0}
                                        disabled={isSubmitting}
                                        onChange={() => handleTypeSelect(type.id)}
                                        onKeyDown={(e) => {
                                            // Enter picks the focused card (if none is picked yet) and moves on.
                                            if (e.key === "Enter" && !selected) handleTypeSelect(type.id);
                                        }}
                                        className="sr-only"
                                    />
                                    <span className="flex items-center justify-between">
                                        <span
                                            className={cn(
                                                "inline-flex h-9 w-9 items-center justify-center rounded-lg",
                                                selected ? "bg-[var(--primary-color)] text-white" : "bg-surface-muted text-secondaryText"
                                            )}
                                        >
                                            <Icon className="h-[18px] w-[18px]" />
                                        </span>
                                        {selected && <Check className="h-4 w-4 text-[var(--primary-color)]" />}
                                    </span>
                                    <span className="text-sm font-semibold text-primaryText">{type.label}</span>
                                    <span className="text-xs text-mutedText">{type.description}</span>
                                </label>
                            );
                        })}
                    </div>
                </FormSection>

                {hasType && (
                    <>
                        <div className="grid items-start gap-[16px] lg:grid-cols-2">
                            <FormSection icon={Settings2} title="General" subtitle="Where The Banner Section Shows And What It Says.">
                                <div className="grid gap-[12px] sm:grid-cols-2">
                                    <FormField label="Image Key" htmlFor="bs-key" required hint="The Key The Banner Images Are Saved Under.">
                                        <TextInput
                                            id="bs-key"
                                            icon={KeyRound}
                                            autoFocus={isEdit}
                                            value={form.imageKey}
                                            onChange={(e) => updateField("imageKey", e.target.value)}
                                            placeholder="E.g. home-main-banner"
                                            disabled={isSubmitting}
                                        />
                                    </FormField>
                                    <FormField label="Display Order" htmlFor="bs-order" required>
                                        <TextInput
                                            id="bs-order"
                                            icon={ArrowUpDown}
                                            type="number"
                                            min={0}
                                            value={form.displayOrder}
                                            onChange={(e) => updateField("displayOrder", e.target.value)}
                                            disabled={isSubmitting}
                                        />
                                    </FormField>
                                </div>

                                <FormField label="Filter Key" htmlFor="bs-filter" required>
                                    <SearchSelect
                                        id="bs-filter"
                                        options={filterOptions}
                                        value={form.filterKey ? String(form.filterKey) : ""}
                                        onChange={(v, opt) => updateField("filterKey", opt ? opt.id : "")}
                                        placeholder="Search Filter Keys"
                                        emptyText="No Filter Keys Found"
                                        loading={filtersLoading}
                                        disabled={isSubmitting}
                                        icon={Filter}
                                    />
                                </FormField>

                                <FormField label="Title" htmlFor="bs-title" hint="Optional.">
                                    <TextInput
                                        id="bs-title"
                                        icon={Type}
                                        value={form.title}
                                        onChange={(e) => updateField("title", e.target.value)}
                                        placeholder="E.g. New Arrivals"
                                        disabled={isSubmitting}
                                    />
                                </FormField>

                                <FormField label="Description" htmlFor="bs-desc" hint="Optional. Ctrl+Enter Moves On.">
                                    <TextArea
                                        id="bs-desc"
                                        value={form.description}
                                        onChange={(e) => updateField("description", e.target.value)}
                                        placeholder="A Short Line Shown With The Banner"
                                        rows={3}
                                        disabled={isSubmitting}
                                        className="resize-none"
                                    />
                                </FormField>

                                <FormField label="Background Colour" htmlFor="bs-bg" error={form.backgroundColor && !HEX.test(form.backgroundColor) ? "Use A Colour Like #FFFFFF." : undefined}>
                                    <div className="flex gap-2">
                                        <input
                                            type="color"
                                            aria-label="Pick Background Colour"
                                            tabIndex={-1}
                                            value={HEX.test(form.backgroundColor) ? form.backgroundColor : "#ffffff"}
                                            onChange={(e) => updateField("backgroundColor", e.target.value)}
                                            disabled={isSubmitting}
                                            className="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-solid border-border bg-surface p-1"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <TextInput
                                                id="bs-bg"
                                                icon={Palette}
                                                value={form.backgroundColor}
                                                onChange={(e) => updateField("backgroundColor", e.target.value)}
                                                placeholder="#ffffff"
                                                disabled={isSubmitting}
                                                invalid={!!form.backgroundColor && !HEX.test(form.backgroundColor)}
                                                className="font-mono"
                                            />
                                        </div>
                                    </div>
                                </FormField>
                            </FormSection>

                            <FormSection
                                icon={isGridType ? Grid3X3 : Proportions}
                                title={isGridType ? "Grid Layout" : "Display Layout"}
                                subtitle={isGridType ? "How Many Banners Sit In Each Row." : "Image Shape And How Many Show At Once."}
                            >
                                {isGridType && (
                                    <div className="grid gap-[12px] sm:grid-cols-2">
                                        <FormField label="Desktop Columns" htmlFor="bs-dcols" required hint="Per Row, Comma Separated. E.g. 2,1,1">
                                            <TextInput
                                                id="bs-dcols"
                                                icon={Columns3}
                                                value={desktopColumnsText}
                                                onChange={(e) => handleColumnsTextChange("desktop", e.target.value)}
                                                placeholder="2,1,1"
                                                disabled={isSubmitting}
                                            />
                                        </FormField>
                                        <FormField label="Mobile Columns" htmlFor="bs-mcols" required hint="E.g. 1,1">
                                            <TextInput
                                                id="bs-mcols"
                                                icon={Columns3}
                                                value={mobileColumnsText}
                                                onChange={(e) => handleColumnsTextChange("mobile", e.target.value)}
                                                placeholder="1,1"
                                                disabled={isSubmitting}
                                            />
                                        </FormField>
                                    </div>
                                )}

                                <div className="grid gap-[12px] sm:grid-cols-2">
                                    <FormField label="Desktop Ratio" htmlFor="bs-dratio" hint="Width / Height, E.g. 16/9">
                                        <TextInput
                                            id="bs-dratio"
                                            icon={Monitor}
                                            value={form.defaultRatio}
                                            onChange={(e) => updateField("defaultRatio", e.target.value)}
                                            placeholder="16/9"
                                            disabled={isSubmitting}
                                        />
                                    </FormField>
                                    <FormField label="Mobile Ratio" htmlFor="bs-mratio" hint="E.g. 4/3">
                                        <TextInput
                                            id="bs-mratio"
                                            icon={Smartphone}
                                            value={form.mobileRatio}
                                            onChange={(e) => updateField("mobileRatio", e.target.value)}
                                            placeholder="4/3"
                                            disabled={isSubmitting}
                                        />
                                    </FormField>
                                </div>

                                {usesVisibleItems && (
                                    <div className="grid gap-[12px]">
                                        <p className="m-0 flex items-center gap-1.5 text-xs font-medium text-secondaryText">
                                            <Eye className="h-3.5 w-3.5" /> Banners Visible At Once
                                        </p>
                                        <div className="grid gap-[12px] sm:grid-cols-3">
                                            {[
                                                ["desktop", "Desktop", Monitor],
                                                ["tablet", "Tablet", Tablet],
                                                ["mobile", "Mobile", Smartphone],
                                            ].map(([key, label, Icon]) => (
                                                <FormField key={key} label={<span className="inline-flex items-center gap-1"><Icon className="h-3.5 w-3.5" /> {label}</span>} htmlFor={`bs-vc-${key}`}>
                                                    <SelectInput
                                                        id={`bs-vc-${key}`}
                                                        options={COUNT_OPTIONS}
                                                        value={form.visibleCount[key]}
                                                        onChange={(v) => handleVisibleCountChange(key, v)}
                                                        disabled={isSubmitting}
                                                    />
                                                </FormField>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </FormSection>
                        </div>

                        <div className={cn("grid items-start gap-[16px]", isCarouselType && "lg:grid-cols-2")}>
                            <FormSection icon={SlidersHorizontal} title="Display Options" subtitle="Space Toggles A Switch, Enter Moves On.">
                                <div className={cn("grid gap-[12px] sm:grid-cols-2", !isCarouselType && "lg:grid-cols-4")}>
                                    <ToggleField label="Visible" description="Show This Section On The Website." checked={form.isVisible} onChange={(v) => updateField("isVisible", v)} disabled={isSubmitting} />
                                    <ToggleField label="Gap" description="Space Between Banners." checked={form.gap} onChange={(v) => updateField("gap", v)} disabled={isSubmitting} />
                                    <ToggleField label="Centered" description="Keep Banners In The Middle." checked={form.centered} onChange={(v) => updateField("centered", v)} disabled={isSubmitting} />
                                    <ToggleField label="Full Width" description="Run Edge To Edge." checked={form.full} onChange={(v) => updateField("full", v)} disabled={isSubmitting} />
                                </div>
                            </FormSection>

                            {isCarouselType && (
                                <FormSection icon={Images} title="Carousel" subtitle="How The Banners Slide.">
                                    <div className="grid gap-[12px] sm:grid-cols-2">
                                        <ToggleField label="Scrollable" description="Customers Can Swipe." checked={form.scrollable} onChange={(v) => updateField("scrollable", v)} disabled={isSubmitting} />
                                        <ToggleField label="Auto Scroll" description="Slides On Its Own." checked={form.autoscroll} onChange={(v) => updateField("autoscroll", v)} disabled={isSubmitting} />
                                        <ToggleField label="Infinite" description="Starts Again After The Last." checked={form.infinite} onChange={(v) => updateField("infinite", v)} disabled={isSubmitting} />
                                        <ToggleField label="Dots" description="Show Dots Under The Slides." checked={form.dots} onChange={(v) => updateField("dots", v)} disabled={isSubmitting} />
                                    </div>
                                    {form.autoscroll && (
                                        <FormField label="Auto Scroll Interval" htmlFor="bs-interval">
                                            <SelectInput
                                                id="bs-interval"
                                                options={INTERVAL_OPTIONS}
                                                value={form.scrollInterval}
                                                onChange={(v) => updateField("scrollInterval", Number(v))}
                                                disabled={isSubmitting}
                                            />
                                        </FormField>
                                    )}
                                </FormSection>
                            )}
                        </div>
                    </>
                )}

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
                        {isSubmitting ? (isEdit ? "Updating…" : "Saving…") : isEdit ? "Update Banner Setting" : "Save Banner Setting"}
                    </Button>
                </FormActions>
            </form>
        </FormPage>
    );
};

export default AddBannerSetting;
