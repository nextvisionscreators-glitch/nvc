import React from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';
import { useSeo } from '../lib/useSeo';

export default function NotFound() {
  useSeo({
    title: 'Page not found',
    description: 'The page you were looking for does not exist.',
    robots: 'noindex, follow',
    siteName: 'Next Vision Creators',
  });

  return (
    <div style={{ background: 'transparent', color: 'var(--nvc-text)', minHeight: '100vh', paddingTop: '140px' }}>
      <div className="container text-center" style={{ maxWidth: '560px', paddingBottom: '90px' }}>
        <p style={{
          fontFamily: "'Outfit', sans-serif", fontSize: 'clamp(4rem, 14vw, 7rem)',
          fontWeight: 800, lineHeight: 1, margin: 0,
          background: 'linear-gradient(135deg, var(--nvc-primary), var(--nvc-violet))',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
        }}>404</p>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: '8px' }}>We couldn’t find that page</h1>
        <p style={{ color: 'var(--nvc-muted)', marginBottom: '32px' }}>
          The link may be out of date, or the page may have moved. Here are some places to try instead.
        </p>
        <div className="d-flex flex-wrap justify-content-center gap-3 mb-5">
          <Link to="/" className="btn-primary-custom">Back to home</Link>
          <Link to="/services" className="btn-outline-custom">Our services</Link>
          <Link to="/case-studies" className="btn-outline-custom">Case studies</Link>
          <Link to="/estimate" className="btn-outline-custom">Get an estimate</Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}
