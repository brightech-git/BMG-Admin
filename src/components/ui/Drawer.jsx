import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

const WIDTHS = { sm: 'sm:max-w-[400px]', md: 'sm:max-w-[480px]', lg: 'sm:max-w-[640px]', xl: 'sm:max-w-[780px]' };

/**
 * Side panel that slides in from the right.
 * <Drawer open={open} onClose={close} title="Update Order Status" subtitle="Order 123" footer={<Button>Save</Button>}>…</Drawer>
 * Closes on Escape and on backdrop click (set dismissible={false} to stop that, e.g. while saving).
 */
export const Drawer = ({ open, onClose, title, subtitle, footer, size = 'md', dismissible = true, className, children }) => {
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

    return createPortal(
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[1300]">
                    <motion.div
                        className="absolute inset-0 bg-black/30 backdrop-blur-[3px]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={() => dismissible && onClose?.()}
                    />
                    <motion.aside
                        role="dialog"
                        aria-modal="true"
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', stiffness: 380, damping: 38 }}
                        className={cn(
                            'absolute bottom-0 right-0 top-0 flex w-full flex-col border-l border-border bg-surface shadow-[-24px_0_48px_-12px_rgba(16,24,40,0.18)]',
                            WIDTHS[size],
                            className
                        )}
                    >
                        <header className="flex items-start justify-between gap-[12px] border-b border-border px-[20px] py-[16px]">
                            <div className="min-w-0">
                                {title && <h2 className="m-0 truncate text-sm font-semibold text-primaryText">{title}</h2>}
                                {subtitle && <p className="m-0 mt-0.5 truncate text-xs text-mutedText">{subtitle}</p>}
                            </div>
                            {onClose && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={!dismissible}
                                    aria-label="Close"
                                    className="-mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-mutedText transition hover:bg-surface-muted hover:text-primaryText disabled:opacity-40"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </header>
                        <div className="min-h-0 flex-1 overflow-y-auto px-[20px] py-[20px]">{children}</div>
                        {footer && (
                            <footer className="flex items-center justify-end gap-2 border-t border-border bg-surface px-[20px] py-[12px]">{footer}</footer>
                        )}
                    </motion.aside>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default Drawer;
