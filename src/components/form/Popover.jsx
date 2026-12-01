import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Floating panel anchored under `anchorRef`, rendered in a portal so tables and modals never clip it.
 * Flips above the anchor when there is no room below.
 */
export const Popover = ({ open, anchorRef, onClose, align = 'start', className = '', children }) => {
    const panelRef = useRef(null);
    const [pos, setPos] = useState(null);

    const place = useCallback(() => {
        const a = anchorRef.current?.getBoundingClientRect();
        const p = panelRef.current;
        if (!a || !p) return;
        const w = p.offsetWidth;
        const h = p.offsetHeight;
        let left = align === 'end' ? a.right - w : a.left;
        left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
        const below = a.bottom + 6;
        const top = below + h > window.innerHeight - 8 && a.top - h - 6 > 8 ? a.top - h - 6 : below;
        setPos({ top, left });
    }, [anchorRef, align]);

    useLayoutEffect(() => {
        if (open) place();
    }, [open, place, children]);

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => {
            if (panelRef.current?.contains(e.target) || anchorRef.current?.contains(e.target)) return;
            onClose();
        };
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place, true);
        };
    }, [open, onClose, place, anchorRef]);

    if (!open) return null;
    return createPortal(
        <div
            ref={panelRef}
            role="dialog"
            style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999, zIndex: 1400 }}
            className={`rounded-xl border border-border bg-surface p-[12px] shadow-xl ${className}`}
        >
            {children}
        </div>,
        document.body
    );
};

export default Popover;
