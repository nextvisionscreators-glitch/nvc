import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCms } from '../data/CmsContext';
import PublicImage from './PublicImage';
import Shorts from './Shorts';

const CATEGORIES = {
  bms: 'BMS Systems',
  video: 'Video Production',
  design: 'Graphic Design',
  marketing: 'Digital Marketing',
};

function PortfolioThumbnail({ item, onPlayVideo }) {
  const [showOverlay, setShowOverlay] = useState(false);
  const title = item.projectName || item.title;
  const category = CATEGORIES[item.category] || 'Digital Marketing';
  const isVideo = item.category === 'video';
  const detailsLink = item.caseStudySlug && `/case-studies/${item.caseStudySlug}`;

  const image = (
    <PublicImage src={item.image} alt="" width="480" height="300" loading="lazy" decoding="async" />
  );

  return (
    <article className="portfolio-item portfolio-preview-card" data-category={item.category}>
      {detailsLink ? (
        <Link to={detailsLink} className="portfolio-tile" aria-label={`View details for ${title}`}>
          {image}
          <span className="portfolio-overlay" aria-hidden="true">View details</span>
        </Link>
      ) : (
        <button
          type="button"
          className="portfolio-tile"
          aria-label={isVideo ? `Play ${title}` : `${title}, ${category}`}
          aria-pressed={isVideo ? undefined : showOverlay}
          onClick={() => isVideo
            ? onPlayVideo(item.videoId || 'qYgpnwH3F4M')
            : setShowOverlay((current) => !current)}
        >
          {image}
          <span className="portfolio-overlay" aria-hidden="true">
            <span className="portfolio-title">{title}</span>
            <span className="portfolio-category">{category}</span>
            {isVideo && <i className="fas fa-play-circle mt-3" />}
          </span>
        </button>
      )}
      <div className="portfolio-preview-caption">
        <p>{category}</p>
        <h3>{title}</h3>
      </div>
    </article>
  );
}

export default function Portfolio({ onPlayVideo, onPlayShort }) {
  const { data: { portfolio } } = useCms();
  const [activeFilter, setActiveFilter] = useState(null);
  const filteredItems = portfolio.filter((item) => item.category === activeFilter);
  const visibleCategories = Object.entries(CATEGORIES)
    .filter(([id]) => portfolio.some((item) => item.category === id));
  const renderThumbnail = (item, index) => (
    <PortfolioThumbnail key={item.id ?? item.caseStudySlug ?? `${item.title}-${index}`} item={item} onPlayVideo={onPlayVideo} />
  );

  return (
    <section id="portfolio" className="portfolio">
      <div className="container">
        <h2 className="section-title">Our Portfolio</h2>

        <p className="text-center mb-4">Open a folder to see the work inside.</p>
        <div className="reference-folder-grid" role="group" aria-label="Portfolio categories">
          {visibleCategories.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-expanded={activeFilter === id}
              aria-controls="portfolio-grid"
              className={`reference-folder ${activeFilter === id ? 'is-open' : ''}`}
              onClick={() => setActiveFilter((current) => current === id ? null : id)}
            >
              <span className="reference-folder-back" aria-hidden="true" />
              <span className="reference-folder-paper" aria-hidden="true" />
              <span className="reference-folder-front"><strong>{label}</strong><small>{portfolio.filter((item) => item.category === id).length} projects</small></span>
            </button>
          ))}
        </div>

        {activeFilter && <div id="portfolio-grid" key={activeFilter} className="reference-folder-content">
          <div className="portfolio-layout portfolio-layout--systems">
            {filteredItems.filter((item) => item.category === 'bms').map(renderThumbnail)}
          </div>
          <div className="portfolio-layout portfolio-layout--creative">
            {filteredItems.filter((item) => item.category !== 'bms').map(renderThumbnail)}
          </div>
        </div>}

        <Shorts onPlayShort={onPlayShort} />
      </div>
    </section>
  );
}
