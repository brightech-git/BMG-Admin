// Add / edit a combo (two or more tagged products sold together): /admin/combo/add.
// Edit mode: location.state is the combo row from Manage Combo Products ({ comboId, comboName, active, items }).
import { useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, PackagePlus, Plus, RotateCcw, Save, ScanLine, Tag, Trash2, X } from "lucide-react";
import { useProductContext } from "../../../products/context/productContext";
import { useCombo, useUpdateCombo } from "../../hooks/useCombo";
import { formatAmount, formatWeight } from "../../../../utils/format";
import { cn } from "../../../../utils/cn";
import { Button } from "../../../../components/ui/Button";
import { Badge } from "../../../../components/ui/Badge";
import { ProductImage } from "../../../../components/ui/ProductImage";
import {
    FormActions, FormAlert, FormField, FormPage, FormSection, TextInput, ToggleField, useEnterToNext,
} from "../../../../components/form";

const MIN_ITEMS = 2;

const mapComboItemToProduct = (item) => ({
    ITEMID: item.itemId,
    TAGNO: item.tagNo,
    ITEMNAME: item.itemName,
    SUBITEMNAME: item.subItemName,
    FinalAmount: item.finalAmount,
    ImagePath: item.images?.[0],
    NETWT: item.netWt,
    GRWT: item.grsWt,
    PURITY: item.purity,
    RATE: item.rate,
});

// The API stores active as "Y" / "N".
const isActiveValue = (v) => v === true || v === "Y" || v === "y";

