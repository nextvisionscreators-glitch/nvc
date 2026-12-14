import PublicImage from './PublicImage';
import React from 'react';
import { Link } from 'react-router-dom';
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
            <span>The People and the Work</span>
          </div>
          <h2 className="section-title">About Us</h2>
          <p className="section-subtitle">Software, design, and content built around real client work</p>
        </div>
        
        <div className="row align-items-center mb-5 g-4">
          <div className="col-lg-6 mb-4 mb-lg-0">
            <div className="about-original-image">
              <PublicImage id="about-image" src={about.image} alt="Next Vision Creators team illustration" width="720" height="520" loading="lazy" decoding="async" />
            </div>
          </div>
          <div className="col-lg-6" id="about-text-container">
            <p className="lead about-lead-text mb-4" id="about-lead">{about.lead}</p>
            {about.paragraphs.map((p, idx) => (
              <p className="about-body-text mb-3" key={idx}>{p}</p>
            ))}
            <div className="about-project-links" aria-label="Selected client work">
              <Link to="/case-studies/bright-future-consultant-bfc-bms">Bright Future Consultant <i className="fas fa-arrow-right" aria-hidden="true" /></Link>
              <Link to="/case-studies/pasban-bms-pmc">Pasban <i className="fas fa-arrow-right" aria-hidden="true" /></Link>
            </div>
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
