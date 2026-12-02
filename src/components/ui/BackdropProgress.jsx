// Full-screen progress dialog for uploads and saves. Uses the theme colours and works in dark mode.
//   <BackdropProgress open title="Uploading Banner" body="Please Wait…" progress={40} />
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';

const BackdropProgress = ({ open, title, body, progress = 0 }) => {
    const done = progress >= 100;
    const r = 34;
    const c = 2 * Math.PI * r;
    return createPortal(
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-[16px]" role="alertdialog" aria-modal="true" aria-live="polite" aria-label={title}>
                    <motion.div
                        className="absolute inset-0 bg-[rgba(8,12,20,0.6)] backdrop-blur-[8px]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    />
                    <motion.div
                        initial={{ opacity: 0, y: 18, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="relative w-full max-w-[380px] overflow-hidden rounded-[22px] border border-border bg-surface px-[24px] pb-[20px] pt-[28px] text-center shadow-[0_32px_80px_-24px_rgba(8,12,20,0.6)]"
                    >
                        <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full opacity-70 blur-3xl"
                            style={{ background: done ? 'color-mix(in srgb, var(--success-color) 22%, transparent)' : 'var(--primary-soft)' }}
                        />
                        <div className="relative mx-auto h-[84px] w-[84px]">
                            <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
                                <circle cx="42" cy="42" r={r} fill="none" stroke="var(--surface-muted)" strokeWidth="6" />
                                <motion.circle
                                    cx="42" cy="42" r={r} fill="none" strokeWidth="6" strokeLinecap="round"
                                    stroke={done ? 'var(--success-color)' : 'var(--primary-color)'}
                                    strokeDasharray={c}
                                    initial={{ strokeDashoffset: c }}
                                    animate={{ strokeDashoffset: c - (c * Math.min(100, progress)) / 100 }}
                                    transition={{ duration: 0.4, ease: 'easeOut' }}
                                />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                {done ? (
                                    <motion.span
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                                        className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--success-color)] text-white"
                                    >
                                        <Check className="h-6 w-6" strokeWidth={3} />
                                    </motion.span>
                                ) : (
                                    <span className="text-sm font-semibold tabular-nums text-primaryText">{Math.round(progress)}%</span>
                                )}
                            </div>
                        </div>
                        <p className="relative m-0 mt-[16px] text-sm font-semibold text-primaryText">{title}</p>
                        {body && <p className="relative m-0 mt-1 text-xs text-mutedText">{body}</p>}
                        <div className="relative mt-[16px] h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                            <motion.div
                                className="h-full rounded-full"
                                style={{ background: done ? 'var(--success-color)' : 'var(--primary-color)' }}
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, progress)}%` }}
                                transition={{ duration: 0.4, ease: 'easeOut' }}
                            />
                        </div>
                        <p className="relative m-0 mt-2 text-[11px] text-mutedText">{done ? 'Done' : 'Please Keep This Window Open.'}</p>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default BackdropProgress;
