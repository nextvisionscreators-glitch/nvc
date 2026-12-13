import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCms } from '../data/CmsContext';
import Hero from '../components/Hero';
import About from '../components/About';
import Services from '../components/Services';
import Courses from '../components/Courses';
import Pricing from '../components/Pricing';
import Counters from '../components/Counters';
import Portfolio from '../components/Portfolio';
import Testimonials from '../components/Testimonials';
import FaqSection from '../components/FaqSection';
import Contact from '../components/Contact';
import Footer from '../components/Footer';
import { useSeo } from '../lib/useSeo';
import VideoModal from '../components/VideoModal';
import '../styles/Home.css';

/* Social platform data */
const SOCIAL_CARDS = [
  {
    key: 'youtube',
    cls: 'youtube',
    icon: 'fab fa-youtube',
    title: 'YouTube',
    desc: 'Subscribe for video tutorials, tips, and behind-the-scenes creative content.',
    cta: 'Subscribe',
  },
  {
    key: 'instagram',
    cls: 'instagram',
    icon: 'fab fa-instagram',
    title: 'Instagram',
    desc: 'Follow our daily creative journey and client showcase highlights.',
    cta: 'Follow',
  },
  {
    key: 'facebook',
    cls: 'facebook',
    icon: 'fab fa-facebook-f',
    title: 'Facebook',
    desc: 'Stay updated with our latest news, reviews, and community posts.',
    cta: 'Like Page',
  },
  {
    key: 'tiktok',
    cls: 'tiktok',
    icon: 'fab fa-tiktok',
    title: 'TikTok',
    desc: 'Watch quick design and video-editing clips from our creators.',
    cta: 'Watch',
  },
];

