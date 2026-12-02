import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Keyboard, LogOut } from 'lucide-react';
import { useAuth } from '../../context/auth/authContext';
import useClickAway from '../../hooks/useClickAway';
import { AppearanceControls } from '../../theme/ThemePicker';

export const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'A';

export default function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickAway(ref, open, close);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const name = user?.name || user?.userName || 'Admin';
  const role = user?.role || user?.roleName || 'Administrator';

  const signOut = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="as-pop-root" ref={ref}>
      <button
        type="button"
        className={`as-profile${open ? ' is-open' : ''}`}
        onClick={() => setOpen((value) => !value)}
        aria-label="Account"
        aria-expanded={open}
      >
        <span className="as-avatar">{initialsOf(name)}</span>
        <span className="as-profile-text">
          <span className="as-profile-name">{name}</span>
          <span className="as-profile-role">{role}</span>
        </span>
        <ChevronDown size={14} className="as-profile-chev" aria-hidden="true" />
      </button>

      {open && (
        <div className="as-pop as-pop-profile" role="dialog" aria-label="Account">
          <div className="as-pop-user">
            <span className="as-avatar as-avatar-lg">{initialsOf(name)}</span>
            <span className="as-pop-row-text">
              <span className="as-pop-row-title">{name}</span>
              <span className="as-pop-row-meta">{role}</span>
            </span>
          </div>
          <div className="as-pop-appearance">
            <p className="as-pop-label">Appearance</p>
            <AppearanceControls compact />
          </div>
          <button
            type="button"
            className="as-pop-row"
            onClick={() => {
              close();
              window.dispatchEvent(new Event('admin:open-shortcuts'));
            }}
          >
            <span className="as-pop-row-icon">
              <Keyboard size={16} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="as-pop-row-text">Keyboard Shortcuts</span>
            <kbd style={{ marginLeft: 'auto', fontSize: 11, padding: '1px 6px', borderRadius: 6, border: '1px solid var(--border-color)', color: 'var(--secondary-text-color)', background: 'var(--surface-muted)', fontFamily: 'inherit' }}>F1</kbd>
          </button>
          <button type="button" className="as-pop-row as-pop-row-danger" onClick={signOut}>
            <span className="as-pop-row-icon">
              <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="as-pop-row-text">Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
}
