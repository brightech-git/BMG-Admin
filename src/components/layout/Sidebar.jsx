import React, { cloneElement, useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, LogOut } from 'lucide-react';
import { debounce } from '../../utils/debounce';

import { useAuth } from '../../context/auth/authContext';
import { filterMenuByIds } from './menuConfig';
import { initialsOf } from './ProfileMenu';

const containsPath = (nodes = [], pathname) =>
  nodes.some((node) => node.path === pathname || containsPath(node.children, pathname));

const findAncestorIds = (nodes, targetPath, trail = []) => {
  for (const node of nodes) {
    if (node.path === targetPath) return trail;
    if (node.children) {
      const result = findAncestorIds(node.children, targetPath, [...trail, node.id]);
      if (result) return result;
    }
  }
  return null;
};

/** Ids of the groups that contain the node with this id (not including the node). */
const findTrailToId = (nodes, targetId, trail = []) => {
  for (const node of nodes) {
    if (node.id === targetId) return trail;
    if (node.children) {
      const result = findTrailToId(node.children, targetId, [...trail, node.id]);
      if (result) return result;
    }
  }
  return null;
};

const toOpenMap = (ids) => Object.fromEntries(ids.map((id) => [id, true]));

const Label = ({ show, children, className }) => (
  <AnimatePresence initial={false}>
    {show && (
      <motion.span
        className={className}
        initial={{ opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -6 }}
        transition={{ duration: 0.14 }}
      >
        {children}
      </motion.span>
    )}
  </AnimatePresence>
);

