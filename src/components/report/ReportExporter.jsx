// "Print / Export" modal, same as the Savings project: pick the columns and what goes on the page,
// then Excel, PDF or Print. Choices can be remembered per report and user.
//
//   <ReportExportButtons onOpen={() => setOpen(true)} />
//   <ReportExporter
//     open={open} onClose={() => setOpen(false)}
//     label="Orders"                 // report name (default title)
//     subtitle="01-12-2026 To 02-12-2026 · Placed"   // filters, shown under the title when ticked
//     columns={makeReportColumns([...])}
//     rows={rows}                    // or loadRows={async () => rows} to fetch everything when it opens
//   />
import { useEffect, useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, FileText, Loader2, Printer } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import { fieldClass } from '../form/FormField';
import { useAddressQuery } from '../../modules/address/hooks/useAddressQuery';
import { resolveFontSizes } from './reportModel';
import { useReportConfig } from './useReportConfig';

const PRINT_OPTIONS = {
    landscape: true,
    pageNumbers: true,
    colors: true,
    borders: true,
    boldHeadings: true,
    repeatHeader: true,
};
const PRINT_OPTION_LABELS = {
    pageNumbers: 'Page Numbers',
    colors: 'Colours',
    borders: 'Cell Borders',
    boldHeadings: 'Bold Headings',
    repeatHeader: 'Repeat Table Header',
    landscape: 'Landscape',
};
const FONT_SCALES = [
    { value: 0.85, label: 'Small' },
    { value: 1, label: 'Normal' },
    { value: 1.15, label: 'Large' },
];

const readUserName = () => {
    try {
        const u = JSON.parse(sessionStorage.getItem('user') || localStorage.getItem('user') || '{}');
        return u.name || u.userName || u.username || 'Admin';
    } catch {
        return 'Admin';
    }
};

const loadSettings = (key) => {
    try {
        const s = JSON.parse(localStorage.getItem(key) || 'null');
        if (!s || !Array.isArray(s.columns) || !s.header || !s.footer || !s.print) return undefined;
        return s;
    } catch {
        return undefined;
    }
};

const Check = ({ label, checked, onChange, disabled }) => (
    <label className={cn('flex min-w-0 cursor-pointer items-start gap-2 py-1 text-sm text-primaryText', disabled && 'cursor-not-allowed opacity-50')}>
        <input
            type="checkbox"
            className="m-0 mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--primary-color)]"
            checked={!!checked}
            disabled={disabled}
            onChange={(e) => onChange(e.target.checked)}
        />
        <span className="[overflow-wrap:anywhere]">{label}</span>
    </label>
);

const Fieldset = ({ legend, children }) => (
    <fieldset className="m-0 min-w-0 rounded-xl border border-solid border-border px-[12px] pb-[12px] pt-1">
        <legend className="float-none m-0 w-auto px-1 text-sm font-semibold text-primaryText">{legend}</legend>
        {children}
    </fieldset>
);

