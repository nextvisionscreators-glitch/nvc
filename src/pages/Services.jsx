import PublicImage from '../components/PublicImage';
import React from 'react';
import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero';
import ServiceGrid from '../components/Services';
import { useCms } from '../data/CmsContext';
import Footer from '../components/Footer';
import { useSeo } from '../lib/useSeo';

export default function ServicesPage() {
  const { data } = useCms();

  useSeo({
    title: 'Digital Marketing & Creative Services | Next Vision Creators',
    description: 'Explore digital marketing, social media, SEO, video production, brand design, business software, and branded merchandise from Next Vision Creators.',
    siteName: 'Next Vision Creators',
  });
  const { general } = data;
  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');

  return (
    <div className="page-shell">
      <PageHero
        eyebrow="What We Do"
        title="Our Services"
        subtitle="Software, creative production, and marketing shaped around the work you need done"
      />

      {/* Featured Service Spotlight: Business Management Systems (BMS) */}
      <section className="container mb-4">
        <div
          style={{
            background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand-blue) 12%, var(--surface)), var(--surface))',
            border: '1px solid var(--line-strong)',
            borderRadius: 'var(--r-lg, 18px)',
            padding: 'clamp(1.5rem, 3vw, 2.25rem)',
            backdropFilter: 'blur(16px)',
            boxShadow: 'var(--shadow-glass)',
          }}
        >
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  background: 'color-mix(in srgb, var(--cyan-ink) 12%, transparent)',
                  color: 'var(--cyan-ink)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  marginBottom: '12px',
                }}
              >
                <i className="fas fa-microchip" aria-hidden="true" />
                <span>Software &amp; Business Automation</span>
              </div>
              <h2 style={{ color: 'var(--text)', fontWeight: 800, fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)', marginBottom: '10px' }}>
                Business Management Systems (BMS)
              </h2>
              <p style={{ color: 'var(--text-soft)', fontSize: '1rem', lineHeight: 1.6, margin: 0, maxWidth: '700px' }}>
                Bring client records, projects, finance, and daily operations into a system built for your team's workflow. Explore what we delivered for Bright Future Consultant and Pasban.
              </p>
              <div className="mt-3">
                <Link
                to="/services/business-management-systems"
                className="btn-primary-custom"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 28px',
                  borderRadius: '50px',
                  textDecoration: 'none',
                  fontWeight: 700,
                }}
              >
                <span>Explore BMS Solutions</span>
                <i className="fas fa-arrow-right" aria-hidden="true" />
              </Link>
              </div>
            </div>
            <div className="col-lg-5">
              <PublicImage
                className="service-spotlight-photo service-spotlight-photo--bms"
                src="/images/bms/bfc-public-home.jpg"
                alt="Bright Future Consultant project website"
                width="960"
                height="540"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Featured Service Spotlight: Branded Merchandise & Corporate Gifts */}
      <section className="container mb-5">
        <div
          style={{
            background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand-red) 10%, var(--surface)), var(--surface))',
            border: '1px solid var(--line-strong)',
            borderRadius: 'var(--r-lg, 18px)',
            padding: 'clamp(1.5rem, 3vw, 2.25rem)',
            backdropFilter: 'blur(14px)',
            boxShadow: 'var(--shadow-glass)',
          }}
        >
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  background: 'color-mix(in srgb, var(--brand-red) 20%, transparent)',
                  color: 'var(--red-ink)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  marginBottom: '12px',
                }}
              >
                <i className="fas fa-sparkles" aria-hidden="true" />
                <span>Featured Service</span>
              </div>
              <h2 style={{ color: 'var(--text)', fontWeight: 800, fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)', marginBottom: '10px' }}>
                Branded Merchandise & Corporate Gifts
              </h2>
              <p style={{ color: 'var(--text-soft)', fontSize: '1rem', lineHeight: 1.6, margin: 0, maxWidth: '680px' }}>
                Customized employee welcome kits, branded apparel, insulated drinkware, executive stationery, and luxury corporate hampers with interactive multi-currency package configuration.
              </p>
              <div className="mt-3">
                <Link
                to="/services/branded-merchandise"
                className="btn-primary-custom"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 28px',
                  borderRadius: '50px',
                  textDecoration: 'none',
                  fontWeight: 700,
                }}
              >
                <span>Explore Packages</span>
                <i className="fas fa-arrow-right" aria-hidden="true" />
              </Link>
              </div>
            </div>
            <div className="col-lg-5">
              <PublicImage
                className="service-spotlight-photo"
                src="/images/stock/photo-1549465220-1a8b9238cd48.jpg"
                alt=""
                width="960"
                height="540"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      <ServiceGrid heading={false} id="services-grid" />

      {/* 4-Step Execution Framework */}
      <section style={{ padding: '80px 0 40px', background: 'transparent' }}>
        <div className="container">
          <div className="text-center mb-5" style={{ maxWidth: '720px', margin: '0 auto 40px' }}>
            <div className="service-section-pill">
              <i className="fas fa-arrows-turn-to-dots me-1" aria-hidden="true" />
              <span>The NVC Methodology</span>
            </div>
            <h2 style={{ color: 'var(--nvc-text)', fontWeight: 800, fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)', marginBottom: '12px' }}>
              How We Execute from Concept to Scaled Delivery
            </h2>
            <p style={{ color: 'var(--nvc-muted)', fontSize: '0.96rem', lineHeight: 1.65 }}>
              Every client engagement follows an institutional 4-step delivery pipeline engineered to eliminate miscommunication, guarantee quality, and meet delivery deadlines.
            </p>
          </div>

          <div className="row g-4">
            {[
              {
                num: '01',
                title: 'Strategic Audit & Discovery',
                desc: 'We analyze your target audience, current operational friction, brand positioning, and business growth milestones.',
                icon: 'fas fa-magnifying-glass-chart',
              },
              {
                num: '02',
                title: 'Creative Blueprint & System Design',
                desc: 'Storyboards, mood boards, database ERDs, and UI wireframes are established and signed off before production starts.',
                icon: 'fas fa-compass-drafting',
              },
              {
                num: '03',
                title: 'Production & Engineering',
                desc: 'Cinematic 4K/8K post-production, full-stack software development, or custom merchandise fabrication with continuous QA.',
                icon: 'fas fa-gears',
              },
              {
                num: '04',
                title: 'Deployment, Distribution & Scale',
                desc: 'Algorithmic social release, cloud server deployment, employee onboarding, and ongoing performance analytics.',
                icon: 'fas fa-rocket',
              },
            ].map((step, sIdx) => (
              <div className="col-lg-3 col-md-6" key={sIdx}>
                <div
                  style={{
                    background: 'var(--nvc-surface)',
                    border: '1px solid var(--nvc-line)',
                    borderRadius: '18px',
                    padding: '24px',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.3s ease, border-color 0.3s ease',
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem', fontWeight: 800, color: 'var(--red-ink)' }}>
                      {step.num}
                    </span>
                    <i className={step.icon} style={{ fontSize: '1.2rem', color: 'var(--cyan-ink)' }} aria-hidden="true" />
                  </div>
                  <h3 style={{ color: 'var(--nvc-text)', fontWeight: 700, fontSize: '1.1rem', marginBottom: '8px' }}>
                    {step.title}
                  </h3>
                  <p style={{ color: 'var(--nvc-muted)', fontSize: '0.88rem', lineHeight: 1.6, margin: 0 }}>
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '0 0 80px', background: 'transparent' }}>
        <div className="container">
          {/* CTA */}
          <div
            className="service-consultation-card"
            style={{
              textAlign: 'center',
              borderRadius: '22px',
              padding: 'clamp(2rem, 4vw, 3rem)',
              maxWidth: '820px',
              margin: '50px auto 0',
            }}
          >
            <h2 style={{ color: 'var(--nvc-text)', fontWeight: 800, marginBottom: '14px', fontSize: 'clamp(1.6rem, 2.6vw, 2.2rem)' }}>
              Ready to Accelerate Your Brand or Automate Operations?
            </h2>
            <p style={{ color: 'var(--nvc-muted)', marginBottom: '28px', fontSize: '0.98rem', lineHeight: 1.65, maxWidth: '560px', margin: '0 auto 28px' }}>
              Connect directly with our creative directors and system architects for a no-obligation strategic consultation.
            </p>
            <div className="service-consultation-actions d-flex justify-content-center flex-wrap gap-3">
              <Link to="/estimate" className="btn-primary-custom" style={{ textDecoration: 'none', padding: '12px 28px', borderRadius: '50px', fontWeight: 700 }}>
                <i className="fas fa-calculator" /> Estimate Project Budget
              </Link>
              <a
                href={`https://wa.me/${cleanPhone}?text=Hi%20Next%20Vision%20Creators,%20I'm%20interested%20in%20your%20services!`}
                target="_blank" rel="noopener noreferrer"
                className="btn-outline-custom"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '8px',
                  padding: '12px 28px', borderRadius: '50px',
                  textDecoration: 'none', fontWeight: 700
                }}
              >
                <i className="fab fa-whatsapp fs-5" /> Direct WhatsApp Consultation
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer onNavigate={() => {}} />

      {/* Floating WhatsApp */}
      <a href={`https://wa.me/${cleanPhone}`} target="_blank" rel="noopener noreferrer"
        className="whatsapp-float" aria-label="Chat on WhatsApp"><i className="fab fa-whatsapp" /></a>
    </div>
  );
}
