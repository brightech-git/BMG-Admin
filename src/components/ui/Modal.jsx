import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

const WIDTHS = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

/**
 * <Modal open={open} onClose={close} title="Edit order" footer={<Button>Save</Button>}>…</Modal>
 * Closes on Escape and on backdrop click (set dismissible={false} to stop that).
 */
export const Modal = ({ open, onClose, title, subtitle, footer, size = 'md', dismissible = true, className, children }) => {
    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === 'Escape' && dismissible && onClose?.();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [open, dismissible, onClose]);

    if (!open) return null;
    return createPortal(
        <div className="fixed inset-0 z-[1300] flex items-end justify-center p-0 sm:items-center sm:p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => dismissible && onClose?.()} />
            <div
                role="dialog"
                aria-modal="true"
                className={cn(
                    'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-surface shadow-2xl sm:rounded-2xl',
                    WIDTHS[size],
                    className
                )}
            >
                {(title || onClose) && (
                    <div className="flex items-start justify-between gap-[12px] border-b border-border px-[20px] py-[16px]">
                        <div className="min-w-0">
                            {title && <h2 className="m-0 truncate text-sm font-semibold text-primaryText">{title}</h2>}
                            {subtitle && <p className="m-0 mt-0.5 text-xs text-mutedText">{subtitle}</p>}
                        </div>
                        {onClose && (
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close"
                                className="-mr-1 inline-flex h-7 w-7 items-center justify-center rounded-md text-mutedText hover:bg-surface-muted hover:text-primaryText"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                )}
                <div className="min-h-0 flex-1 overflow-y-auto px-[20px] py-[16px] text-sm text-primaryText">{children}</div>
                {footer && <div className="flex items-center justify-end gap-2 border-t border-border px-[20px] py-[12px]">{footer}</div>}
            </div>
        </div>,
        document.body
    );
};

export default Modal;
