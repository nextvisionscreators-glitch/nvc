import React from 'react';

/**
 * The heading block at the top of an interior page.
 *
 * Deliberately has no background, no border and no panel of its own: the
 * aurora field behind the page is the background, and the title floats
 * directly on it. Every interior page shares this so the four copies of the
 * old inline-styled hero can't drift apart again.
 */
export default function PageHero({ eyebrow, title, subtitle, children }) {
  return (
    <section className="page-hero">
      <div className="container">
        {eyebrow && <span className="page-hero__eyebrow">{eyebrow}</span>}
        <h1 className="page-hero__title">{title}</h1>
        {subtitle && <p className="page-hero__subtitle">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
