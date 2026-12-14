import PublicImage from '../components/PublicImage';
import React, { useState } from 'react';
import PageHero from '../components/PageHero';
import { useCms } from '../data/CmsContext';
import Footer from '../components/Footer';
import { useSeo } from '../lib/useSeo';

const COURSE_METAS = {
  'Video Editing': {
    level: 'Intermediate to Pro',
    duration: '8 Weeks Intensive',
    tools: ['Premiere Pro', 'DaVinci Resolve', 'After Effects'],
    outcomes: [
      'Master 4K/8K timeline assembly & multi-cam syncing',
      'Professional color grading & cinematic sound design',
      'Deliver 3 client-ready portfolio pieces with mentor reviews',
    ],
  },
  'Graphic Designing': {
    level: 'Beginner to Advanced',
    duration: '6 Weeks Hands-on',
    tools: ['Figma', 'Photoshop', 'Illustrator'],
    outcomes: [
      'Comprehensive brand identity systems & vector logos',
      'Packaging, typography rules & marketing collateral',
      'Export production-ready print & digital assets',
    ],
  },
  'SEO & YouTube Growth': {
    level: 'Growth Mastery',
    duration: '4 Weeks Bootcamp',
    tools: ['TubeBuddy', 'vidiQ', 'Google Search Console'],
    outcomes: [
      'Algorithmic title, thumbnail & CTR optimization',
      'High-retention scripting & pacing frameworks',
      'Channel monetization & brand sponsorship pipelines',
    ],
  },
  'Digital Marketing': {
    level: 'Full-Funnel Strategy',
    duration: '6 Weeks Practical',
    tools: ['Meta Ads Manager', 'Google Ads', 'Analytics 4'],
    outcomes: [
      'High-ROAS campaign architecture & audience targeting',
      'Conversion landing page copywriting & A/B testing',
      'Automated lead generation & WhatsApp pre-screening',
    ],
  },
  'Social Media Management': {
    level: 'Brand & Community',
    duration: '4 Weeks Sprint',
    tools: ['Canva Pro', 'CapCut', 'Notion'],
    outcomes: [
      'Multi-channel content calendars & viral reel pacing',
      'Community management, influencer outreach & PR',
      'Social analytics reporting & brand authority growth',
    ],
  },
};

