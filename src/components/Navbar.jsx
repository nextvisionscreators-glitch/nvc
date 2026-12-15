import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useCms } from '../data/CmsContext';

/**
 * Floating navigation.
 *
 * Detached from the top edge and centred, in the manner of a macOS toolbar:
 * a single glass pill that hides when you scroll down (so it never covers the
 * content you are reading) and returns the moment you scroll up.
 *
 * The scroll handler is passive and rAF-throttled, and keeps its running value
 * in a ref, so it only triggers a render when the visible state actually flips.
 */

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/about', label: 'About Us' },
  { to: '/services', label: 'Services', dropdown: true },
  { to: '/case-studies', label: 'Case Studies' },
  { to: '/courses', label: 'Courses' },
  { to: '/blog', label: 'Blog' },
  { to: '/estimate', label: 'Estimate' },
];

const SERVICE_LINKS = [
  { to: '/services', label: 'All Services', icon: 'fas fa-layer-group' },
  { to: '/services/business-management-systems', label: 'Business Systems (BMS)', icon: 'fas fa-chart-line' },
  { to: '/services/branded-merchandise', label: 'Branded Merchandise', icon: 'fas fa-gift' },
];

const PORTALS = [
  { to: '/portal/client', label: 'Client Tracker', icon: 'fas fa-folder-open' },
  { to: '/portal/student', label: 'Student Academy', icon: 'fas fa-graduation-cap' },
  { to: 'https://script.google.com/macros/s/AKfycbyUNvlkAXnRcDlw6uIBV5xwrfg0SQJ1fVx92appYZpepjB1--EmC_6ANLQcieqylx3Q/exec', label: 'Staff Sign In', icon: 'fas fa-user-shield', external: true },
];

