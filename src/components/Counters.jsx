import React, { useState } from 'react';

export default function Counters() {
  const [activeChartPoint, setActiveChartPoint] = useState(3);

  const chartData = [
    { period: 'Q1', reach: '1.8M Views', growth: '+45%', roas: '3.2x', x: 40, y: 130 },
    { period: 'Q2', reach: '4.5M Views', growth: '+120%', roas: '3.9x', x: 140, y: 95 },
    { period: 'Q3', reach: '9.2M Views', growth: '+215%', roas: '4.4x', x: 240, y: 55 },
    { period: 'Q4', reach: '15.8M Views', growth: '+340%', roas: '4.8x', x: 340, y: 20 },
  ];

  return (
    <section className="counter-section py-5" id="growth-metrics" aria-label="Example of campaign reporting">
      <div className="container">
        {/* Section Header */}
        <div className="text-center mb-5">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '5px 14px',
              borderRadius: '999px',
              background: 'color-mix(in srgb, var(--brand-red) 16%, transparent)',
              border: '1px solid color-mix(in srgb, var(--brand-red) 32%, transparent)',
              color: 'var(--brand-red-bright)',
              fontSize: '0.78rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              marginBottom: '10px',
            }}
          >
            <i className="fas fa-chart-line" aria-hidden="true" />
            <span>How We Measure Progress</span>
          </div>
          <h2 className="section-title">A Clear View of Campaign Progress</h2>
          <p className="section-subtitle">
            This illustrative quarterly view shows how we can discuss reach, creative work, and campaign decisions with clients.
          </p>
        </div>

        {/* Visual Growth Graph Showcase Card */}
        <div className="growth-chart-card glass-card p-4 p-md-5">
          <div className="row align-items-center g-4">
            {/* Chart Info */}
            <div className="col-lg-5">
              <span className="badge-new-pill mb-2">ILLUSTRATIVE REPORT</span>
              <h3 className="growth-chart-title mb-3">
                Compound Audience Reach &amp; Organic Engagement
              </h3>
              <p className="growth-chart-desc text-muted mb-4">
                A sample reporting layout, not a claim about a specific client campaign. We replace these example values with verified project data when available.
              </p>

              {/* Dynamic KPI Highlights */}
              <div className="growth-highlights-stack">
                <div className="growth-highlight-row">
                  <div className="highlight-dot red" />
                  <div>
                    <strong className="growth-kpi-title">+340% YoY Audience Growth</strong>
                    <p className="mb-0 small text-muted">Viral short-form repurposing &amp; high-CTR thumbnails</p>
                  </div>
                </div>
                <div className="growth-highlight-row">
                  <div className="highlight-dot cyan" />
                  <div>
                    <strong className="growth-kpi-title">4.8x Average Campaign ROAS</strong>
                    <p className="mb-0 small text-muted">Performance Meta &amp; Google ad creatives</p>
                  </div>
                </div>
                <div className="growth-highlight-row">
                  <div className="highlight-dot green" />
                  <div>
                    <strong className="growth-kpi-title">88.4% Average Retention Rate</strong>
                    <p className="mb-0 small text-muted">Optimized sound design and cinematic pacing</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive SVG Area Chart */}
            <div className="col-lg-7">
              <div className="svg-chart-container p-3 glass-card">
                <div className="d-flex justify-content-between align-items-center mb-3 px-2">
                  <span className="small text-muted fw-bold">SAMPLE QUARTERLY REACH CURVE</span>
                  <span className="small text-success fw-bold">Example data</span>
                </div>

                <div className="chart-svg-wrapper" style={{ position: 'relative', width: '100%', height: '180px' }}>
                  <svg viewBox="0 0 380 160" className="w-100 h-100" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#e2413c" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#22d3ee" />
                        <stop offset="60%" stopColor="#e2413c" />
                        <stop offset="100%" stopColor="#ff4d4f" />
                      </linearGradient>
                    </defs>

                    {/* Background Grid Lines */}
                    <line x1="20" y1="30" x2="360" y2="30" className="chart-grid-line" strokeDasharray="3 3" />
                    <line x1="20" y1="70" x2="360" y2="70" className="chart-grid-line" strokeDasharray="3 3" />
                    <line x1="20" y1="110" x2="360" y2="110" className="chart-grid-line" strokeDasharray="3 3" />
                    <line x1="20" y1="145" x2="360" y2="145" className="chart-grid-axis" />

                    {/* Area Fill */}
                    <path
                      d="M 40 130 C 90 120, 100 95, 140 95 C 190 95, 200 55, 240 55 C 290 55, 300 20, 340 20 L 340 145 L 40 145 Z"
                      fill="url(#chartGradient)"
                    />

                    {/* Glowing Stroke Curve */}
                    <path
                      d="M 40 130 C 90 120, 100 95, 140 95 C 190 95, 200 55, 240 55 C 290 55, 300 20, 340 20"
                      fill="none"
                      stroke="url(#lineGradient)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />

                    {/* Interactive Data Points */}
                    {chartData.map((pt, i) => (
                      <g
                        key={i}
                        className="chart-point-group"
                        style={{ cursor: 'pointer' }}
                        onClick={() => setActiveChartPoint(i)}
                      >
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={activeChartPoint === i ? 7 : 5}
                          fill={activeChartPoint === i ? '#fff' : '#e2413c'}
                          stroke="#e2413c"
                          strokeWidth="2.5"
                          className="chart-dot"
                        />
                      </g>
                    ))}
                  </svg>
                </div>

                {/* Milestone Detail Bar */}
                <div className="chart-milestones-row d-flex justify-content-between pt-2 border-top border-secondary border-opacity-25 mt-2">
                  {chartData.map((pt, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`chart-milestone-pill ${activeChartPoint === i ? 'active' : ''}`}
                      onClick={() => setActiveChartPoint(i)}
                    >
                      <span className="milestone-period">{pt.period}</span>
                      <span className="milestone-reach">{pt.reach}</span>
                      <span className="milestone-growth">{pt.growth}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
