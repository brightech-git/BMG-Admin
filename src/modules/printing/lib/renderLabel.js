// Turns a label's HTML into an image, a PDF, or a browser print. One source, so the preview,
// the QZ print and the download always match.
//   const png = await labelToPng(html, { widthIn: 4, heightIn: 6, dpi: 300 });
import { jsPDF } from 'jspdf';
import interUrl from '../../../assets/fonts/inter/inter-latin-wght-normal.woff2';

const CSS_DPI = 96;

const fontFace = (src) => `@font-face{font-family:'Inter';src:url(${src}) format('woff2');font-weight:100 900;font-style:normal;font-display:block}`;

/** Inter for the preview and browser print (loaded from the app's own font file). */
const linkedFontCss = () => fontFace(new URL(interUrl, window.location.href).href);

let embeddedFont;
/** Inter as a data URL, so it also works inside the label image (used for QZ printing and downloads). */
export const ensureLabelFont = () => {
    embeddedFont ??= fetch(interUrl)
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('Font'))))
        .then(
            (blob) =>
                new Promise((resolve, reject) => {
                    const fr = new FileReader();
                    fr.onload = () => resolve(fontFace(fr.result));
                    fr.onerror = reject;
                    fr.readAsDataURL(blob);
                })
        )
        .catch(() => {
            embeddedFont = undefined;
            return '';
        });
    return embeddedFont;
};

/** Full HTML document for a label, with the page set to the label size. */
export const labelDocument = (bodyHtml, { widthIn = 4, heightIn = 6, title = 'Label' } = {}) =>
    `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>` +
    `<style>${linkedFontCss()}@page{size:${widthIn}in ${heightIn}in;margin:0}html,body{margin:0;padding:0;background:#fff}` +
    `.sheet{width:${widthIn}in;height:${heightIn}in;overflow:hidden;page-break-after:always;break-after:page}.sheet:last-child{page-break-after:auto;break-after:auto}</style>` +
    `</head><body>${bodyHtml}</body></html>`;

const loadImage = (src) =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Label Image Could Not Be Drawn.'));
        img.src = src;
    });

/** PNG data URL of the label at the given dpi (300 suits most printers; thermal printers use 203). */
export const labelToPng = async (bodyHtml, { widthIn = 4, heightIn = 6, dpi = 300 } = {}) => {
    const w = Math.round(widthIn * CSS_DPI);
    const h = Math.round(heightIn * CSS_DPI);
    // Serialise as XHTML so it is valid inside the SVG.
    const holder = document.createElement('div');
    holder.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    holder.setAttribute('style', `width:${w}px;height:${h}px;background:#fff;overflow:hidden`);
    const font = await ensureLabelFont();
    holder.innerHTML = (font ? `<style>${font}</style>` : '') + bodyHtml;
    const xhtml = new XMLSerializer().serializeToString(holder);
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
        `<foreignObject x="0" y="0" width="${w}" height="${h}">${xhtml}</foreignObject></svg>`;
    const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    // The first draw can happen before the embedded font is decoded; a second load uses the decoded font.
    await loadImage(src);
    const img = await loadImage(src);
    const scale = dpi / CSS_DPI;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
};

const saveDataUrl = (dataUrl, fileName) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
};

export const downloadPng = async (bodyHtml, fileName, size) => saveDataUrl(await labelToPng(bodyHtml, size), fileName);

/** One page per label, each the label's size. */
export const downloadPdf = async (bodies, fileName, { widthIn = 4, heightIn = 6 } = {}) => {
    const list = Array.isArray(bodies) ? bodies : [bodies];
    const pdf = new jsPDF({ unit: 'in', format: [widthIn, heightIn], orientation: heightIn >= widthIn ? 'portrait' : 'landscape' });
    for (let i = 0; i < list.length; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const png = await labelToPng(list[i], { widthIn, heightIn, dpi: 300 });
        if (i > 0) pdf.addPage([widthIn, heightIn], heightIn >= widthIn ? 'portrait' : 'landscape');
        pdf.addImage(png, 'PNG', 0, 0, widthIn, heightIn, undefined, 'FAST');
    }
    pdf.save(fileName);
};

/** Opens the browser's print dialog for the labels (used when QZ Tray is not set up). */
export const browserPrint = (bodies, { widthIn = 4, heightIn = 6, title } = {}) =>
    new Promise((resolve) => {
        const list = Array.isArray(bodies) ? bodies : [bodies];
        const frame = document.createElement('iframe');
        frame.setAttribute('aria-hidden', 'true');
        frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
        document.body.appendChild(frame);
        const doc = frame.contentDocument;
        doc.open();
        doc.write(labelDocument(list.map((b) => `<div class="sheet">${b}</div>`).join(''), { widthIn, heightIn, title }));
        doc.close();
        const win = frame.contentWindow;
        const done = () => {
            setTimeout(() => frame.remove(), 500);
            resolve();
        };
        setTimeout(async () => {
            // Wait for Inter so the printout uses it.
            await Promise.race([win.document.fonts?.ready, new Promise((r) => setTimeout(r, 1500))]);
            win.addEventListener('afterprint', done, { once: true });
            win.focus();
            win.print();
            // Some browsers do not fire afterprint for iframes.
            setTimeout(done, 60000);
        }, 120);
    });
