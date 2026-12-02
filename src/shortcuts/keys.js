// Turning key presses into combo strings like "Ctrl+Shift+S", and rules about which combos are allowed.

const MODIFIER_KEYS = ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'CapsLock', 'OS'];

const CODE_NAMES = {
    Slash: '/', Backslash: '\\', Period: '.', Comma: ',', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']',
    Minus: '-', Equal: '=', Backquote: '`', Space: 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', Insert: 'Insert', Delete: 'Delete',
    Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace',
};

/** The main key of a press, from the physical key so Shift / Alt don't change it ("KeyS" -> "S"). */
const mainKey = (e) => {
    const code = e.code || '';
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit\d$/.test(code)) return code.slice(5);
    if (/^Numpad\d$/.test(code)) return code.slice(6);
    if (/^F\d{1,2}$/.test(code)) return code;
    if (CODE_NAMES[code]) return CODE_NAMES[code];
    const k = e.key || '';
    if (/^F\d{1,2}$/.test(k)) return k;
    return k.length === 1 ? k.toUpperCase() : k;
};

/** "Ctrl+Shift+S" for a keydown, or '' while only a modifier is held. Cmd on a Mac counts as Ctrl. */
export const comboFromEvent = (e) => {
    if (!e || MODIFIER_KEYS.includes(e.key)) return '';
    const key = mainKey(e);
    if (!key) return '';
    const parts = [];
    if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    parts.push(key);
    return parts.join('+');
};

export const splitCombo = (combo) => (combo ? String(combo).split('+') : []);
export const isFunctionKey = (combo) => /^F\d{1,2}$/.test(splitCombo(combo).pop() || '');
export const hasModifier = (combo) => /(^|\+)(Ctrl|Alt)\+/.test(String(combo || ''));

/** Keys the browser or the app needs. They can't be given to a shortcut. */
export const RESERVED = {
    'Ctrl+C': 'Copy', 'Ctrl+V': 'Paste', 'Ctrl+X': 'Cut', 'Ctrl+Z': 'Undo', 'Ctrl+Y': 'Redo', 'Ctrl+A': 'Select All',
    'Ctrl+W': 'Close Tab', 'Ctrl+T': 'New Tab', 'Ctrl+N': 'New Window', 'Ctrl+R': 'Reload', 'F5': 'Reload', 'Ctrl+F5': 'Reload',
    'F11': 'Full Screen', 'F12': 'Developer Tools', 'Ctrl+Shift+I': 'Developer Tools', 'Ctrl+Shift+J': 'Developer Tools',
    'Ctrl+K': 'Page Search', 'Ctrl+F': 'Find In Page', 'Ctrl+L': 'Address Bar', 'Ctrl+Tab': 'Next Tab', 'Ctrl+Shift+Tab': 'Previous Tab',
    'Ctrl+Shift+N': 'Private Window', 'Ctrl+Shift+T': 'Reopen Tab', 'Ctrl+Shift+W': 'Close Window', 'Ctrl+Shift+Q': 'Quit Browser',
    'Esc': 'Close', 'Tab': 'Next Field', 'Shift+Tab': 'Previous Field', 'Enter': 'Next Field', 'Shift+Enter': 'Previous Field',
    'Backspace': 'Delete Text', 'Space': 'Press Button', 'Ctrl+Enter': 'Save In Dialogs',
};

/** True when the person is typing, so plain keys should go to the field. */
export const isTypingTarget = (el) => {
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (tag === 'INPUT') {
        const type = (el.getAttribute('type') || 'text').toLowerCase();
        return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(type);
    }
    return false;
};