function AddComboProducts() {
    const { getProductDetails } = useProductContext();
    const location = useLocation();
    const navigate = useNavigate();
    const enterNav = useEnterToNext();
    const tagRef = useRef(null);

    const editItem = location.state;
    const isEditMode = Boolean(editItem?.comboId);

    const [comboName, setComboName] = useState(editItem?.comboName || "");
    const [active, setActive] = useState(isEditMode ? isActiveValue(editItem?.active) : true);
    const [items, setItems] = useState(() => editItem?.items?.map(mapComboItemToProduct) || []);
    const [tagKey, setTagKey] = useState("");
    const [lookingUp, setLookingUp] = useState(false);
    const [tagError, setTagError] = useState("");
    const [lastAdded, setLastAdded] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const { mutate: createCombo, isPending: isCreating } = useCombo();
    const { mutate: updateCombo, isPending: isUpdating } = useUpdateCombo();
    const isSaving = isCreating || isUpdating;

    const totalPrice = useMemo(() => items.reduce((total, item) => total + Number(item.FinalAmount || 0), 0), [items]);
    const needed = Math.max(0, MIN_ITEMS - items.length);

    // Scan or type a tag, then Enter: the product is looked up and added to the list straight away.
    const addByTag = async () => {
        const tag = tagKey.trim();
        if (!tag) return setTagError("Scan Or Type A Tag Number.");
        if (items.some((item) => String(item.TAGNO) === tag)) {
            setTagError(`Tag ${tag} Is Already In This Combo.`);
            setTagKey("");
            return;
        }
        setLookingUp(true);
        setTagError("");
        try {
            const found = await getProductDetails(tag);
            const details = found && typeof found === "object" ? { ...found, TAGNO: found.TAGNO ?? tag } : null;
            if (!details || (!details.ITEMNAME && !details.ITEMID)) {
                setTagError(`No Product Found For Tag ${tag}.`);
                return;
            }
            if (items.some((item) => String(item.TAGNO) === String(details.TAGNO))) {
                setTagError(`Tag ${details.TAGNO} Is Already In This Combo.`);
            } else {
                setItems((prev) => [...prev, details]);
                setLastAdded(String(details.TAGNO));
            }
            setTagKey("");
        } catch (err) {
            setTagError(err?.response?.data?.error || err?.message || "Could Not Find That Product.");
        } finally {
            setLookingUp(false);
            // Keep the cursor in the tag box; a wrong tag stays selected so the next scan replaces it.
            setTimeout(() => {
                tagRef.current?.focus();
                tagRef.current?.select();
            }, 0);
        }
    };

    const handleTagKeyDown = (e) => {
        if (e.key !== "Enter" || e.shiftKey) return;
        // An empty tag box lets Enter move on to Save; otherwise Enter adds the product.
        if (!tagKey.trim()) return;
        e.preventDefault();
        e.nativeEvent.enterHandled = true;
        if (!lookingUp) addByTag();
    };

    const removeItem = (index) => {
        setItems((prev) => prev.filter((_, i) => i !== index));
        setLastAdded(null);
    };

    const handleReset = () => {
        setComboName(isEditMode ? editItem?.comboName || "" : "");
        setActive(isEditMode ? isActiveValue(editItem?.active) : true);
        setItems(isEditMode ? editItem?.items?.map(mapComboItemToProduct) || [] : []);
        setTagKey("");
        setTagError("");
        setLastAdded(null);
        setError("");
        setSuccess("");
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        if (!comboName.trim()) return setError("Enter The Combo Name.");
        if (items.length < MIN_ITEMS) return setError(`Add At Least ${MIN_ITEMS} Products To The Combo.`);

        const payload = {
            comboName: comboName.trim(),
            active: active ? "Y" : "N",
            items: items.map((item) => ({ itemId: item.ITEMID, tagNo: item.TAGNO })),
        };

        if (isEditMode) {
            updateCombo(
                { comboId: editItem.comboId, ...payload },
                {
                    onSuccess: () => {
                        setSuccess("Combo Updated.");
                        setTimeout(() => navigate("/admin/combo/manage"), 700);
                    },
                    onError: (err) => setError(err?.response?.data?.message || err?.message || "Could Not Update The Combo."),
                }
            );
            return;
        }

        createCombo(payload, {
            onSuccess: () => {
                setSuccess(`Combo "${payload.comboName}" Created. You Can Add Another One.`);
                setComboName("");
                setActive(true);
                setItems([]);
                setTagKey("");
                setLastAdded(null);
            },
            onError: (err) => setError(err?.response?.data?.message || err?.message || "Could Not Create The Combo."),
        });
    };

    return (
        <FormPage
            title={isEditMode ? "Edit Combo" : "Create Combo"}
            subtitle="Group Two Or More Products Together As A Combo."
            icon={PackagePlus}
            badge={isEditMode ? <Badge tone="neutral">#{editItem.comboId}</Badge> : null}
            onBack={() => navigate(-1)}
        >
            <form onSubmit={handleSubmit} onKeyDown={enterNav} noValidate className="grid gap-[16px]">
                {(error || success) && (
                    <FormAlert type={error ? "error" : "success"} onClose={() => { setError(""); setSuccess(""); }}>
                        {error || success}
                    </FormAlert>
                )}

                <div className="grid items-start gap-[16px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
                    <FormSection icon={PackagePlus} title="Combo Details" subtitle="Give The Combo A Name.">
                        <FormField label="Combo Name" htmlFor="cb-name" required>
                            <TextInput
                                id="cb-name"
                                icon={Tag}
                                autoFocus
                                value={comboName}
                                onChange={(e) => setComboName(e.target.value)}
                                placeholder="E.g. Bridal Set"
                                disabled={isSaving}
                            />
                        </FormField>
                        <ToggleField
                            label="Active"
                            description={active ? "Customers Can Buy This Combo." : "Hidden From Customers."}
                            checked={active}
                            onChange={setActive}
                            disabled={isSaving}
                        />

                        <div className="rounded-xl border border-solid border-border bg-surface-muted px-[12px] py-[12px]">
                            <p className="m-0 text-xs text-mutedText">Combo Total</p>
                            <p className="m-0 mt-0.5 text-sm font-semibold text-primaryText">{formatAmount(totalPrice)}</p>
                            <p className="m-0 mt-0.5 text-xs text-mutedText">Sum Of The Selected Product Prices.</p>
                        </div>
                    </FormSection>

                    <FormSection
                        icon={ScanLine}
                        title="Pick Products"
                        subtitle={`Scan Or Type A Tag Number And Press Enter. Add At Least ${MIN_ITEMS}.`}
                        aside={
                            <Badge tone={needed ? "warning" : "success"}>
                                {!needed && <Check className="h-3 w-3" />}
                                {items.length} / {MIN_ITEMS} Minimum
                            </Badge>
                        }
                    >
                        <FormField label="Tag Number" htmlFor="cb-tag" error={tagError || undefined} hint="Enter Adds The Product. With The Box Empty, Enter Moves To Save.">
                            <div className="flex gap-2">
                                <div className="min-w-0 flex-1">
                                    <TextInput
                                        id="cb-tag"
                                        ref={tagRef}
                                        icon={ScanLine}
                                        value={tagKey}
                                        onChange={(e) => {
                                            setTagKey(e.target.value);
                                            setTagError("");
                                        }}
                                        onKeyDown={handleTagKeyDown}
                                        placeholder="Scan Or Type A Tag Number"
                                        disabled={isSaving}
                                        invalid={!!tagError}
                                        autoComplete="off"
                                        spellCheck={false}
                                    />
                                </div>
                                <Button
                                    variant="soft"
                                    onClick={addByTag}
                                    loading={lookingUp}
                                    disabled={isSaving || !tagKey.trim()}
                                    icon={<Plus className="h-4 w-4" />}
                                    tabIndex={-1}
                                >
                                    Add
                                </Button>
                            </div>
                        </FormField>

                        {items.length === 0 ? (
                            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-[16px] py-10 text-center">
                                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-mutedText">
                                    <PackagePlus className="h-5 w-5" />
                                </span>
                                <p className="m-0 text-sm font-semibold text-primaryText">No Products Added Yet</p>
                                <p className="m-0 text-xs text-mutedText">Scan Or Type A Tag Number Above To Add Products.</p>
                            </div>
                        ) : (
                            <ul className="m-0 grid list-none gap-2 p-0">
                                {items.map((item, index) => {
                                    const fresh = lastAdded && String(item.TAGNO) === lastAdded;
                                    return (
                                        <li
                                            key={`${item.TAGNO}-${index}`}
                                            className={cn(
                                                "flex items-center gap-[12px] rounded-xl border border-solid px-[12px] py-2 transition-colors",
                                                fresh ? "border-[var(--primary-subtle)] bg-[var(--primary-soft)]" : "border-border bg-surface"
                                            )}
                                        >
                                            <span className="w-5 shrink-0 text-center text-xs text-mutedText">{index + 1}</span>
                                            <ProductImage src={item.ImagePath} alt={item.ITEMNAME} size="sm" />
                                            <div className="min-w-0 flex-1">
                                                <p className="m-0 truncate text-sm font-medium text-primaryText">
                                                    {item.ITEMNAME}
                                                    {item.SUBITEMNAME && <span className="font-normal text-mutedText"> · {item.SUBITEMNAME}</span>}
                                                </p>
                                                <p className="m-0 mt-0.5 flex flex-wrap gap-x-[12px] text-xs text-mutedText">
                                                    <span>Tag {item.TAGNO}</span>
                                                    {item.NETWT ? <span>Net Wt {formatWeight(item.NETWT)}</span> : null}
                                                    {fresh && <span className="font-medium text-[var(--primary-color)]">Just Added</span>}
                                                </p>
                                            </div>
                                            <span className="shrink-0 text-sm font-semibold text-primaryText">{formatAmount(item.FinalAmount || 0)}</span>
                                            <Button
                                                variant="danger-ghost"
                                                size="icon"
                                                onClick={() => removeItem(index)}
                                                disabled={isSaving}
                                                aria-label={`Remove Tag ${item.TAGNO}`}
                                                title="Remove"
                                                tabIndex={-1}
                                                icon={<Trash2 className="h-4 w-4" />}
                                            />
                                        </li>
                                    );
                                })}
                            </ul>
                        )}

                        {needed > 0 && items.length > 0 && (
                            <p className="m-0 text-xs text-[var(--warning-color)]">
                                Add {needed} More {needed === 1 ? "Product" : "Products"} To Save This Combo.
                            </p>
                        )}
                    </FormSection>
                </div>

                <FormActions
                    className="mt-0"
                    left={
                        <>
                            <Button variant="outline" size="sm" onClick={handleReset} disabled={isSaving} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                                Reset
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} disabled={isSaving} icon={<X className="h-3.5 w-3.5" />}>
                                Cancel
                            </Button>
                            <span className="text-xs text-mutedText">
                                Total <span className="font-semibold text-primaryText">{formatAmount(totalPrice)}</span> · {items.length} {items.length === 1 ? "Product" : "Products"}
                            </span>
                        </>
                    }
                >
                    <Button type="submit" loading={isSaving} icon={<Save className="h-4 w-4" />}>
                        {isSaving ? (isEditMode ? "Updating…" : "Saving…") : isEditMode ? "Update Combo" : "Create Combo"}
                    </Button>
                </FormActions>
            </form>
        </FormPage>
    );
}

export default AddComboProducts;
