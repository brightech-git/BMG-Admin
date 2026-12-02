// Built-in commands and the default page keys. People change these in the F1 panel;
// their changes are stored per user in this browser (see useShortcutStore).
import { Command, Keyboard, Moon, PanelLeft, Printer, Save, Search, Undo2 } from 'lucide-react';

export const COMMANDS = [
    { id: 'help', label: 'Show Keyboard Shortcuts', hint: 'Open This Panel', icon: Keyboard, combo: 'F1' },
    { id: 'save', label: 'Save Form', hint: 'Saves The Form Or Dialog In Front', icon: Save, combo: 'Ctrl+S' },
    { id: 'print', label: 'Print / Export', hint: 'Opens Print / Export On List Pages', icon: Printer, combo: 'Ctrl+P' },
    { id: 'find', label: 'Search This Page', hint: 'Jumps To The Search Box On The Page', icon: Search, combo: '/' },
    { id: 'back', label: 'Go Back', hint: 'Previous Page', icon: Undo2, combo: 'Alt+B' },
    { id: 'sidebar', label: 'Show / Hide Sidebar', icon: PanelLeft, combo: 'Ctrl+B' },
    { id: 'theme', label: 'Switch Light / Dark Mode', icon: Moon, combo: 'Ctrl+Alt+D' },
];

/** Fixed keys shown for reference; they can't be changed here. */
export const BUILT_IN = [
    { id: 'search', label: 'Search Pages', icon: Command, combo: 'Ctrl+K' },
    { id: 'enter', label: 'Next Field In Forms', icon: Command, combo: 'Enter' },
    { id: 'shift-enter', label: 'Previous Field In Forms', icon: Command, combo: 'Shift+Enter' },
    { id: 'ctrl-enter', label: 'Save In Status Dialog', icon: Command, combo: 'Ctrl+Enter' },
    { id: 'esc', label: 'Close Dialog Or Drawer', icon: Command, combo: 'Esc' },
];

/** Default page keys, by menu id. Pages the user can't open are skipped. */
export const DEFAULT_PAGE_KEYS = {
    dashboard: 'F9',
    'image-add': 'F2',
    'order-today': 'F3',
    'order-placed': 'F4',
    'order-packing': 'F6',
    'order-ready': 'F7',
    'combo-manage': 'F8',
    'image-manage': 'Alt+I',
    'combo-add': 'Alt+C',
};
