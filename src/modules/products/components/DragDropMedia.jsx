// Drop zone + sortable grid for product images or videos.
// Choose, drop or paste (Ctrl+V, images only). Drag tiles to reorder; the first image is the cover.
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Clipboard, Film, ImagePlus, Plus, UploadCloud } from 'lucide-react';
import MediaItem from './MediaItem';
import { IMAGE_BASE_URL } from '../../../utils/media';
import { cn } from '../../../utils/cn';

const LIMITS = { image: 200 * 1024, video: 10 * 1024 * 1024 };
const sizeLabel = (type) => (type === 'image' ? '200 KB' : '10 MB');

const DragDropMedia = memo(({
    items = [],
    onItemsChange,
    maxItems = 10,
    accept = 'image/jpeg,image/png,image/webp,video/mp4,video/mov,video/avi,video/webm',
    type = 'image',
    onDeleteExisting,
    apiBase = IMAGE_BASE_URL,
    pasteEnabled = type === 'image',
    className = '',
}) => {
    const [isDragActive, setIsDragActive] = useState(false);
    const [draggedIndex, setDraggedIndex] = useState(null);
    const [overIndex, setOverIndex] = useState(null);
    const [problem, setProblem] = useState('');
    const fileInputRef = useRef(null);
    const dragSourceRef = useRef(null);

    const processFiles = useCallback((files) => {
        const list = Array.from(files || []);
        if (!list.length) return;
        const ofType = list.filter((f) => f.type.startsWith(`${type}/`));
        const fits = ofType.filter((f) => f.size <= LIMITS[type]);
        const msgs = [];
        if (ofType.length < list.length) msgs.push(`${list.length - ofType.length} File(s) Skipped: Not ${type === 'image' ? 'An Image' : 'A Video'}.`);
        if (fits.length < ofType.length) msgs.push(`${ofType.length - fits.length} File(s) Over ${sizeLabel(type)} Skipped.`);
        const room = Math.max(0, maxItems - items.length);
        if (fits.length > room) msgs.push(`Only ${maxItems} ${type === 'image' ? 'Images' : 'Videos'} Allowed. ${fits.length - room} Not Added.`);
        setProblem(msgs.join(' '));
        setIsDragActive(false);
        if (!fits.length || !room) return;

        const newItems = fits.slice(0, room).map((file) => ({
            id: `${Date.now()}-${crypto.randomUUID?.() || Math.random()}-${file.name}`,
            src: URL.createObjectURL(file),
            alt: file.name,
            file,
            type,
            isExisting: false,
        }));
        onItemsChange([...items, ...newItems]);
    }, [items, onItemsChange, maxItems, type]);

    // Paste copied images anywhere on the page.
    useEffect(() => {
        if (!pasteEnabled) return undefined;
        const onPaste = (e) => {
            const t = e.target;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') && !(e.clipboardData?.files || []).length) return;
            const files = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith(`${type}/`));
            if (files.length) {
                e.preventDefault();
                processFiles(files);
            }
        };
        window.addEventListener('paste', onPaste);
        return () => window.removeEventListener('paste', onPaste);
    }, [pasteEnabled, processFiles, type]);

    const handleRemoveItem = useCallback((index) => {
        const item = items[index];
        if (item.isExisting && item.serverPath && onDeleteExisting) {
            if (!window.confirm(`Delete This ${type === 'image' ? 'Image' : 'Video'}? This Can't Be Undone.`)) return;
            onDeleteExisting([`${apiBase}${item.serverPath}`], type);
        }
        if (!item.isExisting && item.src?.startsWith('blob:')) URL.revokeObjectURL(item.src);
        setProblem('');
        onItemsChange(items.filter((_, i) => i !== index));
    }, [items, onItemsChange, type, onDeleteExisting, apiBase]);

    const resetDrag = () => {
        setDraggedIndex(null);
        setOverIndex(null);
        dragSourceRef.current = null;
    };

    const handleDropItem = useCallback((targetIndex) => {
        const sourceIndex = dragSourceRef.current;
        if (sourceIndex === null || sourceIndex === targetIndex) return resetDrag();
        const next = [...items];
        const [moved] = next.splice(sourceIndex, 1);
        next.splice(targetIndex, 0, moved);
        onItemsChange(next);
        resetDrag();
    }, [items, onItemsChange]);

    const isFileDrag = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');

    const canAddMore = items.length < maxItems;
    const Icon = type === 'image' ? ImagePlus : Film;
    const word = type === 'image' ? 'Images' : 'Videos';

    return (
        <div
            className={cn('w-full', className)}
            onDragEnter={(e) => { if (isFileDrag(e)) { e.preventDefault(); setIsDragActive(true); } }}
            onDragOver={(e) => { if (isFileDrag(e)) e.preventDefault(); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setIsDragActive(false); }}
            onDrop={(e) => { if (isFileDrag(e)) { e.preventDefault(); processFiles(e.dataTransfer.files); } }}
        >
            <input ref={fileInputRef} type="file" multiple accept={accept} onChange={(e) => { processFiles(e.target.files); e.target.value = ''; }} className="hidden" />

            {items.length === 0 ? (
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={cn(
                        'flex w-full flex-col items-center gap-2.5 rounded-2xl border-2 border-dashed px-[16px] py-[28px] text-center transition',
                        isDragActive
                            ? 'border-[var(--primary-color)] bg-[var(--primary-soft)]'
                            : 'border-border bg-surface-muted hover:border-[var(--primary-color)] hover:bg-[var(--primary-subtle)]'
                    )}
                >
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-[var(--primary-color)] shadow-sm">
                        {isDragActive ? <UploadCloud className="h-6 w-6" /> : <Icon className="h-6 w-6" />}
                    </span>
                    <span>
                        <span className="block text-sm font-semibold text-primaryText">
                            {isDragActive ? `Drop ${word} Here` : `Drag ${word} Here Or Click To Browse`}
                        </span>
                        <span className="mt-0.5 block text-xs text-mutedText">
                            Up To {maxItems} {word} · Max {sizeLabel(type)} Each
                            {pasteEnabled && ' · Ctrl+V To Paste'}
                        </span>
                    </span>
                </button>
            ) : (
                <div
                    className={cn(
                        'rounded-2xl border-2 border-dashed p-2 transition',
                        isDragActive ? 'border-[var(--primary-color)] bg-[var(--primary-soft)]' : 'border-transparent'
                    )}
                >
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6">
                        {items.map((item, index) => (
                            <MediaItem
                                key={item.id}
                                item={item}
                                index={index}
                                type={type}
                                isDragged={draggedIndex === index}
                                isOver={overIndex === index && draggedIndex !== null}
                                onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = 'move';
                                    dragSourceRef.current = index;
                                    setDraggedIndex(index);
                                }}
                                onDragEnd={resetDrag}
                                onDragEnterItem={setOverIndex}
                                onDropItem={handleDropItem}
                                onRemove={handleRemoveItem}
                            />
                        ))}
                        {canAddMore && (
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                aria-label={`Add ${word}`}
                                className="group flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-surface-muted text-mutedText transition hover:border-[var(--primary-color)] hover:bg-[var(--primary-subtle)] hover:text-[var(--primary-color)]"
                            >
                                <Plus className="h-5 w-5" />
                                <span className="text-[11px] font-medium">Add</span>
                                <span className="text-[10px] opacity-80">{maxItems - items.length} Left</span>
                            </button>
                        )}
                    </div>
                </div>
            )}

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-mutedText">
                <span>
                    {items.length > 1 ? 'Drag Tiles To Reorder.' : ''}
                    {type === 'image' && items.length > 0 ? ' The First Image Is The Cover.' : ''}
                </span>
                {pasteEnabled && items.length > 0 && (
                    <span className="inline-flex items-center gap-1"><Clipboard className="h-3 w-3" /> Ctrl+V Pastes A Copied Image</span>
                )}
            </div>
            {problem && <p className="m-0 mt-1.5 text-xs text-[var(--error-color)]">{problem}</p>}
        </div>
    );
});

DragDropMedia.displayName = 'DragDropMedia';

export default DragDropMedia;
