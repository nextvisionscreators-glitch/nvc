import React from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../lib/useSeo';
import Footer from '../components/Footer';
import '../styles/legal.css';

export default function LegalAttributions() {
  useSeo({
    title: 'Licenses & Legal Attributions | Next Vision Creators',
    description: 'Review open source licenses, font credits, and intellectual property attributions for Next Vision Creators.',
    siteName: 'Next Vision Creators',
  });

  return (
    <div className="legal-page-wrapper">
      <div className="container py-5" style={{ paddingTop: '130px' }}>
        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active" aria-current="page">Licenses &amp; Attributions</li>
          </ol>
        </nav>

        <header className="legal-header mb-5">
          <div className="badge-compliance mb-3">
            <i className="fas fa-certificate me-1" aria-hidden="true"></i> Open Source &amp; IP Compliance
          </div>
          <h1 className="legal-title">Licenses &amp; Attributions</h1>
          <p className="legal-meta">
            <span><strong>Entity:</strong> Next Vision Creators</span> &bull; 
            <span><strong>Status:</strong> Verified &amp; Compliant</span>
          </p>
        </header>

        <div className="row g-5">
          <div className="col-lg-8">
            <article className="legal-article">
              <section id="fonts" className="legal-section">
                <h2>1. Typography &amp; Font Licenses</h2>
                <p>
                  Next Vision Creators utilizes open-source typography hosted through Google Fonts, licensed under the 
                  prestigious <strong>SIL Open Font License (OFL), Version 1.1</strong>:
                </p>
                <ul>
                  <li>
                    <strong>Inter:</strong> Designed by Rasmus Andersson. Licensed under SIL Open Font License 1.1. 
                    Used for primary body text, numerical readouts, and UI buttons.
                  </li>
                  <li>
                    <strong>Outfit:</strong> Designed by Rodrigo Fuenzalida. Licensed under SIL Open Font License 1.1. 
                    Used for display headlines, section banners, and logo brand elements.
                  </li>
                </ul>
              </section>

              <section id="icons" className="legal-section">
                <h2>2. Iconography</h2>
                <p>
                  Our visual icon system is powered by <strong>Font Awesome Free (v6 / v7)</strong>:
                </p>
                <ul>
                  <li><strong>Icons:</strong> Licensed under the <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">Creative Commons Attribution 4.0 International (CC BY 4.0)</a> license.</li>
                  <li><strong>Font Files:</strong> Licensed under the <a href="https://scripts.sil.org/OFL" target="_blank" rel="noopener noreferrer">SIL Open Font License 1.1</a>.</li>
                  <li><strong>Code / Integration:</strong> Licensed under the MIT License. Copyright Fonticons, Inc.</li>
                </ul>
              </section>

              <section id="imagery" className="legal-section">
                <h2>3. Photography &amp; Creative Media</h2>
                <p>
                  Visual media displayed across our educational catalog and demonstrative mockups adhere to strict licensing:
                </p>
                <ul>
                  <li>
                    <strong>Unsplash Media:</strong> High-resolution background photography is licensed under the 
                    <a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer"> Unsplash License</a> 
                    (free commercial and non-commercial use, no attribution required).
                  </li>
                  <li>
                    <strong>Proprietary Client Assets:</strong> Case study reels, branded merchandise photos, and client video cutdowns 
                    are original proprietary creations of Next Vision Creators or displayed with explicit client authorization.
                  </li>
                </ul>
              </section>

              <section id="software" className="legal-section">
                <h2>4. Open Source Software Libraries</h2>
                <p>
                  Our frontend and backend architectures are constructed on leading open-source software libraries under the MIT and ISC licenses:
                </p>
                <ul>
                  <li><strong>React &amp; React DOM:</strong> Copyright &copy; Meta Platforms, Inc. (MIT License)</li>
                  <li><strong>React Router:</strong> Copyright &copy; Remix Software Inc. (MIT License)</li>
                  <li><strong>Express &amp; Helmet:</strong> Strong security middleware and routing under the MIT License.</li>
                  <li><strong>SQLite:</strong> Dedicated local database in the Public Domain.</li>
                  <li><strong>Zod:</strong> Schema declaration and validation library under the MIT License.</li>
                </ul>
              </section>
            </article>
          </div>

          <div className="col-lg-4">
            <aside className="legal-sidebar sticky-top" style={{ top: '100px' }}>
              <div className="legal-nav-card p-4 rounded-3">
                <h5 className="mb-3">Quick Navigation</h5>
                <nav className="nav flex-column legal-toc">
                  <a className="nav-link" href="#fonts">1. Typography &amp; Fonts</a>
                  <a className="nav-link" href="#icons">2. Iconography</a>
                  <a className="nav-link" href="#imagery">3. Media &amp; Photography</a>
                  <a className="nav-link" href="#software">4. Software Libraries</a>
                </nav>

                <hr className="my-3 opacity-25" />
                <div className="legal-links-bundle">
                  <p className="small text-muted mb-2">Related Legal Documents:</p>
                  <ul className="list-unstyled small mb-0">
                    <li className="mb-1"><Link to="/privacy"><i className="fas fa-user-shield me-2" aria-hidden="true"></i>Privacy Policy</Link></li>
                    <li className="mb-1"><Link to="/terms"><i className="fas fa-file-contract me-2" aria-hidden="true"></i>Terms of Service</Link></li>
                    <li className="mb-1"><Link to="/refund-policy"><i className="fas fa-undo-alt me-2" aria-hidden="true"></i>Refund Policy</Link></li>
                    <li><Link to="/cookie-policy"><i className="fas fa-cookie-bite me-2" aria-hidden="true"></i>Cookie Policy</Link></li>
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