export default function Navbar() {
  const { data } = useCms();
  const { pathname } = useLocation();
  const pathForLink = (to) => pathname === to + '/' ? pathname : to;
  const general = data?.general || {};
  const isAppleMobile = /iPad|iPhone|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  const [hidden, setHidden] = useState(false);
  const [lifted, setLifted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [portalsOpen, setPortalsOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [isInstalled, setIsInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);
  const lastY = useRef(0);
  const portalsRef = useRef(null);
  const servicesRef = useRef(null);
  const servicesTrigger = useRef(null);
  const portalsTrigger = useRef(null);
  const mobileTrigger = useRef(null);
  const mobileSheet = useRef(null);
  const installCloseButton = useRef(null);

  useEffect(() => {
    const onInstallAvailable = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setInstallHelpOpen(false);
    };
    window.addEventListener('beforeinstallprompt', onInstallAvailable);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onInstallAvailable);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!installHelpOpen) return;
    installCloseButton.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') setInstallHelpOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [installHelpOpen]);

  const openInstall = async () => {
    setMenuOpen(false);
    if (installPrompt && !isInstalled) {
      const prompt = installPrompt;
      setInstallPrompt(null);
      try {
        await prompt.prompt();
      } catch {
        setInstallHelpOpen(true);
      }
      return;
    }
    setInstallHelpOpen(true);
  };

  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', theme === 'dark' ? '#040814' : '#F6F8FC');
    } catch { /* private mode */ }
  }, [theme]);

  /* Hide on scroll down, reveal on scroll up. */
  useEffect(() => {
    lastY.current = window.scrollY;
    let frame = 0;

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const delta = y - lastY.current;

        setLifted(y > 12);
        // Ignore sub-pixel jitter, and never hide near the top of the page.
        if (Math.abs(delta) > 6) {
          setHidden(delta > 0 && y > 140 && !menuOpen);
          lastY.current = y;
        }
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [menuOpen]);

  /* Close portals menu on outside click or Escape. */
  useEffect(() => {
    if (!portalsOpen) return;
    const onDown = (e) => {
      if (!portalsRef.current?.contains(e.target)) setPortalsOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setPortalsOpen(false);
        portalsTrigger.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [portalsOpen]);

  useEffect(() => {
    if (!servicesOpen) return;
    const onDown = (event) => {
      if (!servicesRef.current?.contains(event.target)) setServicesOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setServicesOpen(false);
        servicesTrigger.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [servicesOpen]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1081px)');
    const closeOnResize = () => {
      setMenuOpen(false);
      setPortalsOpen(false);
      setServicesOpen(false);
    };
    desktop.addEventListener('change', closeOnResize);
    return () => desktop.removeEventListener('change', closeOnResize);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const sheet = mobileSheet.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sheet.querySelector('button')?.focus();

    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        mobileTrigger.current?.focus();
        return;
      }
      if (event.key !== 'Tab') return;

      const controls = sheet.querySelectorAll('a[href], button:not([disabled])');
      const first = controls[0];
      const last = controls[controls.length - 1];
      const edge = event.shiftKey ? first : last;
      if (!sheet.contains(document.activeElement) || document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  const close = () => {
    setMenuOpen(false);
    setPortalsOpen(false);
    setServicesOpen(false);
    setMobileServicesOpen(false);
  };

  return (
    <>
      <header
        className={`nvc-nav${hidden && !menuOpen && !portalsOpen && !servicesOpen ? ' is-hidden' : ''}${lifted ? ' is-lifted' : ''}`}
        aria-label="Primary"
      >
        <nav className="nvc-nav-bar">
          <Link className="nvc-nav-brand" to="/" onClick={close} aria-label="Next Vision Creators — home">
            <span className="nvc-logo-plate d-inline-flex align-items-center">
              <img src={general.logoImage || '/images/logo.webp'} alt="Next Vision Creators" />
            </span>
            <span className="nvc-brand-copy"><strong>Next Vision Creators</strong><small>Build. Create. Grow.</small></span>
          </Link>

          <ul className="nvc-nav-links">
            {LINKS.map((link) => link.dropdown ? (
              <li key={link.to} className="nvc-nav-portals nvc-nav-services" ref={servicesRef}>
                <button type="button" className={`nvc-nav-link nvc-nav-trigger${pathname.startsWith('/services') ? ' is-active' : ''}`} onClick={() => { setServicesOpen((v) => !v); setPortalsOpen(false); }} aria-expanded={servicesOpen} aria-controls="nvc-service-links" ref={servicesTrigger}>
                  Services <i className={`fas fa-chevron-down nvc-nav-caret${servicesOpen ? ' is-open' : ''}`} aria-hidden="true" />
                </button>
                <div id="nvc-service-links" className="nvc-nav-menu" hidden={!servicesOpen}>
                  {SERVICE_LINKS.map((item) => <NavLink key={item.to} to={item.to} end={item.to === '/services'} className="nvc-nav-menu-item" onClick={close}><i className={item.icon} aria-hidden="true" />{item.label}</NavLink>)}
                </div>
              </li>
            ) : (
              <li key={link.to}>
                <NavLink
                  to={pathForLink(link.to)}
                  end={link.end}
                  onClick={close}
                  className={({ isActive }) => `nvc-nav-link${isActive ? ' is-active' : ''}`}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}

            <li className="nvc-nav-portals" ref={portalsRef}>
              <button
                type="button"
                className="nvc-nav-link nvc-nav-trigger"
                onClick={() => setPortalsOpen((v) => !v)}
                aria-expanded={portalsOpen}
                aria-controls="nvc-portal-links"
                ref={portalsTrigger}
              >
                Portals
                <i className={`fas fa-chevron-down nvc-nav-caret${portalsOpen ? ' is-open' : ''}`} aria-hidden="true" />
              </button>
              <div id="nvc-portal-links" className="nvc-nav-menu" hidden={!portalsOpen}>
                {PORTALS.map((p) => (
                  <a key={p.to} href={p.to} className="nvc-nav-menu-item" onClick={close} target={p.external ? '_blank' : undefined} rel={p.external ? 'noopener noreferrer' : undefined}>
                    <i className={p.icon} aria-hidden="true" />
                    {p.label}
                  </a>
                ))}
              </div>
            </li>
            <li><button type="button" className="nvc-nav-link nvc-nav-download" onClick={openInstall}><i className="fas fa-download" aria-hidden="true" /> Download</button></li>
          </ul>

          <div className="nvc-nav-actions">
            <button
              type="button"
              className="nvc-nav-icon"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              <i className={theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon'} aria-hidden="true" />
            </button>

            <Link to="/booking" className="nvc-nav-cta" onClick={close} aria-label="Book Now">
              <i className="fas fa-calendar-check" aria-hidden="true" />
              <span>Book Now</span>
            </Link>

            <button
              type="button"
              className="nvc-nav-icon nvc-nav-burger"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? "nvc-mobile-menu" : undefined}
              ref={mobileTrigger}
            >
              <i className={menuOpen ? 'fas fa-xmark' : 'fas fa-bars'} aria-hidden="true" />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile sheet */}
      {menuOpen && (
        <>
          <div
            className="nvc-sheet-scrim"
            aria-hidden="true"
            onClick={() => { close(); mobileTrigger.current?.focus(); }}
          />
          <div id="nvc-mobile-menu" ref={mobileSheet} className="nvc-sheet" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="nvc-sheet-heading">
              <span>Menu</span>
              <button
                type="button"
                className="nvc-nav-icon"
                aria-label="Close menu"
                onClick={() => { close(); mobileTrigger.current?.focus(); }}
              >
                <i className="fas fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <ul>
              {LINKS.map((link) => link.dropdown ? (
                <li key={link.to}>
                  <button type="button" className="nvc-sheet-link nvc-sheet-services-trigger" onClick={() => setMobileServicesOpen((v) => !v)} aria-expanded={mobileServicesOpen} aria-controls="nvc-mobile-services">Services <i className={`fas fa-chevron-down nvc-nav-caret${mobileServicesOpen ? ' is-open' : ''}`} aria-hidden="true" /></button>
                  {mobileServicesOpen && <ul id="nvc-mobile-services" className="nvc-sheet-submenu">{SERVICE_LINKS.map((item) => <li key={item.to}><NavLink to={item.to} end={item.to === '/services'} onClick={close} className="nvc-sheet-link nvc-sheet-sub-link">{item.label}</NavLink></li>)}</ul>}
                </li>
              ) : (
                <li key={link.to}>
                  <NavLink
                    to={pathForLink(link.to)}
                    end={link.end}
                    onClick={close}
                    className={({ isActive }) => `nvc-sheet-link${isActive ? ' is-active' : ''}`}
                  >
                    {link.label === 'Merchandise' ? (
                      <>
                        <i className="fas fa-gift me-2 text-danger" aria-hidden="true" />
                        Merchandise Products
                      </>
                    ) : (
                      link.label
                    )}
                  </NavLink>
                </li>
              ))}
              <li><NavLink to="/booking" onClick={close} className="nvc-sheet-link">Booking</NavLink></li>
              <li><button type="button" className="nvc-sheet-link nvc-sheet-download" onClick={openInstall}><i className="fas fa-download" aria-hidden="true" /> Download App</button></li>
            </ul>

            <><p className="nvc-sheet-label">Portals</p>
            <ul>
              {PORTALS.map((p) => (
                <li key={p.to}>
                  <a href={p.to} className="nvc-sheet-link" onClick={close} target={p.external ? '_blank' : undefined} rel={p.external ? 'noopener noreferrer' : undefined}>
                    <i className={p.icon} aria-hidden="true" /> {p.label}
                  </a>
                </li>
              ))}
            </ul></>

            <div className="nvc-sheet-theme">
              <span>
                <i className={theme === 'dark' ? 'fas fa-moon me-2 text-warning' : 'fas fa-sun me-2 text-warning'} aria-hidden="true" />
                {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
              </span>
              <button
                type="button"
                className="nvc-nav-icon"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                <i className={theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon'} aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      )}
      {installHelpOpen && (
        <div className="nvc-install-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setInstallHelpOpen(false); }}>
          <div className="nvc-install-dialog" role="dialog" aria-modal="true" aria-labelledby="nvc-install-title">
            <button type="button" className="nvc-install-close" aria-label="Close install instructions" onClick={() => setInstallHelpOpen(false)} ref={installCloseButton}><i className="fas fa-xmark" aria-hidden="true" /></button>
            <img src="/pwa/icon-192.png" width="72" height="72" alt="Next Vision Creators" />
            <h2 id="nvc-install-title">Install Next Vision Creators</h2>
            {isInstalled ? (
              <p>The app is already installed on this device.</p>
            ) : isAppleMobile ? (
              <p>On iPhone or iPad, open this site in your browser, tap <strong>Share</strong>, then choose <strong>Add to Home Screen</strong>.</p>
            ) : /Android/i.test(navigator.userAgent) ? (
              <p>Open your browser menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
            ) : (
              <p>In Chrome or Edge, use the <strong>Install</strong> icon in the address bar or the browser menu to add this site as a desktop app.</p>
            )}
            <p className="nvc-install-note">The installed app opens the live website. Internet access is needed for current content and portal features.</p>
          </div>
        </div>
      )}
    </>
  );
}
