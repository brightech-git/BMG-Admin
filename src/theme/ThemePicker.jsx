import { useContext, useEffect, useId, useRef, useState } from 'react';
import { Check, Monitor, Moon, Palette, Sun } from 'lucide-react';
import { MyContext } from '../context/theme/themeContext';
import './ThemePicker.css';

const MODE_OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

/** Mode switch plus colour swatches. Used inside the picker and on the login page. */
export function AppearanceControls({ compact = false }) {
  const { presets, preset, setPreset, modePreference, setModePreference } = useContext(MyContext);

  return (
    <div className={`tp-controls${compact ? ' tp-compact' : ''}`}>
      <div className="tp-segment" role="radiogroup" aria-label="Colour mode">
        {MODE_OPTIONS.map(({ id, label, icon: ModeIcon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={modePreference === id}
            className="tp-segment-btn"
            onClick={() => setModePreference(id)}
          >
            <ModeIcon size={14} strokeWidth={2} aria-hidden="true" />
            {!compact && <span>{label}</span>}
            {compact && <span className="tp-sr">{label}</span>}
          </button>
        ))}
      </div>

      <div className="tp-swatches" role="radiogroup" aria-label="Colour theme">
        {presets.map((item) => {
          const active = preset === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={active}
              title={item.name}
              className="tp-swatch"
              onClick={() => setPreset(item.id)}
            >
              <span
                className="tp-swatch-dot"
                style={{ background: `linear-gradient(135deg, ${item.primary}, ${item.secondary})` }}
                aria-hidden="true"
              >
                {active && <Check size={12} strokeWidth={3} />}
              </span>
              {!compact && (
                <span className="tp-swatch-text">
                  <span className="tp-swatch-name">{item.name}</span>
                  <span className="tp-swatch-desc">{item.description}</span>
                </span>
              )}
              {compact && <span className="tp-sr">{item.name}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Header button that opens the appearance panel. */
export default function ThemePicker({ align = 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="tp-root" ref={ref}>
      <button
        type="button"
        className={`tp-trigger${open ? ' is-open' : ''}`}
        aria-label="Appearance"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <Palette size={18} strokeWidth={1.75} aria-hidden="true" />
      </button>

      {open && (
        <div id={panelId} className={`tp-panel tp-align-${align}`} role="dialog" aria-label="Appearance">
          <div className="tp-panel-head">
            <p className="tp-title">Appearance</p>
            <p className="tp-subtitle">Saved on this device</p>
          </div>
          <AppearanceControls />
        </div>
      )}
    </div>
  );
}
