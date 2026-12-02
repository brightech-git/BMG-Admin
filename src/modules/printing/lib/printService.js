// Prints labels on the printer chosen in Printer Setup, like the scheme app's print-service.
// QZ Tray prints straight to the printer; without it the browser print dialog opens.
//   await printLabels([html1, html2], { docType: 'orderLabel', jobName: 'Order ORD-1' })
import { connectQz, PrintError } from './qzClient';
import { getPrintSettings, PAPER_SIZES } from './printSettings';
import { browserPrint, labelToPng } from './renderLabel';

export const BROWSER_PRINTER = '__browser__';

/** Resolves the printer for a document: the saved one, else QZ's default. */
const resolvePrinter = async (qz, saved) => {
    if (saved && saved !== BROWSER_PRINTER) {
        const found = await qz.printers.find(saved).catch(() => null);
        if (!found) throw new PrintError(`Printer "${saved}" Was Not Found On This Computer. Pick It Again In Printer Setup.`, 'printer');
        return Array.isArray(found) ? found[0] : found;
    }
    const def = await qz.printers.getDefault().catch(() => null);
    if (!def) throw new PrintError('No Printer Is Set Up. Pick One In Printer Setup.', 'printer');
    return def;
};

/**
 * Prints label HTML bodies. Returns { via: 'qz' | 'browser', printer }.
 * mode 'auto' uses QZ when a QZ printer is picked (or no choice is made) and falls back to the browser.
 */
export const printLabels = async (bodies, { docType = 'orderLabel', jobName = 'BMG Label', mode = 'auto', config: override } = {}) => {
    const list = Array.isArray(bodies) ? bodies : [bodies];
    // override: unsaved choices from Printer Setup's Test Print.
    const cfg = override || getPrintSettings().printers[docType] || {};
    const paper = PAPER_SIZES[cfg.paper] || PAPER_SIZES['4x6'];
    const copies = Math.max(1, Math.min(20, Number(cfg.copies) || 1));
    const size = { widthIn: paper.widthIn, heightIn: paper.heightIn };

    const wantsBrowser = mode === 'browser' || cfg.printer === BROWSER_PRINTER;
    if (!wantsBrowser) {
        try {
            const qz = await connectQz();
            const printer = await resolvePrinter(qz, cfg.printer);
            const config = qz.configs.create(printer, {
                copies,
                jobName,
                units: 'in',
                margins: 0,
                size: { width: paper.widthIn, height: paper.heightIn },
                orientation: paper.heightIn >= paper.widthIn ? 'portrait' : 'landscape',
                scaleContent: true,
                rasterize: true,
            });
            const data = [];
            for (const body of list) {
                // eslint-disable-next-line no-await-in-loop
                const png = await labelToPng(body, { ...size, dpi: 300 });
                data.push({ type: 'pixel', format: 'image', flavor: 'base64', data: png.split(',')[1] });
            }
            await qz.print(config, data);
            return { via: 'qz', printer };
        } catch (err) {
            // A QZ printer was picked on purpose: report the problem instead of opening a dialog.
            if (mode === 'qz' || (cfg.printer && cfg.printer !== BROWSER_PRINTER)) throw err instanceof PrintError ? err : new PrintError(String(err?.message || err), 'print');
        }
    }
    const repeated = list.flatMap((b) => Array.from({ length: copies }, () => b));
    await browserPrint(repeated, { ...size, title: jobName });
    return { via: 'browser', printer: 'Browser' };
};
