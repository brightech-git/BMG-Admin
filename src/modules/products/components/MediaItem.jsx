import { memo } from 'react';
import { GripVertical, Play, Star, Trash2 } from 'lucide-react';
import { cn } from '../../../utils/cn';

/** One draggable tile in the media grid. The first image is the cover. */
const MediaItem = memo(({ item, index, type, isDragged, isOver, onDragStart, onDragEnd, onDragEnterItem, onDropItem, onRemove }) => {
    const cover = type === 'image' && index === 0;
    return (
        <div
            draggable
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragEnter={(e) => { e.preventDefault(); onDragEnterItem?.(index); }}
            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDropItem(index); }}
            title={item.alt}
            className={cn(
                'group relative aspect-square cursor-grab overflow-hidden rounded-xl border border-solid bg-surface-muted transition active:cursor-grabbing',
                cover ? 'border-[var(--primary-color)] shadow-[0_0_0_3px_var(--primary-soft)]' : 'border-border',
                isDragged && 'scale-95 opacity-40',
                isOver && !isDragged && 'ring-2 ring-[var(--primary-color)] ring-offset-2 ring-offset-[var(--card-background-color)]'
            )}
        >
            {type === 'image' ? (
                <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    draggable={false}
                    onError={(e) => { e.currentTarget.src = '/fallback.jpg'; }}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                />
            ) : (
                <div className="relative h-full w-full bg-black">
                    <video src={item.src} className="h-full w-full object-cover opacity-90" preload="metadata" muted />
                    <span className="absolute inset-0 flex items-center justify-center">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur">
                            <Play className="h-3.5 w-3.5" />
                        </span>
                    </span>
                </div>
            )}

            {/* Top: position / cover, drag handle */}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-1.5">
                {cover ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-color)] px-1.5 py-0.5 text-[10px] font-semibold text-white shadow">
                        <Star className="h-2.5 w-2.5 fill-current" /> Cover
                    </span>
                ) : (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-black/55 px-1 text-[10px] font-semibold text-white backdrop-blur">
                        {index + 1}
                    </span>
                )}
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-black/45 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                    <GripVertical className="h-3 w-3" />
                </span>
            </div>

            {/* Bottom: new / saved, remove */}
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/65 to-transparent p-1.5 pt-[20px]">
                <span
                    className={cn(
                        'rounded-full px-1.5 py-px text-[10px] font-semibold',
                        item.isExisting ? 'bg-white/90 text-[#0f172a]' : 'bg-[var(--info-color)] text-white'
                    )}
                >
                    {item.isExisting ? 'Saved' : 'New'}
                </span>
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onRemove(index); }}
                    aria-label={`Remove ${type} ${index + 1}`}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full border-0 bg-black/55 p-0 text-white opacity-90 backdrop-blur transition hover:bg-[var(--error-color)] group-hover:opacity-100"
                >
                    <Trash2 className="h-3 w-3" />
                </button>
            </div>
        </div>
    );
});

MediaItem.displayName = 'MediaItem';
export default MediaItem;
