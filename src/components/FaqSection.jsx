import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import '../styles/faq.css';

const FAQS_DATA = [
  {
    id: 'workflows',
    category: 'Video Production',
    tag: 'Post-Production',
    q: 'What video production and editing workflows does Next Vision Creators handle?',
    a: 'We edit long-form videos, reels, ads, and brand films. The workflow can include sound, colour, graphics, and delivery formats agreed in the project brief.',
  },
  {
    id: 'turnaround',
    category: 'Turnaround & Speed',
    tag: 'Turnaround',
    q: 'How fast is your project turnaround time?',
    a: 'Timing depends on footage, length, complexity, and the number of review rounds. We confirm the delivery schedule in the project proposal before work starts.',
  },
  {
    id: 'revisions',
    category: 'Turnaround & Speed',
    tag: 'Revisions & Review',
    q: 'How do revision cycles and client feedback work?',
    a: 'We share a draft for review and collect your notes in one agreed channel. The number of revision rounds and the final handover format are set out in your proposal.',
  },
  {
    id: 'merchandise',
    category: 'Branded Merchandise',
    tag: 'Corporate Gifting',
    q: 'Can Next Vision Creators ship custom branded corporate merchandise internationally?',
    a: 'We offer branded welcome kits, apparel, drinkware, stationery, and tech accessories. Catalog estimates use EUR as the base currency and can be viewed in USD or PKR. Shipping and bulk pricing are confirmed in your final quote.',
  },
  {
    id: 'training',
    category: 'Creative Bootcamps',
    tag: 'Creative Institute',
    q: 'What training bootcamps are offered for students and creators?',
    a: 'Explore practical courses in video editing, design, SEO, YouTube growth, digital marketing, social media, and freelancing. Contact us for the current schedule and enrollment details.',
  },
  {
    id: 'payments',
    category: 'Video Production',
    tag: 'Contracts & Billing',
    q: 'What payment methods, currencies, and contracts do you support?',
    a: 'Payment method, billing currency, and milestones are agreed in the project proposal. Contact the team for the available options for your location.',
  },
  {
    id: 'start-project',
    category: 'Getting Started',
    tag: 'Consultation',
    q: 'How do I start a project or schedule a strategy consultation?',
    a: 'Start with the Estimate form, book a call, or message us on WhatsApp or email. Tell us what you need and we will discuss the scope and next steps.',
  },
];

const CATEGORIES = [
  'All',
  'Video Production',
  'Turnaround & Speed',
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
            <span>Before We Start</span>
          </div>
          <h2 id="faq-main-heading" className="faq-title">
            Frequently Asked <span className="faq-title-highlight">Questions</span>
          </h2>
          <p className="faq-subtitle">
            Practical answers about projects, timelines, merchandise, and training.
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
