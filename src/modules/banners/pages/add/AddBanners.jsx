// Add / edit a banner: /admin/banner/add (also budgetbanner/add). Edit mode comes from location.state { mode: 'edit', bannerData }.
import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Image as ImageIcon, LayoutTemplate, Link2, Monitor, RotateCcw, Save, Smartphone, SlidersHorizontal, X } from 'lucide-react';
import { useUpdateBannerMutation, useCreateBanners } from '../../hooks/useBudgetBanner';
import { useGetBannerSettings } from '../../../settings/hooks/useBannerSettings';
import { useGetAllFilterContents } from '../../../../hooks/useFilterContent';
import { useItemNames } from '../../../../hooks/useItemNames';
import { Button } from '../../../../components/ui/Button';
import {
    FormActions, FormAlert, FormField, FormPage, FormSection, ImageInput, SearchSelect, TextInput, ToggleField, useEnterToNext,
} from '../../../../components/form';

// ─── Initial State ────────────────────────────────────────────────────────────
const INITIAL_FORM = {
    categoryKey: '',
    imageKeyId: '',
    filterKeyId: '',
    filterId: '',
    link: '',
    desktopRatio: '',
    mobileRatio: '',
    rowSpan: '',
    isSingle: false,
    isBothUsed: false,
};

const INITIAL_FILES = {
    imageDesktop: null,
    imageMobile: null,
    existingDesktopImage: null,
    existingMobileImage: null,
};

const MAX_KB = 200;

/** "16 / 9" or "16:9" -> "16 / 9" for the preview box; anything else -> fallback. */
const toAspect = (ratio, fallback) => {
    const m = String(ratio || '').match(/^\s*(\d+(?:\.\d+)?)\s*[/:x]\s*(\d+(?:\.\d+)?)\s*$/i);
    return m && +m[1] > 0 && +m[2] > 0 ? `${m[1]} / ${m[2]}` : fallback;
};