const Workspace = ({ label, subtitle, columns, rows, meta, includeTotals, fontSizes, can, onClose, loading, loadError }) => {
    const settingsKey = `bmg-admin.report-export.${JSON.stringify([meta.generatedByName, label])}`;
    const [saved] = useState(() => loadSettings(settingsKey));
    const [title, setTitle] = useState(label);
    const [showSubtitle, setShowSubtitle] = useState(saved?.showSubtitle ?? true);
    const [printOptions, setPrintOptions] = useState({ ...PRINT_OPTIONS, ...saved?.print });
    const [fontScale, setFontScale] = useState(saved?.fontScale ?? 1);
    const [remember, setRemember] = useState(true);
    const [busy, setBusy] = useState('');
    const [error, setError] = useState('');

    const savedColumns = saved ? columns.map((c) => ({ ...c, visible: saved.columns.includes(c.id) })) : null;
    const { config, actions } = useReportConfig(rows.length, columns, includeTotals, fontSizes, saved && {
        columns: savedColumns.some((c) => c.visible) ? savedColumns : columns,
        header: saved.header,
        footer: { ...saved.footer, pageTotal: includeTotals && saved.footer.pageTotal, fullTotal: includeTotals && saved.footer.fullTotal },
    });

    const sizes = resolveFontSizes(config.fontSizes);
    const outputConfig = {
        ...config,
        print: printOptions,
        fontSizes: { header: sizes.header * fontScale, body: sizes.body * fontScale, footer: sizes.footer * fontScale },
    };
    const outputMeta = { ...meta, title: title.trim() || label, subtitle: showSubtitle ? subtitle : undefined };
    const anyColumn = config.columns.some((c) => c.visible);
    const disabled = loading || !!loadError || rows.length === 0 || !anyColumn;

    const saveSettings = () => {
        try {
            if (remember) {
                localStorage.setItem(settingsKey, JSON.stringify({
                    columns: config.columns.filter((c) => c.visible).map((c) => c.id),
                    header: config.header,
                    footer: config.footer,
                    print: printOptions,
                    showSubtitle,
                    fontScale,
                }));
            } else {
                localStorage.removeItem(settingsKey);
            }
        } catch {
            /* the browser can block storage */
        }
    };

    const run = async (kind) => {
        setError('');
        setBusy(kind);
        try {
            await new Promise((r) => setTimeout(r, 30)); // let the button show its busy state
            if (kind === 'excel') (await import('./exportExcel')).exportReportToExcel(outputConfig, rows, outputMeta);
            if (kind === 'pdf') (await import('./exportPdf')).exportReportToPdf(outputConfig, rows, outputMeta);
            if (kind === 'print') await (await import('./exportPdf')).printReport(outputConfig, rows, outputMeta);
            saveSettings();
            onClose?.();
        } catch {
            setError(kind === 'print' ? 'Could Not Print The Report. Please Try Again.' : `Could Not Export The Report To ${kind === 'excel' ? 'Excel' : 'PDF'}. Please Try Again.`);
        } finally {
            setBusy('');
        }
    };

    const allVisible = config.columns.every((c) => c.visible);

    const footer = (
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 text-xs">
                {loading && <p role="status" className="m-0 text-mutedText">Loading Report…</p>}
                {!loading && loadError && <p role="alert" className="m-0 text-[var(--error-color)]">{loadError}</p>}
                {!loading && !loadError && rows.length === 0 && <p className="m-0 text-mutedText">No Records To Export.</p>}
                {!loading && rows.length > 0 && !anyColumn && <p className="m-0 text-mutedText">Select At Least One Column.</p>}
                {!loading && rows.length > 0 && anyColumn && !error && <p className="m-0 text-mutedText">{rows.length} {rows.length === 1 ? 'Record' : 'Records'}</p>}
                {error && <p role="alert" className="m-0 text-[var(--error-color)]">{error}</p>}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
                {can.excel && (
                    <Button variant="outline" size="sm" onClick={() => run('excel')} disabled={disabled || !!busy} icon={busy === 'excel' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}>
                        {busy === 'excel' ? 'Exporting Excel…' : 'Excel'}
                    </Button>
                )}
                {can.pdf && (
                    <Button variant="outline" size="sm" onClick={() => run('pdf')} disabled={disabled || !!busy} icon={busy === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}>
                        {busy === 'pdf' ? 'Exporting PDF…' : 'PDF'}
                    </Button>
                )}
                {can.print && (
                    <Button size="sm" onClick={() => run('print')} disabled={disabled || !!busy} icon={busy === 'print' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}>
                        {busy === 'print' ? 'Printing…' : 'Print'}
                    </Button>
                )}
            </div>
        </div>
    );

    return (
        <Modal open onClose={onClose} title="Print / Export" subtitle={label} size="lg" footer={footer}>
            <div className="space-y-[16px]">
                <label className="grid gap-1.5 text-sm font-medium text-primaryText">
                    Report Title
                    <input value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} className={fieldClass(false, 'h-9 font-normal')} />
                </label>

                <Fieldset legend="Columns">
                    <Check label="All Columns" checked={allVisible} onChange={(v) => (v ? actions.selectAllColumns() : actions.clearAllColumns())} />
                    <div className="grid grid-cols-2 gap-x-[16px] sm:grid-cols-3">
                        {config.columns
                            .slice()
                            .sort((a, b) => a.order - b.order)
                            .map((c) => (
                                <Check key={c.id} label={c.label} checked={c.visible} onChange={() => actions.toggleColumnVisible(c.id)} />
                            ))}
                    </div>
                </Fieldset>

                <Fieldset legend="On The Page">
                    <div className="grid grid-cols-2 gap-x-[16px] sm:grid-cols-3">
                        {subtitle && <Check label="Filters Under Title" checked={showSubtitle} onChange={setShowSubtitle} />}
                        <Check label="Company Details" checked={config.header.companyDetails} onChange={() => actions.toggleHeader('companyDetails')} />
                        <Check label="Print Date & Time" checked={config.header.dateTime} onChange={() => actions.toggleHeader('dateTime')} />
                        <Check label="Printed By (User)" checked={config.footer.generatedBy} onChange={() => actions.toggleFooter('generatedBy')} />
                        {Object.keys(PRINT_OPTION_LABELS).map((k) => (
                            <Check key={k} label={PRINT_OPTION_LABELS[k]} checked={printOptions[k]} onChange={(v) => setPrintOptions((p) => ({ ...p, [k]: v }))} />
                        ))}
                        {includeTotals && (
                            <>
                                <Check label="Page Totals" checked={config.footer.pageTotal} onChange={() => actions.toggleFooter('pageTotal')} />
                                <Check label="Report Totals" checked={config.footer.fullTotal} onChange={() => actions.toggleFooter('fullTotal')} />
                            </>
                        )}
                    </div>
                    <label className="mt-2 flex items-center gap-2 text-sm text-primaryText">
                        Font Size
                        <select
                            value={fontScale}
                            onChange={(e) => setFontScale(Number(e.target.value))}
                            className="h-8 rounded-md border border-solid border-border bg-surface px-2 text-sm text-primaryText focus:border-[var(--primary-color)] focus:outline-none"
                        >
                            {FONT_SCALES.map((f) => (
                                <option key={f.value} value={f.value}>{f.label}</option>
                            ))}
                        </select>
                    </label>
                </Fieldset>

                <Check label="Remember These Choices" checked={remember} onChange={setRemember} />
            </div>
        </Modal>
    );
};