export default function CoursesPage() {
  const { data } = useCms();

  useSeo({
    title: 'Academy Courses | Next Vision Creators',
    description: 'Master creative skills with practical, hands-on training, 1-on-1 mentorship, and certified outcomes from industry professionals.',
    siteName: 'Next Vision Creators',
  });

  const { courses = [], general = {} } = data;
  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');
  const [selectedFilter, setSelectedFilter] = useState('All');

  const filteredCourses = courses.filter((crs) => {
    if (selectedFilter === 'All') return true;
    return crs.title.toLowerCase().includes(selectedFilter.toLowerCase());
  });

  return (
    <div className="page-shell">
      <PageHero
        eyebrow="NVC Creative Academy"
        title="Academy Courses"
        subtitle="Professional Skills &amp; Industry Bootcamps — Practical, project-based digital courses designed to take you from foundational basics to high-earning industry professional."
      />

      {/* Academy Platform Body */}
      <section style={{ padding: '60px 0 100px', background: 'transparent' }}>
        <div className="container">
          {/* 1. Academy Key Metrics Strip */}
          <div className="academy-stats-banner">
            <div className="academy-stat-box">
              <div className="academy-stat-icon">
                <i className="fas fa-user-graduate" aria-hidden="true" />
              </div>
              <div>
                <div className="academy-stat-val">500+</div>
                <div className="academy-stat-label">Certified Graduates</div>
              </div>
            </div>
            <div className="academy-stat-box">
              <div className="academy-stat-icon">
                <i className="fas fa-briefcase" aria-hidden="true" />
              </div>
              <div>
                <div className="academy-stat-val">94%</div>
                <div className="academy-stat-label">Freelance &amp; Job Placement</div>
              </div>
            </div>
            <div className="academy-stat-box">
              <div className="academy-stat-icon">
                <i className="fas fa-chalkboard-user" aria-hidden="true" />
              </div>
              <div>
                <div className="academy-stat-val">1-on-1</div>
                <div className="academy-stat-label">Direct Mentor Feedback</div>
              </div>
            </div>
            <div className="academy-stat-box">
              <div className="academy-stat-icon">
                <i className="fas fa-certificate" aria-hidden="true" />
              </div>
              <div>
                <div className="academy-stat-val">Verified</div>
                <div className="academy-stat-label">NVC Industry Credential</div>
              </div>
            </div>
          </div>

          {/* 2. Filter Bar */}
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-5">
            <div className="cs-filter-bar">
              {['All', 'Video Editing', 'Designing', 'Marketing', 'Social'].map((filterName) => (
                <button
                  key={filterName}
                  type="button"
                  className={`cs-pill-btn ${selectedFilter === filterName ? 'active' : ''}`}
                  onClick={() => setSelectedFilter(filterName)}
                >
                  {filterName === 'All' ? 'All Disciplines' : filterName}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '0.86rem', color: 'var(--nvc-muted)', fontWeight: 600 }}>
              Showing {filteredCourses.length} active academy courses
            </div>
          </div>

          {/* 3. Modern Courses Grid */}
          <div className="row g-4">
            {filteredCourses.map((crs, i) => {
              const meta = COURSE_METAS[crs.title] || {
                level: 'All Levels',
                duration: '6 Weeks Practical',
                tools: ['Industry Software'],
                outcomes: [
                  'Hands-on project work from day one',
                  '1-on-1 mentor code & design reviews',
                  'Verified portfolio output upon completion',
                ],
              };

              return (
                <div className={`${i % 4 === 0 || i % 4 === 3 ? 'col-lg-7' : 'col-lg-5'} col-md-6`} key={i}>
                  <article className="academy-course-card course-card">
                    <div className="academy-course-media">
                      <PublicImage
                        src={crs.image}
                        alt={crs.title}
                        width="400"
                        height="225"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="academy-course-badges">
                        <span className="academy-badge-level">{meta.level}</span>
                        <span className="academy-badge-duration">{meta.duration}</span>
                      </div>
                    </div>

                    <div className="academy-course-body">
                      <span className="editorial-card-kicker">Learning path {String(i + 1).padStart(2, '0')}</span>
                      <h3 className="academy-course-title course-title">{crs.title}</h3>
                      <p className="academy-course-desc course-text">{crs.description || crs.text}</p>

                      {/* Curriculum Deliverables Checklist */}
                      <ul className="academy-outcomes-list">
                        {meta.outcomes.map((item, idx) => (
                          <li key={idx}>
                            <i className="fas fa-check-circle" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Cohort Meta */}
                      <div className="academy-course-meta-row">
                        <span><i className="fas fa-calendar-day me-1 text-danger" /> Rolling Weekly Cohorts</span>
                        <span><i className="fas fa-users me-1 text-cyan" /> Max 15 Seats/Batch</span>
                      </div>

                      <a
                        href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hello Next Vision Creators, I want to reserve a seat in the "${crs.title}" course. Please share syllabus and fee details.`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary-custom w-100 justify-content-center"
                        style={{ textDecoration: 'none', fontWeight: 700 }}
                      >
                        <i className="fas fa-graduation-cap me-2" aria-hidden="true" />
                        <span>Enroll Now via WhatsApp</span>
                      </a>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>

          {/* 4. Official Certification Showcase Banner */}
          <div className="academy-cert-banner">
            <div style={{ maxWidth: '680px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--cyan-ink)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                <i className="fas fa-stamp" aria-hidden="true" />
                <span>Industry-Recognized Certification</span>
              </div>
              <h3 style={{ color: 'var(--nvc-text)', fontWeight: 800, fontSize: '1.6rem', marginBottom: '10px' }}>
                Graduate with an Unfair Advantage in the Marketplace
              </h3>
              <p style={{ color: 'var(--nvc-muted)', fontSize: '0.94rem', lineHeight: 1.6, margin: 0 }}>
                Every graduate leaves with a verified credential from Next Vision Creators and 3 polished, professional client portfolio pieces ready for Upwork, Fiverr, or local agency employment.
              </p>
            </div>
            <div>
              <a
                href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent('Hello NVC Academy, I have questions about course schedules and payment options.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-custom"
                style={{ padding: '12px 26px', borderRadius: '50px', textDecoration: 'none', fontWeight: 700 }}
              >
                <span>Request Student Prospectus</span>
                <i className="fas fa-arrow-right ms-2" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer onNavigate={() => {}} />
      <a
        href={`https://wa.me/${cleanPhone}`}
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-float"
        aria-label="Chat on WhatsApp"
      >
        <i className="fab fa-whatsapp" aria-hidden="true" />
      </a>
    </div>
  );
}
