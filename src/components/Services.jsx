import PublicImage from './PublicImage';
import React from 'react';
import { Link } from 'react-router-dom';
import { useCms } from '../data/CmsContext';

/**
 * Editorial Service Metadata:
 * Curated high-resolution imagery and strategic category taxonomies
 * adhering to Corporate (60%) × Creative (25%) × Technology (15%) guidelines.
 */
const SERVICE_META = {
  'Business Management Systems (BMS)': {
    image: '/images/stock/photo-1551288049-bebda4e38f71.jpg',
    category: 'Enterprise Tech',
    badge: 'Automation & ERP',
    link: '/services/business-management-systems',
  },
  'Video Editing': {
    image: '/images/stock/photo-1574717024653-61fd2cf4d44d.jpg',
    category: 'Post-Production',
    badge: '4K / 8K Cinema',
    link: '/services',
  },
  'Graphic Designing': {
    image: '/images/stock/photo-1626785774573-4b799315345d.jpg',
    category: 'Brand Identity',
    badge: 'Visual Systems',
    link: '/services',
  },
  'Digital Marketing & SEO': {
    image: '/images/stock/photo-1460925895917-afdab827c52f.jpg',
    category: 'Growth Marketing',
    badge: 'Performance & ROI',
    link: '/services',
  },
  'YouTube Automation': {
    image: '/images/stock/photo-1533750349088-cd871a92f312.jpg',
    category: 'Channel Media',
    badge: 'Algorithmic Scale',
    link: '/services',
  },
  'Social Media Management': {
    image: '/images/stock/photo-1611162616305-c69b3fa7fbe0.jpg',
    category: 'Audience Strategy',
    badge: 'Multi-Channel PR',
    link: '/services',
  },
  'E-Commerce & Amazon': {
    image: '/images/stock/photo-1556742049-0cfed4f6a45d.jpg',
    category: 'Digital Commerce',
    badge: 'Store Operations',
    link: '/services',
  },
};

const DEFAULT_IMAGE = '/images/stock/photo-1522071820081-009f0129c71c.jpg';

/**
 * Editorial Services Grid Component:
 * Replaces repetitive small icon cards with rich, image-led presentations,
 * crisp separate text containers, solid card surfaces, and responsive design.
 */
export default function Services({ heading = true, id = 'services' }) {
  const { data } = useCms();
  const { services = [] } = data;

  return (
    <section id={id} className="services">
      <div className="container">
        {heading && (
          <div className="section-header-wrap text-center mb-5">
            <div className="service-section-pill">
              <i className="fas fa-layer-group me-1" aria-hidden="true" />
              <span>Full-Stack Solutions</span>
            </div>
            <h2 className="section-title">Our Services</h2>
            <p className="section-subtitle">
              Corporate management, creative digital production, and automated scalability tailored for ambitious businesses
            </p>
          </div>
        )}

        <div className="row g-4 stagger" id="services-list">
          {services.map((srv, idx) => {
            const meta = SERVICE_META[srv.title] || {};
            const serviceImage = srv.image || meta.image || DEFAULT_IMAGE;
            const category = srv.category || meta.category || 'Strategic Service';
            const badge = srv.badge || meta.badge || 'Professional';
            const targetLink = srv.link || meta.link || '/services';

            return (
              <div className="col-lg-4 col-md-6" key={idx}>
                <article className="service-editorial-card lift">
                  <div className="service-editorial-media">
                    <PublicImage
                      src={serviceImage}
                      alt={srv.title}
                      className="service-editorial-img"
                      fallback={meta.image || DEFAULT_IMAGE}
                      width="960"
                      height="590"
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="service-category-badge">{category}</span>
                    <span className="service-floating-icon" aria-hidden="true">
                      <i className={srv.icon || 'fas fa-arrow-right'} />
                    </span>
                  </div>

                  <div className="service-editorial-body">
                    <div className="service-editorial-submeta">
                      <span className="service-submeta-badge">{badge}</span>
                    </div>
                    <h3 className="service-editorial-title service-title">{srv.title}</h3>
                    <p className="service-editorial-text service-text">{srv.description || srv.text}</p>
                    <div className="service-editorial-footer">
                      <Link
                        to={targetLink}
                        className="service-editorial-action service-learn-more"
                      >
                        <span>{targetLink !== '/services' ? 'Explore Solution' : 'Learn More'}</span>
                        <i className="fas fa-arrow-right" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
