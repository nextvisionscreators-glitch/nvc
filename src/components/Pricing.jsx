import React, { useState } from 'react';
import { useCms } from '../data/CmsContext';

export default function Pricing({ onNavigate }) {
  const { data } = useCms();
  const { pricing } = data;
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeIndex = Math.min(selectedIndex, pricing.length - 1);
  const plan = pricing[activeIndex];


  const handleAction = (e) => {
    e.preventDefault();
    onNavigate('contact');
  };

  return (
    <section id="pricing" className="pricing">
      <div className="container">
        <h2 className="section-title">NextGen Service Packages &amp; Pricing</h2>
        <p className="section-subtitle">Choose the level of content, campaign support, or business software your work needs.</p>

        <div className="pricing-section-wrapper">
          <div id="pricing-list">
            {plan && (
              <>
                <div className="pricing-plan-selector" role="group" aria-label="Choose a pricing plan">
                  {pricing.map((option, index) => (
                    <button
                      key={option.id ?? index}
                      type="button"
                      aria-pressed={activeIndex === index}
                      onClick={() => setSelectedIndex(index)}
                    >
                      <span className="pricing-selector-name">{option.name}</span>
                      <span className="pricing-selector-price">{option.price}</span>
                    </button>
                  ))}
                </div>
                <div key={activeIndex} className={`pricing-card ${plan.featured ? 'featured' : ''}`}>
                  {plan.featured && (
                    <div className="pricing-badge">Most Popular</div>
                  )}

                  <div className="pricing-header">
                    <span className="pricing-eyebrow">{activeIndex === 2 ? 'Business software' : 'Monthly creative support'}</span>
                    <h3 className="pricing-name">{plan.name}</h3>
                    <p className="pricing-description">{plan.description}</p>
                    <div className="pricing-rate">
                      <div className="pricing-price">{plan.price}{(plan.period ?? '/month') && <span>{plan.period ?? '/month'}</span>}</div>
                      {plan.original && (
                        <div className="pricing-original" aria-label={'Original price: ' + plan.original + (plan.period ?? '/month')}>
                          <span aria-hidden="true">{plan.original}{plan.period ?? '/month'}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pricing-highlights" aria-label="Package highlights">
                    {(plan.features || []).filter((feature) => feature.included).slice(0, 3).map((feature) => (
                      <span key={feature.name}><i className="fas fa-check" aria-hidden="true" />{feature.name}</span>
                    ))}
                  </div>

                  <details className="pricing-disclosure">
                    <summary>See everything included</summary>
                    <h4 className="pricing-detail-heading">Core Deliverables</h4>
                    <ul className="pricing-features">
                      {(plan.features || []).map((feat, fIdx) => (
                        <li className={feat.included ? '' : 'not-included'} key={fIdx}>
                          <i
                            className={feat.included ? 'fas fa-check-circle' : 'fas fa-times-circle'}
                            aria-hidden="true"
                          ></i>
                          {feat.name}
                        </li>
                      ))}
                    </ul>
                    {plan.complimentary?.some((item) => item.trim()) && (
                      <>
                        <h4 className="pricing-detail-heading">Complimentary Value-Adds</h4>
                        <ul className="pricing-features">
                          {plan.complimentary.filter((item) => item.trim()).map((item, index) => (
                            <li key={index}><i className="fas fa-gift" aria-hidden="true" />{item}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    {plan.notes?.filter((note) => note.trim()).map((note, index) => <p className="pricing-plan-note" key={index}>{note}</p>)}
                  </details>

                  <a
                    href={plan.link || '#contact'}
                    onClick={plan.link ? undefined : handleAction}
                    className={`btn-pricing ${plan.featured ? 'btn-pricing-primary' : 'btn-pricing-outline'}`}
                  >
                    {plan.ctaLabel || 'Get Started'}
                  </a>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="row mt-5 justify-content-center">
          <div className="col-lg-8">
            <div className="pricing-guarantee">
              <i className="fas fa-shield-alt" aria-hidden="true" />
              <div>
                <h3>100% Satisfaction Guarantee</h3>
                <p>
                  We are committed to delivering premium quality work. If you are not completely satisfied
                  in the first 14 days, we will keep revising until it meets the standard you expected.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
