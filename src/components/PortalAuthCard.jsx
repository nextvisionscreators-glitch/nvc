import React from 'react';

export default function PortalAuthCard({
  logoSrc = '/images/logo.webp',
  brandTitle = 'NEXT VISION',
  brandHighlight = 'CREATORS',
  brandSubtitle = 'DIGITAL MARKETING & CREATIVE AGENCY',
  brandTagline = 'We help brands grow digitally with strategic marketing, creative design and result-driven solutions.',
  badges = [
    { icon: 'fas fa-bullseye', label: 'Targeted Strategies' },
    { icon: 'fas fa-chart-line', label: 'Growth Focused' },
    { icon: 'fas fa-rocket', label: 'Results Driven' }
  ],
  heading = 'Welcome',
  headingHighlight = 'Back',
  subheading = 'Sign in to access your NVC dashboard',
  onSubmit,
  loading = false,
  error = '',
  submitText = 'Sign In to Dashboard →',
  footerNote = '© 2026 Next Vision Creators. Internal system access only.',
  children,
  portalSwitchLinks
}) {
  return (
    <main className="nvc-auth-section">
      <div className="nvc-auth-card-container">
        {/* Left Side: Glowing Brand Showcase */}
        <div className="nvc-auth-brand-side">
          <div className="nvc-auth-logo-halo">
            <img src={logoSrc} alt="Next Vision Creators" />
          </div>

          <h2 className="nvc-auth-brand-title">
            {brandTitle} <span>{brandHighlight}</span>
          </h2>

          <div className="nvc-auth-brand-sub">{brandSubtitle}</div>
          <div className="nvc-auth-accent-line"></div>

          <p className="nvc-auth-brand-desc">{brandTagline}</p>

          <div className="nvc-auth-badges-row">
            {badges.map((badge, idx) => (
              <div className="nvc-auth-badge-item" key={idx}>
                <div className="nvc-auth-badge-icon">
                  <i className={badge.icon}></i>
                </div>
                <div className="nvc-auth-badge-label">{badge.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Auth Form */}
        <div className="nvc-auth-form-side">
          <h1 className="nvc-auth-heading">
            {heading} <span>{headingHighlight}</span>
          </h1>
          <p className="nvc-auth-subheading">{subheading}</p>

          <form onSubmit={onSubmit} noValidate>
            {children}

            {error && (
              <div className="alert alert-danger py-2 px-3 small mb-3 d-flex align-items-center" role="alert">
                <i className="fas fa-exclamation-circle me-2 fs-6"></i>
                <div>{error}</div>
              </div>
            )}

            <button
              type="submit"
              className="nvc-auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <i className="fas fa-spinner fa-spin me-2"></i> Authenticating...
                </>
              ) : (
                submitText
              )}
            </button>
          </form>

          {portalSwitchLinks && (
            <div className="nvc-auth-portal-switch">
              {portalSwitchLinks}
            </div>
          )}

          <p className="nvc-auth-footer-note mt-3">
            {footerNote}
          </p>
        </div>
      </div>
    </main>
  );
}
