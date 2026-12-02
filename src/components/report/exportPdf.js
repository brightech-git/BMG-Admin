// PDF for Export PDF and for Print (Print sends this same PDF to the printer), same as the Savings project.
// One report page per PDF page, built with buildReportPageModel. config.print holds the page options:
// landscape, pageNumbers, colors, borders, boldHeadings, repeatHeader.
// jsPDF's built-in fonts have no ₹ glyph, so PDF alone shows "Rs." for currency.
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
    buildReportPageModel, downloadBlob, formatCellValue, formatNowDateTime, getPageCount, mixWithWhite, pxToPt,
    readPrimaryRgb, reportFileName, withPrintRowsPerPage,
} from './reportModel';

const MUTED = [107, 114, 128];
const FOREGROUND = [31, 36, 48];
const PAGE_TOTAL_FILL = [243, 244, 246];

const pdfValue = (value, render) => {
    const text = formatCellValue(value, render);
    return render === 'currency' ? text.replace('₹', 'Rs. ') : text;
};

export const DEFAULT_PRINT_OPTIONS = {
    landscape: true,
    pageNumbers: true,
    colors: true,
    borders: true,
    boldHeadings: true,
    repeatHeader: true,
};

export const createReportPdf = (config, rows, meta) => {
    const printConfig = withPrintRowsPerPage(config);
    const pageCount = getPageCount(rows.length, printConfig.rowsPerPage);
    const generatedAt = new Date();
    const { landscape, pageNumbers, colors, borders, boldHeadings, repeatHeader } = { ...DEFAULT_PRINT_OPTIONS, ...config.print };
    const primary = readPrimaryRgb();
    const headerFill = colors ? mixWithWhite(primary, 0.12) : [235, 235, 235];
    const headerText = colors ? primary.map((c) => Math.round(c * 0.72)) : FOREGROUND;
    const fullTotalFill = colors ? mixWithWhite(primary, 0.2) : [225, 225, 225];

    const doc = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 40;
    const contentWidth = pageWidth - 2 * marginX;
    doc.setProperties({ title: meta.title, author: config.footer.generatedBy ? meta.generatedByName : '' });

    for (let page = 1; page <= pageCount; page += 1) {
        if (page > 1) doc.addPage();
        const model = buildReportPageModel({ ...printConfig, currentPage: page }, rows);
        const fs = model.fontSizes;
        let y = 44;
        const heading = (text, size, bold) => {
            if (!String(text || '').trim()) return;
            const pt = pxToPt(size);
            doc.setFont('helvetica', bold ? 'bold' : 'normal');
            doc.setFontSize(pt);
            doc.setTextColor(...(bold ? FOREGROUND : MUTED));
            const lines = doc.splitTextToSize(String(text), contentWidth);
            doc.text(lines, pageWidth / 2, y, { align: 'center' });
            y += lines.length * pt * doc.getLineHeightFactor() + 6;
        };

        if (config.header.title) heading(meta.title, fs.header + 4, true);
        if (meta.subtitle) heading(meta.subtitle, fs.header, false);
        if (config.header.companyDetails) {
            heading(meta.companyName, fs.header, true);
            heading(meta.companyAddress, fs.header, false);
        }
        y += 6;

        const head = [model.columns.map((c) => c.label)];
        const body = model.rows.map((row) => model.columns.map((col) => pdfValue(row[col.id], col.render)));
        const isFinal = page === model.pageCount;

        let pageTotalIdx = -1;
        if (model.showPageTotal) {
            body.push(model.columns.map((col, i) => (i === 0 ? 'Page Total' : model.pageTotals[col.id] !== null ? pdfValue(model.pageTotals[col.id], col.render) : '')));
            pageTotalIdx = body.length - 1;
        }
        let fullTotalIdx = -1;
        if (isFinal && model.showFullTotal && model.fullTotals) {
            body.push(model.columns.map((col, i) => (i === 0 ? 'Report Total' : model.fullTotals[col.id] != null ? pdfValue(model.fullTotals[col.id], col.render) : '')));
            fullTotalIdx = body.length - 1;
        }

        autoTable(doc, {
            head,
            body,
            startY: y,
            margin: { left: marginX, right: marginX, bottom: 40 },
            showHead: repeatHeader ? 'everyPage' : 'firstPage',
            styles: { fontSize: pxToPt(fs.body), cellPadding: 6, textColor: FOREGROUND, lineColor: [229, 231, 235], lineWidth: borders ? 0.5 : 0 },
            headStyles: { fontSize: pxToPt(fs.header), fillColor: headerFill, textColor: headerText, fontStyle: boldHeadings ? 'bold' : 'normal', lineWidth: borders ? 0.5 : 0 },
            alternateRowStyles: colors ? { fillColor: [250, 250, 251] } : {},
            columnStyles: Object.fromEntries(model.columns.map((col, i) => [i, { halign: col.align }])),
            didParseCell: (data) => {
                if (data.section !== 'body') return;
                const idx = data.row.index;
                if (idx !== pageTotalIdx && idx !== fullTotalIdx) return;
                data.cell.styles.fontSize = pxToPt(fs.footer);
                data.cell.styles.fontStyle = 'bold';
                data.cell.styles.fillColor = idx === fullTotalIdx ? fullTotalFill : PAGE_TOTAL_FILL;
                if (idx === fullTotalIdx) data.cell.styles.textColor = headerText;
                if (data.column.index === 0) data.cell.styles.halign = 'left';
            },
        });
    }

    // Footer on every physical page: print date left, page number centre, printed by right.
    const pages = doc.getNumberOfPages();
    const footerY = pageHeight - 20;
    const printedAt = formatNowDateTime(generatedAt);
    const printedBy = String(meta.generatedByName || '').trim();
    for (let p = 1; p <= pages; p += 1) {
        doc.setPage(p);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(Math.min(10, pxToPt(config.fontSizes?.footer || 12)));
        doc.setTextColor(...MUTED);
        if (config.header.dateTime) doc.text(printedAt, marginX, footerY);
        if (pageNumbers) doc.text(`Page ${p} Of ${pages}`, pageWidth / 2, footerY, { align: 'center' });
        if (config.footer.generatedBy && printedBy) doc.text(`Printed By ${printedBy}`, pageWidth - marginX, footerY, { align: 'right' });
    }
    return doc.output('blob');
};

export const exportReportToPdf = (config, rows, meta) =>
    downloadBlob(createReportPdf(config, rows, meta), reportFileName(meta.title, 'pdf'), 'application/pdf');

/** Prints the report PDF through the browser's print dialog (a hidden frame), or opens it in a new tab if the browser blocks that. */
export const printReport = (config, rows, meta) =>
    new Promise((resolve) => {
        const url = URL.createObjectURL(createReportPdf(config, rows, meta));
        const frame = document.createElement('iframe');
        frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
        frame.src = url;
        const cleanup = () => setTimeout(() => {
            frame.remove();
            URL.revokeObjectURL(url);
        }, 60000);
        frame.onload = () => {
            try {
                frame.contentWindow.focus();
                frame.contentWindow.print();
            } catch {
                window.open(url, '_blank');
            }
            cleanup();
            resolve(true);
        };
        document.body.appendChild(frame);
    });

export default exportReportToPdf;
