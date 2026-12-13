import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import '../styles/faq.css';

const FAQS_DATA = [
  {
    id: 'workflows',
    category: 'Video Production',
    tag: 'Post-Production',
    q: 'What video production and editing workflows does Next Vision Creators handle?',
    a: 'We manage full-cycle 4K and 8K post-production: YouTube long-form automation, viral short-form edits for Instagram Reels and TikTok, commercial brand films, motion graphics, sound design, DaVinci Resolve color grading, and VFX. Every project undergoes a rigorous multi-stage quality checklist before master export.',
  },
  {
    id: 'turnaround',
    category: 'Turnaround & Speed',
    tag: 'Turnaround',
    q: 'How fast is your project turnaround time?',
    a: 'For vertical shorts, TikToks, and Instagram Reels, our typical turnaround is 24 to 48 hours. Long-form YouTube automation and corporate brand films are delivered within 3 to 5 business days. Expedited 24-hour sprint options are available for time-sensitive product launches.',
  },
  {
    id: 'revisions',
    category: 'Turnaround & Speed',
    tag: 'Revisions & Review',
    q: 'How do revision cycles and client feedback work?',
    a: 'Every package includes structured revision rounds with frame-accurate timecode feedback via our Client Portal and Frame.io integration. You can click on the exact video frame, leave notes, and review updated revisions side-by-side without back-and-forth email chaos.',
  },
  {
    id: 'portal',
    category: 'Client Portal',
    tag: 'Milestone Tracking',
    q: 'How does the Client Tracking Portal work?',
    a: 'Every client receives a unique secure access code. Through your dedicated Client Portal, you can monitor real-time milestone progress, preview draft cuts, download high-resolution master assets (ProRes / H.265), review automated invoices, and communicate directly with your dedicated lead editor.',
  },
  {
    id: 'merchandise',
    category: 'Branded Merchandise',
    tag: 'Corporate Gifting',
    q: 'Can Next Vision Creators ship custom branded corporate merchandise internationally?',
    a: 'Yes! We design, manufacture, and deliver luxury corporate welcome kits, custom apparel, insulated drinkware, bespoke stationery, and premium tech gear worldwide. We support instant multi-currency quoting (PKR, GBP, USD, EUR) with full door-to-door courier tracking and volume discounts.',
  },
  {
    id: 'training',
    category: 'Creative Bootcamps',
    tag: 'Creative Institute',
    q: 'What training bootcamps are offered for students and creators?',
    a: 'Our Creative Training Institute offers comprehensive, hands-on masterclasses in Adobe Premiere Pro, After Effects, DaVinci Resolve Studio, Brand Identity Design, and YouTube Growth & Monetization Strategies. Students receive portfolio curation, real agency briefs, internship pathways, and verified certificates.',
  },
  {
    id: 'payments',
    category: 'Video Production',
    tag: 'Contracts & Billing',
    q: 'What payment methods, currencies, and contracts do you support?',
    a: 'We accept international bank wire transfers, Stripe credit/debit card payments, Payoneer, and local bank transfers. We support USD, GBP, EUR, AED, and PKR. All client engagements are backed by standardized service agreements and optional mutual Non-Disclosure Agreements (NDAs).',
  },
  {
    id: 'start-project',
    category: 'Getting Started',
    tag: 'Consultation',
    q: 'How do I start a project or schedule a strategy consultation?',
    a: 'You can use our instant Cost Estimator to calculate custom scopes, book a 1-on-1 strategy call through our Booking system, or chat directly with our creative team on WhatsApp (+92 331 6996815) or email (nextvisionscreators@gmail.com). We usually respond within 2 hours during business hours.',
  },
];

const CATEGORIES = [
  'All',
  'Video Production',
  'Turnaround & Speed',
  'Client Portal',
  'Branded Merchandise',
  'Creative Bootcamps',
];

