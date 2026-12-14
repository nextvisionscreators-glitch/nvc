import { publicImageSource } from '../lib/publicImageSource';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useCms } from '../data/CmsContext';

export default function Testimonials() {
  const { data } = useCms();
  const { testimonials } = data;

  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState('right'); // 'right' | 'left'
  const [animKey, setAnimKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef(null);

  const goTo = useCallback((index, dir = 'right') => {
    setDirection(dir);
    setAnimKey(k => k + 1);
    setCurrent(index);
  }, []);

  const next = useCallback(() => {
    if (!testimonials || testimonials.length === 0) return;
    const nextIdx = (current + 1) % testimonials.length;
    goTo(nextIdx, 'right');
  }, [current, testimonials, goTo]);

  const prev = useCallback(() => {
    if (!testimonials || testimonials.length === 0) return;
    const prevIdx = (current - 1 + testimonials.length) % testimonials.length;
    goTo(prevIdx, 'left');
  }, [current, testimonials, goTo]);

  // Auto-play animation with 5 seconds interval (5-second rest per slide)
  useEffect(() => {
    if (isPaused || !testimonials || testimonials.length <= 1) return;

    timerRef.current = setInterval(() => {
      next();
    }, 5000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [next, isPaused, testimonials]);

  if (!testimonials || testimonials.length === 0) return null;

  const t = testimonials[current];
  const quote = String(t.text || '').trim().replace(/^["“”]+|["“”]+$/g, '');
  const portrait = publicImageSource(t.image);
  const stars = t.rating || 5;

  return (
    <section id="testimonials" className="testimonials">
      <div className="container">
        <h2 className="section-title">Client Testimonials</h2>
        <p className="section-subtitle">What our clients and students say about us</p>

        {/* Fixed-height slider wrapper prevents layout shift */}
        <div 
          className="testimonials-slider-wrapper"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div
            key={animKey}
            className={`testimonial-slide ${direction === 'left' ? 'slide-left' : ''}`}
          >
            <div className="row justify-content-center">
              <div className="col-lg-6 col-md-8 col-sm-11">
                <div className="testimonial-card reels-style">
                  {/* Reels Header: Author + Verified + Stars */}
                  <div className="reels-author-header d-flex align-items-center gap-3 w-100 mb-3">
                    <div className="reels-avatar-wrapper position-relative">
                      {portrait && <img
                        src={portrait} 
                        alt={`Photo of ${t.author}, ${t.role}`}
                        loading="lazy"
                        width="52"
                        height="52"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const sibling = e.currentTarget.nextSibling;
                          if (sibling && sibling.classList?.contains('testimonial-monogram')) {
                            sibling.style.display = 'flex';
                          }
                        }}
                      />}
                      <span
                        className="testimonial-monogram"
                        aria-hidden="true"
                        style={{
                          display: portrait ? 'none' : 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '52px',
                          height: '52px',
                          borderRadius: '50%',
                          background: 'var(--brand-red, #B01A18)',
                          color: '#fff',
                          fontWeight: 700,
                          fontSize: '1.2rem',
                          flexShrink: 0,
                        }}
                      >
                        {t.author.charAt(0)}
                      </span>
                      <span className="reels-verified-badge" title="Verified Client">
                        <i className="fas fa-check" aria-hidden="true" />
                      </span>
                    </div>

                    <div className="reels-author-info text-start flex-grow-1">
                      <h5 className="reels-author-name mb-0">{t.author}</h5>
                      <p className="reels-author-role mb-0">{t.role}</p>
                    </div>

                    <div className="testimonial-stars mb-0 ms-auto" aria-label={`${stars} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <i
                          key={i}
                          className={`fas fa-star${i < stars ? '' : ' is-empty'}`}
                          aria-hidden="true"
                        ></i>
                      ))}
                    </div>
                  </div>

                  {/* Quote Text */}
                  <div className="reels-quote-body w-100 text-start">
                    <p className="testimonial-text mb-0">
                      “{quote}”
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="slider-nav">
          <button
            className="slider-btn"
            onClick={prev}
            aria-label="Previous testimonial"
          >
            <i className="fas fa-chevron-left" aria-hidden="true"></i>
          </button>

          <div className="slider-dots" role="tablist" aria-label="Testimonial navigation">
            {testimonials.map((_, idx) => (
              <button
                key={idx}
                className={`slider-dot ${idx === current ? 'active' : ''}`}
                onClick={() => goTo(idx, idx > current ? 'right' : 'left')}
                role="tab"
                aria-selected={idx === current}
                aria-label={`Testimonial ${idx + 1}`}
              ></button>
            ))}
          </div>

          <button
            className="slider-btn"
            onClick={next}
            aria-label="Next testimonial"
          >
            <i className="fas fa-chevron-right" aria-hidden="true"></i>
          </button>
        </div>

        <p style={{ textAlign: 'center', color: 'var(--nvc-muted)', fontSize: '0.85rem', marginTop: '12px' }}>
          {current + 1} / {testimonials.length}
        </p>
      </div>
    </section>
  );
}
