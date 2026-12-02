// Printer Setup: QZ Tray connection, a printer for each document, the FROM details and the label greeting.
// Saved on this computer (like the scheme app's per-counter printers), since each desk has its own printer.
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { CheckCircle2, Download, ExternalLink, Loader2, Plug, Printer, QrCode, RefreshCw, RotateCcw, ShieldCheck, Store, Tag, TriangleAlert } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Toast } from '../../../components/ui/Toast';
import { FormActions, FormField, FormPage, FormSection, SelectInput, TextInput, ToggleField, useEnterToNext } from '../../../components/form';
import { cn } from '../../../utils/cn';
import { DEFAULT_PRINT_SETTINGS, LABEL_STYLES, PAPER_SIZES, PRINT_DOCUMENTS, usePrintSettings } from '../lib/printSettings';
import { connectQz, listQzPrinters, QZ_DOWNLOAD_URL, QZ_SIGNED, defaultQzPrinter } from '../lib/qzClient';
import { BROWSER_PRINTER, printLabels } from '../lib/printService';
import { browserPrint } from '../lib/renderLabel';
import { SAMPLE_ORDER, orderLabelHtml, toLabelData } from '../labels/orderLabel';
import { LabelPreview } from '../components/LabelPreview';

const STATUS = {
    idle: { tone: 'neutral', text: 'Not Connected' },
    connecting: { tone: 'info', text: 'Connecting…' },
    connected: { tone: 'success', text: 'Connected' },
    error: { tone: 'danger', text: 'Not Running' },
};

const a4TestPage = (sender) =>
    `<div style="box-sizing:border-box;width:794px;height:1123px;padding:64px;font-family:Arial,sans-serif;color:#000">
      <div style="font-size:22px;font-weight:700">${sender.name || 'BMG Jewellers'}</div>
      <div style="margin-top:8px;font-size:13px">Printer Test Page · ${new Date().toLocaleString('en-IN')}</div>
      <div style="margin-top:24px;border:2px solid #000;padding:16px;font-size:13px">If You Can Read This, A4 Printing Works.</div>
    </div>`;

