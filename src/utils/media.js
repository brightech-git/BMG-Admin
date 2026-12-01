// Product, banner and video media helpers.
// Every image path that comes from the API as "/uploads/..." is turned into a full URL here,
// so screens never hard-code the server address.

export const IMAGE_BASE_URL = process.env.REACT_APP_IMAGE_BASE_URL || 'https://app.bmgjewellers.com';
export const FALLBACK_IMAGE = '/fallback.jpg';

/** "/uploads/a.jpg" -> "https://app.bmgjewellers.com/uploads/a.jpg". Full URLs, blob: and data: are left as they are. */
export const toMediaUrl = (path) => {
    if (!path || typeof path !== 'string') return '';
    const p = path.trim();
    if (/^(https?:|blob:|data:)/i.test(p)) return p;
    return `${IMAGE_BASE_URL}${p.startsWith('/') ? '' : '/'}${p}`;
};

/** Reads a JSON array string, an array, or a single path, and returns a list of paths. */
export const parseMediaList = (data) => {
    if (!data) return [];
    if (Array.isArray(data)) return data.filter(Boolean);
    if (typeof data === 'string') {
        const s = data.trim();
        if (s.startsWith('[')) {
            try {
                const parsed = JSON.parse(s);
                return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
            } catch {
                return [];
            }
        }
        return s ? [s] : [];
    }
    return [];
};

/** All product images as full URLs. Returns [fallback] when there are none. */
export const getProductImages = (imageData, fallbackImage = FALLBACK_IMAGE) => {
    const list = parseMediaList(imageData).filter((x) => typeof x === 'string').map(toMediaUrl);
    return list.length ? list : [fallbackImage];
};

/** All product videos as full URLs. */
export const getProductVideos = (videoData) =>
    parseMediaList(videoData).filter((x) => typeof x === 'string').map(toMediaUrl);

/** First image as a full URL, or the fallback. Bundled assets and CDN links are returned unchanged. */
export const getImage = (imageData, fallbackImage = FALLBACK_IMAGE) => {
    const first = parseMediaList(imageData)[0];
    if (!first || typeof first !== 'string') return fallbackImage;
    if (first.startsWith('/uploads') || first.startsWith('/images') || first.startsWith('uploads/')) return toMediaUrl(first);
    return first;
};

/** Use as <img onError={onImageError} /> to swap a broken image for the fallback once. */
export const onImageError = (e) => {
    const img = e.currentTarget;
    if (img.dataset.fallback) return;
    img.dataset.fallback = '1';
    img.src = FALLBACK_IMAGE;
};
