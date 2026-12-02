// Code 128 barcodes as SVG, with no library. Scanners and courier hubs read Code 128.
//   code128Svg('ORD-8B6BEEDF', { height: 60 })  → '<svg …>…</svg>'
// Uses set C (two digits per bar group) for all-digit text of even length, otherwise set B.

const PATTERNS = [
    '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
    '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
    '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
    '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
    '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
    '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
    '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
    '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
    '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
    '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
    '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];
const START_B = 104;
const START_C = 105;
const STOP = 106;

/** Code values for the text, with start code and checksum (no stop). */
const encode = (text) => {
    const s = String(text ?? '');
    const useC = /^\d+$/.test(s) && s.length >= 4 && s.length % 2 === 0;
    const codes = [useC ? START_C : START_B];
    if (useC) {
        for (let i = 0; i < s.length; i += 2) codes.push(Number(s.slice(i, i + 2)));
    } else {
        for (const ch of s) {
            const c = ch.charCodeAt(0);
            // Set B covers printable ASCII; anything else prints as '?'.
            codes.push(c >= 32 && c <= 126 ? c - 32 : 31);
        }
    }
    const check = codes.reduce((sum, c, i) => sum + c * (i === 0 ? 1 : i), 0) % 103;
    return [...codes, check, STOP];
};

/** Bar widths in modules: [bar, space, bar, …] including quiet zones as offset. */
export const code128Modules = (text) => encode(text).flatMap((code) => PATTERNS[code].split('').map(Number));

/**
 * SVG string. width is in CSS px; bars stretch to fill it (preserveAspectRatio none keeps them crisp when scaled).
 * Leaves a quiet zone of 10 modules on each side.
 */
export const code128Svg = (text, { height = 56, width, color = '#000' } = {}) => {
    if (!text) return '';
    const widths = code128Modules(text);
    const quiet = 10;
    const total = widths.reduce((a, b) => a + b, 0) + quiet * 2;
    let x = quiet;
    let rects = '';
    widths.forEach((w, i) => {
        if (i % 2 === 0) rects += `<rect x="${x}" y="0" width="${w}" height="${height}"/>`;
        x += w;
    });
    const w = width ? `width="${width}"` : `width="100%"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" ${w} height="${height}" viewBox="0 0 ${total} ${height}" preserveAspectRatio="none" shape-rendering="crispEdges" fill="${color}">${rects}</svg>`;
};
