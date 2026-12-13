import React, { useState } from 'react';
import PageHero from '../components/PageHero';
import { useCms } from '../data/CmsContext';
import TeamCard from '../components/TeamCard';
import Footer from '../components/Footer';
import { useSeo } from '../lib/useSeo';

const DEPARTMENTS = [
  'All Members',
  'Leadership',
  'Video & Motion',
  'Design & Branding',
  'Marketing & Tech',
];

export default function TeamPage() {
  const { data } = useCms();

  useSeo({
    title: 'Meet Our Team | Next Vision Creators',
    description: 'The creative directors, editors, designers, and software engineers behind Next Vision Creators.',
    siteName: 'Next Vision Creators',
  });

  const { team = [], general = {} } = data;
  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');
  const [selectedDept, setSelectedDept] = useState('All Members');

  const filteredTeam = team.filter((member) => {
    if (selectedDept === 'All Members') return true;
    const r = (member.role || '').toLowerCase();
    if (selectedDept === 'Leadership') return r.includes('founder') || r.includes('director') || r.includes('head');
    if (selectedDept === 'Video & Motion') return r.includes('video') || r.includes('editor') || r.includes('animat');
    if (selectedDept === 'Design & Branding') return r.includes('graphic') || r.includes('design') || r.includes('brand');
    if (selectedDept === 'Marketing & Tech') return r.includes('market') || r.includes('seo') || r.includes('engineer') || r.includes('software');
    return true;
  });

  return (
    <div className="page-shell">
      <PageHero
        eyebrow="The Creators"
        title="Meet Our Team"
        subtitle="The directors, software architects, and creative specialists behind Next Vision Creators"
      />

      {/* Team Platform Body */}
      <section style={{ padding: '60px 0 90px', background: 'transparent' }}>
        <div className="container">
          {/* Department Filter Bar */}
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-5">
            <div className="cs-filter-bar">
              {DEPARTMENTS.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  className={`cs-pill-btn ${selectedDept === dept ? 'active' : ''}`}
                  onClick={() => setSelectedDept(dept)}
                >
                  {dept}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '0.86rem', color: 'var(--nvc-muted)', fontWeight: 600 }}>
              Showing {filteredTeam.length} specialists
            </div>
          </div>

          {/* Team Grid */}
          <div className="row g-4 justify-content-center">
            {filteredTeam.map((member, i) => (
              <div className="col-lg-3 col-md-6" key={i}>
                <TeamCard member={member} />
              </div>
            ))}
          </div>

          {/* Executive Philosophy Strip */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(12, 27, 58, 0.75) 0%, rgba(176, 26, 24, 0.12) 100%)',
              border: '1px solid var(--nvc-line)',
              borderRadius: '20px',
              padding: 'clamp(1.8rem, 3.5vw, 2.5rem)',
              marginTop: '60px',
              textAlign: 'center',
            }}
          >
            <div style={{ maxWidth: '780px', margin: '0 auto' }}>
              <span style={{ color: 'var(--brand-red-bright)', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'inline-block', marginBottom: '8px' }}>
                Our Collective Standards
              </span>
              <h3 style={{ color: 'var(--nvc-text)', fontWeight: 800, fontSize: 'clamp(1.4rem, 2.4vw, 1.9rem)', marginBottom: '14px' }}>
                Uncompromising Creative Quality Meets Algorithmic Precision
              </h3>
              <p style={{ color: 'var(--nvc-muted)', fontSize: '0.96rem', lineHeight: 1.65, margin: 0 }}>
                Whether engineering a high-load Business Management System for a healthcare network or color grading a cinematic brand film in 8K, our team applies rigorous peer reviews, immutable QA checklists, and relentless attention to detail.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Join Team CTA */}
      <section style={{ padding: '60px 0 90px', textAlign: 'center' }}>
        <div className="container">
          <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            <h2 style={{ color: 'var(--nvc-text)', fontWeight: 800, fontSize: '2rem', marginBottom: '12px' }}>
              Join the Next Vision Collective
            </h2>
            <p style={{ color: 'var(--nvc-muted)', marginBottom: '28px', fontSize: '1rem', lineHeight: 1.6 }}>
              We are continually scouting exceptional video editors, motion designers, DaVinci colorists, full-stack developers, and growth marketers.
            </p>
            <a
              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent('Hello Next Vision Creators, I am a creative professional interested in career / freelance opportunities with your team.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary-custom"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none', padding: '12px 28px', borderRadius: '50px' }}
            >
              <i className="fab fa-whatsapp fs-5" aria-hidden="true" />
              <span>Apply via WhatsApp Direct</span>
            </a>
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
