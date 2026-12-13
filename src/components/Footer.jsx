import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCms } from '../data/CmsContext';

export default function Footer({ onNavigate }) {
  const { data, source } = useCms();
  const { general = {}, socials = {} } = data || {};

  const navigate = useNavigate();

  const handleLinkClick = (e, id) => {
    e.preventDefault();
    if (typeof onNavigate === 'function') {
      onNavigate(id);
      return;
    }
    navigate('/');
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCookiePreferences = (e) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent('nvc:open-cookie-banner'));
  };

  const renderLogo = () => {
    if (general.logoType === 'image') {
      return (
        <span className="nvc-logo-plate nvc-logo-plate-lg">
          <img 
            src={general.logoImage || '/images/logo.webp'} 
            alt="Next Vision Creators Official Brand Logo" 
            width="130"
            height="34"
          />
        </span>
      );
    }
    return (
      <div className="d-flex align-items-center gap-2">
        <i className={general.logoIcon || 'fas fa-eye text-danger'} aria-hidden="true" />
        <span className="fw-bold">{general.footerLogoText || 'Next Vision Creators'}</span>
      </div>
    );
  };

  return (
    <footer className="site-footer" aria-label="Site Footer">
      {/* Laser Top Glow Accent */}
      <div className="footer-laser-accent" aria-hidden="true" />

      <div className="container">
        {/* Top Callout / Next Project Banner */}
        <div className="footer-pre-banner mb-5 p-3 p-md-4">
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <span className="footer-pill-tag">
                <i className="fas fa-sparkles me-1" aria-hidden="true" />
                Let's Build Something Iconic
              </span>
              <h3 className="footer-banner-title mt-2 mb-2">
                Ready to elevate your brand's digital presence?
              </h3>
              <p className="footer-banner-desc mb-0">
                Partner with Pakistan's premier video production, YouTube automation, and creative training powerhouse.
              </p>
            </div>
            <div className="col-lg-5 footer-banner-actions">
              <Link to="/booking" className="btn-primary-custom">
                <i className="fas fa-calendar-check" aria-hidden="true" />
                Book Strategy Call
              </Link>
              <Link to="/estimate" className="btn-custom footer-estimate-btn">
                <i className="fas fa-calculator" aria-hidden="true" />
                Cost Estimator
              </Link>
            </div>
          </div>
        </div>

        {/* Main 4-Column Footer */}
        <div className="row g-4 g-lg-5 pb-5">
          {/* Col 1: Brand & Identity */}
          <div className="col-lg-4 col-md-6">
            <div className="footer-brand mb-3">
              {renderLogo()}
            </div>
            <div className="footer-studio-badge mb-3">
              <span className="live-status-dot" />
              <span>Studio Open Now &bull; PKT Business Hours</span>
            </div>
            <p className="footer-text mb-4">
              <strong>Next Vision Creators (NVC)</strong> is an international creative digital media agency and training institute. Specializing in high-retention 4K/8K video post-production, branding, digital marketing, corporate merchandise, and hands-on creator bootcamps.
            </p>

            {/* Direct Contact Points */}
            <div className="footer-contact-stack mb-4">
              <div className="footer-contact-row">
                <i className="fas fa-map-marker-alt text-danger" aria-hidden="true" />
                <span>Main GT Road, near Taxi Stand, Kamoke, Gujranwala, Punjab, Pakistan</span>
              </div>
              <div className="footer-contact-row">
                <i className="fas fa-phone-alt text-success" aria-hidden="true" />
                <a href="tel:+923316996815" className="footer-meta-link">+92 331 6996815</a>
              </div>
              <div className="footer-contact-row">
                <i className="fab fa-whatsapp text-success" aria-hidden="true" />
                <a
                  href={`https://wa.me/${(general.whatsapp || '923316996815').replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-meta-link"
                >
                  WhatsApp: +92 331 6996815
                </a>
              </div>
              <div className="footer-contact-row">
                <i className="fas fa-envelope text-info" aria-hidden="true" />
                <a href="mailto:nextvisionscreators@gmail.com" className="footer-meta-link">nextvisionscreators@gmail.com</a>
              </div>
              <div className="footer-contact-row">
                <i className="fas fa-clock text-warning" aria-hidden="true" />
                <span>Mon – Fri: 9:00 AM – 6:00 PM PKT | Sat: 10:00 AM – 4:00 PM PKT</span>
              </div>
            </div>

            {/* Social Icons aligned cleanly */}
            <div className="footer-social-wrapper" aria-label="Official Social Channels">
              {socials.youtube && socials.youtube !== '#' && (
                <a href={socials.youtube} aria-label="YouTube" target="_blank" rel="noopener noreferrer" className="footer-social-btn yt">
                  <i className="fab fa-youtube" aria-hidden="true" />
                </a>
              )}
              {socials.instagram && socials.instagram !== '#' && (
                <a href={socials.instagram} aria-label="Instagram" target="_blank" rel="noopener noreferrer" className="footer-social-btn ig">
                  <i className="fab fa-instagram" aria-hidden="true" />
                </a>
              )}
              {socials.facebook && socials.facebook !== '#' && (
                <a href={socials.facebook} aria-label="Facebook" target="_blank" rel="noopener noreferrer" className="footer-social-btn fb">
                  <i className="fab fa-facebook-f" aria-hidden="true" />
                </a>
              )}
              {socials.tiktok && socials.tiktok !== '#' && (
                <a href={socials.tiktok} aria-label="TikTok" target="_blank" rel="noopener noreferrer" className="footer-social-btn tt">
                  <i className="fab fa-tiktok" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {/* Col 2: Navigation */}
          <div className="col-lg-2 col-md-6 footer-links">
            <h5 className="footer-col-heading">Navigation</h5>
            <ul className="list-unstyled">
              <li><a href="#home" onClick={(e) => handleLinkClick(e, 'home')}><i className="fas fa-chevron-right me-2 text-danger" />Home</a></li>
              <li><a href="#about" onClick={(e) => handleLinkClick(e, 'about')}><i className="fas fa-chevron-right me-2 text-danger" />About Us</a></li>
              <li><a href="#services" onClick={(e) => handleLinkClick(e, 'services')}><i className="fas fa-chevron-right me-2 text-danger" />Services</a></li>
              <li><a href="#courses" onClick={(e) => handleLinkClick(e, 'courses')}><i className="fas fa-chevron-right me-2 text-danger" />Courses</a></li>
              <li><a href="#pricing" onClick={(e) => handleLinkClick(e, 'pricing')}><i className="fas fa-chevron-right me-2 text-danger" />Pricing</a></li>
              <li><Link to="/case-studies"><i className="fas fa-chevron-right me-2 text-danger" />Case Studies</Link></li>
              <li><Link to="/team"><i className="fas fa-chevron-right me-2 text-danger" />Our Team</Link></li>
              <li><Link to="/blog"><i className="fas fa-chevron-right me-2 text-danger" />Industry Blog</Link></li>
              <li><a href="#faq" onClick={(e) => handleLinkClick(e, 'faq')}><i className="fas fa-chevron-right me-2 text-danger" />Knowledge FAQ</a></li>
            </ul>
          </div>

          {/* Col 3: Services & Portals */}
          <div className="col-lg-3 col-md-6 footer-links">
            <h5 className="footer-col-heading">Solutions</h5>
            <ul className="list-unstyled">
              <li><a href="#services" onClick={(e) => handleLinkClick(e, 'services')}>Video Post-Production (4K/8K)</a></li>
              <li><a href="#services" onClick={(e) => handleLinkClick(e, 'services')}>YouTube Automation &amp; Shorts</a></li>
              <li><a href="#services" onClick={(e) => handleLinkClick(e, 'services')}>Brand Identity &amp; 3D Design</a></li>
              <li><a href="#services" onClick={(e) => handleLinkClick(e, 'services')}>Performance Digital Marketing</a></li>
              <li>
                <Link to="/services/business-management-systems" className="d-inline-flex align-items-center gap-2">
                  <span>Business Management Systems (BMS)</span>
                  <span className="badge-new-pill" style={{ background: '#2b6bf3' }}>HOT</span>
                </Link>
              </li>
              <li>
                <Link to="/services/branded-merchandise" className="d-inline-flex align-items-center gap-2">
                  <span>Branded Merchandise</span>
                  <span className="badge-new-pill">NEW</span>
                </Link>
              </li>
              {source === 'server' && <><li className="mt-3 pt-3 border-top border-secondary border-opacity-25">
                <a href="/portal/client" className="footer-portal-link client">
                  <i className="fas fa-user-shield me-2" aria-hidden="true" />
                  <span>Client Tracking Portal</span>
                </a>
              </li>
              <li>
                <a href="/portal/student" className="footer-portal-link student">
                  <i className="fas fa-graduation-cap me-2" aria-hidden="true" />
                  <span>Student Training Portal</span>
                </a>
              </li></>}
            </ul>
          </div>

          {/* Col 4: Trust, Security & Legal */}
          <div className="col-lg-3 col-md-6 footer-links">
            <h5 className="footer-col-heading">Security &amp; Trust</h5>
            
            {/* Trust Badges */}
            <div className="footer-trust-grid mb-3">
              <div className="footer-trust-pill">
                <i className="fas fa-lock text-success me-1" />
                <span>256-Bit SSL Encrypted</span>
              </div>
              <div className="footer-trust-pill">
                <i className="fas fa-shield-alt text-info me-1" />
                <span>GDPR &amp; CCPA Ready</span>
              </div>
              <div className="footer-trust-pill">
                <i className="fas fa-universal-access text-warning me-1" />
                <span>WCAG 2.1 AA Accessible</span>
              </div>
            </div>

            <ul className="list-unstyled small">
              <li><Link to="/privacy"><i className="fas fa-shield-alt me-1 text-muted" />Privacy Policy</Link></li>
              <li><Link to="/terms"><i className="fas fa-file-contract me-1 text-muted" />Terms of Service</Link></li>
              <li><Link to="/refund-policy"><i className="fas fa-undo-alt me-1 text-muted" />Refund Policy</Link></li>
              <li><Link to="/cookie-policy"><i className="fas fa-cookie-bite me-1 text-muted" />Cookie Policy</Link></li>
              <li>
                <a href="#cookie-preferences" onClick={openCookiePreferences} style={{ cursor: 'pointer' }}>
                  <i className="fas fa-sliders-h me-1 text-warning" />Cookie Preferences
                </a>
              </li>
              <li><Link to="/licenses"><i className="fas fa-certificate me-1 text-muted" />Licenses &amp; Attributions</Link></li>
              <li><Link to="/privacy#data-deletion-request" style={{ color: '#F0655F' }}><i className="fas fa-trash-alt me-1" />Data Deletion Request</Link></li>
              <li><a href="/unsubscribe" className="text-muted"><i className="fas fa-envelope-open me-1" />Email Unsubscribe</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Back To Top */}
        <div className="footer-bottom-bar pt-4 border-top border-secondary border-opacity-25 d-flex flex-column flex-md-row justify-content-between align-items-center gap-3">
          <div className="footer-bottom-text text-center text-md-start">
            <p className="mb-1 small text-muted">
              &copy; {new Date().getFullYear()} Next Vision Creators. All Rights Reserved. Registered in Pakistan.
            </p>
            <p className="mb-0 small text-muted" style={{ opacity: 0.8 }}>
              Crafted with precision &amp; passion for visionary creators and brands worldwide 🌐
            </p>
          </div>

          <button
            type="button"
            className="footer-back-to-top"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
          >
            <span>Back to Top</span>
            <i className="fas fa-arrow-up ms-2" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
