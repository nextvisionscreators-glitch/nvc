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
        <h2 className="section-title">Pricing Plans</h2>
        <p className="section-subtitle">Simple, transparent pricing to power your creative vision</p>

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
                      {option.name}
                    </button>
                  ))}
                </div>
                <div key={activeIndex} className={`pricing-card ${plan.featured ? 'featured' : ''}`}>
                  {plan.featured && (
                    <div className="pricing-badge">Most Popular</div>
                  )}

                  <div className="pricing-header">
                    <h3 className="pricing-name">{plan.name}</h3>
                    <p className="pricing-description">{plan.description}</p>
                    <div className="pricing-rate">
                      <div className="pricing-price">{plan.price}<span>/month</span></div>
                      {plan.original && (
                        <div className="pricing-original" aria-label={'Original price: ' + plan.original + ' per month'}>
                          <span aria-hidden="true">{plan.original}/month</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <details className="pricing-disclosure">
                    <summary>Plan details</summary>
                    <ul className="pricing-features">
                      {plan.features.map((feat, fIdx) => (
                        <li className={feat.included ? '' : 'not-included'} key={fIdx}>
                          <i
                            className={feat.included ? 'fas fa-check-circle' : 'fas fa-times-circle'}
                            aria-hidden="true"
                          ></i>
                          {feat.name}
                        </li>
                      ))}
                    </ul>
                  </details>

                  <a
                    href="#contact"
                    onClick={handleAction}
                    className={`btn-pricing ${plan.featured ? 'btn-pricing-primary' : 'btn-pricing-outline'}`}
                  >
                    {plan.name === 'Enterprise' ? 'Contact Sales' : 'Get Started'}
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
