import React from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../lib/useSeo';
import Footer from '../components/Footer';
import '../styles/legal.css';

export default function CookiePolicy() {
  useSeo({
    title: 'Cookie Policy | Next Vision Creators',
    description: 'Learn about how Next Vision Creators uses cookies and local storage technologies to deliver secure, responsive services.',
    siteName: 'Next Vision Creators',
  });

  const openCookiePreferences = () => {
    window.dispatchEvent(new CustomEvent('nvc:open-cookie-banner'));
  };

  return (
    <div className="legal-page-wrapper">
      <div className="container py-5" style={{ paddingTop: '130px' }}>
        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active" aria-current="page">Cookie Policy</li>
          </ol>
        </nav>

        <header className="legal-header mb-5">
          <div className="badge-compliance mb-3">
            <i className="fas fa-cookie-bite me-1" aria-hidden="true"></i> ePrivacy &amp; GDPR Directive
          </div>
          <h1 className="legal-title">Cookie &amp; Tracking Policy</h1>
          <p className="legal-meta">
            <span><strong>Effective Date:</strong> January 1, 2025</span> &bull; 
            <span><strong>Last Updated:</strong> October 15, 2026</span> &bull; 
            <span><strong>Entity:</strong> Next Vision Creators</span>
          </p>
        </header>

        <div className="row g-5">
          <div className="col-lg-8">
            <article className="legal-article">
              <section id="what-are-cookies" className="legal-section">
                <h2>1. What Are Cookies and Local Storage?</h2>
                <p>
                  Cookies are small text files stored on your browser or device when you visit our website. 
                  In addition to standard cookies, we also make use of modern web storage technologies 
                  such as <code>localStorage</code> and <code>sessionStorage</code>. 
                  These allow our application to remember your preferences, secure your portal sessions, 
                  and prevent repetitive logins without transferring raw personal identity data.
                </p>
              </section>

              <section id="how-we-use" className="legal-section">
                <h2>2. Categories of Cookies We Use</h2>
                <p>We classify our cookies and storage items into three clear categories:</p>

                <div className="table-responsive my-4">
                  <table className="table table-dark table-bordered table-striped align-middle">
                    <thead className="table-secondary text-dark">
                      <tr>
                        <th>Category</th>
                        <th>Purpose &amp; Description</th>
                        <th>Requirement</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><strong>Strictly Necessary</strong></td>
                        <td>
                          Essential for system security, route authentication, CSRF defense, and portal access. 
                          The website cannot function properly without these items.
                        </td>
                        <td><span className="badge bg-danger">Mandatory</span></td>
                      </tr>
                      <tr>
                        <td><strong>Functional &amp; Preferences</strong></td>
                        <td>
                          Preserves user display settings, chosen color theme (light/dark mode), and cookie consent settings.
                        </td>
                        <td><span className="badge bg-info text-dark">Optional</span></td>
                      </tr>
                      <tr>
                        <td><strong>Performance &amp; Analytics</strong></td>
                        <td>
                          Collects aggregated, strictly anonymized telemetry to measure website loading speeds and error frequencies.
                        </td>
                        <td><span className="badge bg-secondary">Optional</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="cookie-inventory" className="legal-section">
                <h2>3. Our Active Storage &amp; Cookie Inventory</h2>
                <p>Below is a transparent itemization of cookies and storage tokens currently deployed:</p>
                <div className="table-responsive my-4">
                  <table className="table table-dark table-bordered align-middle">
                    <thead>
                      <tr>
                        <th>Key / Name</th>
                        <th>Type</th>
                        <th>Lifespan</th>
                        <th>Specific Purpose</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><code>nvc_client_token</code></td>
                        <td>sessionStorage</td>
                        <td>Tab session (2h)</td>
                        <td>Cryptographically scopes client project portal access to the authorized user.</td>
                      </tr>
                      <tr>
                        <td><code>nvc_student_token</code></td>
                        <td>sessionStorage</td>
                        <td>Tab session (2h)</td>
                        <td>Authorizes student attendance and assignment portal views.</td>
                      </tr>
                      <tr>
                        <td><code>nvc_cookie_consent</code></td>
                        <td>localStorage</td>
                        <td>12 Months</td>
                        <td>Stores your verified cookie consent choice (Accept, Reject, Custom).</td>
                      </tr>
                      <tr>
                        <td><code>nvc_theme</code></td>
                        <td>localStorage</td>
                        <td>Persistent</td>
                        <td>Remembers dark or light interface preference across sessions.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="manage-preferences" className="legal-section">
                <h2>4. Managing Your Cookie Preferences</h2>
                <p>
                  You hold full control over non-essential cookies. You can re-open our consent manager at any time 
                  by clicking the button below:
                </p>
                <div className="my-4">
                  <button 
                    type="button" 
                    onClick={openCookiePreferences}
                    className="btn btn-outline-info"
                  >
                    <i className="fas fa-sliders-h me-2" aria-hidden="true"></i> Open Cookie Consent Preferences
                  </button>
                </div>
                <p>
                  Alternatively, you can configure your browser to block or delete cookies entirely. 
                  Instructions for standard browsers:
                </p>
                <ul>
                  <li><a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer">Google Chrome Cookie Management</a></li>
                  <li><a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac" target="_blank" rel="noopener noreferrer">Apple Safari Cookie Settings</a></li>
                  <li><a href="https://support.mozilla.org/en-US/kb/clear-cookies-and-site-data-firefox" target="_blank" rel="noopener noreferrer">Mozilla Firefox Privacy Settings</a></li>
                  <li><a href="https://support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer">Microsoft Edge Cookie Controls</a></li>
                </ul>
              </section>
            </article>
          </div>

          <div className="col-lg-4">
            <aside className="legal-sidebar sticky-top" style={{ top: '100px' }}>
              <div className="legal-nav-card p-4 rounded-3">
                <h5 className="mb-3">Table of Contents</h5>
                <nav className="nav flex-column legal-toc">
                  <a className="nav-link" href="#what-are-cookies">1. What Are Cookies?</a>
                  <a className="nav-link" href="#how-we-use">2. Cookie Categories</a>
                  <a className="nav-link" href="#cookie-inventory">3. Active Cookie Inventory</a>
                  <a className="nav-link" href="#manage-preferences">4. Manage Preferences</a>
                </nav>

                <hr className="my-3 opacity-25" />
                <div className="legal-links-bundle">
                  <p className="small text-muted mb-2">Related Legal Documents:</p>
                  <ul className="list-unstyled small mb-0">
                    <li className="mb-1"><Link to="/privacy"><i className="fas fa-user-shield me-2" aria-hidden="true"></i>Privacy Policy</Link></li>
                    <li className="mb-1"><Link to="/terms"><i className="fas fa-file-contract me-2" aria-hidden="true"></i>Terms of Service</Link></li>
                    <li className="mb-1"><Link to="/refund-policy"><i className="fas fa-undo-alt me-2" aria-hidden="true"></i>Refund Policy</Link></li>
                    <li><Link to="/licenses"><i className="fas fa-certificate me-2" aria-hidden="true"></i>Licenses &amp; Attributions</Link></li>
                  </ul>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
