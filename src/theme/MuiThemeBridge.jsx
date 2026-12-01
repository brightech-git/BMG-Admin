import { useContext, useMemo } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { MyContext } from '../context/theme/themeContext';
import { getPreset } from './presets';

const FONT = "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

/** Keeps MUI components (tables, date pickers, dialogs) on the chosen theme, mode and font. */
export default function MuiThemeBridge({ children }) {
  const { preset, themeMode } = useContext(MyContext);

  const theme = useMemo(() => {
    const { primary, secondary } = getPreset(preset);
    const dark = themeMode === 'dark';
    return createTheme({
      palette: {
        mode: themeMode,
        primary: { main: primary, contrastText: '#ffffff' },
        secondary: { main: secondary },
        ...(dark && { background: { default: '#0b0f17', paper: '#131a26' }, divider: '#253045' }),
      },
      shape: { borderRadius: 10 },
      typography: {
        fontFamily: FONT,
        button: { textTransform: 'none', fontWeight: 600 },
      },
    });
  }, [preset, themeMode]);

  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
