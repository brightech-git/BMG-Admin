// Preview, print and download one order's label.
//   <OrderLabelModal open orders={[order]} onClose={…} />
// The preview is the real label at true size; style and what shows on it can be changed before printing.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Download, FileDown, Loader2, Minus, Plus, Printer, QrCode, Settings2 } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Toast } from '../../../components/ui/Toast';
import { Switch } from '../../../components/ui/Switch';
import { cn } from '../../../utils/cn';
import { LABEL_STYLES, PAPER_SIZES, usePrintSettings } from '../lib/printSettings';
import { BROWSER_PRINTER, printLabels } from '../lib/printService';
import { downloadPdf, downloadPng } from '../lib/renderLabel';
import { orderLabelHtml, toLabelData } from '../labels/orderLabel';
import { LabelPreview } from './LabelPreview';

export const PRINTER_SETUP_PATH = '/admin/printer/setup';

const ZOOMS = [0.75, 0.9, 1, 1.2];

const SHOW_OPTIONS = [
    { key: 'showItems', label: 'Items', hint: 'Product Names, Tags And Quantity' },
    { key: 'showValue', label: 'Order Value', hint: 'Prices And Total. Turn Off To Keep It Private' },
    { key: 'showAssurance', label: 'Our Assurance', hint: 'Hallmark, Purity And Safe-Packing Promises' },
];

const StyleCard = ({ option, active, onPick, thumbHtml }) => (
    <button
        type="button"
        onClick={onPick}
        aria-pressed={active}
        className={cn(
            'group relative flex flex-col items-center gap-1.5 rounded-xl border border-solid p-2 transition',
            active ? 'border-[var(--primary-color)] bg-[var(--primary-soft)]' : 'border-border bg-surface hover:border-[var(--primary-subtle)] hover:bg-surface-muted'
        )}
    >
        <LabelPreview html={thumbHtml} scale={0.2} className="!rounded !shadow-[0_2px_6px_rgba(16,24,40,0.12)]" />
        <span className={cn('text-xs font-medium', active ? 'text-[var(--primary-color)]' : 'text-primaryText')}>{option.label}</span>
        {active && (
            <span className="absolute right-1.5 top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--primary-color)] text-white">
                <Check className="h-3 w-3" />
            </span>
        )}
    </button>
);

