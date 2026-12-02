// Add / edit a breadcrumb banner: /admin/breadcrumbbanner/add. Edit mode comes from location.state { mode: 'edit', id }.
import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FileText, Filter, Image as ImageIcon, Layers, PanelTop, RotateCcw, Save, Tags, X } from 'lucide-react';
import { useBreadCrumbUploadMutation, useBreadCrumbUpdateMutation } from '../../hooks/useBreadCrumbBanner';
import { useBannersQuery } from '../../hooks/useBreadCrumbBannerQuery';
import { useItemNames } from '../../../../hooks/useItemNames';
import { Button } from '../../../../components/ui/Button';
import {
    FormActions, FormAlert, FormField, FormPage, FormSection, ImageInput, SearchSelect, TextInput, useEnterToNext,
} from '../../../../components/form';

// value is what the API stores; label is what the admin sees.
const PAGE_OPTIONS = [
    { label: 'Products Page', value: 'products-page' },
    { label: 'Product Detail', value: 'product-detail' },
    { label: 'Cart', value: 'cart' },
    { label: 'Wishlist', value: 'wishlist' },
    { label: 'Account', value: 'account' },
    { label: 'Contact', value: 'contact' },
];

const MAX_KB = 5 * 1024;

const ComingSoon = () => (
    <span className="ml-1.5 rounded-full bg-surface-muted px-1.5 py-px text-[11px] font-medium text-mutedText">Coming Soon</span>
);

