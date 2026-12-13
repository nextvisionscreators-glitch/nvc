import React from 'react';
import { Link } from 'react-router-dom';
import { useSeo } from '../lib/useSeo';
import Footer from '../components/Footer';
import '../styles/legal.css';

export default function TermsOfService() {
  useSeo({
    title: 'Terms of Service | Next Vision Creators',
    description: 'Read the Terms of Service governing client engagements, training courses, and media production with Next Vision Creators.',
    siteName: 'Next Vision Creators',
  });

  return (
    <div className="legal-page-wrapper">
      <div className="container py-5" style={{ paddingTop: '130px' }}>
        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active" aria-current="page">Terms of Service</li>
          </ol>
        </nav>

        <header className="legal-header mb-5">
          <div className="badge-compliance mb-3">
            <i className="fas fa-file-signature me-1" aria-hidden="true"></i> Legal Agreement
          </div>
          <h1 className="legal-title">Terms of Service</h1>
          <p className="legal-meta">
            <span><strong>Effective Date:</strong> January 1, 2025</span> &bull; 
            <span><strong>Last Updated:</strong> October 15, 2026</span> &bull; 
            <span><strong>Governing Law:</strong> Pakistan</span>
          </p>
        </header>

        <div className="row g-5">
          <div className="col-lg-8">
            <article className="legal-article">
              <section id="agreement" className="legal-section">
                <h2>1. Agreement to Terms</h2>
                <p>
                  These Terms of Service ("Terms") constitute a legally binding agreement between you 
                  (whether personally or on behalf of an entity, "Client", "Student", or "You") and 
                  <strong> Next Vision Creators</strong> ("NVC", "we", "us", or "our"). 
                  By accessing our website, contracting our creative agency services, registering for courses, 
                  or ordering branded merchandise, you agree to be bound by these Terms in full.
                </p>
              </section>

              <section id="services-scope" className="legal-section">
                <h2>2. Scope of Agency Services</h2>
                <p>
                  Next Vision Creators provides professional digital media production, creative branding, 
                  online skill training, and promotional merchandise:
                </p>
                <ul>
                  <li><strong>Digital Media Production:</strong> Video editing, post-production audio, visual effects, and graphic design assets.</li>
                  <li><strong>Marketing &amp; Channel Growth:</strong> Social media content strategy, YouTube channel management, and search engine optimization.</li>
                  <li><strong>Professional Training Courses:</strong> Hands-on skill bootcamps, masterclasses, and student mentorship programs.</li>
                  <li><strong>Branded Merchandise &amp; Gifts:</strong> Custom corporate apparel, promotional gift boxes, and branded physical merchandise.</li>
                </ul>
              </section>

              <section id="client-obligations" className="legal-section">
                <h2>3. Client Responsibilities &amp; Content Warranty</h2>
                <p>
                  When providing raw footage, audio tracks, brand logos, or copy to NVC for project execution:
                </p>
                <ul>
                  <li>You represent and warrant that you own or possess valid commercial licenses for all raw assets supplied to us.</li>
                  <li>You agree not to submit any defamatory, infringing, unlawful, or sexually explicit content for editing or production.</li>
                  <li>You agree to indemnify and hold harmless Next Vision Creators against any third-party copyright or trademark infringement claims arising from client-provided materials.</li>
                </ul>
              </section>

              <section id="quotes-payments" className="legal-section">
                <h2>4. Estimates, Invoicing &amp; Payment Terms</h2>
                <p>
                  We operate with transparent pricing and strict anti-hidden-fee guarantees:
                </p>
                <ul>
                  <li><strong>Advance Deposit:</strong> Standard bespoke projects require a 50% mobilization deposit before creative work commences, with the remainder payable upon final deliverable approval.</li>
                  <li><strong>Milestone Settlement:</strong> Invoices are issued electronically with unique verification identifiers and must be settled within the agreed due date.</li>
                  <li><strong>Late Payments:</strong> Overdue accounts exceeding 15 calendar days may result in temporary suspension of project milestones or withholding of source files until settled.</li>
                </ul>
              </section>

              <section id="intellectual-property" className="legal-section">
                <h2>5. Intellectual Property Rights &amp; Ownership</h2>
                <p>
                  <strong>Final Deliverables:</strong> Upon receipt of 100% complete payment, full commercial copyright and ownership 
                  of the approved final output files are transferred to the Client.
                </p>
                <p>
                  <strong>Portfolio Rights:</strong> Unless a formal Non-Disclosure Agreement (NDA) has been countersigned prior to project kickoff, 
                  Next Vision Creators reserves the non-exclusive right to display completed project highlights in its agency portfolio, 
                  case studies, and marketing reels for promotional purposes.
                </p>
              </section>

              <section id="revisions" className="legal-section">
                <h2>6. Revisions &amp; Approval Process</h2>
                <p>
                  Every fixed-scope package includes <strong>two (2) rounds of revisions</strong> within the agreed initial brief. 
                  Revision requests must be consolidated and submitted within seven (7) business days of draft delivery. 
                  Substantial alterations that deviate from the original project brief will be billed as a Change Order at our standard hourly rates.
                </p>
              </section>

              <section id="liability" className="legal-section">
                <h2>7. Limitation of Liability</h2>
                <p>
                  To the maximum extent permitted by applicable law, Next Vision Creators shall not be liable for any indirect, 
                  incidental, special, or consequential damages (including lost profits, platform account suspensions by third-party 
                  networks such as YouTube/Meta, or business interruption) arising from service delivery. Our total cumulative liability 
                  for any claim shall not exceed the total fees paid by the Client to NVC for the specific service in question.
                </p>
              </section>

              <section id="disputes" className="legal-section">
                <h2>8. Governing Law &amp; Dispute Resolution</h2>
                <p>
                  These Terms are governed by and construed in accordance with the laws of the <strong>Islamic Republic of Pakistan</strong>. 
                  Any dispute, controversy, or claim arising out of or relating to these Terms shall be settled amicably via mutual negotiation. 
                  If unresolved within 30 days, disputes shall be submitted to the exclusive jurisdiction of the competent courts in 
                  Gujranwala / Lahore, Pakistan.
                </p>
              </section>

              <section id="contact-legal" className="legal-section">
                <h2>9. Questions &amp; Legal Notices</h2>
                <p>
                  Please send formal legal correspondence to:
                </p>
                <div className="legal-callout">
                  <strong>Next Vision Creators Legal Department</strong><br />
                  Attn: Talal Ahmad<br />
                  Main GT Road, near Taxi Stand, Kamoke, District Gujranwala, Punjab, Pakistan<br />
                  Email: <a href="mailto:nextvisionscreators@gmail.com">nextvisionscreators@gmail.com</a><br />
                  Phone: +92 331 6996815
                </div>
              </section>
            </article>
          </div>

          <div className="col-lg-4">
            <aside className="legal-sidebar sticky-top" style={{ top: '100px' }}>
              <div className="legal-nav-card p-4 rounded-3">
                <h5 className="mb-3">Table of Contents</h5>
                <nav className="nav flex-column legal-toc">
                  <a className="nav-link" href="#agreement">1. Agreement to Terms</a>
                  <a className="nav-link" href="#services-scope">2. Scope of Services</a>
                  <a className="nav-link" href="#client-obligations">3. Client Responsibilities</a>
                  <a className="nav-link" href="#quotes-payments">4. Estimates &amp; Payments</a>
                  <a className="nav-link" href="#intellectual-property">5. Intellectual Property</a>
                  <a className="nav-link" href="#revisions">6. Revisions &amp; Approvals</a>
                  <a className="nav-link" href="#liability">7. Limitation of Liability</a>
                  <a className="nav-link" href="#disputes">8. Governing Law</a>
                  <a className="nav-link" href="#contact-legal">9. Contact &amp; Notices</a>
                </nav>

                <hr className="my-3 opacity-25" />
                <div className="legal-links-bundle">
                  <p className="small text-muted mb-2">Related Legal Documents:</p>
                  <ul className="list-unstyled small mb-0">
                    <li className="mb-1"><Link to="/privacy"><i className="fas fa-user-shield me-2" aria-hidden="true"></i>Privacy Policy</Link></li>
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