const PrinterSetup = () => {
    const [saved, save] = usePrintSettings();
    const [form, setForm] = useState(saved);
    const [qz, setQz] = useState({ status: 'idle', version: '', error: '' });
    const [printers, setPrinters] = useState([]);
    const [defaultPrinter, setDefaultPrinter] = useState('');
    const [testing, setTesting] = useState('');
    const [previewStyle, setPreviewStyle] = useState(LABEL_STYLES.some((x) => x.value === saved.label.style) ? saved.label.style : 'signature');
    const [toast, setToast] = useState(null);
    const enterNav = useEnterToNext();

    const dirty = JSON.stringify(form) !== JSON.stringify(saved);

    const connect = async ({ quiet = false } = {}) => {
        setQz((s) => ({ ...s, status: 'connecting', error: '' }));
        try {
            const client = await connectQz();
            const [version, list, def] = await Promise.all([client.api.getVersion().catch(() => ''), listQzPrinters(), defaultQzPrinter().catch(() => '')]);
            setPrinters(list);
            setDefaultPrinter(def || '');
            setQz({ status: 'connected', version, error: '' });
            if (!quiet) setToast({ type: 'success', message: `Found ${list.length} Printer${list.length === 1 ? '' : 's'}.` });
        } catch (err) {
            setQz({ status: 'error', version: '', error: err?.message || 'Could Not Connect To QZ Tray.' });
        }
    };

    // Reconnect quietly if QZ Tray is already running.
    useEffect(() => {
        connect({ quiet: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const set = (path, value) =>
        setForm((f) => {
            const [a, b, c] = path.split('.');
            if (c) return { ...f, [a]: { ...f[a], [b]: { ...f[a][b], [c]: value } } };
            if (b) return { ...f, [a]: { ...f[a], [b]: value } };
            return { ...f, [a]: value };
        });

    const printerOptions = useMemo(() => {
        const list = [{ value: '', label: defaultPrinter ? `Default Printer (${defaultPrinter})` : 'Default Printer' }];
        const names = new Set(printers);
        // Keep a saved printer visible even when QZ is off, so it is not lost.
        Object.values(form.printers).forEach((p) => p.printer && p.printer !== BROWSER_PRINTER && names.add(p.printer));
        names.forEach((n) => list.push({ value: n, label: printers.includes(n) || qz.status !== 'connected' ? n : `${n} (Not Found)` }));
        list.push({ value: BROWSER_PRINTER, label: 'Browser Print Dialog (No QZ)' });
        return list;
    }, [printers, defaultPrinter, form.printers, qz.status]);

    const sampleHtml = useMemo(() => orderLabelHtml(toLabelData(SAMPLE_ORDER, form), previewStyle, form.label), [form, previewStyle]);

    const testPrint = async (docId) => {
        setTesting(docId);
        try {
            const cfg = form.printers[docId];
            if (docId === 'orderLabel') {
                const res = await printLabels([sampleHtml], { docType: 'orderLabel', jobName: 'BMG Test Label', config: cfg });
                if (res.via === 'qz') setToast({ type: 'success', message: `Test Label Sent To ${res.printer}.` });
            } else if (cfg.printer && cfg.printer !== BROWSER_PRINTER) {
                const res = await printLabels([a4TestPage(form.sender)], { docType: 'a4', jobName: 'BMG Test Page', config: cfg });
                setToast({ type: 'success', message: `Test Page Sent To ${res.printer}.` });
            } else {
                await browserPrint([a4TestPage(form.sender)], { widthIn: 8.27, heightIn: 11.69, title: 'BMG Test Page' });
            }
        } catch (err) {
            setToast({ type: 'error', message: err?.message || 'Test Print Failed.' });
        } finally {
            setTesting('');
        }
    };

    const onSubmit = (e) => {
        e.preventDefault();
        save(form);
        setToast({ type: 'success', message: 'Printer Setup Saved On This Computer.' });
    };

    const st = STATUS[qz.status];

    return (
        <FormPage
            className="!max-w-none"
            title="Printer Setup"
            subtitle="QZ Tray, Printers And Label Details For This Computer"
            icon={Printer}
            badge={
                <Badge tone={st.tone} dot>
                    QZ {st.text}
                </Badge>
            }
        >
            <form onSubmit={onSubmit} onKeyDown={enterNav} noValidate>
                <div className="grid gap-[16px] xl:grid-cols-[minmax(0,1fr)_380px]">
                    <div className="grid min-w-0 gap-[16px]">
                        <FormSection
                            title="QZ Tray"
                            subtitle="Prints Labels Straight To The Printer Without The Print Dialog."
                            icon={Plug}
                            aside={
                                <Button
                                    size="sm"
                                    variant={qz.status === 'connected' ? 'outline' : 'primary'}
                                    onClick={() => connect()}
                                    disabled={qz.status === 'connecting'}
                                    icon={qz.status === 'connecting' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : qz.status === 'connected' ? <RefreshCw className="h-3.5 w-3.5" /> : <Plug className="h-3.5 w-3.5" />}
                                >
                                    {qz.status === 'connected' ? 'Refresh Printers' : 'Connect'}
                                </Button>
                            }
                        >
                            <div
                                className={cn(
                                    'flex items-start gap-[12px] rounded-xl border border-solid px-[12px] py-2.5',
                                    qz.status === 'connected'
                                        ? 'border-[color-mix(in_srgb,var(--success-color)_30%,transparent)] bg-[color-mix(in_srgb,var(--success-color)_8%,transparent)]'
                                        : qz.status === 'error'
                                          ? 'border-[color-mix(in_srgb,var(--warning-color)_30%,transparent)] bg-[color-mix(in_srgb,var(--warning-color)_8%,transparent)]'
                                          : 'border-border bg-surface-muted'
                                )}
                            >
                                {qz.status === 'connected' ? (
                                    <CheckCircle2 className="mt-px h-4 w-4 shrink-0 text-[var(--success-color)]" />
                                ) : qz.status === 'error' ? (
                                    <TriangleAlert className="mt-px h-4 w-4 shrink-0 text-[var(--warning-color)]" />
                                ) : (
                                    <Loader2 className={cn('mt-px h-4 w-4 shrink-0 text-mutedText', qz.status === 'connecting' && 'animate-spin')} />
                                )}
                                <div className="min-w-0 text-xs">
                                    <div className="text-sm font-medium text-primaryText">
                                        {qz.status === 'connected'
                                            ? `QZ Tray ${qz.version ? `${qz.version} ` : ''}Is Connected · ${printers.length} Printer${printers.length === 1 ? '' : 's'} Found`
                                            : qz.status === 'connecting'
                                              ? 'Looking For QZ Tray On This Computer…'
                                              : qz.status === 'error'
                                                ? 'QZ Tray Is Not Running On This Computer'
                                                : 'Not Connected Yet'}
                                    </div>
                                    <div className="mt-0.5 text-mutedText">
                                        {qz.status === 'error'
                                            ? 'Labels Still Print Through The Browser Print Dialog. Install Or Start QZ Tray For One-Click Printing.'
                                            : QZ_SIGNED
                                              ? 'Requests Are Signed, So QZ Tray Prints Without Asking.'
                                              : 'QZ Tray Asks To Allow This Site. Click Allow (Tick Remember If It Is Offered).'}
                                    </div>
                                </div>
                            </div>

                            <ol className="m-0 mt-[12px] grid list-none gap-2 p-0 sm:grid-cols-3">
                                {[
                                    { n: 1, title: 'Install QZ Tray', text: 'Free App For Windows And Mac.', action: <a href={QZ_DOWNLOAD_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary-color)] no-underline hover:underline"><Download className="h-3 w-3" /> Download <ExternalLink className="h-3 w-3" /></a> },
                                    { n: 2, title: 'Start It', text: 'QZ Tray Runs In The System Tray Near The Clock.' },
                                    { n: 3, title: 'Connect Here', text: 'Click Connect, Allow This Site, Then Pick Printers Below.' },
                                ].map((s) => (
                                    <li key={s.n} className="rounded-xl border border-border bg-surface px-[12px] py-2.5">
                                        <div className="flex items-center gap-2">
                                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary-soft)] text-xs font-semibold text-[var(--primary-color)]">{s.n}</span>
                                            <span className="text-sm font-medium text-primaryText">{s.title}</span>
                                        </div>
                                        <div className="mt-1 text-xs text-mutedText">{s.text}</div>
                                        {s.action && <div className="mt-1">{s.action}</div>}
                                    </li>
                                ))}
                            </ol>
                        </FormSection>

                        <FormSection title="Printers" subtitle="Pick A Printer For Each Document. Saved On This Computer Only." icon={Printer}>
                            <div className="grid gap-[12px]">
                                {PRINT_DOCUMENTS.map((doc) => {
                                    const cfg = form.printers[doc.id];
                                    return (
                                        <div key={doc.id} className="rounded-xl border border-border p-[12px]">
                                            <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                                                <div>
                                                    <div className="text-sm font-medium text-primaryText">{doc.title}</div>
                                                    <div className="text-xs text-mutedText">{doc.hint}</div>
                                                </div>
                                                <Button
                                                    size="sm"
                                                    variant="soft"
                                                    onClick={() => testPrint(doc.id)}
                                                    disabled={!!testing}
                                                    icon={testing === doc.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Printer className="h-3.5 w-3.5" />}
                                                >
                                                    Test Print
                                                </Button>
                                            </div>
                                            <div className="grid gap-[12px] sm:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_96px]">
                                                <FormField label="Printer" htmlFor={`p-${doc.id}`}>
                                                    <SelectInput id={`p-${doc.id}`} value={cfg.printer} onChange={(v) => set(`printers.${doc.id}.printer`, v)} options={printerOptions} />
                                                </FormField>
                                                <FormField label="Paper Size" htmlFor={`s-${doc.id}`}>
                                                    <SelectInput
                                                        id={`s-${doc.id}`}
                                                        value={cfg.paper}
                                                        onChange={(v) => set(`printers.${doc.id}.paper`, v)}
                                                        options={Object.entries(PAPER_SIZES)
                                                            .filter(([k]) => (doc.paper === 'A4' ? k === 'A4' : k !== 'A4'))
                                                            .map(([value, p]) => ({ value, label: p.label }))}
                                                    />
                                                </FormField>
                                                <FormField label="Copies" htmlFor={`c-${doc.id}`}>
                                                    <TextInput
                                                        id={`c-${doc.id}`}
                                                        type="number"
                                                        min={1}
                                                        max={20}
                                                        value={cfg.copies}
                                                        onChange={(e) => set(`printers.${doc.id}.copies`, Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                                                    />
                                                </FormField>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </FormSection>

                        <FormSection title="From Address" subtitle="Printed As The Sender And The Return Address On Labels." icon={Store}>
                            <div className="grid gap-[12px] sm:grid-cols-2">
                                <FormField label="Store Name" htmlFor="snd-name" required>
                                    <TextInput id="snd-name" value={form.sender.name} onChange={(e) => set('sender.name', e.target.value)} />
                                </FormField>
                                <FormField label="Phone" htmlFor="snd-phone">
                                    <TextInput id="snd-phone" inputMode="tel" value={form.sender.phone} onChange={(e) => set('sender.phone', e.target.value)} />
                                </FormField>
                                <FormField label="Address Line 1" htmlFor="snd-l1">
                                    <TextInput id="snd-l1" value={form.sender.line1} onChange={(e) => set('sender.line1', e.target.value)} />
                                </FormField>
                                <FormField label="Address Line 2" htmlFor="snd-l2">
                                    <TextInput id="snd-l2" value={form.sender.line2} onChange={(e) => set('sender.line2', e.target.value)} />
                                </FormField>
                                <FormField label="City" htmlFor="snd-city">
                                    <TextInput id="snd-city" value={form.sender.city} onChange={(e) => set('sender.city', e.target.value)} />
                                </FormField>
                                <div className="grid grid-cols-2 gap-[12px]">
                                    <FormField label="State" htmlFor="snd-state">
                                        <TextInput id="snd-state" value={form.sender.state} onChange={(e) => set('sender.state', e.target.value)} />
                                    </FormField>
                                    <FormField label="Pincode" htmlFor="snd-pin">
                                        <TextInput id="snd-pin" inputMode="numeric" maxLength={6} value={form.sender.pincode} onChange={(e) => set('sender.pincode', e.target.value.replace(/\D/g, ''))} />
                                    </FormField>
                                </div>
                                <FormField label="GSTIN" htmlFor="snd-gst" hint="Optional. Shown On The Courier Label.">
                                    <TextInput id="snd-gst" value={form.sender.gstin} onChange={(e) => set('sender.gstin', e.target.value.toUpperCase())} />
                                </FormField>
                            </div>
                        </FormSection>

                        <FormSection title="Label Defaults" subtitle="Used When A Label Opens. Each Label Can Still Be Changed Before Printing." icon={Tag}>
                            <div className="grid gap-[12px]">
                                <div className="grid gap-2 sm:grid-cols-3">
                                    {LABEL_STYLES.map((s) => (
                                        <label
                                            key={s.value}
                                            className={cn(
                                                'flex cursor-pointer flex-col gap-0.5 rounded-xl border border-solid px-[12px] py-2.5 transition',
                                                form.label.style === s.value ? 'border-[var(--primary-color)] bg-[var(--primary-soft)]' : 'border-border hover:bg-surface-muted'
                                            )}
                                        >
                                            <span className="flex items-center gap-2 text-sm font-medium text-primaryText">
                                                <input
                                                    type="radio"
                                                    name="label-style"
                                                    value={s.value}
                                                    checked={form.label.style === s.value}
                                                    onChange={() => {
                                                        set('label.style', s.value);
                                                        setPreviewStyle(s.value);
                                                    }}
                                                    className="accent-[var(--primary-color)]"
                                                />
                                                {s.label}
                                            </span>
                                            <span className="text-xs text-mutedText">{s.hint}</span>
                                        </label>
                                    ))}
                                </div>
                                <div className="grid gap-2 sm:grid-cols-3">
                                    <ToggleField label="Show Items" description="Names, Tags, Quantity." checked={form.label.showItems} onChange={(v) => set('label.showItems', v)} />
                                    <ToggleField label="Show Order Value" description="Prices And Total." checked={form.label.showValue} onChange={(v) => set('label.showValue', v)} />
                                    <ToggleField label="Show Our Assurance" description="Promises Strip." checked={form.label.showAssurance} onChange={(v) => set('label.showAssurance', v)} />
                                </div>
                                <FormField label="QR Tracking Link" htmlFor="qr-link" hint="Optional. Use {orderId} Where The Order ID Goes. Leave Empty And The QR Holds The Order Details As Text.">
                                    <TextInput id="qr-link" icon={QrCode} placeholder="https://bmgjewellers.com/track/{orderId}" value={form.qrLink} onChange={(e) => set('qrLink', e.target.value.trim())} />
                                </FormField>
                            </div>
                        </FormSection>

                        <FormSection title="Our Assurance" subtitle="Up To 4 Promises Printed On Every Label." icon={ShieldCheck}>
                            <div className="grid gap-[12px] sm:grid-cols-2">
                                {[0, 1, 2, 3].map((n) => (
                                    <FormField key={n} label={`Assurance ${n + 1}`} htmlFor={`as-${n}`}>
                                        <TextInput
                                            id={`as-${n}`}
                                            maxLength={34}
                                            value={form.assurances[n] || ''}
                                            onChange={(e) => {
                                                const next = [...form.assurances];
                                                next[n] = e.target.value;
                                                set('assurances', next);
                                            }}
                                        />
                                    </FormField>
                                ))}
                            </div>
                            <div className="mt-[12px]">
                                <FormField label="Thank-You Line" htmlFor="greet" hint={`Printed At The Foot Of The Signature Label. ${form.greeting.length} / 90 Characters`}>
                                    <TextInput id="greet" maxLength={90} value={form.greeting} onFocus={() => setPreviewStyle('signature')} onChange={(e) => set('greeting', e.target.value)} />
                                </FormField>
                            </div>
                        </FormSection>
                    </div>

                    <aside className="min-w-0">
                        <div className="sticky top-[76px] rounded-2xl border border-border bg-surface p-[16px]">
                            <div className="mb-[12px] flex items-center justify-between gap-2">
                                <div>
                                    <div className="text-sm font-semibold text-primaryText">Label Preview</div>
                                    <div className="text-xs text-mutedText">Sample Order · 4 × 6 In</div>
                                </div>
                            </div>
                            <div className="mb-[12px] grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1">
                                {LABEL_STYLES.map((s) => (
                                    <button
                                        key={s.value}
                                        type="button"
                                        onClick={() => setPreviewStyle(s.value)}
                                        className={cn(
                                            'rounded-lg border-0 px-2 py-1.5 text-xs font-medium transition',
                                            previewStyle === s.value ? 'bg-surface text-primaryText shadow-sm' : 'bg-transparent text-mutedText hover:text-primaryText'
                                        )}
                                    >
                                        {s.label.replace(' Label', '')}
                                    </button>
                                ))}
                            </div>
                            <div className="flex justify-center rounded-xl bg-[color-mix(in_srgb,var(--text-color,#000)_6%,transparent)] p-[12px]">
                                <LabelPreview html={sampleHtml} scale={0.84} />
                            </div>
                        </div>
                    </aside>
                </div>

                <FormActions
                    left={
                        <Button variant="ghost" size="sm" onClick={() => setForm(DEFAULT_PRINT_SETTINGS)} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                            Reset To Defaults
                        </Button>
                    }
                >
                    {dirty && (
                        <Button variant="outline" size="sm" onClick={() => setForm(saved)}>
                            Discard Changes
                        </Button>
                    )}
                    <Button type="submit" size="sm" disabled={!dirty}>
                        Save Setup
                    </Button>
                </FormActions>
            </form>
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>
        </FormPage>
    );
};

export default PrinterSetup;