const AddBreadCrumbBanner = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const state = location.state || {};
    const isEdit = state?.mode === 'edit' && state?.id;
    const editId = state?.id ?? null;
    const enterNav = useEnterToNext();

    const { data: bannersData } = useBannersQuery();
    const banners = useMemo(() => bannersData?.data?.categories || [], [bannersData]);
    const { items: itemNames = [], loading: itemsLoading } = useItemNames();

    const uploadMutation = useBreadCrumbUploadMutation();
    const updateMutation = useBreadCrumbUpdateMutation();
    const isUploading = uploadMutation.isPending || uploadMutation.isLoading;
    const isUpdating = updateMutation.isPending || updateMutation.isLoading;
    const isBusy = isUploading || isUpdating;

    const [pages, setPages] = useState('');
    const [itemId, setItemId] = useState('');
    const [file, setFile] = useState(null);
    const [existingImagePath, setExistingImagePath] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const currentBanner = useMemo(() => {
        if (!isEdit) return null;
        return banners.find((b) => Number(b.id) === Number(editId)) || null;
    }, [isEdit, editId, banners]);

    useEffect(() => {
        if (isEdit && currentBanner) {
            setPages(currentBanner.pages ?? '');
            setItemId(String(currentBanner.itemId ?? ''));
            setExistingImagePath(currentBanner.image ?? null);
        }
    }, [isEdit, currentBanner]);

    const itemOptions = useMemo(
        () => itemNames.map((i) => ({ label: i.ITEMNAME, value: String(i.ITEMID) })),
        [itemNames]
    );

    // Item categories that already have a breadcrumb banner (one banner per category).
    const usedItemIds = useMemo(
        () => new Set(banners.filter((b) => !isEdit || Number(b.id) !== Number(editId)).map((b) => String(b.itemId))),
        [banners, isEdit, editId]
    );
    const itemTaken = !isEdit && itemId && usedItemIds.has(String(itemId));

    const handleClear = () => {
        setPages('');
        setItemId('');
        setFile(null);
        setError('');
        setSuccess('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!pages.trim()) return setError('Select A Page.');
        if (!itemId) return setError('Select An Item Category.');
        if (!isEdit && !file) return setError('Add The Banner Image.');
        if (itemTaken) return setError('This Item Category Already Has A Breadcrumb Banner. Edit That One Instead.');

        const payload = new FormData();
        if (isEdit) {
            payload.append('id', editId);
            if (file instanceof File) payload.append('image', file);
        } else {
            payload.append('image', file);
        }
        payload.append('pages', pages);
        payload.append('itemId', itemId);
        payload.append('subItemId', '');
        payload.append('filterId', '');

        const mutation = isEdit ? updateMutation : uploadMutation;
        const mutateArg = isEdit ? { payload, editId } : payload;

        mutation.mutate(mutateArg, {
            onSuccess: () => {
                setSuccess(isEdit ? 'Banner Updated Successfully.' : 'Banner Uploaded Successfully.');
                if (!isEdit) handleClear();
                setTimeout(() => navigate(-1), 700);
            },
            onError: (err) => {
                setError(err?.response?.data?.error || err?.message || (isEdit ? 'Update Failed.' : 'Upload Failed.'));
            },
        });
    };

    const pageLabel = PAGE_OPTIONS.find((p) => p.value === pages)?.label;
    const itemLabel = itemOptions.find((o) => o.value === String(itemId))?.label;

    return (
        <FormPage
            title={isEdit ? 'Edit Breadcrumb Banner' : 'Add Breadcrumb Banner'}
            subtitle="The Wide Image Shown Behind The Page Title And Breadcrumb On The Website."
            icon={PanelTop}
            onBack={() => navigate(-1)}
        >
            <form onSubmit={handleSubmit} onKeyDown={enterNav} noValidate>
                {(error || success) && (
                    <FormAlert type={error ? 'error' : 'success'} onClose={() => { setError(''); setSuccess(''); }} className="mb-[16px]">
                        {error || success}
                    </FormAlert>
                )}

                <div className="grid items-start gap-[16px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                    <FormSection icon={FileText} title="Where It Shows" subtitle="Pick The Page And The Item Category This Banner Belongs To.">
                        <FormField label="Page" htmlFor="bc-page" required>
                            <SearchSelect
                                id="bc-page"
                                autoFocus={!isEdit}
                                options={PAGE_OPTIONS}
                                value={pages}
                                onChange={(v) => setPages(v || '')}
                                placeholder="Select The Page"
                                disabled={isBusy}
                                icon={FileText}
                            />
                        </FormField>

                        <FormField
                            label="Item Category"
                            htmlFor="bc-item"
                            required
                            error={itemTaken ? 'Already Has A Breadcrumb Banner.' : undefined}
                            hint="One Banner Per Item Category."
                        >
                            <SearchSelect
                                id="bc-item"
                                options={itemOptions}
                                value={itemId}
                                onChange={(v) => setItemId(v ? String(v) : '')}
                                placeholder="Search Item Categories"
                                emptyText="No Item Categories Found"
                                loading={itemsLoading}
                                disabled={isBusy}
                                invalid={itemTaken}
                                icon={Tags}
                                renderOption={(o) => (
                                    <span className="flex items-center gap-2">
                                        <span className="truncate">{o.label}</span>
                                        {!isEdit && usedItemIds.has(o.value) && (
                                            <span className="shrink-0 rounded-full bg-surface-muted px-1.5 text-[11px] text-mutedText">Has Banner</span>
                                        )}
                                    </span>
                                )}
                            />
                        </FormField>

                        <div className="grid gap-[12px] sm:grid-cols-2" data-enter-skip="">
                            <FormField label={<>Sub Item<ComingSoon /></>}>
                                <TextInput icon={Layers} disabled placeholder="Not Available Yet" value="" readOnly />
                            </FormField>
                            <FormField label={<>Filter<ComingSoon /></>}>
                                <TextInput icon={Filter} disabled placeholder="Not Available Yet" value="" readOnly />
                            </FormField>
                        </div>
                    </FormSection>

                    <FormSection icon={ImageIcon} title="Banner Image" subtitle="Paste A Copied Image, Drop A File, Or Choose One. A Wide Image Works Best.">
                        <ImageInput
                            label="Image"
                            value={file}
                            existingUrl={existingImagePath}
                            onChange={setFile}
                            required={!isEdit}
                            disabled={isBusy}
                            maxSizeKB={MAX_KB}
                            aspect="16 / 4"
                            hint={isEdit ? 'Leave As It Is To Keep The Current Image.' : 'About 1920 × 480 Looks Sharp On Large Screens.'}
                        />

                        {(pageLabel || itemLabel) && (
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-mutedText">
                                <span>Shows On</span>
                                {pageLabel && <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 font-medium text-[var(--primary-color)]">{pageLabel}</span>}
                                {itemLabel && (
                                    <>
                                        <span>For</span>
                                        <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 font-medium text-[var(--primary-color)]">{itemLabel}</span>
                                    </>
                                )}
                            </div>
                        )}
                    </FormSection>
                </div>

                <FormActions
                    left={
                        <>
                            <Button variant="outline" size="sm" onClick={handleClear} disabled={isBusy} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                                Clear
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} disabled={isBusy} icon={<X className="h-3.5 w-3.5" />}>
                                Cancel
                            </Button>
                        </>
                    }
                >
                    <Button type="submit" loading={isBusy} icon={<Save className="h-4 w-4" />}>
                        {isBusy ? (isUploading ? 'Uploading…' : 'Updating…') : isEdit ? 'Update Banner' : 'Save Banner'}
                    </Button>
                </FormActions>
            </form>
        </FormPage>
    );
};

export default AddBreadCrumbBanner;