export const OrderLabelModal = ({ open, onClose, orders = [] }) => {
    const [settings, save] = usePrintSettings();
    const [style, setStyle] = useState(settings.label.style);
    const [show, setShow] = useState({ showValue: settings.label.showValue, showItems: settings.label.showItems, showAssurance: settings.label.showAssurance });
    const [zoom, setZoom] = useState(0.9);
    const [index, setIndex] = useState(0);
    const [busy, setBusy] = useState('');
    const [toast, setToast] = useState(null);

    useEffect(() => {
        if (open) setIndex(0);
    }, [open, orders]);

    // An older saved style (from the first version) falls back to Signature.
    const activeStyle = LABEL_STYLES.some((s) => s.value === style) ? style : 'signature';
    const data = useMemo(() => orders.map((o) => toLabelData(o, settings)), [orders, settings]);
    const htmlFor = (d, s = activeStyle) => orderLabelHtml(d, s, show);
    const current = data[Math.min(index, data.length - 1)];
    const html = current ? htmlFor(current) : '';
    const all = () => data.map((d) => htmlFor(d));

    const cfg = settings.printers.orderLabel;
    const paper = PAPER_SIZES[cfg.paper] || PAPER_SIZES['4x6'];
    const size = { widthIn: paper.widthIn, heightIn: paper.heightIn };
    const printerText = cfg.printer === BROWSER_PRINTER ? 'Browser Print Dialog' : cfg.printer || 'Default Printer';
    const fileBase = data.length === 1 ? `${current?.orderId || 'order'}-label` : `order-labels-${data.length}`;

    const run = async (kind, fn) => {
        setBusy(kind);
        try {
            save((s) => ({ ...s, label: { style: activeStyle, ...show } }));
            await fn();
        } catch (err) {
            setToast({ type: 'error', message: err?.message || 'Something Went Wrong.' });
        } finally {
            setBusy('');
        }
    };

    const onPrint = () =>
        run('print', async () => {
            const res = await printLabels(all(), { docType: 'orderLabel', jobName: data.length === 1 ? `Label ${current.orderId}` : `${data.length} Order Labels` });
            if (res.via === 'qz') setToast({ type: 'success', message: `Sent To ${res.printer}.` });
        });

    const spin = <Loader2 className="h-3.5 w-3.5 animate-spin" />;
    const footer = (
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={onClose} disabled={!!busy}>
                Close
            </Button>
            <div className="flex flex-wrap items-center gap-2">
                {data.length === 1 && (
                    <Button variant="outline" size="sm" disabled={!!busy} onClick={() => run('png', () => downloadPng(html, `${fileBase}.png`, { ...size, dpi: 300 }))} icon={busy === 'png' ? spin : <Download className="h-3.5 w-3.5" />}>
                        PNG
                    </Button>
                )}
                <Button variant="outline" size="sm" disabled={!!busy || !data.length} onClick={() => run('pdf', () => downloadPdf(all(), `${fileBase}.pdf`, size))} icon={busy === 'pdf' ? spin : <FileDown className="h-3.5 w-3.5" />}>
                    Download PDF
                </Button>
                <Button size="sm" disabled={!!busy || !data.length} onClick={onPrint} icon={busy === 'print' ? spin : <Printer className="h-3.5 w-3.5" />}>
                    Print Label
                </Button>
            </div>
        </div>
    );

    return (
        <>
            <Modal
                open={open}
                onClose={busy ? undefined : onClose}
                dismissible={!busy}
                size="xl"
                title="Order Label"
                subtitle={current ? `${current.orderId} · ${current.to.name || current.customer.name || 'Customer'}` : undefined}
                footer={footer}
            >
                <div className="grid gap-[16px] lg:grid-cols-[auto_minmax(0,1fr)]">
                    {/* Preview */}
                    <div className="flex flex-col items-center gap-2 rounded-2xl bg-[radial-gradient(circle_at_1px_1px,color-mix(in_srgb,var(--text-color,#000)_14%,transparent)_1px,transparent_0)] bg-[length:14px_14px] p-[16px] ring-1 ring-inset ring-[var(--border-color,#e5e7eb)]">
                        <div className="flex w-full items-center justify-between gap-2">
                            <span className="text-xs text-mutedText">
                                {paper.label}
                                {zoom === 1 ? ' · Actual Size' : ` · ${Math.round(zoom * 100)}%`}
                            </span>
                            <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-0.5">
                                <Button variant="ghost" size="icon" className="!h-6 !w-6" aria-label="Zoom Out" disabled={zoom === ZOOMS[0]} onClick={() => setZoom(ZOOMS[Math.max(0, ZOOMS.indexOf(zoom) - 1)])}>
                                    <Minus className="h-3.5 w-3.5" />
                                </Button>
                                <span className="w-9 text-center text-xs tabular-nums text-secondaryText">{Math.round(zoom * 100)}%</span>
                                <Button variant="ghost" size="icon" className="!h-6 !w-6" aria-label="Zoom In" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoom) + 1)])}>
                                    <Plus className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        </div>
                        <div className="max-h-[64vh] max-w-full overflow-auto rounded-lg p-1">
                            {html ? <LabelPreview html={html} scale={zoom} /> : <div className="p-[16px] text-sm text-mutedText">No Order Selected</div>}
                        </div>
                        {data.length > 1 && (
                            <div className="flex items-center gap-2 text-xs text-secondaryText">
                                <Button variant="ghost" size="icon" aria-label="Previous Label" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <span className="tabular-nums">
                                    {index + 1} / {data.length}
                                </span>
                                <Button variant="ghost" size="icon" aria-label="Next Label" disabled={index >= data.length - 1} onClick={() => setIndex((i) => i + 1)}>
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Options */}
                    <div className="min-w-0 space-y-[16px]">
                        <section>
                            <div className="mb-2 text-xs font-semibold text-primaryText">Style</div>
                            <div className="grid grid-cols-3 gap-2">
                                {LABEL_STYLES.map((opt) => (
                                    <StyleCard key={opt.value} option={opt} active={activeStyle === opt.value} onPick={() => setStyle(opt.value)} thumbHtml={current ? htmlFor(current, opt.value) : ''} />
                                ))}
                            </div>
                            <p className="m-0 mt-2 text-xs text-mutedText">{LABEL_STYLES.find((s) => s.value === activeStyle)?.hint}</p>
                        </section>

                        <section>
                            <div className="mb-2 text-xs font-semibold text-primaryText">Show On Label</div>
                            <div className="divide-y divide-[var(--border-color,#e5e7eb)] rounded-xl border border-border">
                                {SHOW_OPTIONS.map((o) => (
                                    <label key={o.key} className="flex cursor-pointer items-center justify-between gap-[12px] px-[12px] py-2">
                                        <span className="min-w-0">
                                            <span className="block text-sm text-primaryText">{o.label}</span>
                                            <span className="block text-xs text-mutedText">{o.hint}</span>
                                        </span>
                                        <Switch checked={!!show[o.key]} onChange={(v) => setShow((s) => ({ ...s, [o.key]: typeof v === 'boolean' ? v : !s[o.key] }))} />
                                    </label>
                                ))}
                            </div>
                        </section>

                        <section className="flex items-start gap-2 rounded-xl bg-surface-muted px-[12px] py-2.5">
                            <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-mutedText" />
                            <p className="m-0 text-xs text-secondaryText">
                                {settings.qrLink ? 'The QR Opens The Order Tracking Link.' : 'The QR Holds The Order ID, Customer, Ship-To, Items And Payment. Add A Tracking Link In Printer Setup To Open A Page Instead.'}
                            </p>
                        </section>

                        <section className="flex items-center justify-between gap-2 rounded-xl border border-border px-[12px] py-2.5">
                            <div className="min-w-0">
                                <div className="text-xs text-mutedText">Prints On</div>
                                <div className="truncate text-sm font-medium text-primaryText" title={printerText}>
                                    {printerText}
                                </div>
                                <div className="text-xs text-mutedText">
                                    {Number(cfg.copies) > 1 ? `${cfg.copies} Copies` : '1 Copy'}
                                    {!cfg.printer ? ' · Browser Dialog If QZ Tray Is Off' : ''}
                                </div>
                            </div>
                            <Link to={PRINTER_SETUP_PATH} onClick={onClose} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--primary-color)] no-underline hover:underline">
                                <Settings2 className="h-3.5 w-3.5" /> Printer Setup
                            </Link>
                        </section>
                    </div>
                </div>
            </Modal>
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>
        </>
    );
};

export default OrderLabelModal;
