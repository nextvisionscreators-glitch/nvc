import React, { useEffect, useRef, useState } from 'react';
import { useCms } from '../data/CmsContext';

export default function Hero({ onNavigate }) {
  const { data } = useCms();
  const { hero } = data;
  const statsRef = useRef(null);
  const [showFocus, setShowFocus] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setShowFocus(true), 280);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const statsContainer = statsRef.current;
    if (!statsContainer) return;

    const counters = statsContainer.querySelectorAll('.counter');
    let hasAnimated = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          hasAnimated = true;
          counters.forEach((counter) => {
            const targetVal = parseInt(counter.getAttribute('data-target'), 10) || 0;
            let start = 0;
            const duration = 2000;
            const stepTime = 30;
            const steps = duration / stepTime;
            const increment = targetVal / steps;

            const timer = setInterval(() => {
              start += increment;
              if (start >= targetVal) {
                counter.innerText = targetVal;
                clearInterval(timer);
              } else {
                counter.innerText = Math.floor(start);
              }
            }, stepTime);
          });
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(statsContainer);

    return () => observer.disconnect();
  }, [hero.stats]);

  const handleExplore = (e) => {
    e.preventDefault();
    onNavigate('services');
  };
  const handlePortfolio = (e) => {
    e.preventDefault();
    onNavigate('portfolio');
  };
  const handleArrowScroll = (e) => {
    e.preventDefault();
    onNavigate('services');
  };

  return (
    <section id="home" className="hero">
      <div className="container">
        <div className="row">
          <div className="col-12 hero-content" id="hero-col">
            <h1 id="hero-title">{hero.title}</h1>
            <p className="lead" id="hero-lead">{hero.lead}</p>
            <p className="hero-description" id="hero-description">{hero.description}</p>
            <ul className={`hero-focus-list ${showFocus ? 'is-visible' : ''}`} aria-label="What we do">
              <li>Run your business smarter</li>
              <li>Grow with content &amp; campaigns</li>
              <li>Learn skills you can use</li>
            </ul>

            <div className="d-flex flex-wrap gap-3">
              <a href="#services" onClick={handleExplore} className="btn-primary-custom" id="hero-cta-services">
                Explore Services
                <i className="fas fa-arrow-right" aria-hidden="true"></i>
              </a>
              <a href="#portfolio" onClick={handlePortfolio} className="btn-outline-custom" id="hero-cta-portfolio">
                <i className="fas fa-play-circle" aria-hidden="true"></i>
                View Portfolio
              </a>
            </div>

            <div className="hero-stats" ref={statsRef} id="hero-stats-list">
              {hero.stats.map((stat, idx) => (
                <div className="stat-item" key={idx}>
                  <h3 className="counter" data-target={stat.target}>0</h3>
                  <p>{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <a href="#services" onClick={handleArrowScroll} className="scroll-indicator" aria-label="Scroll to services">
        <i className="fas fa-chevron-down fa-2x" aria-hidden="true"></i>
      </a>
    </section>
  );
}
