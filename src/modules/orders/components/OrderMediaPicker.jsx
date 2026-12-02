// Optional photos and videos for a status update (e.g. packing photos, a parcel video).
// Choose, drop or paste. Limits match the backend: 10 images up to 5 MB, 3 videos up to 50 MB, 100 MB in all.
// Images over 5 MB are shrunk to WebP before they are added.
//   <OrderMediaPicker value={{ images, videos }} onChange={setMedia} disabled={submitting} />
import { useEffect, useRef, useState } from 'react';
import { Film, ImagePlus, Loader2, Play, X } from 'lucide-react';
import { compressImage } from '../../../components/form';
import { cn } from '../../../utils/cn';

export const MEDIA_LIMITS = { images: 10, videos: 3, imageMB: 5, videoMB: 50, totalMB: 100 };
const MB = 1024 * 1024;

const sizeText = (b) => (b >= MB ? `${(b / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const isVideo = (f) => String(f.type).startsWith('video/');
const isImage = (f) => String(f.type).startsWith('image/');

const Thumb = ({ file, onRemove, disabled }) => {
    // Made inside the effect so React's double run in dev does not revoke a URL still in use.
    const [url, setUrl] = useState('');
    useEffect(() => {
        const u = URL.createObjectURL(file);
        setUrl(u);
        return () => URL.revokeObjectURL(u);
    }, [file]);
    const video = isVideo(file);
    return (
        <div className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-surface-muted" title={`${file.name} · ${sizeText(file.size)}`}>
            {!url ? null : video ? (
                <>
                    <video src={url} muted preload="metadata" className="h-full w-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white">
                            <Play className="h-3.5 w-3.5" />
                        </span>
                    </span>
                </>
            ) : (
                <img src={url} alt={file.name} className="h-full w-full object-cover" />
            )}
            <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1.5 py-0.5 text-[11px] text-white">{sizeText(file.size)}</span>
            {!disabled && (
                <button
                    type="button"
                    onClick={onRemove}
                    aria-label={`Remove ${file.name}`}
                    className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full border-0 bg-black/60 p-0 text-white hover:bg-[var(--error-color)]"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
            )}
        </div>
    );
};

export const OrderMediaPicker = ({ value, onChange, disabled, hideTitle = false }) => {
    const { images = [], videos = [] } = value || {};
    const inputRef = useRef(null);
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState([]);
    const [over, setOver] = useState(false);

    const total = [...images, ...videos].reduce((s, f) => s + f.size, 0);

    const add = async (fileList) => {
        const files = Array.from(fileList || []);
        if (!files.length || disabled) return;
        setBusy(true);
        const msgs = [];
        const nextImages = [...images];
        const nextVideos = [...videos];
        let sum = total;
        for (const raw of files) {
            let f = raw;
            if (isImage(f)) {
                if (nextImages.length >= MEDIA_LIMITS.images) {
                    msgs.push(`Only ${MEDIA_LIMITS.images} Photos Can Be Added.`);
                    continue;
                }
                if (f.size > MEDIA_LIMITS.imageMB * MB) {
                    // eslint-disable-next-line no-await-in-loop
                    const small = await compressImage(f, MEDIA_LIMITS.imageMB * 1024).catch(() => null);
                    if (!small || small.size > MEDIA_LIMITS.imageMB * MB) {
                        msgs.push(`${f.name} Is Over ${MEDIA_LIMITS.imageMB} MB.`);
                        continue;
                    }
                    f = small;
                }
            } else if (isVideo(f)) {
                if (nextVideos.length >= MEDIA_LIMITS.videos) {
                    msgs.push(`Only ${MEDIA_LIMITS.videos} Videos Can Be Added.`);
                    continue;
                }
                if (f.size > MEDIA_LIMITS.videoMB * MB) {
                    msgs.push(`${f.name} Is Over ${MEDIA_LIMITS.videoMB} MB.`);
                    continue;
                }
            } else {
                msgs.push(`${f.name} Is Not A Photo Or Video.`);
                continue;
            }
            if (sum + f.size > MEDIA_LIMITS.totalMB * MB) {
                msgs.push(`${f.name} Would Take The Upload Over ${MEDIA_LIMITS.totalMB} MB.`);
                continue;
            }
            if ([...nextImages, ...nextVideos].some((x) => x.name === f.name && x.size === f.size)) continue;
            sum += f.size;
            (isVideo(f) ? nextVideos : nextImages).push(f);
        }
        setProblems([...new Set(msgs)]);
        onChange({ images: nextImages, videos: nextVideos });
        setBusy(false);
    };

    const remove = (file) => {
        setProblems([]);
        onChange({ images: images.filter((f) => f !== file), videos: videos.filter((f) => f !== file) });
    };

    // Ctrl+V a copied photo anywhere in the drawer.
    useEffect(() => {
        if (disabled) return undefined;
        const onPaste = (e) => {
            const files = Array.from(e.clipboardData?.files || []).filter((f) => isImage(f) || isVideo(f));
            if (files.length) {
                e.preventDefault();
                add(files);
            }
        };
        window.addEventListener('paste', onPaste);
        return () => window.removeEventListener('paste', onPaste);
    });

    const all = [...images, ...videos];

    return (
        <div>
            <div className={hideTitle && !all.length ? 'hidden' : 'mb-2 flex items-baseline justify-between gap-2'}>
                <span className={hideTitle ? 'hidden' : 'text-sm font-medium text-primaryText'}>
                    Photos & Videos <span className="font-normal text-mutedText">(Optional)</span>
                </span>
                {all.length > 0 && (
                    <span className="text-xs text-mutedText">
                        {images.length} Photo{images.length === 1 ? '' : 's'} · {videos.length} Video{videos.length === 1 ? '' : 's'} · {sizeText(total)}
                    </span>
                )}
            </div>

            <div
                role="button"
                tabIndex={disabled ? -1 : 0}
                data-enter-stop=""
                onClick={() => !disabled && inputRef.current?.click()}
                onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
                        e.preventDefault();
                        inputRef.current?.click();
                    }
                }}
                onDragOver={(e) => {
                    e.preventDefault();
                    setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setOver(false);
                    add(e.dataTransfer.files);
                }}
                className={cn(
                    'flex cursor-pointer items-center gap-[12px] rounded-xl border-2 border-dashed px-[12px] py-[12px] transition',
                    over ? 'border-[var(--primary-color)] bg-[var(--primary-soft)]' : 'border-border hover:border-[var(--primary-subtle)] hover:bg-surface-muted',
                    disabled && 'pointer-events-none opacity-60'
                )}
            >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary-color)]">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                </span>
                <span className="min-w-0">
                    <span className="block text-sm text-primaryText">Add Photos Or Videos</span>
                    <span className="block text-xs text-mutedText">
                        Click, Drop Or Paste. Up To {MEDIA_LIMITS.images} Photos ({MEDIA_LIMITS.imageMB} MB) And {MEDIA_LIMITS.videos} Videos ({MEDIA_LIMITS.videoMB} MB).
                    </span>
                </span>
                <Film className="ml-auto h-4 w-4 shrink-0 text-mutedText" />
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    hidden
                    onChange={(e) => {
                        add(e.target.files);
                        e.target.value = '';
                    }}
                />
            </div>

            {problems.length > 0 && (
                <ul className="m-0 mt-2 list-none space-y-0.5 p-0 text-xs text-[var(--error-color)]">
                    {problems.map((p) => (
                        <li key={p}>{p}</li>
                    ))}
                </ul>
            )}

            {all.length > 0 && (
                <div className="mt-[12px] grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {all.map((f) => (
                        <Thumb key={`${f.name}-${f.size}-${f.lastModified}`} file={f} disabled={disabled} onRemove={() => remove(f)} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default OrderMediaPicker;
