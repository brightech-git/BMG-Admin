import { useRef, useState } from 'react';
import { MoreVertical } from 'lucide-react';
import { Popover } from '../form/Popover';
import { cn } from '../../utils/cn';

/**
 * Three-dot row menu.
 * <ActionMenu items={[{ label: 'View', icon: Eye, onClick }, { label: 'Cancel', icon: Ban, danger: true, onClick }]} />
 * Items with hidden: true are skipped; { divider: true } draws a line. Clicks never reach the table row.
 */
export const ActionMenu = ({ items = [], label = 'Actions', align = 'end', className }) => {
    const [open, setOpen] = useState(false);
    const anchor = useRef(null);
    const visible = items.filter((i) => i && !i.hidden);
    if (!visible.length) return null;

    const stop = (e) => e.stopPropagation();

    return (
        <span onClick={stop} className={cn('inline-flex', className)}>
            <button
                ref={anchor}
                type="button"
                aria-label={label}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-lg text-secondaryText transition',
                    'hover:bg-surface-muted hover:text-primaryText focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]',
                    open && 'bg-surface-muted text-primaryText'
                )}
            >
                <MoreVertical className="h-4 w-4" />
            </button>
            <Popover open={open} anchorRef={anchor} onClose={() => setOpen(false)} align={align} className="!p-1.5 min-w-[184px]">
                <div role="menu" onClick={stop}>
                    {visible.map((item, i) =>
                        item.divider ? (
                            <div key={`d-${i}`} className="my-1 h-px bg-[var(--border-color)]" />
                        ) : (
                            <button
                                key={item.label}
                                type="button"
                                role="menuitem"
                                disabled={item.disabled}
                                onClick={() => {
                                    setOpen(false);
                                    item.onClick?.();
                                }}
                                className={cn(
                                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-50',
                                    item.danger
                                        ? 'text-[var(--error-color)] hover:bg-[color-mix(in_srgb,var(--error-color)_10%,transparent)]'
                                        : 'text-primaryText hover:bg-surface-muted'
                                )}
                            >
                                {item.icon && <item.icon className={cn('h-4 w-4 shrink-0', !item.danger && 'text-secondaryText')} />}
                                {item.label}
                            </button>
                        )
                    )}
                </div>
            </Popover>
        </span>
    );
};

export default ActionMenu;
