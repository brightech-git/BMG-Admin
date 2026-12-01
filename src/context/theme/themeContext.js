import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  MODE_KEY,
  PRESET_KEY,
  THEME_PRESETS,
  applyTheme,
  getPreset,
  getStoredMode,
  getStoredPreset,
  resolveMode,
  write,
} from '../../theme/presets';

export const MyContext = createContext();

const SIDEBAR_KEY = 'admin-sidebar-pinned';

/**
 * App-wide UI state: sidebar, colour theme and light/dark mode.
 * `themeMode` is always the resolved 'light' | 'dark' value, so existing
 * components that add a `dark` class keep working.
 */
export const MyContextProvider = ({ children }) => {
  const [themeColor, setThemeColor] = useState('#f4f4f4'); // Legacy header background colour
  // Pinned-open sidebar is remembered on desktop; phones always start closed.
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    try {
      return window.innerWidth > 768 && window.localStorage.getItem(SIDEBAR_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (window.innerWidth > 768) write(SIDEBAR_KEY, isSidebarOpen ? '1' : '0');
  }, [isSidebarOpen]);

  const [preset, setPresetState] = useState(getStoredPreset);
  const [modePreference, setModePreferenceState] = useState(getStoredMode);
  const [themeMode, setResolvedMode] = useState(() => resolveMode(getStoredMode()));

  // Follow the OS setting while "system" is chosen.
  useEffect(() => {
    setResolvedMode(resolveMode(modePreference));
    if (modePreference !== 'system' || !window.matchMedia) return undefined;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setResolvedMode(query.matches ? 'dark' : 'light');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [modePreference]);

  useEffect(() => {
    applyTheme(preset, themeMode);
  }, [preset, themeMode]);

  const setPreset = useCallback((id) => {
    const next = getPreset(id).id;
    setPresetState(next);
    write(PRESET_KEY, next);
  }, []);

  const setModePreference = useCallback((mode) => {
    setModePreferenceState(mode);
    write(MODE_KEY, mode);
  }, []);

  // Old callers pass 'light' or 'dark'.
  const setThemeMode = useCallback((mode) => setModePreference(mode), [setModePreference]);

  const contextValues = useMemo(
    () => ({
      themeColor,
      setThemeColor,
      isSidebarOpen,
      setIsSidebarOpen,
      themeMode,
      setThemeMode,
      modePreference,
      setModePreference,
      preset,
      setPreset,
      presets: THEME_PRESETS,
    }),
    [themeColor, isSidebarOpen, themeMode, setThemeMode, modePreference, setModePreference, preset, setPreset]
  );

  return <MyContext.Provider value={contextValues}>{children}</MyContext.Provider>;
};
