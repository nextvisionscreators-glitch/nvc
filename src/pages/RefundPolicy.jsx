import React from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../lib/useSeo';
import Footer from '../components/Footer';
import '../styles/legal.css';

export default function RefundPolicy() {
  useSeo({
    title: 'Refund & Cancellation Policy | Next Vision Creators',
    description: 'Review the refund, revision, and cancellation policy for Next Vision Creators agency services, courses, and merchandise.',
    siteName: 'Next Vision Creators',
  });

  return (
    <div className="legal-page-wrapper">
      <div className="container py-5" style={{ paddingTop: '130px' }}>
        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active" aria-current="page">Refund Policy</li>
          </ol>
        </nav>

        <header className="legal-header mb-5">
          <div className="badge-compliance mb-3">
            <i className="fas fa-hand-holding-usd me-1" aria-hidden="true"></i> Transparent Terms
          </div>
          <h1 className="legal-title">Refund &amp; Cancellation Policy</h1>
          <p className="legal-meta">
            <span><strong>Effective Date:</strong> January 1, 2025</span> &bull; 
            <span><strong>Last Updated:</strong> October 15, 2026</span> &bull; 
            <span><strong>Entity:</strong> Next Vision Creators</span>
          </p>
        </header>

        <div className="row g-5">
          <div className="col-lg-8">
            <article className="legal-article">
              <section id="overview" className="legal-section">
                <h2>1. Policy Overview</h2>
                <p>
                  At <strong>Next Vision Creators</strong>, we pride ourselves on exceptional creative delivery, 
                  uncompromising production quality, and client satisfaction. We believe in clear, fair, and 
                  transparent commercial policies with <strong>zero hidden fees or traps</strong>.
                </p>
                <p>
                  Because our offerings encompass digital creative services, personalized education bootcamps, 
                  and bespoke branded merchandise, specific conditions apply to each category as detailed below.
                </p>
              </section>

              <section id="agency-services" className="legal-section">
                <h2>2. Creative Agency Services (Video Editing, Design &amp; Marketing)</h2>
                <p>
                  Creative media production requires significant dedicated creator hours, computing rendering power, 
                  and upfront storyboard scheduling.
                </p>
                <ul>
                  <li>
                    <strong>Pre-Kickoff Cancellation:</strong> If a client cancels a contracted service before our creative team 
                    initiates pre-production or storyboarding (within 24 hours of agreement), the deposit is refunded 
                    at 100% minus third-party banking/merchant transaction fees.
                  </li>
                  <li>
                    <strong>Work In Progress &amp; Mobilization Deposits:</strong> Once production has commenced, the 50% mobilization 
                    deposit is non-refundable, as it covers creator time and asset licensing already incurred.
                  </li>
                  <li>
                    <strong>Unsatisfied Deliverable &amp; Revision Guarantee:</strong> If an initial draft does not meet expectations, 
                    we provide <strong>two (2) included revision rounds</strong> to align with the agreed brief. If the project is terminated 
                    prior to final deliverable handover, billing is reconciled pro-rata based strictly on delivered milestones.
                  </li>
                </ul>
              </section>

              <section id="training-courses" className="legal-section">
                <h2>3. Professional Training Courses &amp; Bootcamps</h2>
                <p>
                  For students enrolling in Video Editing, Graphic Design, SEO, or Digital Marketing masterclasses:
                </p>
                <ul>
                  <li>
                    <strong>Early Cancellation:</strong> 100% full refund if cancellation is requested at least 
                    <strong>48 hours prior</strong> to the published course commencement date.
                  </li>
                  <li>
                    <strong>First-Week Guarantee:</strong> If a student attends the first session and feels the course does not 
                    meet their learning objectives, they may request a <strong>50% refund</strong> within 7 calendar days 
                    of the course start date.
                  </li>
                  <li>
                    <strong>Subsequent Sessions:</strong> No refunds are granted once more than 25% of class curriculum 
                    or course modules have been delivered.
                  </li>
                </ul>
              </section>

              <section id="branded-merchandise" className="legal-section">
                <h2>4. Branded Merchandise &amp; Custom Gifts</h2>
                <p>
                  Branded apparel, corporate gift boxes, and custom merchandise are fabricated strictly to client specifications:
                </p>
                <ul>
                  <li>
                    <strong>Custom-Printed Orders:</strong> Once physical proofing is approved and manufacturing begins, 
                    custom branded items cannot be cancelled or refunded due to personalized customization.
                  </li>
                  <li>
                    <strong>Defective or Damaged Shipments:</strong> If merchandise arrives damaged, misprinted, or defective, 
                    notify us within <strong>7 calendar days</strong> of receipt with photographic evidence. We will promptly 
                    manufacture and dispatch a 100% free replacement or issue a full refund for the affected units.
                  </li>
                </ul>
              </section>

              <section id="process" className="legal-section">
                <h2>5. Refund Request Process &amp; Timelines</h2>
                <p>To initiate a refund or cancellation review:</p>
                <ol>
                  <li>Email your request to <a href="mailto:nextvisionscreators@gmail.com">nextvisionscreators@gmail.com</a> with subject line <em>"Refund Request - [Invoice / Order Number]"</em>.</li>
                  <li>Provide your full legal name, project/course reference, and the rationale for the request.</li>
                  <li>Our finance department reviews requests within three (3) business days.</li>
                  <li>Approved refunds are processed to your original payment method or designated Pakistani bank account within <strong>5 to 10 business days</strong>.</li>
                </ol>
              </section>
            </article>
          </div>

          <div className="col-lg-4">
            <aside className="legal-sidebar sticky-top" style={{ top: '100px' }}>
              <div className="legal-nav-card p-4 rounded-3">
                <h5 className="mb-3">Table of Contents</h5>
                <nav className="nav flex-column legal-toc">
                  <a className="nav-link" href="#overview">1. Policy Overview</a>
                  <a className="nav-link" href="#agency-services">2. Agency Services</a>
                  <a className="nav-link" href="#training-courses">3. Training Courses</a>
                  <a className="nav-link" href="#branded-merchandise">4. Branded Merchandise</a>
                  <a className="nav-link" href="#process">5. Refund Request Process</a>
                </nav>

                <hr className="my-3 opacity-25" />
                <div className="legal-links-bundle">
                  <p className="small text-muted mb-2">Related Legal Documents:</p>
                  <ul className="list-unstyled small mb-0">
                    <li className="mb-1"><Link to="/privacy"><i className="fas fa-user-shield me-2" aria-hidden="true"></i>Privacy Policy</Link></li>
                    <li className="mb-1"><Link to="/terms"><i className="fas fa-file-contract me-2" aria-hidden="true"></i>Terms of Service</Link></li>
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
