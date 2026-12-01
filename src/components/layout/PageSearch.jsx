import { cloneElement, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, FileText, Search, X } from 'lucide-react';
import { useAuth } from '../../context/auth/authContext';
import { MENU_CONFIG, filterMenuByIds, flattenMenu } from './menuConfig';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Header search: jump to any page this user can open. Ctrl/Cmd + K opens it. */
export default function PageSearch() {
  const navigate = useNavigate();
  const { path } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const pages = useMemo(() => {
    const groupIcon = Object.fromEntries(MENU_CONFIG.map((item) => [item.id, item.icon]));
    return flattenMenu(filterMenuByIds(path || [])).map((page) => {
      const top = page.ancestors[0];
      return {
        ...page,
        icon: groupIcon[top?.id ?? page.id],
        trail: page.ancestors.map((crumb) => crumb.title).join(' › '),
      };
    });
  }, [path]);

  const results = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return pages;
    return pages.filter((page) => {
      const text = `${page.title} ${page.trail}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [pages, query]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (page) => {
    if (!page) return;
    setOpen(false);
    navigate(page.path);
  };

  const onInputKey = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      go(results[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <>
      <button type="button" className="as-search-trigger" onClick={() => setOpen(true)} aria-label="Search pages">
        <Search size={16} strokeWidth={1.75} aria-hidden="true" />
        <span className="as-search-placeholder">Search pages…</span>
        <span className="as-kbd-group" aria-hidden="true">
          <kbd className="as-kbd">{isMac ? '⌘' : 'Ctrl'}</kbd>
          <kbd className="as-kbd">K</kbd>
        </span>
      </button>

      {open &&
        createPortal(
          <div className="as-search-overlay" onMouseDown={() => setOpen(false)}>
            <div
              className="as-search-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="Search pages"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="as-search-input-row">
                <Search size={18} strokeWidth={1.75} className="as-search-icon" aria-hidden="true" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={onInputKey}
                  placeholder="Search pages by name…"
                  className="as-search-input"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="as-search-list"
                  aria-activedescendant={results[active] ? `as-search-${results[active].id}` : undefined}
                />
                <button type="button" className="as-icon-btn as-icon-btn-sm" onClick={() => setOpen(false)} aria-label="Close search">
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <ul id="as-search-list" ref={listRef} className="as-search-list" role="listbox">
                {results.length === 0 && <li className="as-search-empty">No pages match “{query.trim()}”.</li>}
                {results.map((page, index) => (
                  <li
                    key={page.id}
                    id={`as-search-${page.id}`}
                    data-index={index}
                    role="option"
                    aria-selected={index === active}
                    className="as-search-item"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(page)}
                  >
                    <span className="as-search-item-icon" aria-hidden="true">
                      {page.icon ? cloneElement(page.icon, { size: 16, strokeWidth: 1.75 }) : <FileText size={16} strokeWidth={1.75} />}
                    </span>
                    <span className="as-search-item-text">
                      <span className="as-search-item-title">{page.title}</span>
                      {page.trail && <span className="as-search-item-trail">{page.trail}</span>}
                    </span>
                    <CornerDownLeft size={14} className="as-search-item-enter" aria-hidden="true" />
                  </li>
                ))}
              </ul>

              <div className="as-search-foot">
                <span><kbd className="as-kbd">↑</kbd><kbd className="as-kbd">↓</kbd> to move</span>
                <span><kbd className="as-kbd">Enter</kbd> to open</span>
                <span><kbd className="as-kbd">Esc</kbd> to close</span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