export const ReportExporter = ({
    open,
    onClose,
    label = 'Report',
    subtitle,
    columns,
    rows,
    loadRows,
    meta: metaProp,
    includeTotals = true,
    fontSizes,
    canPrint = true,
    canExportPdf = true,
    canExportExcel = true,
}) => {
    const { useGetAllAddresses } = useAddressQuery();
    const { data: addresses } = useGetAllAddresses();
    const [loaded, setLoaded] = useState(null);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState('');
    const loadRef = useRef(loadRows);
    loadRef.current = loadRows;

    useEffect(() => {
        if (!open || !loadRef.current) return undefined;
        let alive = true;
        setLoaded(null);
        setLoading(true);
        setLoadError('');
        Promise.resolve(loadRef.current())
            .then((r) => alive && setLoaded(Array.isArray(r) ? r : []))
            .catch((e) => alive && setLoadError(`Could Not Load The Report: ${e?.message || e}`))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, [open]);

    const meta = useMemo(() => {
        const list = Array.isArray(addresses) ? addresses : addresses?.data || [];
        const a = list.find((x) => x.isDefault) || null;
        const address = a ? [a.addressLine1, a.addressLine2, a.city, a.state, a.pincode].filter(Boolean).join(', ') : '';
        return { title: label, companyName: 'BMG Jewellers', companyAddress: address, generatedByName: readUserName(), ...metaProp };
    }, [addresses, label, metaProp]);

    if (!open) return null;
    const data = loadRows ? loaded || [] : rows || [];
    return (
        <Workspace
            key={loading ? 'loading' : 'ready'}
            label={label}
            subtitle={subtitle}
            columns={columns}
            rows={data}
            meta={meta}
            includeTotals={includeTotals}
            fontSizes={fontSizes}
            can={{ print: canPrint, pdf: canExportPdf, excel: canExportExcel }}
            onClose={onClose}
            loading={loading}
            loadError={loadError}
        />
    );
};

/** "Print / Export" button for a page header; opens the modal. */
export const ReportExportButtons = ({ onOpen, disabled, className }) => (
    <Button variant="outline" size="sm" className={className} disabled={disabled} aria-haspopup="dialog" data-shortcut="print" title="Print / Export (Ctrl+P)" onClick={() => onOpen?.()} icon={<Printer className="h-4 w-4" />}>
        Print / Export
    </Button>
);

export default ReportExporter;
