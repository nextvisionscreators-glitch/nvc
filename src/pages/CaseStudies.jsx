import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCms } from '../data/CmsContext';
import Footer from '../components/Footer';
import { useSeo } from '../lib/useSeo';

const CATEGORIES = [
  'All',
  'Video Editing',
  'Graphic Design',
  'Digital Marketing & SEO',
  'YouTube Automation',
  'Business Management Systems',
  'E-Commerce'
];

export default function CaseStudies() {
  const { data } = useCms();

  useSeo({
    title: 'Case Studies',
    description: 'Real clients, real numbers, measurable impact. See how NVC scales brands.',
    siteName: 'Next Vision Creators',
  });
  const caseStudies = data?.caseStudies || [];
  const general = data?.general || {};
  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter and search
  const filteredStudies = useMemo(() => {
    return caseStudies.filter((study) => {
      // Must be published or default true
      if (study.is_published === false) return false;

      const matchesCat =
        selectedCategory === 'All' ||
        study.service_category?.toLowerCase() === selectedCategory.toLowerCase() ||
        (selectedCategory === 'E-Commerce' && study.service_category?.toLowerCase().includes('e-commerce'));

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        study.title?.toLowerCase().includes(query) ||
        study.client_name?.toLowerCase().includes(query) ||
        study.summary?.toLowerCase().includes(query) ||
        study.service_category?.toLowerCase().includes(query);

      return matchesCat && matchesSearch;
    }).sort((a, b) => Number(b.slug === 'pasban-bms-pmc') - Number(a.slug === 'pasban-bms-pmc'));
  }, [caseStudies, selectedCategory, searchQuery]);

  return (
    <div className="cs-page-wrapper">
      {/* 1. Hero Section with Metrics */}
      <section className="cs-hero-banner">
        <div className="container" style={{ maxWidth: '1240px' }}>
          <div className="text-center" style={{ maxWidth: '780px', margin: '0 auto' }}>
            <span className="cs-hero-badge">
              <i className="fas fa-chart-line"></i> Proven Results &amp; Case Studies
            </span>
            <h1 style={{
              fontSize: 'clamp(2.3rem, 5vw, 3.8rem)',
              fontWeight: 800,
              letterSpacing: '-0.5px',
              lineHeight: 1.15,
              marginBottom: '18px'
            }}>
              Real Clients. Real Numbers. <span style={{
                background: 'linear-gradient(135deg, var(--red-ink), var(--blue-ink))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>Measurable Impact.</span>
            </h1>
            <p style={{ color: 'var(--nvc-muted)', fontSize: '1.1rem', lineHeight: 1.65 }}>
              Explore how Next Vision Creators scales businesses, YouTube channels, and luxury brands with high-retention media, high-conversion ad funnels, and brand authority.
            </p>
          </div>

          {/* Achievement Metrics Grid */}
          <div className="cs-stats-grid">
            <div className="cs-stat-box">
              <div className="cs-stat-number">+380%</div>
              <div className="cs-stat-label">Average Client Revenue Growth</div>
            </div>
            <div className="cs-stat-box">
              <div className="cs-stat-number">4.8x</div>
              <div className="cs-stat-label">Average ROAS on Ad Campaigns</div>
            </div>
            <div className="cs-stat-box">
              <div className="cs-stat-number">500+</div>
              <div className="cs-stat-label">Projects &amp; Videos Delivered</div>
            </div>
            <div className="cs-stat-box">
              <div className="cs-stat-number">98%</div>
              <div className="cs-stat-label">Verified Client Satisfaction</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Filter, Search & Grid Section */}
      <section style={{ padding: '60px 0 100px' }}>
        <div className="container" style={{ maxWidth: '1240px' }}>
          {/* Controls Bar */}
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-5">
            {/* Category Pills */}
            <div className="cs-filter-bar">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  className={`cs-pill-btn ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="cs-search-wrapper">
              <i className="fas fa-search cs-search-icon"></i>
              <input
                type="text"
                className="cs-search-input"
                placeholder="Search case studies..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Case Studies Grid & Featured Story */}
          {filteredStudies.length === 0 ? (
            <div className="text-center py-5" style={{ padding: '60px 20px' }}>
              <i className="fas fa-search fa-3x mb-3" style={{ opacity: 0.4, color: 'var(--muted)' }}></i>
              <h3 style={{ color: 'var(--text)', fontWeight: 700 }}>No case studies found</h3>
              <p style={{ color: 'var(--muted)' }}>Try adjusting your search query or selected category filter.</p>
              <button
                className="btn-outline-custom mt-2"
                onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div>
              {/* Featured Visual Story Breakdown (when viewing All with no search) */}
              {selectedCategory === 'All' && !searchQuery.trim() && filteredStudies.length > 0 && (
                <div className="mb-5">
                  <div
                    style={{
                      background: 'var(--nvc-surface)',
                      border: '1px solid var(--nvc-line)',
                      borderRadius: '24px',
                      overflow: 'hidden',
                      boxShadow: '0 20px 48px rgba(0, 0, 0, 0.35)',
                    }}
                  >
                    <div
                      style={{
                        padding: 'clamp(1.5rem, 3.5vw, 2.5rem)',
                        background: 'linear-gradient(135deg, rgba(176, 26, 24, 0.25) 0%, rgba(12, 27, 58, 0.9) 100%)',
                        borderBottom: '1px solid var(--nvc-line)',
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                        <span className="cs-category-badge">{filteredStudies[0].service_category}</span>
                        <span style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.9)', fontWeight: 700 }}>
                          <i className="fas fa-landmark me-1 text-danger" /> {filteredStudies[0].client_name}
                        </span>
                      </div>
                      <h2 style={{ color: '#ffffff', fontWeight: 800, fontSize: 'clamp(1.6rem, 2.8vw, 2.4rem)', lineHeight: 1.25, marginBottom: '14px' }}>
                        {filteredStudies[0].title}
                      </h2>
                      <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '1.05rem', lineHeight: 1.6, maxWidth: '820px', margin: 0 }}>
                        {filteredStudies[0].summary}
                      </p>
                    </div>

                    <div style={{ padding: 'clamp(1.5rem, 3.5vw, 2.5rem)' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '28px' }}>
                        {(filteredStudies[0].metrics_before_after || []).map((m, mIdx) => (
                          <div
                            key={mIdx}
                            style={{
                              background: 'rgba(255,255,255,0.03)',
                              border: '1px solid var(--nvc-line)',
                              borderRadius: '14px',
                              padding: '16px',
                            }}
                          >
                            <div style={{ fontSize: '0.78rem', color: 'var(--nvc-muted)', fontWeight: 600, marginBottom: '6px' }}>
                              {m.metric_name}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                              <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.6rem', fontWeight: 800, color: 'var(--brand-cyan)' }}>
                                {m.after_val}
                              </span>
                              {m.growth_percentage && (
                                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#22c55e' }}>
                                  ({m.growth_percentage})
                                </span>
                              )}
                            </div>
                            {m.before_val && (
                              <div style={{ fontSize: '0.74rem', color: 'var(--nvc-muted)', marginTop: '4px' }}>
                                Baseline: {m.before_val}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                        <Link
                          to={`/case-studies/${filteredStudies[0].slug}`}
                          className="btn-primary-custom"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '12px 28px', borderRadius: '50px', fontWeight: 700, textDecoration: 'none' }}
                        >
                          <span>Explore In-Depth Case Study</span>
                          <i className="fas fa-arrow-right" aria-hidden="true" />
                        </Link>
                        <span style={{ fontSize: '0.84rem', color: 'var(--nvc-muted)', fontWeight: 600 }}>
                          <i className="fas fa-briefcase text-success me-2" /> Client Project Overview
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Grid of case studies */}
              <div className="row g-4">
                {(selectedCategory === 'All' && !searchQuery.trim() ? filteredStudies.slice(1) : filteredStudies).map((study) => {
                  const bannerClass =
                    study.cover_gradient === 'emerald-dark'
                      ? 'cs-banner-emerald-dark'
                      : study.cover_gradient === 'indigo-cyan'
                      ? 'cs-banner-indigo-cyan'
                      : 'cs-banner-maroon-indigo';

                  const topMetrics = (study.metrics_before_after || []).slice(0, 2);

                  return (
                    <div className="col-lg-6 col-md-12" key={study.id}>
                      <div className="cs-card">
                        {/* Gradient Header Banner */}
                        <div className={`cs-card-banner ${bannerClass}`}>
                          <span className="cs-category-badge">{study.service_category}</span>
                          <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>
                            <i className="fas fa-building me-1"></i> {study.client_name}
                          </span>
                        </div>

                        {/* Card Content */}
                        <div className="cs-card-body">
                          <div className="cs-card-client">{study.client_designation || study.client_name}</div>
                          <h3 className="cs-card-title">{study.title}</h3>
                          <p className="cs-card-summary">{study.summary}</p>

                          {/* Highlight Metrics */}
                          {topMetrics.length > 0 && (
                            <div className="cs-metrics-pill-row">
                              {topMetrics.map((m, idx) => (
                                <div className="cs-metric-mini-item" key={idx}>
                                  <div className="cs-metric-mini-val">{m.growth_percentage || m.after_val}</div>
                                  <div className="cs-metric-mini-label">{m.metric_name}</div>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="d-flex justify-content-between align-items-center mt-auto pt-2 border-top border-secondary border-opacity-10">
                            <Link to={`/case-studies/${study.slug}`} className="cs-card-link">
                              View Case Study <i className="fas fa-arrow-right"></i>
                            </Link>
                            <span style={{ fontSize: '0.78rem', color: 'var(--nvc-muted)' }}>
                              <i className="fas fa-check-circle text-success me-1"></i> Verified ROI
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom CTA Card */}
          <div className="cs-cta-panel">
            <span className="cs-hero-badge mb-3">
              <i className="fas fa-bolt"></i> Ready for Similar Growth?
            </span>
            <h2 style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', fontWeight: 800, marginBottom: '14px' }}>
              Want to Achieve Similar Results for Your Brand?
            </h2>
            <p style={{ color: 'var(--nvc-muted)', fontSize: '1.05rem', maxWidth: '600px', margin: '0 auto 28px' }}>
              Let our creative strategists and media production experts build a tailored growth blueprint for your company.
            </p>
            <div className="d-flex justify-content-center flex-wrap gap-3">
              <Link to="/estimate" className="btn-primary-custom">
                <i className="fas fa-calculator me-2"></i> Get Instant Budget Estimate
              </Link>
              <a
                href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent('Hello Next Vision Creators! I explored your case studies and would like to discuss a project for my business.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-custom"
              >
                <i className="fab fa-whatsapp text-success me-2"></i> Direct WhatsApp Chat
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
