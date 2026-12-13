import PublicImage from './PublicImage';
import React from 'react';
import { useCms } from '../data/CmsContext';

export default function About() {
  const { data } = useCms();
  const { about } = data;

  return (
    <section id="about" className="about about-section">
      <div className="container">
        <div className="section-header-wrap text-center mb-5">
          <div className="service-section-pill">
            <i className="fas fa-landmark me-1" aria-hidden="true" />
            <span>Corporate Identity &amp; Creative Media</span>
          </div>
          <h2 className="section-title">About Us</h2>
          <p className="section-subtitle">Where enterprise management meets creative digital innovation</p>
        </div>
        
        <div className="row align-items-center mb-5 g-4">
          <div className="col-lg-6 mb-4 mb-lg-0">
            <div className="about-image about-editorial-frame">
              <PublicImage
                id="about-image"
                src={about.image}
                alt="Next Vision Creators Leadership"
                className="img-fluid about-editorial-img"
                width="720"
                height="540"
                loading="lazy"
                decoding="async"
              />
              <div className="about-editorial-badge">
                <i className="fas fa-shield-halved text-danger me-2" aria-hidden="true" />
                <span>Verified Corporate Agency &amp; Training Hub</span>
              </div>
            </div>
          </div>
          <div className="col-lg-6" id="about-text-container">
            <p className="lead about-lead-text mb-4" id="about-lead">{about.lead}</p>
            {about.paragraphs.map((p, idx) => (
              <p className="about-body-text mb-3" key={idx}>{p}</p>
            ))}
          </div>
        </div>
        
        <div className="row g-4">
          <div className="col-lg-6">
            <div className="mission-vision-card mission-card-accent">
              <div className="mission-icon-wrap">
                <i className="fas fa-bullseye" aria-hidden="true"></i>
              </div>
              <h3 className="mission-title">Our Mission</h3>
              <p className="mission-desc mb-0" id="about-mission">{about.mission}</p>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="mission-vision-card vision-card-accent">
              <div className="vision-icon-wrap">
                <i className="fas fa-eye" aria-hidden="true"></i>
              </div>
              <h3 className="mission-title">Our Vision</h3>
              <p className="mission-desc mb-0" id="about-vision">{about.vision}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
