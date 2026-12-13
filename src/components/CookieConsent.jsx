import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'nvc_cookie_consent';

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState({
    essential: true, // always required
    analytics: false,
    marketing: false,
  });

  useEffect(() => {
    let timer;

    // Handler to allow users to re-open settings anytime (from Footer or Cookie Policy)
    const handleReopen = () => {
      clearTimeout(timer);
      try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        if (parsed.categories) {
          setPreferences({
            essential: true,
            analytics: parsed.categories.analytics === true,
            marketing: parsed.categories.marketing === true,
          });
        }
      } catch { /* Start with non-essential categories unchecked. */ }
      setShowPreferences(true);
      setVisible(true);
    };

    window.addEventListener('nvc:open-cookie-banner', handleReopen);
    try {
      if (!JSON.parse(localStorage.getItem(STORAGE_KEY))?.categories) {
        timer = setTimeout(() => setVisible(true), 1200);
      }
    } catch {
      timer = setTimeout(() => setVisible(true), 1200);
    }
    return () => {
      clearTimeout(timer);
      window.removeEventListener('nvc:open-cookie-banner', handleReopen);
    };
  }, []);

  const saveConsent = (categories) => {
    const payload = {
      consent: true,
      timestamp: new Date().toISOString(),
      version: '1.0',
      categories: {
        essential: true,
        analytics: !!categories.analytics,
        marketing: !!categories.marketing,
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent('nvc:cookie-consent-updated', { detail: payload }));
    setVisible(false);
    setShowPreferences(false);
  };

  const handleAcceptAll = () => {
    saveConsent({ essential: true, analytics: true, marketing: true });
  };

  const handleEssentialOnly = () => {
    saveConsent({ essential: true, analytics: false, marketing: false });
  };

  const handleSaveCustom = () => {
    saveConsent(preferences);
  };

  if (!visible) return null;

  return (
    <aside 
      className="cookie-consent-bar"
      role="dialog"
      aria-live="polite"
      aria-label="Cookie and Privacy Consent Preferences"
    >
      <div className="container">
        <div className="cookie-consent-inner">
          <div className="cookie-consent-body">
            <div className="cookie-consent-icon" aria-hidden="true">
              <i className="fas fa-cookie-bite"></i>
            </div>
            <div className="cookie-consent-text">
              <h4 className="cookie-title">We Respect Your Privacy</h4>
              <p className="cookie-desc mb-2">
                We use necessary cookies to keep the site working securely. With your permission,
                we use analytics to measure site activity and marketing tools to measure advertising.
                Learn more in our <Link to="/cookie-policy" className="cookie-link">Cookie Policy</Link> and{' '}
                <Link to="/privacy" className="cookie-link">Privacy Policy</Link>.
              </p>

              {showPreferences && (
                <div className="cookie-preferences-panel my-3 p-3 rounded-3" id="cookie-preferences-details">
                  <h5 className="h6 mb-2">Customize Tracking Preferences</h5>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="cookie-pref-essential" 
                      checked 
                      disabled 
                      aria-label="Strictly Necessary Cookies - Required"
                    />
                    <label className="form-check-label small" htmlFor="cookie-pref-essential">
                      <strong>Strictly Necessary</strong> (Required for security, portal sessions, and page navigation)
                    </label>
                  </div>
                  <div className="form-check mb-2">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="cookie-pref-analytics" 
                      checked={preferences.analytics}
                      onChange={(e) => setPreferences((p) => ({ ...p, analytics: e.target.checked }))}
                    />
                    <label className="form-check-label small" htmlFor="cookie-pref-analytics">
                      <strong>Performance &amp; Analytics</strong> (Google tags measure page visits and successful submissions)
                    </label>
                  </div>
                  <div className="form-check">
                    <input 
                      className="form-check-input" 
                      type="checkbox" 
                      id="cookie-pref-marketing" 
                      checked={preferences.marketing}
                      onChange={(e) => setPreferences((p) => ({ ...p, marketing: e.target.checked }))}
                    />
                    <label className="form-check-label small" htmlFor="cookie-pref-marketing">
                      <strong>Marketing</strong> (Meta Pixel measures visits and successful submissions for advertising)
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="cookie-consent-actions">
            {!showPreferences ? (
              <>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-light cookie-btn"
                  onClick={() => setShowPreferences(true)}
                  aria-expanded="false"
                  aria-controls="cookie-preferences-details"
                >
                  <i className="fas fa-sliders-h me-1" aria-hidden="true"></i> Preferences
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary text-light cookie-btn"
                  onClick={handleEssentialOnly}
                >
                  Reject Non-Essential
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary cookie-btn cookie-btn-accept"
                  onClick={handleAcceptAll}
                >
                  Accept All
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-light cookie-btn"
                  onClick={() => setShowPreferences(false)}
                >
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary cookie-btn"
                  onClick={handleSaveCustom}
                >
                  Save Preferences
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
