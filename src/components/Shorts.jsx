import PublicImage from './PublicImage';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useCms } from '../data/CmsContext';

/**
 * Shorts — 3D Coverflow & Auto-sliding vertical short-form video carousel.
 * Center video is elevated and larger; adjacent left/right videos are scaled down.
 * Supports auto-play sliding, manual next/prev, touch swipe, and play modal.
 */
export default function Shorts({ onPlayShort }) {
  const { data } = useCms();
  const shorts = Array.isArray(data.shorts) ? data.shorts : [];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  const total = shorts.length;

  const nextSlide = useCallback(() => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const prevSlide = useCallback(() => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Auto-scroll timer
  useEffect(() => {
    if (!isAutoPlaying || isPaused || total <= 1) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 4200);
    return () => clearInterval(interval);
  }, [isAutoPlaying, isPaused, nextSlide, total]);

  // Touch swipe support for mobile
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    const threshold = 40;
    if (diff > threshold) {
      nextSlide();
    } else if (diff < -threshold) {
      prevSlide();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  if (total === 0) return null;

  // Compute circular offset from active item
  const getOffset = (idx) => {
    let offset = idx - activeIndex;
    if (offset > total / 2) offset -= total;
    if (offset < -total / 2) offset += total;
    return offset;
  };

  return (
    <div
      className="shorts-block"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Shorts and Reels Showcase"
    >
      <div className="shorts-head d-flex flex-column align-items-center">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '5px 14px',
            borderRadius: '999px',
            background: 'color-mix(in srgb, var(--brand-red) 16%, transparent)',
            border: '1px solid color-mix(in srgb, var(--brand-red) 32%, transparent)',
            color: 'var(--brand-red-bright)',
            fontSize: '0.78rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            marginBottom: '10px',
          }}
        >
          <i className="fas fa-play" aria-hidden="true" />
          <span>High-Retention Content</span>
        </div>
        <h3 className="shorts-title">Shorts &amp; Viral Reels</h3>
        <p className="shorts-subtitle">
          Dynamic 9:16 vertical edits tailored for algorithmic discovery on Instagram, TikTok &amp; YouTube Shorts
        </p>
      </div>

      {/* 3D Coverflow Container */}
      <div
        className="shorts-coverflow-wrapper"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="shorts-coverflow-track">
          {shorts.map((short, idx) => {
            const offset = getOffset(idx);
            const isCenter = offset === 0;
            const isLeft = offset === -1;
            const isRight = offset === 1;
            const isVisible = Math.abs(offset) <= 2;

            if (!isVisible) return null;

            let cardTransform = '';
            let zIndex = 1;
            let opacity = 0.25;

            if (isCenter) {
              cardTransform = 'translateX(0) scale(1.08) translateZ(0)';
              zIndex = 10;
              opacity = 1;
            } else if (isLeft) {
              cardTransform = 'translateX(-85%) scale(0.88) perspective(600px) rotateY(12deg)';
              zIndex = 5;
              opacity = 0.72;
            } else if (isRight) {
              cardTransform = 'translateX(85%) scale(0.88) perspective(600px) rotateY(-12deg)';
              zIndex = 5;
              opacity = 0.72;
            } else if (offset === -2) {
              cardTransform = 'translateX(-155%) scale(0.74) perspective(600px) rotateY(20deg)';
              zIndex = 2;
              opacity = 0.35;
            } else if (offset === 2) {
              cardTransform = 'translateX(155%) scale(0.74) perspective(600px) rotateY(-20deg)';
              zIndex = 2;
              opacity = 0.35;
            }

            const isIg = idx % 2 === 0;
            const formatBadge = isIg ? 'Reel' : 'Short';
            const viewsTag = ['125K+', 'Viral', '4K 60fps', '89%'][idx % 4];

            return (
              <div
                key={idx}
                className={`short-card-3d ${isCenter ? 'is-active' : ''} ${isLeft || isRight ? 'is-adjacent' : ''}`}
                style={{
                  transform: cardTransform,
                  zIndex,
                  opacity,
                }}
                onClick={() => {
                  if (isCenter) {
                    if (short.videoId && onPlayShort) onPlayShort(short.videoId);
                  } else {
                    setActiveIndex(idx);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={short.title ? `Short: ${short.title}` : `Short ${idx + 1}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isCenter) {
                      if (short.videoId && onPlayShort) onPlayShort(short.videoId);
                    } else {
                      setActiveIndex(idx);
                    }
                  }
                }}
              >
                <div className="short-thumb-wrapper">
                  <PublicImage
                    className="short-thumb"
                    src={short.thumbnail}
                    alt={short.title || 'Short video'}
                    loading="lazy"
                  />
                  <div className="short-badge-row">
                    <span className="short-format-badge">
                      <i className={`fab fa-${isIg ? 'instagram' : 'youtube'} me-1`} aria-hidden="true" />
                      {formatBadge}
                    </span>
                    <span className="short-views-badge">
                      <i className="fas fa-fire me-1" aria-hidden="true" />
                      {viewsTag}
                    </span>
                  </div>

                  <span className={`short-play-btn ${isCenter ? 'center-pulse' : ''}`} aria-hidden="true">
                    <i className="fas fa-play" />
                  </span>

                  <div className="short-meta-panel">
                    <span className="short-caption">{short.title || 'Viral Creative Showcase'}</span>
                    <span className="short-play-hint">
                      {isCenter ? 'Click to Watch in 4K' : 'Click to Focus'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Carousel Navigation Arrows */}
        <button
          type="button"
          className="shorts-nav-arrow prev"
          onClick={prevSlide}
          aria-label="Previous Short Video"
        >
          <i className="fas fa-chevron-left" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="shorts-nav-arrow next"
          onClick={nextSlide}
          aria-label="Next Short Video"
        >
          <i className="fas fa-chevron-right" aria-hidden="true" />
        </button>
      </div>

      {/* Minimal micro-dot indicators */}
      <div className="shorts-dots mt-3 d-flex justify-content-center align-items-center gap-2" role="tablist" aria-label="Shorts carousel pagination">
        {shorts.map((_, dotIdx) => (
          <button
            key={dotIdx}
            type="button"
            role="tab"
            aria-selected={activeIndex === dotIdx}
            className={`shorts-dot ${activeIndex === dotIdx ? 'active' : ''}`}
            onClick={() => setActiveIndex(dotIdx)}
            aria-label={`Jump to short ${dotIdx + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
