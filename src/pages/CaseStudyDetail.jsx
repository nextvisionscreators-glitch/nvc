import PublicImage from '../components/PublicImage';
import React, { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCms } from '../data/CmsContext';
import Footer from '../components/Footer';

export default function CaseStudyDetail() {
  const { slug } = useParams();
  const { data } = useCms();
  const caseStudies = data?.caseStudies || [];
  const project = data?.portfolio?.find((item) => item.caseStudySlug === slug);
  const general = data?.general || {};
  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');

  const study = useMemo(() => {
    return caseStudies.find(
      (cs) => cs.slug === slug || cs.id?.toLowerCase() === slug?.toLowerCase()
    );
  }, [caseStudies, slug]);

  const otherStudies = useMemo(() => {
    return caseStudies
      .filter((cs) => cs.id !== study?.id && cs.slug !== slug && cs.is_published !== false)
      .slice(0, 2);
  }, [caseStudies, slug, study]);

  if (!study) {
    return (
      <div className="cs-page-wrapper d-flex align-items-center justify-content-center text-center p-4">
        <div>
          <h2 className="mb-3" style={{ color: 'var(--nvc-text)', fontWeight: 800 }}>Case Study Not Found</h2>
          <p className="text-secondary mb-4">The requested project study could not be found or has been moved.</p>
          <Link to="/case-studies" className="btn-primary-custom">
            ← Back to All Case Studies
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cs-page-wrapper">
      {/* Detail Hero Section */}
      <section className="cs-detail-hero">
        <div className="container" style={{ maxWidth: '1100px' }}>
          {/* Breadcrumbs */}
          <div className="cs-detail-breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/case-studies">Case Studies</Link>
            <span>/</span>
            <span style={{ color: 'var(--nvc-text)', fontWeight: 600 }}>{study.client_name}</span>
          </div>

          {/* Service & Meta tags */}
          <div className="d-flex align-items-center flex-wrap gap-2 mb-3">
            <span className="cs-category-badge">{study.service_category}</span>
            <span style={{ background: 'rgba(56, 189, 248, 0.12)', border: '1px solid rgba(56, 189, 248, 0.3)', color: '#38bdf8', padding: '4px 14px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700 }}>
              <i className="fas fa-check-circle me-1"></i> Verified Agency Case Study
            </span>
          </div>

          <div className="d-flex align-items-center flex-wrap gap-3 mb-3">
            {(project?.logo || study.logo_image) && (
              <span className="portfolio-software-logo">
                <img src={project?.logo || study.logo_image} alt="" />
              </span>
            )}
            <h1 className="cs-detail-title mb-0">{study.title}</h1>
          </div>
          <div className="cs-detail-client-tag">
            Client: {study.client_name} &bull; <span className="text-secondary" style={{ fontSize: '0.95rem' }}>{study.client_designation}</span>
          </div>

          <p style={{ color: 'var(--nvc-muted)', fontSize: '1.15rem', lineHeight: 1.7, maxWidth: '900px' }}>
            {study.summary}
          </p>

          {(project?.liveUrl || study.liveUrl) && (
            <div className="d-flex align-items-center gap-3 mt-4 flex-wrap">
              <a
                href={project?.liveUrl || study.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary-custom d-inline-flex align-items-center gap-2"
                style={{ textDecoration: 'none', padding: '0.75rem 1.75rem', borderRadius: '10px' }}
              >
                <i className="fas fa-external-link-alt" /> View Live Project
              </a>
              <span className="text-secondary small">
                <i className="fas fa-shield-alt text-success me-1" /> Active Production Client Workspace
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Main Study Content */}
      <section style={{ padding: '60px 0 100px' }}>
        <div className="container" style={{ maxWidth: '1100px' }}>
          {study.dashboard_image && (
            <div className="mb-5 rounded-4 overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(146, 178, 235, 0.15)', boxShadow: '0 20px 50px -15px rgba(0,0,0,0.5)' }}>
              <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom" style={{ borderColor: 'rgba(146, 178, 235, 0.1)', background: 'rgba(12, 27, 58, 0.6)' }}>
                <div className="d-flex align-items-center gap-2">
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#eab308', display: 'inline-block' }} />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
                  <span className="ms-2 small text-secondary font-monospace">{study.liveUrl || 'production.workspace'}</span>
                </div>
                {study.liveUrl && (
                  <a href={study.liveUrl} target="_blank" rel="noopener noreferrer" className="small text-info text-decoration-none">
                    Open in new tab <i className="fas fa-arrow-up-right-from-square ms-1" />
                  </a>
                )}
              </div>
              <PublicImage
                src={study.dashboard_image}
                alt={`${study.title} Interface Preview`}
                className="img-fluid w-100"
                style={{ maxHeight: '550px', objectFit: 'cover', objectPosition: 'top' }}
                loading="lazy"
              />
            </div>
          )}
          {(project?.description || project?.features?.length > 0) && (
            <div className="cs-highlight-item d-block mb-5">
              <h2 className="h4 mb-3">Project overview</h2>
              {project.description && <p>{project.description}</p>}
              {project.features?.length > 0 && (
                <ul className="mb-0">
                  {project.features.map((feature, index) => <li key={index}>{feature}</li>)}
                </ul>
              )}
            </div>
          )}
          {/* Problem vs. Solution Grid */}
          <div className="row g-4 mb-5">
            <div className="col-lg-6">
              <div className="cs-problem-card">
                <div className="cs-split-title-problem">
                  <i className="fas fa-exclamation-triangle"></i>
                  <span>The Challenge</span>
                </div>
                <p style={{ color: 'var(--nvc-text)', lineHeight: 1.65, fontSize: '0.96rem', margin: 0 }}>
                  {study.challenge_text}
                </p>
              </div>
            </div>

            <div className="col-lg-6">
              <div className="cs-solution-card">
                <div className="cs-split-title-solution">
                  <i className="fas fa-lightbulb"></i>
                  <span>The NVC Solution</span>
                </div>
                <p style={{ color: 'var(--nvc-text)', lineHeight: 1.65, fontSize: '0.96rem', margin: 0 }}>
                  {study.solution_text}
                </p>
              </div>
            </div>
          </div>

          {/* Before vs. After Metrics Table */}
          {study.metrics_before_after && study.metrics_before_after.length > 0 && (
            <div className="mb-5">
              <div className="d-flex align-items-center gap-2 mb-3">
                <i className="fas fa-chart-bar text-primary fs-5"></i>
                <h3 className="mb-0" style={{ fontWeight: 800, color: 'var(--nvc-text)' }}>Results: Before and After</h3>
              </div>

              <div className="cs-metric-table-wrap">
                <div className="cs-metric-row cs-metric-row-header">
                  <div>Growth Metric</div>
                  <div>Baseline (Before)</div>
                  <div>Achieved (After)</div>
                  <div>Net Growth</div>
                </div>

                {study.metrics_before_after.map((item, index) => {
                  const isNegative = item.growth_percentage?.startsWith('-');
                  return (
                    <div className="cs-metric-row" key={index}>
                      <div>
                        <strong className="d-block" style={{ color: 'var(--nvc-text)' }}>{item.metric_name}</strong>
                      </div>
                      <div style={{ color: '#94a3b8' }}>
                        <span className="d-md-none text-muted small d-block">Before:</span>
                        {item.before_val}
                      </div>
                      <div>
                        <span className="d-md-none text-muted small d-block">After:</span>
                        <strong style={{ color: '#38bdf8', fontSize: '1.05rem' }}>{item.after_val}</strong>
                      </div>
                      <div>
                        <span className={`cs-growth-pill ${isNegative ? 'negative' : ''}`}>
                          {item.growth_percentage}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Key Strategy Highlights / Operational Modules */}
          {study.strategy_highlights && study.strategy_highlights.length > 0 && (
            <div className="mb-5">
              <div className="d-flex align-items-center gap-2 mb-3">
                <i className="fas fa-cubes text-success fs-5"></i>
                <h3 className="mb-0" style={{ fontWeight: 800, color: 'var(--nvc-text)' }}>
                  {study.service_category === 'Business Management Systems' ? 'Key Modules & Operational Features' : 'Key Strategy Highlights'}
                </h3>
              </div>

              <div className="cs-highlights-grid">
                {study.strategy_highlights.map((point, index) => (
                  <div className="cs-highlight-item" key={index}>
                    <div className="cs-highlight-check">
                      <i className="fas fa-check"></i>
                    </div>
                    <div style={{ color: 'var(--nvc-text)', fontSize: '0.94rem', lineHeight: 1.55 }}>
                      {point}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Client Testimonial Block */}
          {study.testimonial_quote && (
            <div className="cs-testimonial-box">
              <i className="fas fa-quote-left cs-quote-icon"></i>
              <p className="cs-quote-text">"{study.testimonial_quote}"</p>
              <div className="cs-author-flex">
                <div className="cs-author-avatar">
                  {study.testimonial_author ? study.testimonial_author.charAt(0).toUpperCase() : 'C'}
                </div>
                <div>
                  <h5 className="mb-1" style={{ fontWeight: 700, color: 'var(--nvc-text)' }}>
                    {study.testimonial_author || study.client_name}
                  </h5>
                  <p className="text-secondary small mb-2">{study.client_designation || study.client_name}</p>
                  <div className="text-warning small" aria-label={`${study.testimonial_rating || 5} out of 5 stars`}>
                    {Array.from({ length: study.testimonial_rating || 5 }).map((_, i) => (
                      <i className="fas fa-star me-1" key={i}></i>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CTA Box */}
          <div className="cs-cta-panel">
            <span className="cs-hero-badge mb-3">
              <i className="fas fa-rocket"></i> Launch Your Project
            </span>
            <h2 style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.5rem)', fontWeight: 800, marginBottom: '14px' }}>
              Want to Achieve Similar Results for Your Business?
            </h2>
            <p style={{ color: 'var(--nvc-muted)', fontSize: '1.05rem', maxWidth: '650px', margin: '0 auto 28px' }}>
              Every brand has untargeted potential. Get a custom proposal and quote from Next Vision Creators today.
            </p>
            <div className="d-flex justify-content-center flex-wrap gap-3">
              <Link to="/estimate" className="btn-primary-custom">
                <i className="fas fa-calculator me-2"></i> Request Estimated Budget
              </Link>
              <a
                href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hello Next Vision Creators! I was reading your case study on "${study.title}" and would like to discuss a similar strategy for my business.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-custom"
              >
                <i className="fab fa-whatsapp text-success me-2"></i> WhatsApp Fast Inquiry
              </a>
            </div>
          </div>

          {/* Other Success Stories */}
          {otherStudies.length > 0 && (
            <div className="mt-5 pt-5 border-top border-secondary border-opacity-10">
              <div className="text-center mb-4">
                <span className="cs-hero-badge">
                  <i className="fas fa-folder-open"></i> More Results
                </span>
                <h3 style={{ fontWeight: 800, color: 'var(--nvc-text)' }}>Other Success Stories</h3>
              </div>

              <div className="row g-4">
                {otherStudies.map((other) => {
                  const bClass =
                    other.cover_gradient === 'emerald-dark'
                      ? 'cs-banner-emerald-dark'
                      : other.cover_gradient === 'indigo-cyan'
                      ? 'cs-banner-indigo-cyan'
                      : 'cs-banner-maroon-indigo';
                  return (
                    <div className="col-md-6" key={other.id}>
                      <div className="cs-card">
                        <div className={`cs-card-banner ${bClass}`}>
                          <span className="cs-category-badge">{other.service_category}</span>
                          <span style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>
                            {other.client_name}
                          </span>
                        </div>
                        <div className="cs-card-body">
                          <h4 className="cs-card-title">{other.title}</h4>
                          <p className="cs-card-summary">{other.summary}</p>
                          <Link to={`/case-studies/${other.slug}`} className="cs-card-link mt-auto">
                            Read Case Study <i className="fas fa-arrow-right"></i>
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
