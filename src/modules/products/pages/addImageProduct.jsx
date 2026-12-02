// Tag Image Updater: add or update a tag's images, videos, description and filters.
import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useProductContext } from '../context/productContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { getProductImages, getProductVideos } from '../../../utils/media.js';
import {
    Check, CheckCircle2, Circle, Film, ImagePlus, Images, Loader2, RefreshCw, ScanBarcode,
    SlidersHorizontal, Star, Tag, Upload, X,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { getProducts } from '../../../api/filterService.js';
import DragDropMedia from '../components/DragDropMedia.jsx';
import { useGetActiveFilterContents } from '../../../hooks/useFilterContent.js';
import { FormPage, FormSection, FormActions, FormAlert, FormField, fieldClass } from '../../../components/form';
import { Button } from '../../../components/ui/Button';
import { Skeleton } from '../../../components/ui/Skeleton';
import { cn } from '../../../utils/cn';
import { toTitleCase } from '../../../utils/format';

// Constants
const CONFIG = {
    imageTypes: ['image/jpeg', 'image/png', 'image/webp'],
    videoTypes: ['video/mp4', 'video/mov', 'video/avi', 'video/webm'],
    maxImageSize: 200 * 1024,
    maxVideoSize: 10 * 1024 * 1024,
    maxImages: 10, maxVideos: 5, minImages: 3,
    minTagLength: 3, minDescriptionLength: 10,
};
const MAX_DESCRIPTION = 500;
const FEEDBACK_DURATION = 3000;

const LoadingSkeleton = () => (
    <div className="mx-auto w-full max-w-[1200px] px-2 pb-[20px] pt-[16px] sm:px-[16px]">
        <Skeleton className="mb-[16px] h-[68px] w-full rounded-2xl" />
        <div className="grid gap-[16px] lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-[16px]">
                <Skeleton className="h-[180px] w-full rounded-2xl" />
                <Skeleton className="h-[240px] w-full rounded-2xl" />
                <Skeleton className="h-[160px] w-full rounded-2xl" />
            </div>
            <Skeleton className="h-[420px] w-full rounded-2xl" />
        </div>
    </div>
);

const AddImage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { tagkey: initialTagkey, isUpdate = false } = location.state || {};


    const {
        uploadImages, updateAllFields, getProductDetails,
        deleteMedia, createFormData, setError ,loading,error
    } = useProductContext();


    const { data: filters } = useGetActiveFilterContents();
    console.log(filters,'filters')

    const [formData, setFormData] = useState({
        tagKey: initialTagkey || '',
        description: '',
    });

    const [combinedMedia, setCombinedMedia] = useState({ images: [], videos: [] });
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [feedback, setFeedbackState] = useState({ error: '', success: '', info: '' });
    const [selectedFilters, setSelectedFilters] = useState({});



    // Optimized feedback setters
    const setFeedback = useCallback((type, message, autoClear = true) => {
        setFeedbackState({ error: '', success: '', info: '', [type]: message });
        setError?.(null);

        if (autoClear && (type === 'success' || type === 'info')) {
            setTimeout(() => setFeedbackState(prev => ({ ...prev, [type]: '' })), FEEDBACK_DURATION);
        }
    }, [setError]);


    const transformFilters = (data) => {
        const result = {};

        Object.entries(data).forEach(([key, items]) => {
            result[key] = items.map((item) => ({
                label: item.filterValue,
                value: item.id, // ✅ use ID (best practice)
            }));
        });

        return result;
    };

    const handleFilterChange = useCallback((key, values) => {
        setSelectedFilters((prev) => ({
            ...prev,
            [key]: values,
        }));
    }, []);

    const checkboxData = useMemo(() => {
        if (!filters) return {};
        return transformFilters(filters);
    }, [filters]);

    const safeParse = (val) => {
        try {
            return val ? JSON.parse(val) : [];
        } catch {
            return [];
        }
    };

    // Fetch existing data
    useEffect(() => {
        console.log('Fetching existing data...' ,isUpdate ,initialTagkey);
        if (!isUpdate || !initialTagkey) return;

        const fetchData = async () => {
            try {
                const detailsRes = await getProductDetails(initialTagkey);
                console.log(detailsRes, 'detailsRes');

                const mapToItems = (pathsStr, type) => {
                    const pathsArray = safeParse(pathsStr);
                    return pathsArray.map((path, index) => ({
                        id: `existing-${type}-${index}-${path}`,
                        src: type === 'image'
                            ? getProductImages(path)
                            : getProductVideos(path),
                        alt: `Existing ${type} ${index + 1}`,
                        type,
                        isExisting: true,
                        serverPath: path,
                    }));
                };

                setCombinedMedia({
                    images: mapToItems(detailsRes?.ImagePath , 'image'),
                    videos: mapToItems(detailsRes?.VideoPath, 'video'),
                });


                setFormData(prev => ({
                    ...prev,
                    tagKey: initialTagkey,
                    description: detailsRes.Description ?? '',
                }));

            } catch (err) {
                console.error('Failed to load product details:', err);
                setFeedback('error', 'Could Not Load The Saved Media For This Tag');
            }
        };

        fetchData();
    }, [isUpdate, initialTagkey]);

    console.log(combinedMedia, 'combinedMedia')
    // Cleanup object URLs
    useEffect(() => {
        return () => {
            [...combinedMedia.images, ...combinedMedia.videos].forEach(item => {
                if (!item.isExisting && item.src?.startsWith('blob:')) {
                    URL.revokeObjectURL(item.src);
                }
            });
        };
    }, [combinedMedia]);

    // Optimized media preparation
    const prepareMediaForUpload = useCallback((mediaItems) => ({
        pathsArray: mediaItems.map(item => item.isExisting ? item.serverPath : null),
        newFiles: mediaItems.filter(item => !item.isExisting).map(item => item.file).filter(Boolean),
    }), []);

    // Optimized validation
    const validateForm = useCallback(() => {
        const errors = [];
        const { tagKey, description } = formData;
        const cleanImages = combinedMedia.images.filter(img =>
            (img.isExisting && img.serverPath) || img.file instanceof File
        );
        const totalImages = cleanImages.length;
        const newImages = cleanImages.filter(img => !img.isExisting);

        if (!tagKey.trim()) errors.push('Tag Key Is Required');
        else if (tagKey.trim().length < CONFIG.minTagLength) errors.push(`Tag Key Needs At Least ${CONFIG.minTagLength} Characters`);

        if (description.trim() && description.trim().length < CONFIG.minDescriptionLength) {
            errors.push(`Description Needs At Least ${CONFIG.minDescriptionLength} Characters`);
        }

        if (totalImages < CONFIG.minImages) errors.push(`Add At Least ${CONFIG.minImages} Images (${totalImages} Now)`);
        if (totalImages > CONFIG.maxImages) errors.push(`Up To ${CONFIG.maxImages} Images Allowed (${totalImages} Now)`);

        // Validate new files
        if (newImages.length) {
            const invalidFile = newImages.find(img => !CONFIG.imageTypes.includes(img.file.type) || img.file.size > CONFIG.maxImageSize);
            if (invalidFile) errors.push(`Image Not Allowed: ${invalidFile.file.name}`);
        }

        const cleanVideos = combinedMedia.videos.filter(v =>
            (v.isExisting && v.serverPath) || v.file instanceof File
        );

        if (cleanVideos.length > CONFIG.maxVideos) errors.push(`Up To ${CONFIG.maxVideos} Videos Allowed`);

        const newVideos = cleanVideos.filter(v => !v.isExisting && v.file instanceof File);
        if (newVideos.length) {
            const invalidVideo = newVideos.find(v => !CONFIG.videoTypes.includes(v.file.type) || v.file.size > CONFIG.maxVideoSize);
            if (invalidVideo) errors.push(`Video Not Allowed: ${invalidVideo.file.name}`);
        }

        return { isValid: !errors.length, errors };
    }, [formData, combinedMedia]);

    // Optimized submit handler
    const handleSubmit = useCallback(async () => {
        const validation = validateForm();
        if (!validation.isValid) {
            setFeedback('error', validation.errors.join(', '));
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);

        try {
            const imagesData = prepareMediaForUpload(combinedMedia.images);
            const videosData = prepareMediaForUpload(combinedMedia.videos);

            console.log(selectedFilters,'selectedFiltersinPage')

            const fd = createFormData(
                isUpdate,
                formData.tagKey.trim(),
                imagesData.newFiles,
                videosData.newFiles,
                formData.description.trim(),
                imagesData.pathsArray,
                videosData.pathsArray,
                selectedFilters
            );

            const onProgress = (percent) => setUploadProgress(percent);

            const result = isUpdate
                ? await updateAllFields(fd, onProgress)
                : await uploadImages(fd, onProgress);

          
                await getProducts();
                queryClient.invalidateQueries(['filter-items', result?.filters]);

                setUploadProgress(100);
                setFeedback('success', isUpdate ? 'Tag Media Updated.' : 'Tag Media Uploaded.', false);

                localStorage.setItem('productTagkey', formData.tagKey);

                setTimeout(() => {
                    navigate('/admin/product/manage/single', { state: { tagkey: formData.tagKey } });
                }, 1500);
            

            
        } catch (err) {
            console.error('Upload error:', err);
            setFeedback('error', err.message || 'Saving Failed. Please Try Again.');
        } finally {
            setIsUploading(false);
        }
    }, [formData, isUpdate, combinedMedia, validateForm, prepareMediaForUpload, createFormData,
        updateAllFields, uploadImages, queryClient, navigate, setFeedback ,selectedFilters]);

    // Optimized completion status
    const completionStatus = useCallback(() => {
        const { tagKey, description } = formData;
        const { images } = combinedMedia;

        const checks = [
            tagKey.trim().length >= CONFIG.minTagLength,
            !description.trim() || description.trim().length >= CONFIG.minDescriptionLength,
            images.length >= CONFIG.minImages,
            true // videos optional
        ];

        const completed = checks.filter(Boolean).length;
        const total = checks.length;

        return {
            status: completed === total ? 'complete' : completed === 0 ? 'incomplete' : 'partial',
            text: completed === total ? 'Ready' : completed === 0 ? 'Not Started' : 'In Progress',
            count: `${completed}/${total}`,
        };
    }, [formData, combinedMedia]);

    const status = completionStatus();
    const tagRef = useRef(null);
    const descRef = useRef(null);

    const tagOk = formData.tagKey.trim().length >= CONFIG.minTagLength;
    const descLen = formData.description.trim().length;
    const descOk = !descLen || descLen >= CONFIG.minDescriptionLength;
    const imgCount = combinedMedia.images.length;
    const vidCount = combinedMedia.videos.length;
    const filterCount = Object.values(selectedFilters).reduce((n, v) => n + (v?.length || 0), 0);
    const cover = combinedMedia.images[0];

    const resetForm = () => {
        [...combinedMedia.images, ...combinedMedia.videos].forEach(item => {
            if (!item.isExisting && item.src?.startsWith('blob:')) URL.revokeObjectURL(item.src);
        });
        setFormData({ tagKey: initialTagkey || '', description: '' });
        if (!isUpdate || !initialTagkey) setCombinedMedia({ images: [], videos: [] });
        setSelectedFilters({});
        setFeedback('info', 'Form Reset');
    };

    if (loading) {
        return <LoadingSkeleton />;
    }

    if (isUpdate && !formData.tagKey && initialTagkey) {
        return <LoadingSkeleton />;
    }

    const checks = [
        { label: 'Tag Key', done: tagOk, detail: tagOk ? formData.tagKey.trim() : `At Least ${CONFIG.minTagLength} Characters`, required: true },
        { label: 'Images', done: imgCount >= CONFIG.minImages, detail: `${imgCount} Of ${CONFIG.minImages}+ (Max ${CONFIG.maxImages})`, required: true },
        { label: 'Description', done: descOk && descLen > 0, warn: !descOk, detail: !descLen ? 'Optional, Recommended' : descOk ? `${descLen} Characters` : `At Least ${CONFIG.minDescriptionLength} Characters`, required: false },
        { label: 'Videos', done: vidCount > 0, detail: vidCount ? `${vidCount} Of ${CONFIG.maxVideos}` : 'Optional', required: false },
        { label: 'Filters', done: filterCount > 0, detail: filterCount ? `${filterCount} Selected` : 'Optional', required: false },
    ];
    const requiredDone = checks.filter((c) => c.required && c.done).length;
    const requiredTotal = checks.filter((c) => c.required).length;
    const allDone = checks.filter((c) => c.done).length;
    const ready = status.status === 'complete';

    const badge = (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                ready
                    ? 'bg-[color-mix(in_srgb,var(--success-color)_14%,transparent)] text-[var(--success-color)]'
                    : 'bg-[color-mix(in_srgb,var(--warning-color)_14%,transparent)] text-[var(--warning-color)]'
            )}
        >
            {ready ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
            {ready ? 'Ready To Save' : `${requiredDone}/${requiredTotal} Required Done`}
        </span>
    );

    return (
        <FormPage
            title={isUpdate ? 'Update Tag Media' : 'Tag Image Updater'}
            subtitle={isUpdate ? `Editing Tag ${formData.tagKey}` : 'Add Images, Videos And Filters For A Tag'}
            icon={ImagePlus}
            badge={badge}
            onBack={() => navigate(-1)}
        >
            {/* Upload progress */}
            {isUploading && (
                <div className="fixed inset-0 z-[1400] flex items-center justify-center bg-[rgba(8,12,20,0.6)] p-[16px] backdrop-blur-[6px]">
                    <div className="w-full max-w-[380px] rounded-[20px] border border-border bg-surface p-[24px] text-center shadow-[0_32px_80px_-24px_rgba(8,12,20,0.55)]">
                        <span className="mx-auto mb-[12px] inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-color)]">
                            <Loader2 className="h-6 w-6 animate-spin" />
                        </span>
                        <p className="m-0 text-sm font-semibold text-primaryText">{isUpdate ? 'Updating Tag Media' : 'Uploading Tag Media'}</p>
                        <p className="m-0 mt-1 text-xs text-mutedText">Please Keep This Window Open.</p>
                        <div className="mt-[16px] h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div className="h-full rounded-full bg-[var(--primary-color)] transition-all duration-300 ease-out" style={{ width: `${uploadProgress}%` }} />
                        </div>
                        <p className="m-0 mt-2 text-xs font-medium tabular-nums text-secondaryText">{uploadProgress}%</p>
                    </div>
                </div>
            )}

            <div className="mb-[16px] space-y-2 empty:hidden">
                <FormAlert type="error" onClose={() => setFeedbackState((p) => ({ ...p, error: '' }))}>{feedback.error || error}</FormAlert>
                <FormAlert type="success">{feedback.success && `${feedback.success} Opening The Product…`}</FormAlert>
                {feedback.info && (
                    <div className="rounded-xl border border-solid border-border bg-surface-muted px-[12px] py-2.5 text-xs text-secondaryText">{feedback.info}</div>
                )}
            </div>

            <div className="grid items-start gap-[16px] lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="min-w-0 space-y-[16px]">
                    {/* Tag */}
                    <FormSection title="Tag Details" subtitle="Scan Or Type The Tag Number" icon={Tag} bodyClassName="md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
                        <FormField
                            label="Tag Key"
                            htmlFor="tag-key"
                            required
                            hint={isUpdate ? 'The Tag Key Cannot Be Changed' : 'Press Enter To Move To The Description'}
                            error={formData.tagKey && !tagOk ? `At Least ${CONFIG.minTagLength} Characters` : ''}
                        >
                            <div className="relative">
                                <ScanBarcode className="pointer-events-none absolute left-[12px] top-1/2 h-4 w-4 -translate-y-1/2 text-mutedText" />
                                <input
                                    id="tag-key"
                                    ref={tagRef}
                                    type="text"
                                    autoFocus={!isUpdate}
                                    autoComplete="off"
                                    value={formData.tagKey}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, tagKey: e.target.value }))}
                                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); descRef.current?.focus(); } }}
                                    placeholder="E.g. BMG10234"
                                    disabled={isUpdate}
                                    className={fieldClass(formData.tagKey && !tagOk, 'h-10 pl-[36px] font-mono tracking-wide')}
                                />
                                {tagOk && <Check className="absolute right-[12px] top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--success-color)]" />}
                            </div>
                        </FormField>
                        <FormField
                            label="Description"
                            htmlFor="tag-description"
                            hint={`Optional, At Least ${CONFIG.minDescriptionLength} Characters`}
                            error={!descOk ? `At Least ${CONFIG.minDescriptionLength} Characters (${descLen} Now)` : ''}
                        >
                            <div className="relative">
                                <textarea
                                    id="tag-description"
                                    ref={descRef}
                                    rows={3}
                                    maxLength={MAX_DESCRIPTION}
                                    value={formData.description}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                                    placeholder="Describe The Piece: Design, Stone, Finish, Occasion…"
                                    className={fieldClass(!descOk, 'resize-y py-2 pb-[22px]')}
                                />
                                <span className="pointer-events-none absolute bottom-1.5 right-[10px] text-[11px] tabular-nums text-mutedText">
                                    {formData.description.length}/{MAX_DESCRIPTION}
                                </span>
                            </div>
                        </FormField>
                    </FormSection>

                    {/* Images */}
                    <FormSection
                        title="Product Images"
                        subtitle={`At Least ${CONFIG.minImages}, Up To ${CONFIG.maxImages}. JPG, PNG Or WebP Up To 200 KB.`}
                        icon={Images}
                        aside={<CountPill value={imgCount} min={CONFIG.minImages} max={CONFIG.maxImages} />}
                    >
                        <DragDropMedia
                            items={combinedMedia.images}
                            onItemsChange={(images) => setCombinedMedia((prev) => ({ ...prev, images }))}
                            maxItems={CONFIG.maxImages}
                            accept="image/jpeg,image/png,image/webp"
                            type="image"
                            onDeleteExisting={(path) => deleteMedia(formData.tagKey, path, 'image')}
                        />
                    </FormSection>

                    {/* Videos */}
                    <FormSection
                        title="Product Videos"
                        subtitle={`Optional, Up To ${CONFIG.maxVideos}. MP4, MOV Or WebM Up To 10 MB.`}
                        icon={Film}
                        aside={<CountPill value={vidCount} max={CONFIG.maxVideos} />}
                    >
                        <DragDropMedia
                            items={combinedMedia.videos}
                            onItemsChange={(videos) => setCombinedMedia((prev) => ({ ...prev, videos }))}
                            maxItems={CONFIG.maxVideos}
                            accept="video/mp4,video/mov,video/avi,video/webm"
                            type="video"
                            onDeleteExisting={(path) => deleteMedia(formData.tagKey, path, 'video')}
                        />
                    </FormSection>

                    {/* Filters */}
                    {Object.keys(checkboxData).length > 0 && (
                        <FormSection
                            title="Filters"
                            subtitle="Where This Piece Shows Up In The Shop Filters"
                            icon={SlidersHorizontal}
                            aside={filterCount > 0 && (
                                <button type="button" onClick={() => setSelectedFilters({})} className="border-0 bg-transparent p-0 text-xs font-medium text-[var(--primary-color)] hover:underline">
                                    Clear All
                                </button>
                            )}
                        >
                            {Object.entries(checkboxData).map(([key, options]) => (
                                <FilterGroup
                                    key={key}
                                    label={toTitleCase(key)}
                                    options={options}
                                    selected={selectedFilters[key] || []}
                                    onChange={(values) => handleFilterChange(key, values)}
                                />
                            ))}
                        </FormSection>
                    )}
                </div>

                {/* Preview + checklist */}
                <aside className="space-y-[16px] lg:sticky lg:top-[80px]">
                    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <div className="relative aspect-[4/3] bg-surface-muted">
                            {cover ? (
                                <img src={cover.src} alt="Cover" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.src = '/fallback.jpg'; }} />
                            ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-mutedText">
                                    <ImagePlus className="h-8 w-8" strokeWidth={1.5} />
                                    <span className="text-xs">Cover Image Shows Here</span>
                                </div>
                            )}
                            {cover && (
                                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                                    <Star className="h-2.5 w-2.5 fill-current" /> Cover
                                </span>
                            )}
                        </div>
                        {combinedMedia.images.length > 1 && (
                            <div className="flex gap-1.5 overflow-x-auto border-b border-border px-[12px] py-2">
                                {combinedMedia.images.slice(1, 7).map((m) => (
                                    <img key={m.id} src={m.src} alt="" className="h-10 w-10 shrink-0 rounded-md border border-border object-cover" />
                                ))}
                                {combinedMedia.images.length > 7 && (
                                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-muted text-[11px] text-secondaryText">+{combinedMedia.images.length - 7}</span>
                                )}
                            </div>
                        )}
                        <div className="px-[16px] py-[12px]">
                            <p className="m-0 font-mono text-sm font-semibold tracking-wide text-primaryText">{formData.tagKey.trim() || 'Tag Key'}</p>
                            <p className="m-0 mt-1 line-clamp-3 text-xs text-mutedText">{formData.description.trim() || 'No Description Yet.'}</p>
                            {filterCount > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                    {Object.entries(selectedFilters).flatMap(([key, ids]) =>
                                        (ids || []).map((id) => {
                                            const opt = checkboxData[key]?.find((o) => o.value === id);
                                            return opt ? (
                                                <span key={`${key}-${id}`} className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-[11px] text-[var(--primary-color)]">{opt.label}</span>
                                            ) : null;
                                        })
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface px-[16px] py-[14px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <div className="mb-2.5 flex items-center justify-between">
                            <p className="m-0 text-sm font-semibold text-primaryText">Checklist</p>
                            <span className="text-xs tabular-nums text-mutedText">{allDone}/{checks.length}</span>
                        </div>
                        <div className="mb-[12px] h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                                className={cn('h-full rounded-full transition-all duration-300', ready ? 'bg-[var(--success-color)]' : 'bg-[var(--primary-color)]')}
                                style={{ width: `${Math.round((allDone / checks.length) * 100)}%` }}
                            />
                        </div>
                        <ul className="m-0 list-none space-y-2 p-0">
                            {checks.map((c) => (
                                <li key={c.label} className="flex items-start gap-2">
                                    <span
                                        className={cn(
                                            'mt-px inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full',
                                            c.done ? 'bg-[var(--success-color)] text-white' : c.warn ? 'bg-[var(--error-color)] text-white' : 'border border-solid border-border'
                                        )}
                                    >
                                        {c.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                                        {c.warn && <X className="h-2.5 w-2.5" strokeWidth={3} />}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center gap-1.5 text-xs font-medium text-primaryText">
                                            {c.label}
                                            {c.required && <span className="text-[10px] font-normal text-mutedText">Required</span>}
                                        </span>
                                        <span className="block truncate text-[11px] text-mutedText">{c.detail}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </aside>
            </div>

            <FormActions
                showEnterHint={false}
                left={
                    <>
                        <Button variant="ghost" size="md" onClick={resetForm} disabled={isUploading} icon={<RefreshCw className="h-4 w-4" />}>Reset</Button>
                        <Button variant="outline" size="md" onClick={() => navigate(-1)} disabled={isUploading}>Cancel</Button>
                    </>
                }
            >
                {!ready && <span className="hidden text-xs text-mutedText sm:inline">Add A Tag Key And {CONFIG.minImages}+ Images To Save</span>}
                <Button
                    size="md"
                    onClick={handleSubmit}
                    disabled={isUploading || !ready}
                    loading={isUploading}
                    icon={<Upload className="h-4 w-4" />}
                    className="min-w-[150px]"
                    data-shortcut="save"
                    title="Save (Ctrl+S)"
                >
                    {isUploading ? (isUpdate ? 'Updating…' : 'Uploading…') : isUpdate ? 'Update Tag Media' : 'Upload Tag Media'}
                </Button>
            </FormActions>
        </FormPage>
    );
};

// -------------------------------------------------------------------------
// Subcomponents
// -------------------------------------------------------------------------
const CountPill = ({ value, min, max }) => {
    const short = min && value < min;
    return (
        <span
            className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                short
                    ? 'bg-[color-mix(in_srgb,var(--warning-color)_14%,transparent)] text-[var(--warning-color)]'
                    : value > 0
                        ? 'bg-[var(--primary-soft)] text-[var(--primary-color)]'
                        : 'bg-surface-muted text-mutedText'
            )}
        >
            {value}/{max}{short ? ` · Need ${min - value} More` : ''}
        </span>
    );
};

/** A filter group as toggle chips (multi-select). */
const FilterGroup = ({ label, options, selected, onChange }) => {
    const toggle = (v) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);
    return (
        <div>
            <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-secondaryText">{label}</span>
                {selected.length > 0 && <span className="text-[11px] text-[var(--primary-color)]">{selected.length} Selected</span>}
            </div>
            <div className="flex flex-wrap gap-1.5">
                {options.map((o) => {
                    const on = selected.includes(o.value);
                    return (
                        <button
                            key={o.value}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggle(o.value)}
                            className={cn(
                                'inline-flex items-center gap-1 rounded-full border border-solid px-2.5 py-1 text-xs transition',
                                on
                                    ? 'border-[var(--primary-color)] bg-[var(--primary-soft)] font-medium text-[var(--primary-color)]'
                                    : 'border-border bg-surface text-secondaryText hover:border-[var(--primary-subtle)] hover:text-primaryText'
                            )}
                        >
                            {on && <Check className="h-3 w-3" strokeWidth={3} />}
                            {toTitleCase(o.label)}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default AddImage;
