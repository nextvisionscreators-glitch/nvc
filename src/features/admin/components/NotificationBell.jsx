import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api, hasPermission } from '../../../lib/api';
import { relative } from '../format';

/**
 * The admin's notification bell.
 *
 * The API has been recording a notification for every booking, lead, contact
 * message and appointment since it was built, but nothing ever read the queue
 * back — so new business arrived silently. This surfaces it.
 */

/** How each notification type reads to a human, and where it leads. */
const KINDS = {
  booking:     { icon: 'fa-calendar-check', tab: 'bookings',    label: (p) => `New booking from ${p?.name || 'a customer'}` },
  appointment: { icon: 'fa-clock',          tab: 'appointments', label: (p) => `New appointment request from ${p?.name || 'a customer'}` },
  lead:        { icon: 'fa-bullseye',       tab: 'leads',        label: (p) => `New estimate request from ${p?.name || 'a visitor'}` },
  contact:     { icon: 'fa-envelope',       tab: 'messages',     label: (p) => `New message from ${p?.name || 'a visitor'}` },
};

const describe = (n) => {
  const kind = KINDS[n.type];
  if (!kind) return { icon: 'fa-bell', tab: null, text: n.type };
  const extra = n.payload?.service
    ? ` — ${n.payload.service}${n.payload.date ? ` on ${n.payload.date}` : ''}`
    : '';
  return { icon: kind.icon, tab: kind.tab, text: kind.label(n.payload) + extra };
};

export default function NotificationBell({ onOpenTab }) {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const wrap = useRef(null);

  const mayView = hasPermission('notifications:view');

  const load = useCallback(async () => {
    if (!mayView) return;
    setLoading(true);
    try {
      const { data, meta } = await api.list('/api/v1/admin/notifications', { limit: 30 });
      setItems(Array.isArray(data) ? data : []);
      setUnread(meta?.unread ?? 0);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [mayView]);

  // Poll while the tab is visible. Pausing when hidden keeps a parked admin
  // tab from making a request every half minute all day.
  useEffect(() => {
    if (!mayView) return undefined;
    load();
    const tick = () => { if (!document.hidden) load(); };
    const timer = setInterval(tick, 60000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [load, mayView]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!mayView) return null;

  const markRead = async (id) => {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)));
    setUnread((u) => Math.max(0, u - 1));
    try { await api.put(`/api/v1/admin/notifications/${encodeURIComponent(id)}/read`, {}); }
    catch { load(); }   // the server disagreed — take its answer
  };

  const markAll = async () => {
    const now = new Date().toISOString();
    setItems((list) => list.map((n) => (n.readAt ? n : { ...n, readAt: now })));
    setUnread(0);
    try { await api.post('/api/v1/admin/notifications/read-all', {}); }
    catch { load(); }
  };

  const openItem = (n) => {
    const { tab } = describe(n);
    if (!n.readAt) markRead(n.id);
    if (tab && onOpenTab) { onOpenTab(tab); setOpen(false); }
  };

  return (
    <div className="ax-notif" ref={wrap}>
      <button
        type="button"
        className="ax-icon-btn ax-notif__trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      >
        <i className="fas fa-bell" aria-hidden="true" />
        {unread > 0 && <span className="ax-notif__dot">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className="ax-notif__menu" role="menu">
          <header className="ax-notif__head">
            <strong>Notifications</strong>
            {unread > 0 && (
              <button type="button" className="ax-link-btn" onClick={markAll}>
                Mark all read
              </button>
            )}
          </header>

          <div className="ax-notif__list">
            {loading && items.length === 0 && <p className="ax-notif__empty">Loading…</p>}

            {error && (
              <p className="ax-notif__empty">
                {error.status === 403
                  ? 'You do not have permission to view notifications.'
                  : 'Could not load notifications.'}
              </p>
            )}

            {!loading && !error && items.length === 0 && (
              <p className="ax-notif__empty">Nothing new. Bookings, messages and estimate requests appear here.</p>
            )}

            {items.map((n) => {
              const { icon, text } = describe(n);
              return (
                <button
                  type="button"
                  role="menuitem"
                  key={n.id}
                  className={`ax-notif__item${n.readAt ? '' : ' is-unread'}`}
                  onClick={() => openItem(n)}
                >
                  <i className={`fas ${icon}`} aria-hidden="true" />
                  <span className="ax-notif__text">
                    {text}
                    <time dateTime={n.createdAt}>{relative(n.createdAt)}</time>
                  </span>
                  {!n.readAt && <span className="ax-notif__pip" aria-label="Unread" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
