import PublicImage from './PublicImage';
import React from 'react';
import { useCms } from '../data/CmsContext';

export default function Courses({ onNavigate }) {
  const { data } = useCms();
  const { courses } = data;


  const handleEnroll = (e) => {
    e.preventDefault();
    onNavigate('contact');
  };

  return (
    <section id="courses" className="courses">
      <div className="container">
        <h2 className="section-title">Courses &amp; Training</h2>
        <p className="section-subtitle">Master the skills that drive digital success</p>
        
        <div className="row g-4 stagger" id="courses-list">
          {courses.map((crs, idx) => (
            <div className="col-lg-4 col-md-6" key={idx}>
              <div className="course-card">
                <div className="course-image">
                  <PublicImage src={crs.image} alt={crs.title} width="400" height="225" loading="lazy" decoding="async" />
                </div>
                <div className="course-content">
                  <h3 className="course-title">{crs.title}</h3>
                  <p className="course-text">{crs.text}</p>
                  <a href="#contact" onClick={handleEnroll} className="btn-primary-custom w-100 justify-content-center">
                    Enroll Now
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
