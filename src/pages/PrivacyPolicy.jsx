import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../lib/useSeo';
import Footer from '../components/Footer';
import { api } from '../lib/api';
import '../styles/legal.css';

export default function PrivacyPolicy() {
  useSeo({
    title: 'Privacy Policy | Next Vision Creators',
    description: 'Learn how Next Vision Creators collects, uses, and safeguards your personal data in compliance with GDPR, CCPA, and global privacy standards.',
    siteName: 'Next Vision Creators',
  });

  const [deletionForm, setDeletionForm] = useState({
    name: '',
    email: '',
    phone: '',
    scope: 'all',
    reason: '',
    website: '' // anti-spam honeypot
  });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null); // 'success' | 'error'
  const [statusMsg, setStatusMsg] = useState('');

  const handleDeletionSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    setStatusMsg('');

    try {
      await api.post('/api/v1/privacy/delete-request', deletionForm);
      setStatus('success');
      setStatusMsg('Your data deletion request has been registered. Our privacy officer will process your erasure request within 30 days and send a formal verification email.');
      setDeletionForm({ name: '', email: '', phone: '', scope: 'all', reason: '', website: '' });
    } catch (err) {
      setStatus('error');
      setStatusMsg(err?.message || 'Unable to submit deletion request. Please contact us directly at nextvisionscreators@gmail.com.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="legal-page-wrapper">
      <div className="container py-5" style={{ paddingTop: '130px' }}>
        {/* Breadcrumb & Header */}
        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active" aria-current="page">Privacy Policy</li>
          </ol>
        </nav>

        <header className="legal-header mb-5">
          <div className="badge-compliance mb-3">
            <i className="fas fa-shield-alt me-1" aria-hidden="true"></i> GDPR &amp; CCPA Compliant
          </div>
          <h1 className="legal-title">Privacy Policy</h1>
          <p className="legal-meta">
            <span><strong>Effective Date:</strong> January 1, 2025</span> &bull; 
            <span><strong>Last Updated:</strong> October 15, 2026</span> &bull; 
            <span><strong>Entity:</strong> Next Vision Creators</span>
          </p>
        </header>

        <div className="row g-5">
          {/* Main Legal Content */}
          <div className="col-lg-8">
            <article className="legal-article">
              <section id="introduction" className="legal-section">
                <h2>1. Introduction &amp; Data Controller</h2>
                <p>
                  Welcome to <strong>Next Vision Creators</strong> ("NVC", "we", "us", or "our"). 
                  We respect your privacy and are committed to protecting personal data collected through our 
                  website (<a href="https://nextvisioncreators.com">nextvisioncreators.com</a>), portals, 
                  booking workflows, educational courses, and creative media services.
                </p>
                <div className="legal-callout">
                  <strong>Data Controller Details:</strong><br />
                  Next Vision Creators<br />
                  Main GT Road, near Taxi Stand, Kamoke, District Gujranwala, Punjab, Pakistan<br />
                  Official Contact: <a href="mailto:nextvisionscreators@gmail.com">nextvisionscreators@gmail.com</a><br />
                  Direct Helpline: +92 331 6996815
                </div>
              </section>

              <section id="data-collected" className="legal-section">
                <h2>2. Personal Data We Collect</h2>
                <p>
                  In accordance with the principle of <em>Data Minimization</em> (GDPR Art. 5(1)(c)), we only collect 
                  personal information strictly necessary to provide our services:
                </p>
                <ul>
                  <li>
                    <strong>Inquiry &amp; Contact Information:</strong> Full name, professional email address, telephone/WhatsApp number, 
                    and company name submitted via our contact, booking, or estimate forms.
                  </li>
                  <li>
                    <strong>Client &amp; Student Portal Data:</strong> Project credentials, course enrollment identifiers, attendance logs, 
                    and project milestone tracking data.
                  </li>
                  <li>
                    <strong>Commercial &amp; Billing Records:</strong> Invoices, payment transaction receipts, order reference numbers, 
                    and tax/billing details. We do not store raw credit card numbers; payment processing is handled through PCI-DSS certified partners.
                  </li>
                  <li>
                    <strong>Technical &amp; Telemetry Data:</strong> IP address, browser type, device metadata, and access timestamps collected 
                    strictly for security auditing, rate limiting, and brute-force prevention.
                  </li>
                </ul>
              </section>

              <section id="legal-basis" className="legal-section">
                <h2>3. Lawful Bases for Processing</h2>
                <p>We process personal data only when an established legal basis under Article 6 of the GDPR applies:</p>
                <ul>
                  <li><strong>Contractual Performance (Art. 6(1)(b)):</strong> Delivering requested media editing, creative branding, student coursework, or merchandise fulfillment.</li>
                  <li><strong>Legitimate Interests (Art. 6(1)(f)):</strong> Maintaining server security, defending against fraud/spam, and improving site stability.</li>
                  <li><strong>Explicit Consent (Art. 6(1)(a)):</strong> Sending optional newsletter updates or receiving consent via web forms and cookie banners.</li>
                  <li><strong>Legal Obligation (Art. 6(1)(c)):</strong> Retaining financial records for statutory tax and accounting audits.</li>
                </ul>
              </section>

              <section id="third-party" className="legal-section">
                <h2>4. Third-Party Service Providers</h2>
                <p>
                  We never sell, rent, or trade your personal information. Data is shared exclusively with vetted data processors bound by strict Data Processing Agreements (DPAs):
                </p>
                <ul>
                  <li><strong>Email &amp; Messaging:</strong> EmailJS &amp; WhatsApp Business API for direct client communication upon client opt-in.</li>
                  <li><strong>Infrastructure &amp; Hosting:</strong> Secure cloud servers with encrypted data storage at rest and in transit (TLS 1.3).</li>
                  <li><strong>Statutory Authorities:</strong> Disclosed only if formally required by lawful court order or regulatory mandate under Pakistani or international jurisdiction.</li>
                </ul>
              </section>

              <section id="retention" className="legal-section">
                <h2>5. Data Retention &amp; Security</h2>
                <p>
                  We apply strict retention schedules. General contact inquiries are retained for up to 12 months before anonymization. 
                  Invoices and commercial contracts are stored for statutory periods (up to 6 years) to comply with tax and audit legislation.
                  All stored database records are secured using cryptographic password hashing (bcrypt), JSON Web Tokens with short lifespans, 
                  and restricted administrative Role-Based Access Controls (RBAC).
                </p>
              </section>

              <section id="minors" className="legal-section">
                <h2>6. Protection of Minors</h2>
                <p>
                  Our services are directed at professionals and students aged 16 and older. We do not knowingly collect personal information 
                  from children under the age of 16 without verified parental or guardian consent. If we learn that personal data of a minor 
                  was collected without appropriate parental authorization, we will immediately delete that information.
                </p>
              </section>

              <section id="user-rights" className="legal-section">
                <h2>7. Your Statutory Privacy Rights</h2>
                <p>Depending on your geographic location, you enjoy the following statutory privacy rights:</p>
                <div className="row g-3 my-3">
                  <div className="col-md-6">
                    <div className="rights-card">
                      <h5><i className="fas fa-eye me-2 text-primary" aria-hidden="true"></i> Right to Access</h5>
                      <p className="small mb-0">Obtain confirmation and an export of the personal data we hold about you.</p>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="rights-card">
                      <h5><i className="fas fa-edit me-2 text-info" aria-hidden="true"></i> Right to Rectification</h5>
                      <p className="small mb-0">Request immediate correction of inaccurate or incomplete personal records.</p>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="rights-card">
                      <h5><i className="fas fa-trash-alt me-2 text-danger" aria-hidden="true"></i> Right to Erasure</h5>
                      <p className="small mb-0">Request total deletion of your personal data ("Right to be Forgotten").</p>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="rights-card">
                      <h5><i className="fas fa-ban me-2 text-warning" aria-hidden="true"></i> Right to Object</h5>
                      <p className="small mb-0">Object at any time to processing for marketing or non-essential purposes.</p>
                    </div>
                  </div>
                </div>
              </section>

              <section id="data-deletion-request" className="legal-section">
                <h2>8. Self-Service Data Deletion Request (GDPR Art. 17)</h2>
                <p>
                  To exercise your Right to Erasure or request a complete purge of your contact data from our active systems, 
                  submit the verified deletion request below.
                </p>

                <div className="deletion-box p-4 rounded-3">
                  <h4 className="h5 mb-3"><i className="fas fa-user-shield me-2 text-danger" aria-hidden="true"></i> Submit an Official Data Erasure Request</h4>
                  
                  {status === 'success' && (
                    <div className="alert alert-success d-flex align-items-center" role="alert">
                      <i className="fas fa-check-circle me-2 flex-shrink-0" aria-hidden="true"></i>
                      <div>{statusMsg}</div>
                    </div>
                  )}

                  {status === 'error' && (
                    <div className="alert alert-danger d-flex align-items-center" role="alert">
                      <i className="fas fa-exclamation-triangle me-2 flex-shrink-0" aria-hidden="true"></i>
                      <div>{statusMsg}</div>
                    </div>
                  )}

                  <form onSubmit={handleDeletionSubmit}>
                    {/* Honeypot field */}
                    <input 
                      type="text" 
                      name="website" 
                      value={deletionForm.website} 
                      onChange={(e) => setDeletionForm({...deletionForm, website: e.target.value})} 
                      tabIndex={-1} 
                      autoComplete="off" 
                      style={{ display: 'none' }} 
                      aria-hidden="true" 
                    />

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label small text-muted" htmlFor="del-name">Full Name *</label>
                        <input
                          id="del-name"
                          type="text"
                          required
                          className="form-control"
                          placeholder="Your legal name"
                          value={deletionForm.name}
                          onChange={(e) => setDeletionForm({...deletionForm, name: e.target.value})}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-muted" htmlFor="del-email">Verified Email Address *</label>
                        <input
                          id="del-email"
                          type="email"
                          required
                          className="form-control"
                          placeholder="name@example.com"
                          value={deletionForm.email}
                          onChange={(e) => setDeletionForm({...deletionForm, email: e.target.value})}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-muted" htmlFor="del-phone">Phone / WhatsApp (Optional)</label>
                        <input
                          id="del-phone"
                          type="tel"
                          className="form-control"
                          placeholder="+92 300 1234567"
                          value={deletionForm.phone}
                          onChange={(e) => setDeletionForm({...deletionForm, phone: e.target.value})}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-muted" htmlFor="del-scope">Scope of Deletion *</label>
                        <select
                          id="del-scope"
                          className="form-select"
                          value={deletionForm.scope}
                          onChange={(e) => setDeletionForm({...deletionForm, scope: e.target.value})}
                        >
                          <option value="all">All Personal Records &amp; Inquiries</option>
                          <option value="marketing">Marketing Communications Only</option>
                          <option value="portal">Student / Client Portal Profile</option>
                        </select>
                      </div>
                      <div className="col-12">
                        <label className="form-label small text-muted" htmlFor="del-reason">Additional Details or Reason (Optional)</label>
                        <textarea
                          id="del-reason"
                          rows="2"
                          className="form-control"
                          placeholder="Specify any particular project or interaction reference"
                          value={deletionForm.reason}
                          onChange={(e) => setDeletionForm({...deletionForm, reason: e.target.value})}
                        ></textarea>
                      </div>
                      <div className="col-12">
                        <button 
                          type="submit" 
                          className="btn btn-outline-danger w-100" 
                          disabled={submitting}
                        >
                          {submitting ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                              Processing Deletion Request...
                            </>
                          ) : (
                            <>
                              <i className="fas fa-trash-alt me-2" aria-hidden="true"></i> Submit Official Erasure Request
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </section>

              <section id="contact-us" className="legal-section">
                <h2>9. Privacy Officer Contact</h2>
                <p>
                  For questions regarding this Privacy Policy or our data protection protocols, please direct inquiries to:
                </p>
                <p>
                  <strong>Data Protection Officer:</strong> Talal Ahmad<br />
                  <strong>Direct Email:</strong> <a href="mailto:nextvisionscreators@gmail.com">nextvisionscreators@gmail.com</a><br />
                  <strong>Postal Address:</strong> Next Vision Creators, Main GT Road, near Taxi Stand, Kamoke, District Gujranwala, Punjab, Pakistan
                </p>
              </section>
            </article>
          </div>

          {/* Table of Contents Sidebar */}
          <div className="col-lg-4">
            <aside className="legal-sidebar sticky-top" style={{ top: '100px' }}>
              <div className="legal-nav-card p-4 rounded-3">
                <h5 className="mb-3">Table of Contents</h5>
                <nav className="nav flex-column legal-toc">
                  <a className="nav-link" href="#introduction">1. Introduction &amp; Controller</a>
                  <a className="nav-link" href="#data-collected">2. Data We Collect</a>
                  <a className="nav-link" href="#legal-basis">3. Lawful Bases</a>
                  <a className="nav-link" href="#third-party">4. Third-Party Processors</a>
                  <a className="nav-link" href="#retention">5. Data Retention &amp; Security</a>
                  <a className="nav-link" href="#minors">6. Protection of Minors</a>
                  <a className="nav-link" href="#user-rights">7. Your Statutory Rights</a>
                  <a className="nav-link text-danger" href="#data-deletion-request">8. Request Data Deletion</a>
                  <a className="nav-link" href="#contact-us">9. Contact Information</a>
                </nav>

                <hr className="my-3 opacity-25" />
                <div className="legal-links-bundle">
                  <p className="small text-muted mb-2">Related Legal Documents:</p>
                  <ul className="list-unstyled small mb-0">
                    <li className="mb-1"><Link to="/terms"><i className="fas fa-file-contract me-2" aria-hidden="true"></i>Terms of Service</Link></li>
                    <li className="mb-1"><Link to="/refund-policy"><i className="fas fa-undo-alt me-2" aria-hidden="true"></i>Refund Policy</Link></li>
                    <li className="mb-1"><Link to="/cookie-policy"><i className="fas fa-cookie-bite me-2" aria-hidden="true"></i>Cookie Policy</Link></li>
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
