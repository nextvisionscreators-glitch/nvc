import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { auth, getUser, hasPermission } from '../lib/api';

/**
 * Route guard. Fails CLOSED.
 *
 * The previous version granted access whenever the session check failed, which
 * meant a static deployment (where the API is never reachable) let anyone into
 * the admin panel. Now an unverifiable session is a denied session.
 *
 * This is a usability layer only — the server independently authorises every
 * request, so a bypass here would still hit 401/403 on the API.
 */
export default function ProtectedRoute({ children, permission }) {
  const [state, setState] = useState(() => (getUser() ? 'allowed' : 'checking'));
  const location = useLocation();

  useEffect(() => {
    if (getUser()) { setState('allowed'); return; }

    let active = true;
    // Exchanges the httpOnly refresh cookie for an access token. If there is no
    // valid cookie, or the API is unreachable, this rejects and we deny.
    auth.restore()
      .then(() => { if (active) setState('allowed'); })
      .catch(() => { if (active) setState('denied'); });

    return () => { active = false; };
  }, []);

  if (state === 'checking') {
    return (
      <main className="container py-5 text-center" aria-live="polite" style={{ color: 'var(--nvc-text)' }}>
        <div className="spinner-border text-primary me-2" role="status">
          <span className="visually-hidden">Loading</span>
        </div>
        Checking your session…
      </main>
    );
  }

  if (state === 'denied') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (permission && !hasPermission(permission)) {
    return (
      <main className="container py-5 text-center" style={{ color: 'var(--nvc-text)', paddingTop: '140px' }}>
        <i className="fas fa-lock fa-3x mb-3" style={{ color: 'var(--nvc-primary)' }} aria-hidden="true"></i>
        <h1 className="h4 mb-2">You don’t have access to this area</h1>
        <p className="text-secondary mb-4">
          Your role does not include permission for this module. Ask an administrator if you need it.
        </p>
        <Navigate to="/admin" replace />
      </main>
    );
  }

  return children;
}
