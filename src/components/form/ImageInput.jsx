// Image picker: paste (Ctrl+V or the Paste button), drag and drop, or choose a file.
//
//   <ImageInput label="Desktop Banner" value={file} existingUrl={url} onChange={setFile} maxSizeKB={200} aspect="16 / 6" required />
//
// value is a File (or null); existingUrl shows the saved image in edit mode until a new one is picked.
// Pasted images (screenshots come in as large PNGs) are turned into WebP when they are over the size limit.
// Keyboard: Ctrl+V pastes, Space opens the file picker, Enter moves to the next field, Delete removes.
import { forwardRef, useCallback, useEffect, useId, useRef, useState } from 'react';
import { ClipboardPaste, FolderOpen, ImagePlus, Minimize2, RefreshCw, Trash2, TriangleAlert } from 'lucide-react';
import { cn } from '../../utils/cn';
import { toMediaUrl } from '../../utils/media';

const DEFAULT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const TYPE_LABEL = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WEBP', 'image/gif': 'GIF', 'image/svg+xml': 'SVG' };

const kb = (bytes) => (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0);
const sizeText = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${kb(bytes)} KB`);
const limitText = (maxKB) => (maxKB >= 1024 ? `${+(maxKB / 1024).toFixed(1)} MB` : `${maxKB} KB`);
const ext = (type) => (type === 'image/jpeg' ? 'jpg' : (type || 'image/png').split('/')[1].replace('+xml', ''));

const loadImage = (src) =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });

/** Re-encodes an image as WebP, stepping quality down until it fits maxKB. Returns null if it never fits. */
export const compressImage = async (file, maxKB) => {
    const url = URL.createObjectURL(file);
    try {
        const img = await loadImage(url);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        for (const q of [0.92, 0.85, 0.78, 0.7, 0.62, 0.55]) {
            // eslint-disable-next-line no-await-in-loop
            const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', q));
            if (blob && blob.type === 'image/webp' && blob.size <= maxKB * 1024) {
                const base = (file.name || 'image').replace(/\.[^.]+$/, '');
                return new File([blob], `${base}.webp`, { type: 'image/webp', lastModified: Date.now() });
            }
        }
        return null;
    } finally {
        URL.revokeObjectURL(url);
    }
};

const imageFromClipboardEvent = (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const item = items.find((i) => i.kind === 'file' && i.type.startsWith('image/'));
    return item ? item.getAsFile() : null;
};

export const ImageInput = forwardRef(function ImageInput(
    {
        label,
        value,
        existingUrl,
        onChange,
        onError,
        required,
        disabled,
        error: errorProp,
        hint,
        maxSizeKB = 200,
        accept = DEFAULT_TYPES,
        aspect = '16 / 9',
        icon: Icon = ImagePlus,
        autoCompress = true,
        className,
    },
    ref
) {
    const inputId = useId();
    const fileRef = useRef(null);
    const zoneRef = useRef(null);
    const [hover, setHover] = useState(false);
    const [drag, setDrag] = useState(false);
    const [busy, setBusy] = useState(false);
    const [localError, setLocalError] = useState('');
    const [note, setNote] = useState('');
    const [oversize, setOversize] = useState(null); // a picked file that is over the limit, offered for compressing
    const [preview, setPreview] = useState('');
    const [dims, setDims] = useState(null);

    const setZoneRef = (el) => {
        zoneRef.current = el;
        if (typeof ref === 'function') ref(el);
        else if (ref) ref.current = el;
    };

    const savedUrl = existingUrl ? toMediaUrl(existingUrl) : '';
    const src = preview || (!value ? savedUrl : '');
    const error = localError || errorProp;
    const typesText = accept.map((t) => TYPE_LABEL[t] || ext(t).toUpperCase()).join(', ');

    useEffect(() => {
        if (!(value instanceof Blob)) {
            setPreview('');
            return undefined;
        }
        const url = URL.createObjectURL(value);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [value]);

    useEffect(() => {
        setDims(null);
        if (!src) return;
        let alive = true;
        loadImage(src)
            .then((img) => alive && setDims({ w: img.naturalWidth, h: img.naturalHeight }))
            .catch(() => {});
        return () => {
            alive = false;
        };
    }, [src]);

    const fail = (msg) => {
        setLocalError(msg);
        onError?.(msg);
    };

    const take = useCallback(
        async (file, { pasted = false } = {}) => {
            setLocalError('');
            setNote('');
            setOversize(null);
            if (!file) return;
            let f = file;
            if (pasted) {
                const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
                f = new File([file], `pasted-${stamp}.${ext(file.type)}`, { type: file.type, lastModified: Date.now() });
            }
            if (!f.type.startsWith('image/')) return fail('That Is Not An Image. Use ' + typesText + '.');
            const typeOk = accept.includes(f.type);
            const sizeOk = f.size <= maxSizeKB * 1024;
            if (typeOk && sizeOk) {
                onChange?.(f);
                return;
            }
            if (pasted && autoCompress && accept.includes('image/webp')) {
                setBusy(true);
                try {
                    const small = await compressImage(f, maxSizeKB);
                    if (small) {
                        onChange?.(small);
                        setNote(`Pasted Image Saved As WebP, ${sizeText(f.size)} → ${sizeText(small.size)}.`);
                        return;
                    }
                } catch {
                    /* fall through to the error */
                } finally {
                    setBusy(false);
                }
                return fail(`Pasted Image Is ${sizeText(f.size)} And Could Not Be Brought Under ${limitText(maxSizeKB)}. Crop It Smaller.`);
            }
            if (!typeOk) return fail(`${TYPE_LABEL[f.type] || 'This'} Files Are Not Allowed. Use ${typesText}.`);
            setOversize(accept.includes('image/webp') ? f : null);
            return fail(`File Is ${sizeText(f.size)}. The Limit Is ${limitText(maxSizeKB)}.`);
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [accept, maxSizeKB, autoCompress, onChange, typesText]
    );

    const compressOversize = async () => {
        if (!oversize) return;
        setBusy(true);
        try {
            const small = await compressImage(oversize, maxSizeKB);
            if (small) {
                setLocalError('');
                setOversize(null);
                onChange?.(small);
                setNote(`Compressed To WebP, ${sizeText(oversize.size)} → ${sizeText(small.size)}.`);
            } else {
                fail(`Could Not Bring It Under ${limitText(maxSizeKB)}. Resize The Image And Try Again.`);
            }
        } finally {
            setBusy(false);
        }
    };

    // Ctrl+V anywhere while the pointer is over the box (unless the user is typing in a field).
    useEffect(() => {
        if (!hover || disabled) return undefined;
        const onPaste = (e) => {
            if (zoneRef.current?.contains(document.activeElement)) return; // the box's own handler runs
            const file = imageFromClipboardEvent(e);
            if (!file) return;
            e.preventDefault();
            take(file, { pasted: true });
        };
        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    }, [hover, disabled, take]);

    const onZonePaste = (e) => {
        if (disabled) return;
        const file = imageFromClipboardEvent(e);
        if (file) {
            e.preventDefault();
            take(file, { pasted: true });
        } else if (e.clipboardData?.getData('text')) {
            e.preventDefault();
            fail('The Clipboard Has Text, Not An Image. Right-Click The Image And Choose Copy Image.');
        }
    };

    const pasteFromButton = async (e) => {
        e.stopPropagation();
        if (disabled) return;
        zoneRef.current?.focus();
        if (!navigator.clipboard?.read) {
            fail('This Browser Blocks The Paste Button. Click The Box And Press Ctrl+V.');
            return;
        }
        try {
            const items = await navigator.clipboard.read();
            for (const item of items) {
                const type = item.types.find((t) => t.startsWith('image/'));
                if (type) {
                    // eslint-disable-next-line no-await-in-loop
                    const blob = await item.getType(type);
                    take(new File([blob], 'clipboard', { type }), { pasted: true });
                    return;
                }
            }
            fail('No Image On The Clipboard. Copy An Image First.');
        } catch {
            fail('Clipboard Access Was Blocked. Click The Box And Press Ctrl+V.');
        }
    };

    const browse = (e) => {
        e?.stopPropagation();
        if (!disabled) fileRef.current?.click();
    };
    const remove = (e) => {
        e?.stopPropagation();
        setLocalError('');
        setNote('');
        setOversize(null);
        onChange?.(null);
    };

    const onKeyDown = (e) => {
        if (disabled) return;
        if (e.key === ' ') {
            e.preventDefault();
            browse();
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && value) {
            e.preventDefault();
            remove();
        }
    };

    const onDrop = (e) => {
        e.preventDefault();
        setDrag(false);
        if (disabled) return;
        take(e.dataTransfer.files?.[0]);
    };

    const hasImage = Boolean(src);
    const isNew = value instanceof Blob;

    return (
        <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
            {label && (
                <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor={inputId} className="m-0 text-xs font-medium text-secondaryText">
                        {label}
                        {required && <span className="ml-0.5 text-[var(--error-color)]">*</span>}
                    </label>
                    <span className="text-xs text-mutedText">Max {limitText(maxSizeKB)}</span>
                </div>
            )}

            <div
                ref={setZoneRef}
                id={inputId}
                role="button"
                tabIndex={disabled ? -1 : 0}
                data-enter-stop=""
                aria-disabled={disabled || undefined}
                aria-label={`${label || 'Image'}: Paste, Drop Or Choose An Image`}
                onClick={hasImage ? undefined : browse}
                onKeyDown={onKeyDown}
                onPaste={onZonePaste}
                onMouseEnter={() => setHover(true)}
                onMouseLeave={() => setHover(false)}
                onDragOver={(e) => {
                    e.preventDefault();
                    if (!disabled) setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={onDrop}
                style={{ aspectRatio: aspect }}
                className={cn(
                    'group relative flex w-full min-h-[150px] max-h-[440px] items-center justify-center overflow-hidden rounded-xl border border-dashed transition',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus:border-[var(--primary-color)]',
                    drag ? 'border-[var(--primary-color)] bg-[var(--primary-soft)]' : 'bg-surface-muted',
                    !drag && (error ? 'border-[var(--error-color)]' : 'border-border hover:border-[var(--primary-color)]'),
                    hasImage && !drag && 'border-solid',
                    disabled ? 'cursor-not-allowed opacity-60' : !hasImage && 'cursor-pointer'
                )}
            >
                {hasImage ? (
                    <>
                        <img src={src} alt={label || 'Preview'} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
                        <div className="absolute right-2 top-2 flex gap-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            <ZoneButton icon={ClipboardPaste} label="Paste" onClick={pasteFromButton} disabled={disabled} />
                            <ZoneButton icon={RefreshCw} label="Replace" onClick={browse} disabled={disabled} />
                            {isNew && <ZoneButton icon={Trash2} label="Remove" onClick={remove} disabled={disabled} danger />}
                        </div>
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-[12px] pb-2 pt-[16px] text-xs text-white">
                            <span className="min-w-0 truncate font-medium">{isNew ? value.name : 'Current Image'}</span>
                            <span className="shrink-0 tabular-nums opacity-90">
                                {dims ? `${dims.w} × ${dims.h}` : ''}
                                {isNew ? `${dims ? ' · ' : ''}${sizeText(value.size)}` : ''}
                            </span>
                        </div>
                    </>
                ) : (
                    <div className="pointer-events-none flex flex-col items-center px-[16px] text-center">
                        <span className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-color)]">
                            <Icon className="h-5 w-5" />
                        </span>
                        <p className="m-0 text-sm font-medium text-primaryText">{drag ? 'Drop To Upload' : 'Paste, Drop Or Choose An Image'}</p>
                        <p className="m-0 mt-0.5 text-xs text-mutedText">
                            <kbd className="rounded border border-solid border-border bg-surface px-1 font-sans text-[11px] text-secondaryText shadow-none">Ctrl</kbd>
                            {' + '}
                            <kbd className="rounded border border-solid border-border bg-surface px-1 font-sans text-[11px] text-secondaryText shadow-none">V</kbd>
                            {' To Paste · '}
                            {typesText}
                        </p>
                        <div className="pointer-events-auto mt-[12px] flex flex-wrap justify-center gap-2">
                            <ZoneButton icon={ClipboardPaste} label="Paste Image" onClick={pasteFromButton} disabled={disabled} solid />
                            <ZoneButton icon={FolderOpen} label="Choose File" onClick={browse} disabled={disabled} solid />
                        </div>
                    </div>
                )}

                {busy && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--card-background-color)_70%,transparent)] text-xs font-medium text-primaryText">
                        Optimising Image…
                    </div>
                )}

                <input
                    ref={fileRef}
                    type="file"
                    accept={accept.join(',')}
                    className="hidden"
                    tabIndex={-1}
                    onChange={(e) => {
                        take(e.target.files?.[0]);
                        e.target.value = '';
                    }}
                />
            </div>

            {error ? (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--error-color)]">
                    <TriangleAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>{error}</span>
                    {oversize && (
                        <button
                            type="button"
                            onClick={compressOversize}
                            disabled={busy}
                            className="inline-flex items-center gap-1 rounded-md border border-solid border-[var(--primary-subtle)] bg-[var(--primary-soft)] px-2 py-0.5 text-xs font-medium text-[var(--primary-color)] hover:border-[var(--primary-color)]"
                        >
                            <Minimize2 className="h-3 w-3" />
                            Compress To Fit
                        </button>
                    )}
                </div>
            ) : note ? (
                <p className="m-0 text-xs text-[var(--success-color)]">{note}</p>
            ) : (
                hint && <p className="m-0 text-xs text-mutedText">{hint}</p>
            )}
        </div>
    );
});

const ZoneButton = ({ icon: Icon, label, onClick, disabled, danger, solid }) => (
    <button
        type="button"
        tabIndex={-1}
        onClick={onClick}
        disabled={disabled}
        className={cn(
            'inline-flex h-7 items-center gap-1.5 rounded-lg border border-solid px-2.5 text-xs font-medium shadow-sm transition disabled:opacity-50',
            solid
                ? 'border-border bg-surface text-primaryText hover:border-[var(--primary-color)] hover:text-[var(--primary-color)]'
                : danger
                    ? 'border-transparent bg-[var(--error-color)] text-white hover:brightness-95'
                    : 'border-transparent bg-[color-mix(in_srgb,var(--card-background-color)_92%,transparent)] text-primaryText hover:text-[var(--primary-color)]'
        )}
    >
        <Icon className="h-3.5 w-3.5" />
        {label}
    </button>
);

export default ImageInput;
