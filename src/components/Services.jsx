import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCms } from '../data/CmsContext';
import PublicImage from './PublicImage';

const SERVICE_ORDER = [
  'Graphic Designing',
  'Video Editing',
  'Social Media Management',
  'Digital Marketing & SEO',
  'YouTube Automation',
  'E-Commerce & Amazon',
  'Business Management Systems (BMS)',
];

const SERVICE_DISPLAY = {
  'Graphic Designing': { label: 'Graphic Design', image: '/images/stock/photo-1626785774573-4b799315345d.jpg', summary: 'Brand identities and creative assets built to stand out.' },
  'Video Editing': { label: 'Video Editing', image: '/images/stock/photo-1574717024653-61fd2cf4d44d.jpg', summary: 'Video edits shaped for each story, platform, and audience.' },
  'Social Media Management': { label: 'Social Media', image: '/images/stock/photo-1611162616305-c69b3fa7fbe0.jpg', summary: 'Content planning and publishing with a clear purpose.' },
  'Digital Marketing & SEO': { label: 'SEO', image: '/images/stock/photo-1460925895917-afdab827c52f.jpg', summary: 'Rank higher and get found by the right customers.' },
  'YouTube Automation': { label: 'YouTube Automation', image: '/images/stock/photo-1533750349088-cd871a92f312.jpg', summary: 'Channel planning, packaging, and publishing support.' },
  'E-Commerce & Amazon': { label: 'E-Commerce & Amazon', image: '/images/stock/photo-1556742049-0cfed4f6a45d.jpg', summary: 'Store presentation and product listings that sell clearly.' },
  'Business Management Systems (BMS)': { label: 'BMS', image: '/images/bms/pmc-dashboard.png', summary: 'Useful software for clients, projects, finance, and daily work.', link: '/services/business-management-systems' },
};

export default function Services({ heading = true, id = 'services' }) {
  const { data } = useCms();
  const services = data?.services || [];
  const ordered = [...services].sort((a, b) => {
    const aIndex = SERVICE_ORDER.indexOf(a.title);
    const bIndex = SERVICE_ORDER.indexOf(b.title);
    return (aIndex < 0 ? 99 : aIndex) - (bIndex < 0 ? 99 : bIndex);
  });
  const [activeTitle, setActiveTitle] = useState('Digital Marketing & SEO');
  const selectedTitle = ordered.some((service) => service.title === activeTitle) ? activeTitle : ordered[0]?.title;

  return (
    <section id={id} className="services">
      <div className="container">
        <div className="reference-services-panel">
          {heading && (
            <div className="reference-services-heading">
              <div>
                <span className="reference-services-kicker">Services</span>
                <h2 className="section-title">What we do</h2>
              </div>
              <p>Design, video, marketing, and systems that help your business get seen and grow.</p>
            </div>
          )}
          <div className="reference-services-row" id="services-list" aria-label="Our services">
            {ordered.map((service, index) => {
              const display = SERVICE_DISPLAY[service.title] || {};
              const active = service.title === selectedTitle;
              const label = display.label || service.title;
              const link = display.link || service.link || '/estimate';
              return (
                <article key={service.title} className={`reference-service${active ? ' is-active' : ''}`}>
                  <PublicImage src={display.image || service.image} fallback="/images/stock/photo-1522071820081-009f0129c71c.jpg" alt="" className="reference-service-image" width="960" height="640" loading="lazy" decoding="async" />
                  <span className="reference-service-shade" aria-hidden="true" />
                  <button type="button" className="reference-service-toggle" onClick={() => setActiveTitle(service.title)} aria-expanded={active} aria-label={`Show ${label}`}>
                    <span className="reference-service-vertical" aria-hidden="true">{label}</span>
                  </button>
                  <div className="reference-service-copy" aria-hidden={!active}>
                    <h3>{label}</h3>
                    <p>{display.summary || service.description || service.text}</p>
                  </div>
                  <span className="reference-service-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  {active && <Link to={link} className="reference-service-go" aria-label={`Explore ${label}`}><i className="fas fa-arrow-up-right-from-square" aria-hidden="true" /></Link>}
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