export default function Home() {
  const { data } = useCms();
  const { general } = data;

  useSeo({
    title: general.title,
    description: general.description,
    siteName: 'Next Vision Creators',
  });
  const [playingVideoId, setPlayingVideoId] = useState(null);
  const [playingShortId, setPlayingShortId] = useState(null);

  const handleNavigate = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="home-container">
      <Hero onNavigate={handleNavigate} />
      <About />
      <Services />

      {/* Featured Showcase: Branded Merchandise & Corporate Gifts */}
      <section className="container my-5" id="home-merchandise-spotlight">
        <div
          className="glass-card lift"
          style={{
            background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand-red) 16%, var(--surface)) 0%, color-mix(in srgb, var(--brand-navy) 24%, var(--surface)) 100%)',
            border: '1px solid color-mix(in srgb, var(--brand-red) 30%, var(--glass-border))',
            borderRadius: 'var(--r-lg, 18px)',
            padding: 'clamp(1.5rem, 3vw, 2.25rem)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '5px 14px',
                  borderRadius: '999px',
                  background: 'color-mix(in srgb, var(--brand-red) 18%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--brand-red) 35%, transparent)',
                  color: 'var(--brand-red-bright)',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  marginBottom: '14px',
                }}
              >
                <i className="fas fa-sparkles" aria-hidden="true" />
                <span>Executive &amp; Corporate</span>
              </div>
              <h2 style={{ color: 'var(--text)', fontWeight: 800, fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', marginBottom: '12px', lineHeight: 1.2 }}>
                Custom Branded Merchandise &amp; Corporate Gifts
              </h2>
              <p style={{ color: 'var(--text-soft)', fontSize: '1.02rem', lineHeight: 1.65, margin: 0, maxWidth: '720px' }}>
                Premium employee welcome packs, custom apparel, insulated thermal drinkware, luxury stationery, and event swags with instant multi-currency quotes (PKR, GBP, USD).
              </p>
            </div>
            <div className="col-lg-4 text-lg-end">
              <Link
                to="/services/branded-merchandise"
                className="btn-primary-custom"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '14px 32px',
                  borderRadius: '50px',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '1rem',
                }}
              >
                <span>Browse Catalog</span>
                <i className="fas fa-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Courses onNavigate={handleNavigate} />
      <Pricing onNavigate={handleNavigate} />
      <Counters />
      <Portfolio
        onPlayVideo={(id) => setPlayingVideoId(id)}
        onPlayShort={(id) => setPlayingShortId(id)}
      />
      <Testimonials />

      {/* Connect & Social Platforms — equal-height CSS Grid */}
      <section id="social" className="social-platforms">
        <div className="container">
          <h2 className="section-title">Connect With Us</h2>

          <div className="social-cards-grid" id="social-cards-grid">
            {SOCIAL_CARDS.map(({ key, cls, icon, title, desc, cta }) => (
              <div className="social-platform-card" key={key}>
                <div className={`social-icon-large ${cls}`} aria-hidden="true">
                  <i className={icon}></i>
                </div>
                <h4>{title}</h4>
                <p>{desc}</p>
                <a
                  href={data.socials?.[key] || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary-custom w-100 justify-content-center mt-3"
                  id={`social-btn-${key}`}
                >
                  {cta}
                </a>
              </div>
            ))}
          </div>

          {/* Featured Showcase: Official Google Business Profile */}
          <div
            className="glass-card lift mt-4"
            id="google-business-spotlight"
            style={{
              background: 'linear-gradient(135deg, color-mix(in srgb, #4285F4 14%, var(--surface)) 0%, color-mix(in srgb, #34A853 10%, var(--surface)) 100%)',
              border: '1px solid color-mix(in srgb, #4285F4 32%, var(--glass-border))',
              borderRadius: 'var(--r-lg, 18px)',
              padding: 'clamp(1.5rem, 3vw, 2.25rem)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div className="row align-items-center g-4">
              <div className="col-lg-8">
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '5px 14px',
                    borderRadius: '999px',
                    background: 'color-mix(in srgb, #4285F4 18%, transparent)',
                    border: '1px solid color-mix(in srgb, #4285F4 35%, transparent)',
                    color: '#4285F4',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    marginBottom: '12px',
                  }}
                >
                  <i className="fab fa-google" aria-hidden="true" />
                  <span>Verified Google Business Profile</span>
                </div>
                <h3 style={{ color: 'var(--text)', fontWeight: 800, fontSize: 'clamp(1.4rem, 2.4vw, 1.85rem)', marginBottom: '10px', lineHeight: 1.25 }}>
                  Visit Next Vision Creators on Google &bull; 5.0 &#9733;&#9733;&#9733;&#9733;&#9733;
                </h3>
                <p style={{ color: 'var(--text-soft)', fontSize: '0.96rem', lineHeight: 1.6, margin: 0, maxWidth: '720px' }}>
                  Explore verified client ratings, check studio opening hours, navigate directly to our facility on Main GT Road Kamoke, or leave a review for our creative team.
                </p>
              </div>
              <div className="col-lg-4 text-lg-end d-flex flex-wrap gap-2 justify-content-lg-end">
                <a
                  href={data.socials?.google || data.socials?.googleBusiness || 'https://maps.google.com/?q=Next+Vision+Creators+Kamoke'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary-custom"
                  id="google-biz-view-btn"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '12px 26px',
                    borderRadius: '50px',
                    textDecoration: 'none',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                  }}
                >
                  <i className="fab fa-google" aria-hidden="true" />
                  <span>View on Google</span>
                </a>
                <a
                  href="https://maps.google.com/?q=Next+Vision+Creators+Main+GT+Road+Kamoke"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline-custom"
                  id="google-biz-maps-btn"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 22px',
                    borderRadius: '50px',
                    textDecoration: 'none',
                    fontWeight: 600,
                    fontSize: '0.95rem',
                  }}
                >
                  <i className="fas fa-location-dot" aria-hidden="true" />
                  <span>Directions</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FaqSection />

      <Contact />
      <Footer onNavigate={handleNavigate} />

      {/* Floating WhatsApp */}
      <a
        href={`https://wa.me/${(general.whatsapp || '923316996815').replace(/[^0-9]/g, '')}`}
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-float"
        id="whatsapp-float"
        aria-label="Chat on WhatsApp"
      >
        <i className="fab fa-whatsapp" aria-hidden="true"></i>
      </a>

      <VideoModal
        videoId={playingVideoId}
        onClose={() => setPlayingVideoId(null)}
      />

      <VideoModal
        videoId={playingShortId}
        vertical
        onClose={() => setPlayingShortId(null)}
      />
    </div>
  );
}