// ─── Component ────────────────────────────────────────────────────────────────
const AddBanner = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { state = {} } = location;
    const isEdit = state?.mode === 'edit' && state?.bannerData;
    const bannerData = state?.bannerData || null;
    const enterNav = useEnterToNext();

    const { items } = useItemNames();
    const itemNames = useMemo(() => (items || []).map((item) => ({ label: item.ITEMNAME, value: item.ITEMID })), [items]);

    // ── remote data ──────────────────────────────────────────────────────────
    const { data: bannerSettingData, isLoading: settingsLoading } = useGetBannerSettings();
    const bannerKeyContent = useMemo(() => bannerSettingData?.data || [], [bannerSettingData]);

    const uploadMutation = useCreateBanners();
    const updateMutation = useUpdateBannerMutation();
    const isLoading = uploadMutation.isPending || updateMutation.isPending;

    // ── unified form state ────────────────────────────────────────────────────
    const [form, setForm] = useState(INITIAL_FORM);
    const [files, setFiles] = useState(INITIAL_FILES);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isGrid, setIsGrid] = useState(false);
    const [itemId, setItemId] = useState('');

    const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

    // Picking an item writes the link as itemId=<id>; a saved itemId link selects the item again.
    useEffect(() => {
        if (itemId) setField('link', `itemId=${itemId}`);
        else setField('link', '');
    }, [itemId]);

    useEffect(() => {
        if (form.link) {
            const [key, id] = form.link.split('=');
            if (key === 'itemId') setItemId(id);
        }
    }, [form.link]);

    // ── derived: selected banner-setting option ───────────────────────────────
    const selectedOption = useMemo(
        () => bannerKeyContent.find((item) => item.imageKey === form.categoryKey) || null,
        [bannerKeyContent, form.categoryKey]
    );

    // ── filter content from API ───────────────────────────────────────────────
    const { data: filterData } = useGetAllFilterContents({ filterKeyId: form.filterKeyId, isActive: true });
    const filterContent = useMemo(
        () => (filterData?.filters || []).map((item) => ({ label: item.filterValue, value: item.id })),
        [filterData]
    );

    // isBothUsed=true  → always show BOTH link and filter
    // isBothUsed=false → show filter if filterContent has items, else show link
    const showFilter = form.isBothUsed || filterContent.length > 0;
    const showLink = form.isBothUsed || filterContent.length === 0;

    // ── populate form in edit mode ────────────────────────────────────────────
    useEffect(() => {
        if (!isEdit || !bannerData?.images?.[0]) return;
        const firstImage = bannerData.images[0];
        setForm({
            categoryKey: bannerData.categoryKey || '',
            imageKeyId: bannerData.imageKey || '',
            filterKeyId: bannerData.filterId || '',
            filterId: bannerData.bannerFilterId || '',
            link: bannerData.link || '',
            desktopRatio: bannerData.desktopRatio || '',
            mobileRatio: bannerData.mobileRatio || '',
            rowSpan: bannerData.rowSpan || '',
            isSingle: !!bannerData.isSingle,
            isBothUsed: !!bannerData.isBothUsed,
        });
        setFiles((prev) => ({
            ...prev,
            existingDesktopImage: firstImage.desktop?.url || null,
            existingMobileImage: firstImage.mobile?.url || null,
        }));
    }, [isEdit, bannerData]);

    // ── sync isGrid & reset images when categoryKey changes ──────────────────
    useEffect(() => {
        if (!form.categoryKey || !bannerSettingData?.data) return;
        const setting = bannerSettingData.data.find((item) => item.imageKey === form.categoryKey);
        if (!setting) return;
        setIsGrid(!!setting.isGrid);
        setFiles((prev) => ({ ...prev, imageDesktop: null, imageMobile: null }));
    }, [form.categoryKey, bannerSettingData]);

    // ── submit ────────────────────────────────────────────────────────────────
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        const { categoryKey, filterId, filterKeyId, link, isSingle, isBothUsed } = form;

        if (!categoryKey.trim()) return setError('Select A Banner Section.');
        if (showFilter && !filterId) return setError('Select A Filter Value.');
        if (showLink && !link.trim()) return setError('Enter A Link Or Pick An Item Category.');

        if (!isEdit) {
            if (!files.imageDesktop) return setError('Add The Desktop Image.');
            if (!isSingle && !files.imageMobile) return setError('Add The Mobile Image, Or Turn On Single Banner.');
        }

        const payload = new FormData();
        payload.append('filterId', filterKeyId);
        payload.append('category_key', categoryKey);
        payload.append('image_key', form.imageKeyId);
        payload.append('link', link);
        payload.append('desktop_ratio', form.desktopRatio);
        payload.append('mobile_ratio', form.mobileRatio);
        payload.append('is_single', isSingle);
        payload.append('rowSpan', form.rowSpan);
        payload.append('isBothUse', isBothUsed);

        if (showFilter && filterId) payload.append('bannerFilterId', filterId);

        if (isEdit) {
            if (files.imageDesktop instanceof File) payload.append('image_desktop', files.imageDesktop);
            if (!isSingle && files.imageMobile instanceof File) payload.append('image_mobile', files.imageMobile);
        } else {
            payload.append('image_desktop', files.imageDesktop);
            if (!isSingle && files.imageMobile) payload.append('image_mobile', files.imageMobile);
        }

        const mutation = isEdit ? updateMutation : uploadMutation;
        mutation.mutate(isEdit ? { id: bannerData.id, formData: payload } : payload, {
            onSuccess: () => {
                setSuccess(`Banner ${isEdit ? 'Updated' : 'Uploaded'} Successfully.`);
                setTimeout(() => navigate('/admin/banner/manage'), 700);
            },
            onError: (err) => {
                setError(err?.response?.data?.error || err?.message || 'Could Not Save The Banner.');
            },
        });
    };

    // ── clear ─────────────────────────────────────────────────────────────────
    const handleClear = () => {
        setForm(INITIAL_FORM);
        setFiles(INITIAL_FILES);
        setItemId('');
        setIsGrid(false);
        setError('');
        setSuccess('');
    };

    const desktopAspect = toAspect(form.desktopRatio, '16 / 6');
    const mobileAspect = toAspect(form.mobileRatio, '4 / 5');

    // ── render ────────────────────────────────────────────────────────────────
    return (
        <FormPage
            title={isEdit ? 'Edit Banner' : 'Add Banner'}
            subtitle={isEdit ? 'Update The Images, Link And Layout Of This Banner.' : 'Pick Where The Banner Shows, Where It Links To, And Add Its Images.'}
            icon={ImageIcon}
            onBack={() => navigate(-1)}
        >
            <form onSubmit={handleSubmit} onKeyDown={enterNav} noValidate>
                {(error || success) && (
                    <FormAlert type={error ? 'error' : 'success'} onClose={() => { setError(''); setSuccess(''); }} className="mb-[16px]">
                        {error || success}
                    </FormAlert>
                )}

                <div className="grid items-start gap-[16px] lg:grid-cols-2">
                    {/* Placement & link */}
                    <FormSection icon={LayoutTemplate} title="Placement And Link" subtitle="Where The Banner Appears And Where A Click Takes The Customer.">
                        <FormField label="Banner Section" htmlFor="banner-section" required hint={selectedOption ? `${selectedOption.isGrid ? 'Grid' : 'Standard'} Section` : 'The Sections Come From Banner Settings.'}>
                            <SearchSelect
                                id="banner-section"
                                autoFocus={!isEdit}
                                options={bannerKeyContent}
                                value={form.categoryKey}
                                getOptionLabel={(opt) => opt?.imageKey || ''}
                                getOptionValue={(opt) => opt?.imageKey || ''}
                                onChange={(_, option) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        categoryKey: option?.imageKey || '',
                                        imageKeyId: option?.id || '',
                                        filterKeyId: option?.filterKey || '',
                                        // reset dependent fields when the section changes
                                        filterId: '',
                                        link: '',
                                    }))
                                }
                                placeholder="Search Banner Sections"
                                emptyText="No Banner Sections Found"
                                loading={settingsLoading}
                                disabled={isLoading}
                                icon={LayoutTemplate}
                            />
                        </FormField>

                        {form.filterKeyId && (
                            <ToggleField
                                label="Use Both Link And Filter"
                                description={form.isBothUsed ? 'The Link And The Filter Value Are Both Sent.' : 'Uses The Filter When One Exists, Otherwise The Link.'}
                                checked={form.isBothUsed}
                                onChange={(val) => setField('isBothUsed', val)}
                                disabled={isLoading}
                            />
                        )}

                        {showFilter && (
                            <FormField label="Filter Value" htmlFor="banner-filter" required>
                                <SearchSelect
                                    id="banner-filter"
                                    options={filterContent}
                                    value={form.filterId}
                                    onChange={(v) => setField('filterId', v || '')}
                                    placeholder="Search Filter Values"
                                    emptyText="No Filter Values Found"
                                    disabled={isLoading || !form.filterKeyId}
                                    icon={SlidersHorizontal}
                                />
                            </FormField>
                        )}

                        {showLink && (
                            <div className="grid gap-[12px] sm:grid-cols-2">
                                <FormField label="Link" htmlFor="banner-link" required hint="A Page Path, Full URL Or itemId=…">
                                    <TextInput
                                        id="banner-link"
                                        icon={Link2}
                                        value={form.link}
                                        onChange={(e) => setField('link', e.target.value)}
                                        disabled={isLoading}
                                        placeholder="https://example.com/banner"
                                    />
                                </FormField>
                                <FormField label="Or Pick An Item Category" htmlFor="banner-item" hint="Fills The Link For You.">
                                    <SearchSelect
                                        id="banner-item"
                                        options={itemNames}
                                        value={itemId}
                                        onChange={(v) => setItemId(v ? String(v) : '')}
                                        placeholder="Search Item Categories"
                                        emptyText="No Item Categories Found"
                                        disabled={isLoading}
                                    />
                                </FormField>
                            </div>
                        )}
                    </FormSection>

                    {/* Layout */}
                    <FormSection icon={SlidersHorizontal} title="Layout" subtitle={isGrid ? 'This Is A Grid Section, So Set How Many Rows The Banner Spans.' : 'Image Shape On Desktop And Mobile.'}>
                        <ToggleField
                            label="Single Banner"
                            description={form.isSingle ? 'One Desktop Image Is Used On Every Screen.' : 'Separate Images For Desktop And Mobile.'}
                            checked={form.isSingle}
                            onChange={(val) => {
                                setField('isSingle', val);
                                if (val) setFiles((prev) => ({ ...prev, imageMobile: null, existingMobileImage: null }));
                            }}
                            disabled={isLoading}
                        />

                        {!isGrid ? (
                            <div className="grid gap-[12px] sm:grid-cols-2">
                                <FormField label="Desktop Ratio" htmlFor="banner-desktop-ratio" hint="Width / Height, e.g. 16 / 6">
                                    <TextInput
                                        id="banner-desktop-ratio"
                                        icon={Monitor}
                                        value={form.desktopRatio}
                                        onChange={(e) => setField('desktopRatio', e.target.value)}
                                        disabled={isLoading}
                                        placeholder="16 / 9"
                                    />
                                </FormField>
                                {!form.isSingle && (
                                    <FormField label="Mobile Ratio" htmlFor="banner-mobile-ratio" hint="Width / Height, e.g. 4 / 5">
                                        <TextInput
                                            id="banner-mobile-ratio"
                                            icon={Smartphone}
                                            value={form.mobileRatio}
                                            onChange={(e) => setField('mobileRatio', e.target.value)}
                                            disabled={isLoading}
                                            placeholder="4 / 5"
                                        />
                                    </FormField>
                                )}
                            </div>
                        ) : (
                            <FormField label="Row Span" htmlFor="banner-row-span" hint="How Many Grid Rows This Banner Covers.">
                                <TextInput
                                    id="banner-row-span"
                                    inputMode="numeric"
                                    value={form.rowSpan}
                                    onChange={(e) => setField('rowSpan', e.target.value)}
                                    disabled={isLoading}
                                    placeholder="2"
                                />
                            </FormField>
                        )}
                    </FormSection>
                </div>

                {/* Images */}
                <FormSection
                    className="mt-[16px]"
                    icon={ImageIcon}
                    title="Banner Images"
                    subtitle="Paste A Copied Image, Drop A File, Or Choose One. The Box Shape Follows The Ratio Above."
                    bodyClassName={form.isSingle ? '' : 'md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]'}
                >
                    <ImageInput
                        label="Desktop Image"
                        value={files.imageDesktop}
                        existingUrl={files.existingDesktopImage}
                        onChange={(file) => setFiles((prev) => ({ ...prev, imageDesktop: file }))}
                        required={!isEdit || !files.existingDesktopImage}
                        disabled={isLoading}
                        maxSizeKB={MAX_KB}
                        aspect={desktopAspect}
                        icon={Monitor}
                        hint={isEdit && files.existingDesktopImage ? 'Leave As It Is To Keep The Current Image.' : undefined}
                    />
                    {!form.isSingle && (
                        <ImageInput
                            label="Mobile Image"
                            value={files.imageMobile}
                            existingUrl={files.existingMobileImage}
                            onChange={(file) => setFiles((prev) => ({ ...prev, imageMobile: file }))}
                            required={!isEdit || !files.existingMobileImage}
                            disabled={isLoading}
                            maxSizeKB={MAX_KB}
                            aspect={mobileAspect}
                            icon={Smartphone}
                            hint={isEdit && files.existingMobileImage ? 'Leave As It Is To Keep The Current Image.' : undefined}
                        />
                    )}
                </FormSection>

                <FormActions
                    left={
                        <>
                            <Button variant="outline" size="sm" onClick={handleClear} disabled={isLoading} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                                Clear
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} disabled={isLoading} icon={<X className="h-3.5 w-3.5" />}>
                                Cancel
                            </Button>
                        </>
                    }
                >
                    <Button type="submit" loading={isLoading} icon={<Save className="h-4 w-4" />}>
                        {isLoading ? (isEdit ? 'Updating…' : 'Uploading…') : isEdit ? 'Update Banner' : 'Save Banner'}
                    </Button>
                </FormActions>
            </form>
        </FormPage>
    );
};

export default AddBanner;
