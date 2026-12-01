import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, House } from 'lucide-react';
import { getBreadcrumbs } from './menuConfig';

/** Where you are: Home › Orders › Packing. Built from the sidebar menu. */
export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const isHome = pathname === '/admin' || pathname === '/admin/';
  const crumbs = isHome ? [{ id: 'dashboard', title: 'Dashboard' }] : getBreadcrumbs(pathname);

  return (
    <nav aria-label="Breadcrumb" className="as-crumbs">
      <Link to="/admin" className="as-crumb-home" aria-label="Dashboard">
        <House size={15} strokeWidth={1.75} aria-hidden="true" />
      </Link>
      {crumbs.map((crumb, index) => {
        const last = index === crumbs.length - 1;
        return (
          <Fragment key={`${crumb.id}-${index}`}>
            <ChevronRight size={14} className="as-crumb-sep" aria-hidden="true" />
            {last ? (
              <span className="as-crumb as-crumb-current" aria-current="page">
                {crumb.title}
              </span>
            ) : crumb.path ? (
              <Link to={crumb.path} className="as-crumb as-crumb-link">
                {crumb.title}
              </Link>
            ) : (
              <span className="as-crumb">{crumb.title}</span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
