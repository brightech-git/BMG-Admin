/**
 * Admin colour themes. The colours themselves live in src/index.css
 * (`:root[data-theme="…"]`), so the page is painted before React loads.
 * This list only drives the picker and the MUI theme.
 */
export const THEME_PRESETS = [
  { id: 'ember', name: 'BMG ember', description: 'Our brand orange', primary: '#F16136', secondary: '#f59e0b' },
  { id: 'ocean', name: 'Ocean', description: 'Calm blue and cyan', primary: '#2f67ff', secondary: '#16c7d8' },
  { id: 'forest', name: 'Forest', description: 'Fresh emerald greens', primary: '#16a34a', secondary: '#0f766e' },
  { id: 'violet', name: 'Violet', description: 'Violet and indigo', primary: '#7c3aed', secondary: '#2563eb' },
  { id: 'gold', name: 'Royal gold', description: 'Warm jewellery gold', primary: '#b7862c', secondary: '#7c5a1b' },
];

export const DEFAULT_PRESET = 'ember';
export const MODES = ['light', 'dark', 'system'];

export const PRESET_KEY = 'admin-theme-preset';
export const MODE_KEY = 'admin-theme-mode';

export const getPreset = (id) => THEME_PRESETS.find((preset) => preset.id === id) || THEME_PRESETS[0];

function read(key, fallback) {
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export function write(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode). The choice still applies until reload.
  }
}

export const getStoredPreset = () => getPreset(read(PRESET_KEY, DEFAULT_PRESET)).id;
export const getStoredMode = () => {
  const mode = read(MODE_KEY, 'light');
  return MODES.includes(mode) ? mode : 'light';
};

export const systemPrefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

/** 'system' resolves to light or dark from the OS setting. */
export const resolveMode = (mode) => (mode === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : mode);

export function applyTheme(presetId, resolvedMode) {
  const root = document.documentElement;
  root.dataset.theme = presetId;
  root.classList.toggle('dark', resolvedMode === 'dark');
  root.style.colorScheme = resolvedMode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolvedMode === 'dark' ? '#0b0f17' : '#ffffff');
}