export default function FaqSection() {
  const [openIdx, setOpenIdx] = useState(0); // open first question by default
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [helpfulFeedback, setHelpfulFeedback] = useState({});

  const toggle = (idx) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  const handleFeedback = (faqId, type) => {
    setHelpfulFeedback((prev) => ({
      ...prev,
      [faqId]: type,
    }));
  };

  // Filter FAQs based on active category & search query
  const filteredFaqs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return FAQS_DATA.filter((item) => {
      const matchesCategory =
        activeCategory === 'All' || item.category === activeCategory;
      const matchesSearch =
        !query ||
        item.q.toLowerCase().includes(query) ||
        item.a.toLowerCase().includes(query) ||
        item.tag.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  // Schema.org FAQPage structured data for Search Engines & AEO
  const faqSchema = useMemo(() => {
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS_DATA.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    };
  }, []);

  return (
    <section
      className="faq-modern-section"
      id="faq"
      aria-labelledby="faq-main-heading"
    >
      {/* Schema.org FAQ JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="container faq-container">
        {/* Section Header */}
        <div className="text-center mb-4">
          <div className="faq-badge">
            <span className="faq-badge-dot" aria-hidden="true" />
            <i className="fas fa-question-circle" aria-hidden="true" />
            <span>Knowledge Base &amp; FAQ</span>
          </div>
          <h2 id="faq-main-heading" className="faq-title">
            Frequently Asked <span className="faq-title-highlight">Questions</span>
          </h2>
          <p className="faq-subtitle">
            Direct, verified answers regarding our production pipeline, turnaround speeds, client tracking, and creative bootcamps.
          </p>
        </div>

        {/* Search & Category Filter Controls */}
        <div className="faq-controls">
          <div className="faq-search-wrapper">
            <i className="fas fa-search faq-search-icon" aria-hidden="true" />
            <input
              type="text"
              className="faq-search-input"
              placeholder="Search answers (e.g., turnaround, portal, 4K, merchandise)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search frequently asked questions"
            />
            {searchQuery && (
              <button
                type="button"
                className="faq-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
              >
                <i className="fas fa-times" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="faq-category-pills" role="tablist" aria-label="Filter FAQ categories">
            {CATEGORIES.map((cat) => {
              const count =
                cat === 'All'
                  ? FAQS_DATA.length
                  : FAQS_DATA.filter((f) => f.category === cat).length;
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`faq-pill-btn ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    setActiveCategory(cat);
                    setOpenIdx(0); // reset open to first matching
                  }}
                >
                  <span>{cat}</span>
                  <span className="faq-pill-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* FAQ Accordion List */}
        <div className="row justify-content-center">
          <div className="col-lg-10 col-xl-9">
            {filteredFaqs.length === 0 ? (
              <div className="faq-empty-state">
                <i className="fas fa-search faq-empty-icon" aria-hidden="true" />
                <h3 className="faq-empty-title">No matching questions found</h3>
                <p className="faq-empty-desc">
                  We couldn't find an answer matching "{searchQuery}". You can ask us directly anytime.
                </p>
                <button
                  type="button"
                  className="btn-primary-custom"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('All');
                  }}
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div
                className="faq-accordion-list"
                role="region"
                aria-label="Frequently Asked Questions Accordion"
              >
                {filteredFaqs.map((faq, idx) => {
                  const isOpen = openIdx === idx;
                  const feedback = helpfulFeedback[faq.id];

                  return (
                    <div
                      key={faq.id || idx}
                      className={`faq-card-item ${isOpen ? 'is-open' : ''}`}
                    >
                      <button
                        type="button"
                        className="faq-card-header"
                        onClick={() => toggle(idx)}
                        aria-expanded={isOpen}
                        aria-controls={`faq-answer-${faq.id || idx}`}
                        id={`faq-header-${faq.id || idx}`}
                      >
                        <div className="faq-question-wrap">
                          <span className="faq-category-tag">{faq.tag}</span>
                          <span className="faq-question-text">{faq.q}</span>
                        </div>
                        <div className="faq-toggle-icon" aria-hidden="true">
                          <i className="fas fa-chevron-down" />
                        </div>
                      </button>

                      {isOpen && (
                        <div
                          id={`faq-answer-${faq.id || idx}`}
                          role="region"
                          aria-labelledby={`faq-header-${faq.id || idx}`}
                          className="faq-card-body"
                        >
                          <div className="faq-answer-divider" />
                          <p className="faq-answer-text">{faq.a}</p>

                          <div className="faq-answer-footer">
                            <div className="faq-feedback-group">
                              <span>Was this helpful?</span>
                              <button
                                type="button"
                                className={`faq-feedback-btn ${feedback === 'yes' ? 'active' : ''}`}
                                onClick={() => handleFeedback(faq.id, 'yes')}
                                aria-label="Mark answer as helpful"
                              >
                                <i className="fas fa-thumbs-up" aria-hidden="true" /> Yes
                              </button>
                              <button
                                type="button"
                                className={`faq-feedback-btn ${feedback === 'no' ? 'active' : ''}`}
                                onClick={() => handleFeedback(faq.id, 'no')}
                                aria-label="Mark answer as not helpful"
                              >
                                <i className="fas fa-thumbs-down" aria-hidden="true" /> No
                              </button>
                            </div>

                            <a
                              href="https://wa.me/923316996815?text=Hello%2C%20I%20have%20a%20question%20about%20your%20services"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="faq-share-link"
                            >
                              <i className="fab fa-whatsapp" aria-hidden="true" /> Ask Editor
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bottom Help Card Callout */}
            <div className="faq-help-card">
              <div className="row align-items-center">
                <div className="col-md-8 faq-help-content">
                  <div className="faq-help-icon-wrap" aria-hidden="true">
                    <i className="fas fa-headset" />
                  </div>
                  <h3 className="faq-help-title">Still have questions?</h3>
                  <p className="faq-help-desc">
                    Can't find the exact answer you're looking for? Speak directly with our creative directors or book a free discovery call.
                  </p>
                  <div className="faq-help-buttons">
                    <a
                      href="https://wa.me/923316996815?text=Hi%20Next%20Vision%20Creators%2C%20I%27d%20like%20to%20discuss%20a%20project"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="faq-btn-whatsapp"
                    >
                      <i className="fab fa-whatsapp" aria-hidden="true" /> Chat on WhatsApp
                    </a>
                    <Link to="/booking" className="faq-btn-consult">
                      <i className="fas fa-calendar-alt" aria-hidden="true" /> Book 1-on-1 Strategy Call
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