// ── One menu node, any depth ────────────────────────────────────────────────
const MenuItem = ({ item, depth = 0, isOpen, expandedMap, onToggle, onLinkClick }) => {
  const { pathname } = useLocation();
  const hasChildren = item.children?.length > 0;
  const isExpanded = !!expandedMap[item.id];
  const isAncestorActive = hasChildren && containsPath(item.children, pathname);
  const icon = depth === 0 && item.icon ? cloneElement(item.icon, { size: 17, strokeWidth: 1.75 }) : null;

  // Top-level rows: icon tile + label (text-sm). Nested rows: text-xs.
  if (depth === 0) {
    const tile = (active) => <span className={`as-nav-tile${active ? ' is-active' : ''}`}>{icon}</span>;

    if (!hasChildren) {
      return (
        <NavLink
          to={item.path}
          end
          onClick={onLinkClick}
          title={isOpen ? undefined : item.title}
          className={({ isActive }) => `as-nav-row${isActive ? ' is-current' : ''}`}
        >
          {({ isActive }) => (
            <>
              {tile(isActive)}
              <Label show={isOpen} className="as-nav-label">
                {item.title}
              </Label>
            </>
          )}
        </NavLink>
      );
    }

    return (
      <div className={`as-nav-group${isAncestorActive ? ' has-current' : ''}`}>
        <button
          type="button"
          className={`as-nav-row${isExpanded && isOpen ? ' is-expanded' : ''}`}
          onClick={() => onToggle(item.id)}
          aria-expanded={isOpen ? isExpanded : undefined}
          title={isOpen ? undefined : item.title}
        >
          {tile(isAncestorActive)}
          <Label show={isOpen} className="as-nav-label">
            {item.title}
          </Label>
          {isOpen && <ChevronRight size={14} className={`as-nav-chev${isExpanded ? ' is-open' : ''}`} aria-hidden="true" />}
        </button>

        <AnimatePresence initial={false}>
          {isExpanded && isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: 'easeInOut' }}
              className="as-nav-sub-wrap"
            >
              <div className="as-nav-sub">
                {item.children.map((child) => (
                  <MenuItem
                    key={child.id}
                    item={child}
                    depth={depth + 1}
                    isOpen={isOpen}
                    expandedMap={expandedMap}
                    onToggle={onToggle}
                    onLinkClick={onLinkClick}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Nested group (e.g. Settings › Combo products)
  if (hasChildren) {
    return (
      <div>
        <button
          type="button"
          className={`as-sub-row as-sub-group${isAncestorActive ? ' has-current' : ''}`}
          onClick={() => onToggle(item.id)}
          aria-expanded={isExpanded}
        >
          <span className="as-sub-text">{item.title}</span>
          <ChevronRight size={12} className={`as-nav-chev${isExpanded ? ' is-open' : ''}`} aria-hidden="true" />
        </button>
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="as-nav-sub-wrap"
            >
              <div className="as-nav-sub as-nav-sub-deep">
                {item.children.map((child) => (
                  <MenuItem
                    key={child.id}
                    item={child}
                    depth={depth + 1}
                    isOpen={isOpen}
                    expandedMap={expandedMap}
                    onToggle={onToggle}
                    onLinkClick={onLinkClick}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <NavLink to={item.path} end onClick={onLinkClick} className={({ isActive }) => `as-sub-row${isActive ? ' is-current' : ''}`}>
      <span className="as-sub-text">{item.title}</span>
    </NavLink>
  );
};

// ── Sidebar ─────────────────────────────────────────────────────────────────
const Sidebar = ({ isOpen: isPinned, toggleSidebar }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, path, logout } = useAuth();

  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [expandedMap, setExpandedMap] = useState({});
  // Hovering a collapsed sidebar peeks it open over the page; the menu
  // button pins it open and the page narrows to make room.
  const [peek, setPeek] = useState(false);
  const isOpen = isPinned || peek;

  useEffect(() => {
    const onResize = debounce(() => setIsMobile(window.innerWidth <= 768), 100);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      onResize.cancel();
    };
  }, []);

  const visibleMenu = useMemo(() => filterMenuByIds(path || []), [path]);

  // Open the groups that lead to the current page.
  useEffect(() => {
    const ancestors = findAncestorIds(visibleMenu, location.pathname) ?? [];
    if (!ancestors.length) return;
    // Only the current page's groups stay open; the module you left closes.
    setExpandedMap(toOpenMap(ancestors));
  }, [location.pathname, visibleMenu]);

  // Accordion: opening a module closes the others at the same level (and everything inside them).
  const toggleNode = (id) =>
    setExpandedMap((prev) => {
      if (prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return toOpenMap([...(findTrailToId(visibleMenu, id) ?? []), id]);
    });

  const handleLinkClick = () => {
    if (isMobile) toggleSidebar();
    setPeek(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const name = user?.name || user?.userName || 'Admin';
  const role = user?.role || user?.roleName || 'Administrator';

  const variants = {
    open: { x: 0, width: isMobile ? 272 : 264, transition: { type: 'spring', damping: 28, stiffness: 320 } },
    closed: { x: isMobile ? '-110%' : 0, width: isMobile ? 272 : 68, transition: { type: 'spring', damping: 28, stiffness: 320 } },
  };

  return (
    <>
      <motion.aside
        className={`as-sidebar${isOpen ? ' is-open' : ' is-collapsed'}${peek && !isPinned ? ' is-peek' : ''}`}
        initial={false}
        animate={isOpen ? 'open' : 'closed'}
        variants={variants}
        onMouseEnter={() => {
          if (!isMobile && !isPinned) setPeek(true);
        }}
        onMouseLeave={() => setPeek(false)}
        aria-label="Admin navigation"
      >
        <div className="as-sidebar-inner">
          <p className={`as-nav-section${isOpen ? '' : ' is-hidden'}`}>Menu</p>

          <nav className="as-nav">
            {visibleMenu.map((item) => (
              <MenuItem
                key={item.id}
                item={item}
                isOpen={isOpen}
                expandedMap={expandedMap}
                onToggle={toggleNode}
                onLinkClick={handleLinkClick}
              />
            ))}
          </nav>

          <div className="as-sidebar-foot">
            <div className="as-user">
              <span className="as-avatar">{initialsOf(name)}</span>
              <Label show={isOpen} className="as-user-text">
                <span className="as-user-name">{name}</span>
                <span className="as-user-role">{role}</span>
              </Label>
            </div>
            <button type="button" className="as-nav-row as-signout" onClick={handleLogout} title={isOpen ? undefined : 'Sign out'}>
              <span className="as-nav-tile">
                <LogOut size={17} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <Label show={isOpen} className="as-nav-label">
                Sign out
              </Label>
            </button>
          </div>
        </div>
      </motion.aside>

      <AnimatePresence>
        {isOpen && isMobile && (
          <motion.div
            className="as-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={toggleSidebar}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;
