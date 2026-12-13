import React, { useEffect, useRef, useState } from 'react';
import NotificationBell from './components/NotificationBell';
import { Link } from 'react-router-dom';
import { getUser } from '../../lib/api';
import { visibleNav } from './nav';

/**
 * The admin layout: rail on the left, content on the right, drawer on mobile.
 *
 * It borrows the public site's language — the same brand red, the same type,
 * the same radii, a restrained aurora wash — but not its decoration. Nothing
 * in a data table glows or floats; the effects stop at the chrome.
 */
export default function AdminShell({
  active,
  onNavigate,
  title,
  subtitle,
  connected,
  onLogout,
  menuItems = [],
  children,
}) {
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('nvc_admin_rail') === 'collapsed'; } catch { return false; }
  });
  const [menu, setMenu] = useState(false);
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'dark');

  const groups = visibleNav();
  const user = getUser();
  const menuRef = useRef(null);
  const mainRef = useRef(null);

  /* Close the drawer on Escape, and lock the page behind it. */
  useEffect(() => {
    if (!drawer) return undefined;
    const esc = (e) => { if (e.key === 'Escape') setDrawer(false); };
    document.addEventListener('keydown', esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', esc);
      document.body.style.overflow = prev;
    };
  }, [drawer]);

  useEffect(() => {
    if (!menu) return undefined;
    const away = (e) => { if (!menuRef.current?.contains(e.target)) setMenu(false); };
    const esc = (e) => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [menu]);

  useEffect(() => {
    try { localStorage.setItem('nvc_admin_rail', collapsed ? 'collapsed' : 'open'); } catch { /* private mode */ }
  }, [collapsed]);

  /* Moving to a new section should put the reader at the top of it. */
  useEffect(() => { mainRef.current?.scrollTo?.({ top: 0 }); }, [active]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('nvc_theme', next); } catch { /* private mode */ }
    setTheme(next);
  };

  const go = (id) => { setDrawer(false); onNavigate(id); };

  const rail = (
    <>
      <div className="ax-brand">
        {/* The logo always sits on a plain white plate, in either theme. */}
        <span className="ax-brand__plate">
          <img src="/images/logo.webp" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        </span>
        <span className="ax-brand__text">
          <strong>Next Vision Creators</strong>
          <small>Internal system</small>
        </span>
      </div>

      <nav className="ax-nav" aria-label="Admin sections">
        {groups.map((group) => (
          <div className="ax-nav__group" key={group.id}>
            {group.label && <p className="ax-nav__label">{group.label}</p>}
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`ax-nav__item${active === item.id ? ' is-active' : ''}`}
                    data-tab={item.id}
                    onClick={() => go(item.id)}
                    aria-current={active === item.id ? 'page' : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    <i className={`fas ${item.icon}`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="ax-rail__foot">
        <Link to="/" className="ax-rail__link">
          <i className="fas fa-arrow-left" aria-hidden="true" /> <span>Back to site</span>
        </Link>
        <button type="button" className="ax-rail__collapse" onClick={() => setCollapsed((v) => !v)}>
          <i className={`fas ${collapsed ? 'fa-angles-right' : 'fa-angles-left'}`} aria-hidden="true" />
          <span>Collapse</span>
        </button>
      </div>
    </>
  );

  return (
    <div className={`ax${collapsed ? ' ax--rail-collapsed' : ''}`}>
      <aside className="ax-rail" aria-label="Primary">{rail}</aside>

      {drawer && (
        <>
          <button type="button" className="ax-drawer__scrim" aria-label="Close menu" onClick={() => setDrawer(false)} />
          <aside className="ax-drawer" aria-label="Primary">{rail}</aside>
        </>
      )}

      <div className="ax-main" ref={mainRef}>
        <header className="ax-topbar">
          <button
            type="button"
            className="ax-icon-btn ax-topbar__burger"
            onClick={() => setDrawer(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawer}
          >
            <i className="fas fa-bars" aria-hidden="true" />
          </button>

          <div className="ax-topbar__title">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>

          <div className="ax-topbar__tools">
            <span className={`ax-conn${connected ? ' is-on' : ''}`} title={connected ? 'Connected to the API' : 'Not connected'}>
              <span className="ax-conn__dot" aria-hidden="true" />
              <span className="ax-conn__text">{connected ? 'Connected' : 'Offline'}</span>
            </span>

            <NotificationBell onOpenTab={onNavigate} />

            <button
              type="button"
              className="ax-icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              <i className={`fas ${theme === 'dark' ? 'fa-sun' : 'fa-moon'}`} aria-hidden="true" />
            </button>

            <div className="ax-user" ref={menuRef}>
              <button
                type="button"
                className="ax-user__button"
                onClick={() => setMenu((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={menu}
              >
                <span className="ax-user__avatar" aria-hidden="true">
                  {(user?.name || user?.email || '?').trim().charAt(0).toUpperCase()}
                </span>
                <span className="ax-user__meta">
                  <strong>{user?.name || 'Signed in'}</strong>
                  <small>{user?.role || ''}</small>
                </span>
                <i className="fas fa-chevron-down" aria-hidden="true" />
              </button>

              {menu && (
                <div className="ax-user__menu" role="menu">
                  <div className="ax-user__who">
                    <strong>{user?.name}</strong>
                    <span>{user?.email}</span>
                  </div>
                  <Link to="/" role="menuitem" onClick={() => setMenu(false)}>
                    <i className="fas fa-globe" aria-hidden="true" /> View public site
                  </Link>
                  {menuItems.map((entry) => (
                    <button
                      key={entry.label}
                      type="button"
                      role="menuitem"
                      className={entry.tone === 'danger' ? 'is-danger' : undefined}
                      onClick={() => { setMenu(false); entry.onClick(); }}
                    >
                      <i className={`fas ${entry.icon}`} aria-hidden="true" /> {entry.label}
                    </button>
                  ))}
                  <button type="button" role="menuitem" className="is-danger" onClick={() => { setMenu(false); onLogout(); }}>
                    <i className="fas fa-right-from-bracket" aria-hidden="true" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="ax-content" id="ax-content">{children}</main>
      </div>
    </div>
  );
}
