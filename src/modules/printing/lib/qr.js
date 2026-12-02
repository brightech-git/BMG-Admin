// QR codes as SVG strings, from the vendored qrcode-generator.
//   qrSvg('ORD-8B6BEEDF', { size: 96 })  → '<svg …>…</svg>'
import qrcode from './qrcode-generator';

// Encode text as UTF-8 so ₹ and Tamil names scan correctly.
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

/** Square SVG; size is in CSS px. Includes a 2-module quiet zone. */
export const qrSvg = (text, { size = 96, level = 'M', color = '#000' } = {}) => {
    if (!text) return '';
    const qr = qrcode(0, level);
    qr.addData(String(text), 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    const q = 2;
    const total = n + q * 2;
    let d = '';
    for (let r = 0; r < n; r += 1) {
        for (let c = 0; c < n; c += 1) {
            if (qr.isDark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
        }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${d}" fill="${color}"/></svg>`;
};
