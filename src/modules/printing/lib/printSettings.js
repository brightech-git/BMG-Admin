// Printer choices and the sender (FROM) details, saved on this computer only.
// Each computer at the store can have its own label printer, like the scheme app's per-counter setup.
import { useSyncExternalStore } from 'react';

const KEY = 'bmg-admin.print-settings.v1';

export const LABEL_STYLES = [
    { value: 'signature', label: 'Signature', hint: 'Brand Header, Delivery Address First, Items, Details And Our Assurance.' },
    { value: 'classic', label: 'Classic', hint: 'Boxed Layout With Bold Lines. Easy To Read At A Glance.' },
    { value: 'compact', label: 'Compact', hint: 'Big QR And Item Checklist For Packing At The Counter.' },
]

export const PRINT_DOCUMENTS = [
    { id: 'orderLabel', title: 'Order Label', hint: '4 × 6 In Thermal Label For The Parcel.', paper: '4x6' },
    { id: 'a4', title: 'A4 Documents', hint: 'Invoices And Reports On A Normal Printer.', paper: 'A4' },
];

export const PAPER_SIZES = {
    '4x6': { label: '4 × 6 In (100 × 150 mm)', widthIn: 4, heightIn: 6 },
    A4: { label: 'A4 (210 × 297 mm)', widthIn: 8.27, heightIn: 11.69 },
};

export const DEFAULT_PRINT_SETTINGS = {
    sender: {
        name: 'BMG Jewellers',
        line1: '160, West Masi Street',
        line2: '',
        city: 'Madurai',
        state: 'Tamil Nadu',
        pincode: '625018',
        phone: '',
        gstin: '',
    },
    greeting: 'Thank You For Shopping With Us! Every Piece Is Checked And Packed With Care.',
    assurances: ['BIS Hallmarked Jewellery', 'Certified Purity And Weight', 'Tamper-Proof Sealed Pack', 'Insured Doorstep Delivery'],
    // Optional link the QR opens, e.g. https://bmgjewellers.com/track/{orderId}. Empty = order details as text.
    qrLink: '',
    label: { style: 'signature', showValue: true, showItems: true, showAssurance: true },
    printers: {
        orderLabel: { printer: '', copies: 1, paper: '4x6' },
        a4: { printer: '', copies: 1, paper: 'A4' },
    },
};

const merge = (base, saved) => {
    if (!saved || typeof saved !== 'object') return base;
    const out = { ...base };
    Object.keys(base).forEach((k) => {
        const b = base[k];
        const s = saved[k];
        if (s === undefined) return;
        out[k] = b && typeof b === 'object' && !Array.isArray(b) ? merge(b, s) : s;
    });
    return out;
};

const read = () => {
    try {
        const out = merge(DEFAULT_PRINT_SETTINGS, JSON.parse(localStorage.getItem(KEY) || 'null'));
        // Styles from the first version (courier, brand, packing) map to the new ones.
        if (!LABEL_STYLES.some((x) => x.value === out.label.style)) out.label = { ...out.label, style: 'signature' };
        return out;
    } catch {
        return DEFAULT_PRINT_SETTINGS;
    }
};

let current = read();
const listeners = new Set();

export const getPrintSettings = () => current;

export const savePrintSettings = (next) => {
    current = merge(DEFAULT_PRINT_SETTINGS, typeof next === 'function' ? next(current) : next);
    try {
        localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
        /* private mode: keep for this session */
    }
    listeners.forEach((l) => l());
};

export const resetPrintSettings = () => savePrintSettings(DEFAULT_PRINT_SETTINGS);

const subscribe = (l) => {
    listeners.add(l);
    const onStorage = (e) => {
        if (e.key === KEY) {
            current = read();
            l();
        }
    };
    window.addEventListener('storage', onStorage);
    return () => {
        listeners.delete(l);
        window.removeEventListener('storage', onStorage);
    };
};

/** [settings, save] — save takes an object or an updater. */
export const usePrintSettings = () => [useSyncExternalStore(subscribe, getPrintSettings), savePrintSettings];
