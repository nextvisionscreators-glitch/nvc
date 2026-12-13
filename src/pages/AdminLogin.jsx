import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { auth, ApiError } from '../lib/api';
import PortalAuthCard from '../components/PortalAuthCard';

/**
 * Staff sign-in.
 *
 * All verification happens on the server. There is no local fallback, no
 * bundled password hash, and no credential hint in the UI — an offline API
 * means you cannot sign in, which is the correct behaviour for an admin panel.
 */
export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  /**
   * Where to land after signing in.
   *
   * ProtectedRoute records the page that turned the user away. Sending them
   * back there is what stops the loop where opening an invoice bounced to
   * login, and signing in dropped them on the dashboard instead of the
   * invoice — so the next click bounced again.
   *
   * Only same-origin absolute paths are honoured: "//evil.com" and
   * "https://evil.com" are rejected so a crafted link cannot turn our login
   * into an open redirect.
   */
  const from = (() => {
    const target = location.state?.from;
    if (typeof target !== 'string' || !target) return '/admin';

    // Resolve through the URL parser rather than pattern-matching the string.
    // A blocklist misses too much: "/\evil.com" and "/%5Cevil.com" both slip
    // past a startsWith("//") check, and react-router 6 has a published
    // open-redirect advisory for exactly that backslash form. Anything that
    // resolves to another origin is rejected outright.
    let url;
    try { url = new URL(target, window.location.origin); }
    catch { return '/admin'; }
    if (url.origin !== window.location.origin) return '/admin';

    const path = `${url.pathname}${url.search}${url.hash}`;
    if (!path.startsWith('/') || path.startsWith('/admin/login')) return '/admin';
    return path;
  })();

  const submit = async (event) => {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setError('Enter your email address and password.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await auth.login(cleanEmail, password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_RESPONSE') {
        setError('The site API is not configured on this deployment. Staff sign-in needs the API to be deployed.');
      } else if (err instanceof ApiError && err.isOffline) {
        setError('Cannot reach the server. Sign-in is unavailable until it is back.');
      } else if (err instanceof ApiError && err.code === 'RATE_LIMITED') {
        setError('Too many sign-in attempts. Please wait 15 minutes and try again.');
      } else {
        setError(err?.message || 'Invalid email or password.');
      }
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PortalAuthCard
      logoSrc="/images/logo.webp"
      brandTitle="NEXT VISION"
      brandHighlight="CREATORS"
      brandSubtitle="DIGITAL MARKETING & CREATIVE AGENCY"
      brandTagline="We help brands grow digitally with strategic marketing, creative design and result-driven solutions."
      badges={[
        { icon: 'fas fa-bullseye', label: 'Targeted Strategies' },
        { icon: 'fas fa-chart-line', label: 'Growth Focused' },
        { icon: 'fas fa-rocket', label: 'Results Driven' },
      ]}
      heading="Staff"
      headingHighlight="Sign In"
      subheading="Access your NVC dashboard"
      submitText="Sign In"
      footerNote="© 2026 Next Vision Creators. Authorised staff only."
      onSubmit={submit}
      loading={loading}
      error={error}
      portalSwitchLinks={
        <>
          <Link to="/portal/student">Student Academy</Link>
          <span className="text-secondary">•</span>
          <Link to="/portal/client">Client Tracker</Link>
          <span className="text-secondary">•</span>
          <Link to="/">Home</Link>
        </>
      }
    >
      <div className="nvc-auth-field">
        <label className="nvc-auth-label" htmlFor="admin-email">Email Address</label>
        <div className="nvc-auth-input-wrapper">
          <i className="fas fa-envelope nvc-auth-input-icon" aria-hidden="true"></i>
          <input
            id="admin-email"
            className="nvc-auth-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="username"
            autoFocus
          />
        </div>
      </div>

      <div className="nvc-auth-field">
        <label className="nvc-auth-label" htmlFor="admin-password">Password</label>
        <div className="nvc-auth-input-wrapper">
          <i className="fas fa-lock nvc-auth-input-icon" aria-hidden="true"></i>
          <input
            id="admin-password"
            className="nvc-auth-input"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
          <button
            type="button"
            className="nvc-auth-input-toggle"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </PortalAuthCard>
  );
}
