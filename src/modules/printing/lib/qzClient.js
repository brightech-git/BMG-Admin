// QZ Tray connection, modelled on Saving-Scheme-FE (src/features/printing/qz-client.ts).
// The QZ script is served from public/vendor, so nothing extra needs installing in the project.
// Signing is optional:
//   - With REACT_APP_QZ_CERTIFICATE_URL and REACT_APP_QZ_SIGN_URL set, requests are signed (SHA512) and
//     QZ Tray prints silently once the certificate is trusted.
//   - Without them QZ Tray shows an "Allow" prompt for this site.

export const QZ_DOWNLOAD_URL = 'https://qz.io/download/';
const QZ_SCRIPT_URL = process.env.REACT_APP_QZ_SCRIPT_URL || `${process.env.PUBLIC_URL || ''}/vendor/qz-tray-2.2.4.js`;
const CERT_URL = process.env.REACT_APP_QZ_CERTIFICATE_URL || '';
const SIGN_URL = process.env.REACT_APP_QZ_SIGN_URL || '';

export const QZ_SIGNED = !!(CERT_URL && SIGN_URL);

export class PrintError extends Error {
    constructor(message, kind = 'print') {
        super(message);
        this.kind = kind; // 'script' | 'connection' | 'configuration' | 'printer' | 'print'
    }
}

let scriptLoad;
const loadScript = () => {
    if (window.qz) return Promise.resolve(window.qz);
    scriptLoad ??= new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = QZ_SCRIPT_URL;
        s.async = true;
        s.onload = () => (window.qz ? resolve(window.qz) : reject(new PrintError('QZ Tray Script Did Not Load.', 'script')));
        s.onerror = () => {
            scriptLoad = undefined;
            s.remove();
            reject(new PrintError('QZ Tray Script Could Not Be Loaded.', 'script'));
        };
        document.head.appendChild(s);
    });
    return scriptLoad;
};

const authHeader = () => {
    const token = sessionStorage.getItem('auth_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

let secured = false;
const secure = (qz) => {
    if (secured) return;
    if (QZ_SIGNED) {
        let cert;
        qz.security.setCertificatePromise((resolve, reject) => {
            (cert ??= fetch(CERT_URL, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error('Certificate')))))
                .then(resolve)
                .catch(() => {
                    cert = undefined;
                    reject(new PrintError('QZ Certificate Could Not Be Loaded.', 'configuration'));
                });
        });
        qz.security.setSignatureAlgorithm('SHA512');
        qz.security.setSignaturePromise((message) => (resolve, reject) => {
            fetch(SIGN_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain', ...authHeader() }, body: message })
                .then((r) => (r.ok ? r.text() : Promise.reject(new Error('Sign'))))
                .then((sig) => resolve(sig.trim()))
                .catch(() => reject(new PrintError('QZ Signing Failed.', 'configuration')));
        });
    } else {
        // Unsigned: QZ Tray asks the person to allow this site.
        qz.security.setCertificatePromise((resolve) => resolve());
        qz.security.setSignaturePromise(() => (resolve) => resolve());
    }
    secured = true;
};

let connecting;
/** Loads the script, sets up signing and connects once; later calls share the same connection. */
export const connectQz = async () => {
    const qz = await loadScript();
    secure(qz);
    if (qz.websocket.isActive()) return qz;
    connecting ??= qz.websocket
        .connect({ retries: 0, delay: 0 })
        .then(() => qz)
        .catch((err) => {
            const msg = String(err?.message || err || '');
            throw new PrintError(
                /refused|unable|closed|failed/i.test(msg) || !msg
                    ? 'QZ Tray Is Not Running On This Computer. Start QZ Tray And Try Again.'
                    : msg,
                'connection'
            );
        })
        .finally(() => {
            connecting = undefined;
        });
    return connecting;
};

export const isQzConnected = () => !!window.qz?.websocket?.isActive?.();

export const disconnectQz = async () => {
    if (isQzConnected()) await window.qz.websocket.disconnect();
};

export const qzVersion = async () => {
    const qz = await connectQz();
    return qz.api.getVersion();
};

export const listQzPrinters = async () => {
    const qz = await connectQz();
    const list = await qz.printers.find();
    return Array.isArray(list) ? list : [list].filter(Boolean);
};

export const defaultQzPrinter = async () => {
    const qz = await connectQz();
    return qz.printers.getDefault();
};
