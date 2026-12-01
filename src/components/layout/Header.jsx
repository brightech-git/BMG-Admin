import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import logo from '../../assets/logo/logo.jpg';
import ThemePicker from '../../theme/ThemePicker';
import Breadcrumbs from './Breadcrumbs';
import PageSearch from './PageSearch';
import NotificationsMenu from './NotificationsMenu';
import ProfileMenu from './ProfileMenu';
import './AdminShell.css';

/**
 * Top bar.
 * Left: menu toggle, logo, where you are (breadcrumb).
 * Right: page search, notifications, theme, account.
 */
const NewAdminHeader = ({ toggleSidebar, isSidebarOpen }) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const ToggleIcon = isSidebarOpen ? PanelLeftClose : PanelLeftOpen;

  return (
    <header className={`as-header${scrolled ? ' is-scrolled' : ''} `} aria-label="Admin header">
      <div className="as-header-left">
        <button
          type="button"
          className="as-icon-btn"
          onClick={toggleSidebar}
          aria-label={isSidebarOpen ? 'Collapse menu' : 'Expand menu'}
        >
          <ToggleIcon size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>

        <Link to="/admin" className="as-brand" aria-label="BMG Jewellers admin home">
          <span className="as-brand-tile">
            <img src={logo} alt="" />
          </span>
          <span className="as-brand-text">
            <span className="as-brand-name">BMG Jewellers</span>
            <span className="as-brand-sub">Admin console</span>
          </span>
        </Link>

        <span className="as-header-divider" aria-hidden="true" />
        <Breadcrumbs />
      </div>

      <div className="as-header-right">
        <PageSearch />
        <NotificationsMenu />
        <ThemePicker />
        <ProfileMenu />
      </div>
    </header>
  );
};

export default NewAdminHeader;
