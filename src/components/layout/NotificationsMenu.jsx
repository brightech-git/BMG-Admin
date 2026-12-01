import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, CheckCheck, ChevronRight, ClipboardCheck, PackageOpen, RotateCcw, ShoppingBag, Truck } from 'lucide-react';
import { useNewOrderNotifier } from '../../context/snackbar/NewOrderContext';
import { useAuth } from '../../context/auth/authContext';
import { getAllOrderSummary } from '../../modules/orders/api/orderService';
import useClickAway from '../../hooks/useClickAway';

// Work waiting on the team, from /order/status-summary.
const ATTENTION = [
  { key: 'PLACED', source: 'cards', menuId: 'order-placed', label: 'Orders to confirm', icon: ClipboardCheck, href: '/admin/order/status/PLACED' },
  { key: 'PACKING', source: 'cards', menuId: 'order-packing', label: 'Orders in packing', icon: PackageOpen, href: '/admin/order/status/PACKING' },
  { key: 'READY_TO_SHIP', source: 'cards', menuId: 'order-ready', label: 'Ready to ship', icon: Truck, href: '/admin/order/status/READY_TO_SHIP' },
  { key: 'REQUESTED', source: 'refundSummary', menuId: 'refund-requested', label: 'Refund requests', icon: RotateCcw, href: '/admin/order/refund/status/REQUESTED' },
];

function timeAgo(time) {
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return `${hours} hr ago`;
}

export default function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickAway(ref, open, close);

  const { items = [], unreadCount = 0, markAllRead, clearAll } = useNewOrderNotifier() ?? {};
  const { path } = useAuth();

  const { data: summary, isLoading } = useQuery({
    queryKey: ['header-order-summary'],
    queryFn: getAllOrderSummary,
    refetchInterval: 60000,
    staleTime: 30000,
    retry: false,
  });

  const attention = useMemo(() => {
    const allowed = new Set(path || []);
    return ATTENTION.filter((row) => allowed.has(row.menuId))
      .map((row) => ({
        ...row,
        count: Number(summary?.[row.source]?.find((entry) => entry.key === row.key)?.count ?? 0),
      }))
      .filter((row) => row.count > 0);
  }, [summary, path]);

  const pendingTotal = attention.reduce((sum, row) => sum + row.count, 0);

  const toggle = () => {
    setOpen((value) => !value);
    if (!open && unreadCount) markAllRead?.();
  };

  return (
    <div className="as-pop-root" ref={ref}>
      <button
        type="button"
        className={`as-icon-btn${open ? ' is-open' : ''}`}
        onClick={toggle}
        aria-label={unreadCount ? `Notifications, ${unreadCount} new` : 'Notifications'}
        aria-expanded={open}
      >
        <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="as-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        ) : (
          pendingTotal > 0 && <span className="as-dot" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="as-pop as-pop-notify" role="dialog" aria-label="Notifications">
          <div className="as-pop-head">
            <div>
              <p className="as-pop-title">Notifications</p>
              <p className="as-pop-sub">{pendingTotal ? `${pendingTotal} items need attention` : 'You’re all caught up'}</p>
            </div>
            {items.length > 0 && (
              <button type="button" className="as-text-btn" onClick={clearAll}>
                <CheckCheck size={14} aria-hidden="true" />
                Clear
              </button>
            )}
          </div>

          <p className="as-pop-label">Needs attention</p>
          {isLoading ? (
            <div className="as-skeleton-rows" aria-hidden="true">
              <span />
              <span />
            </div>
          ) : attention.length ? (
            <ul className="as-pop-list">
              {attention.map(({ key, label, icon: RowIcon, href, count }) => (
                <li key={key}>
                  <Link to={href} className="as-pop-row" onClick={close}>
                    <span className="as-pop-row-icon">
                      <RowIcon size={16} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="as-pop-row-text">{label}</span>
                    <span className="as-count">{count}</span>
                    <ChevronRight size={14} className="as-pop-row-chev" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="as-pop-empty">Nothing waiting right now.</p>
          )}

          <p className="as-pop-label">New orders</p>
          {items.length ? (
            <ul className="as-pop-list as-pop-scroll">
              {items.map((item) => {
                const body = (
                  <>
                    <span className="as-pop-row-icon as-pop-row-icon-brand">
                      <ShoppingBag size={16} strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="as-pop-row-text">
                      <span className="as-pop-row-title">{item.message}</span>
                      <span className="as-pop-row-meta">{timeAgo(item.time)}</span>
                    </span>
                  </>
                );
                return (
                  <li key={item.id}>
                    {item.href ? (
                      <Link to={item.href} className="as-pop-row" onClick={close}>
                        {body}
                      </Link>
                    ) : (
                      <div className="as-pop-row">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="as-pop-empty">New orders appear here while the dashboard is open.</p>
          )}
        </div>
      )}
    </div>
  );
}
