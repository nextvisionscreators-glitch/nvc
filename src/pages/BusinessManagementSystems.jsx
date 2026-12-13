import PublicImage from '../components/PublicImage';
import React, { useState, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useCms } from '../data/CmsContext';
import { useSeo } from '../lib/useSeo';
import { api } from '../lib/api';
import Footer from '../components/Footer';
import '../styles/bms.css';

const MODULES = [
  {
    icon: 'fas fa-chart-line',
    title: '1. Dashboard & Analytics',
    badge: 'Executive Hub',
    desc: 'Real-time business overview, performance indicators (KPIs), multi-dimensional financial charts, and operational insights.',
    bullets: ['Executive KPI widgets', 'Custom visual report builder', 'Revenue & margin tracking'],
  },
  {
    icon: 'fas fa-users-cog',
    title: '2. Client & CRM Management',
    badge: 'Pipeline & Sales',
    desc: 'Customer profiles, lead pipeline tracking, automated follow-ups, communication history, and centralized client records.',
    bullets: ['Lead conversion funnels', 'Communication logs & notes', 'Client self-service access'],
  },
  {
    icon: 'fas fa-tasks',
    title: '3. Projects & Task Management',
    badge: 'Productivity',
    desc: 'Project assignments, task tracking, Kanban milestones, team collaboration boards, and deadline progress monitoring.',
    bullets: ['Interactive Kanban & Gantt', 'Team workload allocation', 'Milestone alerts'],
  },
  {
    icon: 'fas fa-file-invoice-dollar',
    title: '4. Finance & Invoice Management',
    badge: 'Billing & Accounting',
    desc: 'Income & expense ledgers, multi-currency invoice generation, automated payment receipts, and balance sheet reporting.',
    bullets: ['Multi-currency invoicing', 'Tax & discount calculation', 'Automated recurring billing'],
  },
  {
    icon: 'fas fa-boxes',
    title: '5. Inventory & Stock Management',
    badge: 'Supply Chain',
    desc: 'Comprehensive product catalogs, stock level monitoring, batch expiry tracking, purchase orders, and supplier hubs.',
    bullets: ['Real-time stock deduction', 'Low-stock automated alerts', 'Supplier PO management'],
  },
  {
    icon: 'fas fa-user-tie',
    title: '6. HR & Team Management',
    badge: 'Human Resources',
    desc: 'Employee directory, attendance logs, leave request approvals, payroll records, and staff performance evaluations.',
    bullets: ['Attendance & shifts logging', 'Leave request workflows', 'Salary & commission slips'],
  },
  {
    icon: 'fas fa-robot',
    title: '7. AI & Business Automation',
    badge: 'Optional Add-On',
    isAi: true,
    desc: 'Optional smart add-ons: AI-assisted business reporting, automated PDF/invoice OCR parsing, smart customer notifications, and custom bots.',
    bullets: ['Smart invoice OCR scanning', 'Automated WhatsApp alerts', 'Predictive sales insights'],
  },
  {
    icon: 'fas fa-shield-alt',
    title: '8. Administration & Access Control',
    badge: 'Enterprise Security',
    desc: 'Granular role-based permissions (RBAC), multi-user logins, detailed audit logs, and automated 1-click cloud database backups.',
    bullets: ['Custom roles (Admin, Cashier, etc.)', 'Immutable audit trails', 'Automated cloud snapshots'],
  },
];

const INDUSTRIES = [
  {
    icon: 'fas fa-hospital-user',
    name: 'Healthcare & Medical Centers',
    desc: 'Patient records, doctor appointment scheduling, lab report dispatching, and clinic billing workflows.',
  },
  {
    icon: 'fas fa-pills',
    name: 'Pharmacies & Retail Businesses',
    desc: 'Point-of-Sale (POS), batch expiry alerts, inventory re-ordering, barcode scanning, and supplier invoices.',
  },
  {
    icon: 'fas fa-bullhorn',
    name: 'Digital Marketing Agencies',
    desc: 'Client project trackers, video editing queues, team timesheets, retainer invoicing, and media asset storage.',
  },
  {
    icon: 'fas fa-shopping-bag',
    name: 'E-Commerce Businesses',
    desc: 'Multi-store orders sync, inventory forecasting, dispatch tracking, customer return logs, and sales margins.',
  },
  {
    icon: 'fas fa-graduation-cap',
    name: 'Educational Institutions',
    desc: 'Student admissions, fee challans, batch scheduling, exam grading, and attendance management.',
  },
  {
    icon: 'fas fa-building',
    name: 'Corporate Offices',
    desc: 'Internal request ticketing, vendor management, asset register, payroll, and departmental budgets.',
  },
  {
    icon: 'fas fa-briefcase',
    name: 'Service-Based Businesses',
    desc: 'Field service dispatching, customer quotes, contract approvals, warranty tracking, and client logs.',
  },
  {
    icon: 'fas fa-rocket',
    name: 'Startups & Growing Enterprises',
    desc: 'Scalable operational ERP foundations engineered to replace messy spreadsheets without high monthly SaaS fees.',
  },
];

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Requirements Analysis',
    desc: 'Deep-dive discovery to analyze your current operational bottlenecks, user roles, data sources, and business objectives.',
  },
  {
    num: '02',
    title: 'System Planning & Architecture',
    desc: 'Defining database schemas, entity relationships, security levels, UI wireframes, and module integrations.',
  },
  {
    num: '03',
    title: 'UI/UX & System Development',
    desc: 'Building modern responsive interfaces and robust backend logic tailored to your exact daily workflows.',
  },
  {
    num: '04',
    title: 'Testing & Quality Assurance',
    desc: 'Rigorous security audit, load tests, permission isolation tests, and user acceptance testing with your team.',
  },
  {
    num: '05',
    title: 'Deployment & Ongoing Support',
    desc: 'Cloud deployment, initial data migration from spreadsheets, staff training, and continuous maintenance.',
  },
];

const BMS_FAQS = [
  {
    q: 'How is BMS pricing structured?',
    a: 'Every Business Management System is custom-built based on the specific modules, user count, database architecture, and integrations your business needs. Rather than locking you into expensive monthly per-seat SaaS subscriptions, NVC delivers customized management software with clear, quotation-based project pricing.',
  },
  {
    q: 'Can the system be customized for medical clinics or pharmacies?',
    a: 'Yes. While BMS serves agencies, retail businesses, and corporate companies, we build tailored industry configurations for medical centers (patient queuing, doctor schedules, health records) and pharmacies (POS, batch expiry monitoring, drug inventory).',
  },
  {
    q: 'Are the AI and automation features mandatory?',
    a: 'No. AI features—such as automated invoice OCR scanning, predictive sales analytics, and automated WhatsApp alert triggers—are offered as optional add-ons. You only pay for the automation tools that directly benefit your workflow.',
  },
  {
    q: 'Who owns the software and business data?',
    a: 'You do. Your data is 100% private and hosted on your preferred cloud infrastructure or local secure server. We provide full database ownership, automated backups, and zero third-party vendor lock-in.',
  },
  {
    q: 'Can we migrate existing data from Excel spreadsheets?',
    a: 'Absolutely. During Step 5 (Deployment), our engineering team formats and migrates your existing customer lists, product catalogs, historical sales, and inventory data directly into your new BMS database.',
  },
];

export default function BusinessManagementSystems() {
  const { data, source } = useCms();
  const formRef = useRef(null);

  useSeo({
    title: 'Business Management Systems (BMS) & Software Development | Next Vision Creators',
    description:
      'Custom ERP, CRM, and business automation software for clinics, pharmacies, marketing agencies, retail stores, and growing enterprises worldwide.',
    siteName: 'Next Vision Creators',
  });

  const general = data?.general || {};
  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');

  const bmsProjects = useMemo(() => {
    return (data?.caseStudies || []).filter(
      (cs) => cs.service_category === 'Business Management Systems' && cs.is_published !== false
    );
  }, [data?.caseStudies]);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    industry: 'Digital Marketing Agency',
    staffCount: '1-10 staff members',
    selectedModules: ['Dashboard & Analytics', 'Client & CRM Management', 'Finance & Invoice Management'],
    includeAiAddon: false,
    requirements: '',
    website: '', // honeypot
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [activePreviewTab, setActivePreviewTab] = useState('analytics');

  const toggleModuleSelection = (moduleName) => {
    setFormData((prev) => {
      const exists = prev.selectedModules.includes(moduleName);
      return {
        ...prev,
        selectedModules: exists
          ? prev.selectedModules.filter((m) => m !== moduleName)
          : [...prev.selectedModules, moduleName],
      };
    });
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.website) return;
    setIsSubmitting(true);
    setErrorMessage('');
    setWhatsappUrl('');

    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        service: 'Business Management Systems (BMS)',
        message: `Company: ${formData.company || 'N/A'}\nIndustry: ${formData.industry}\nStaff Count: ${formData.staffCount}\nModules: ${formData.selectedModules.join(', ')}\nAI Addon: ${formData.includeAiAddon ? 'Yes' : 'No'}\n\nProject Scope:\n${formData.requirements}`,
        website: formData.website,
      };

      const message = [
        '*BMS Consultation Request*',
        `Name: ${payload.name}`,
        `Email: ${payload.email}`,
        `Phone: ${payload.phone}`,
        payload.message,
      ].join('\n');
      const preparedWhatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

      if (source !== 'server') {
        setWhatsappUrl(preparedWhatsappUrl);
        window.open(preparedWhatsappUrl, '_blank', 'noopener,noreferrer');
        return;
      }

      await api.post('/api/v1/leads', payload);
      setSubmitSuccess(true);
    } catch {
      setErrorMessage('We could not save your request. Please send it through WhatsApp instead.');
      const message = [
        '*BMS Consultation Request*',
        `Name: ${formData.name}`,
        `Email: ${formData.email}`,
        `Phone: ${formData.phone}`,
        `Company: ${formData.company || 'N/A'}`,
        `Industry: ${formData.industry}`,
        `Staff Count: ${formData.staffCount}`,
        `Modules: ${formData.selectedModules.join(', ')}`,
        `AI Addon: ${formData.includeAiAddon ? 'Yes' : 'No'}`,
        `Project Scope: ${formData.requirements}`,
      ].join('\n');
      setWhatsappUrl(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Structured Data (JSON-LD) for SEO & AEO
  const schemaData = useMemo(() => {
    return {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'Business Management Systems (BMS)',
      serviceType: 'Software Development & Business Automation',
      provider: {
        '@type': 'Organization',
        name: 'Next Vision Creators',
        url: 'https://nextvisioncreator.com',
      },
      areaServed: 'Worldwide',
      description:
        'Custom Business Management Systems (BMS) centralizing ERP, CRM, inventory, HR, and automated operations for clinics, pharmacies, agencies, and retail enterprises.',
      offers: {
        '@type': 'Offer',
        priceCurrency: 'USD',
        price: '0.00',
        priceSpecification: {
          '@type': 'PriceSpecification',
          priceCurrency: 'USD',
          name: 'Custom Quote',
        },
      },
    };
  }, []);

  return (
    <div className="bms-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
      />

      <div className="bms-glow-top" aria-hidden="true" />

      {/* 1. Hero Section */}
      <section className="bms-hero text-center">
        <div className="container">
          <div className="bms-eyebrow">
            <span className="bms-eyebrow-dot" aria-hidden="true" />
            <i className="fas fa-microchip" aria-hidden="true" />
            <span>NVC Digital Solution Software and Automation</span>
          </div>

          <h1 className="bms-hero-title">
            Smart Business Operations.{' '}
            <span className="bms-title-gradient">Simplified Management.</span>
          </h1>

          <p className="bms-hero-desc">
            Streamline your business operations with customized <strong>Business Management Systems (BMS)</strong> designed to centralize your workflow, automate daily tasks, and eliminate operational bottlenecks.
          </p>

          <div className="bms-hero-actions">
            <button type="button" onClick={scrollToForm} className="bms-btn-primary">
              <i className="fas fa-calendar-check" aria-hidden="true" />
              <span>Request BMS Consultation</span>
            </button>
            <a
              href={`https://wa.me/${cleanPhone}?text=Hello%20Next%20Vision%20Creators%2C%20I%20am%20interested%20in%20a%20custom%20Business%20Management%20System%20(BMS)%20for%20my%20company.`}
              target="_blank"
              rel="noopener noreferrer"
              className="bms-btn-secondary"
            >
              <i className="fab fa-whatsapp text-success" aria-hidden="true" />
              <span>Direct WhatsApp Inquiry</span>
            </a>
          </div>

          {/* Metric Badges */}
          <div className="bms-metric-strip">
            <div className="bms-metric-item">
              <i className="fas fa-puzzle-piece" />
              <span>100% Customized Architecture</span>
            </div>
            <div className="bms-metric-item">
              <i className="fas fa-user-lock" />
              <span>Granular Role-Based Access (RBAC)</span>
            </div>
            <div className="bms-metric-item">
              <i className="fas fa-globe" />
              <span>Worldwide Cloud Deployment</span>
            </div>
            <div className="bms-metric-item">
              <i className="fas fa-brain" />
              <span>Optional AI Workflow Add-Ons</span>
            </div>
          </div>

          {/* Interactive SaaS Software Mockup Window */}
          <div className="bms-saas-showcase">
            <div className="bms-saas-window">
              {/* Window Header */}
              <div className="bms-window-bar">
                <div className="bms-traffic-dots" aria-hidden="true">
                  <span className="bms-dot bms-dot-red" />
                  <span className="bms-dot bms-dot-yellow" />
                  <span className="bms-dot bms-dot-green" />
                </div>
                <div className="bms-window-url">
                  <i className="fas fa-lock text-success" aria-hidden="true" />
                  <span>https://bms.nextvisioncreator.com/live-demo</span>
                </div>
                <div className="bms-window-status">
                  <span className="bms-live-pulse" aria-hidden="true" />
                  <span>Production v3.4 &bull; 99.98% SLA</span>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="bms-saas-tabs-bar" role="tablist">
                <button
                  type="button"
                  className={`bms-saas-tab-btn ${activePreviewTab === 'analytics' ? 'active' : ''}`}
                  onClick={() => setActivePreviewTab('analytics')}
                >
                  <i className="fas fa-chart-line text-info" aria-hidden="true" />
                  <span>Executive Analytics</span>
                </button>
                <button
                  type="button"
                  className={`bms-saas-tab-btn ${activePreviewTab === 'crm' ? 'active' : ''}`}
                  onClick={() => setActivePreviewTab('crm')}
                >
                  <i className="fas fa-users-cog text-primary" aria-hidden="true" />
                  <span>Client CRM &amp; Pipeline</span>
                </button>
                <button
                  type="button"
                  className={`bms-saas-tab-btn ${activePreviewTab === 'inventory' ? 'active' : ''}`}
                  onClick={() => setActivePreviewTab('inventory')}
                >
                  <i className="fas fa-boxes text-warning" aria-hidden="true" />
                  <span>Inventory &amp; Operations</span>
                </button>
                <button
                  type="button"
                  className={`bms-saas-tab-btn ${activePreviewTab === 'ai' ? 'active' : ''}`}
                  onClick={() => setActivePreviewTab('ai')}
                >
                  <i className="fas fa-robot text-danger" aria-hidden="true" />
                  <span>AI Automation Hub</span>
                </button>
              </div>

              {/* Dynamic Viewport */}
              <div className="bms-saas-viewport">
                {activePreviewTab === 'analytics' && (
                  <div>
                    <div className="bms-saas-kpi-row">
                      <div className="bms-kpi-card">
                        <div className="bms-kpi-top">
                          <span className="bms-kpi-label">Gross Revenue (MTD)</span>
                          <i className="fas fa-arrow-trend-up text-success" />
                        </div>
                        <div className="bms-kpi-val">$184,250</div>
                        <span className="bms-kpi-trend positive">+24.8% vs last month</span>
                      </div>
                      <div className="bms-kpi-card">
                        <div className="bms-kpi-top">
                          <span className="bms-kpi-label">Active Client Accounts</span>
                          <i className="fas fa-user-check text-info" />
                        </div>
                        <div className="bms-kpi-val">428</div>
                        <span className="bms-kpi-trend neutral">99.4% retention rate</span>
                      </div>
                      <div className="bms-kpi-card">
                        <div className="bms-kpi-top">
                          <span className="bms-kpi-label">Process Automation</span>
                          <i className="fas fa-bolt text-warning" />
                        </div>
                        <div className="bms-kpi-val">94.2%</div>
                        <span className="bms-kpi-trend positive">3,120 manual hrs saved</span>
                      </div>
                      <div className="bms-kpi-card">
                        <div className="bms-kpi-top">
                          <span className="bms-kpi-label">Average Response SLA</span>
                          <i className="fas fa-stopwatch text-danger" />
                        </div>
                        <div className="bms-kpi-val">12m 40s</div>
                        <span className="bms-kpi-trend positive">Instant automated dispatch</span>
                      </div>
                    </div>

                    <div className="bms-preview-split">
                      <div className="bms-preview-panel">
                        <div className="bms-panel-title">
                          <span>Monthly Revenue Distribution (USD)</span>
                          <span className="badge bg-primary-subtle text-primary" style={{ fontSize: '0.72rem' }}>Illustrative Preview</span>
                        </div>
                        <div className="bms-revenue-chart">
                          {[
                            { m: 'May', h: '45%', v: '$85K' },
                            { m: 'Jun', h: '62%', v: '$118K' },
                            { m: 'Jul', h: '78%', v: '$144K' },
                            { m: 'Aug', h: '70%', v: '$132K' },
                            { m: 'Sep', h: '88%', v: '$162K' },
                            { m: 'Oct', h: '100%', v: '$184K' },
                          ].map((bar, bIdx) => (
                            <div key={bIdx} className="bms-revenue-column">
                              <span className="bms-revenue-value">{bar.v}</span>
                              <div className="bms-revenue-bar-track">
                                <div className="bms-revenue-bar" style={{
                                  height: bar.h,
                                  opacity: bIdx === 5 ? 1 : 0.75,
                                }} />
                              </div>
                              <span className="bms-revenue-month">{bar.m}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bms-preview-panel">
                        <div className="bms-panel-title">
                          <span>Audit Trail &amp; Events</span>
                          <span className="badge bg-success-subtle text-success" style={{ fontSize: '0.72rem' }}>Encrypted</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {[
                            { time: '2m ago', user: 'Dr. Z. Ahmed', action: 'Approved Batch Order #4092' },
                            { time: '14m ago', user: 'Finance Bot', action: 'Dispatched Invoice to Apex Agency' },
                            { time: '38m ago', user: 'T. Ahmad (Admin)', action: 'Configured Multi-Role RBAC' },
                            { time: '1h ago', user: 'Cloud S3', action: 'Daily Encrypted Snapshot Verified' },
                          ].map((log, lIdx) => (
                            <div key={lIdx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                              <div>
                                <span style={{ fontWeight: 600, color: 'var(--text)' }}>{log.user}</span>
                                <div style={{ color: 'var(--muted)', fontSize: '0.72rem' }}>{log.action}</div>
                              </div>
                              <span style={{ color: 'var(--muted)', fontSize: '0.7rem' }}>{log.time}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activePreviewTab === 'crm' && (
                  <div>
                    <div className="bms-panel-title">
                      <span>Enterprise Sales &amp; Client Pipeline</span>
                      <span className="badge bg-info-subtle text-info" style={{ fontSize: '0.75rem' }}>Kanban Flow</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                      {[
                        { stage: 'Inbound Inquiry', count: 18, color: '#38bdf8', deals: ['Horizon Medical Center', 'Apex Media London', 'Falcon Pharmacy POS'] },
                        { stage: 'Architecture Discovery', count: 7, color: '#818cf8', deals: ['Prime Logistics ERP', 'Vanguard E-Commerce'] },
                        { stage: 'Proposal & Security', count: 12, color: '#f59e0b', deals: ['Dr. Tariq Dental Network', 'Velocity Studio Group'] },
                        { stage: 'Closed & Deployed', count: 42, color: '#22c55e', deals: ['Global Visa Consultants', 'Nordic Retail Group'] },
                      ].map((col, cIdx) => (
                        <div key={cIdx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '8px', borderBottom: `2px solid ${col.color}` }}>
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text)' }}>{col.stage}</span>
                            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: col.color }}>{col.count}</span>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {col.deals.map((deal, dIdx) => (
                              <div key={dIdx} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '8px', padding: '10px', fontSize: '0.78rem', color: 'var(--text)' }}>
                                <div style={{ fontWeight: 600 }}>{deal}</div>
                                <div style={{ color: 'var(--muted)', fontSize: '0.7rem', marginTop: '4px' }}>BMS Enterprise Stack</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activePreviewTab === 'inventory' && (
                  <div>
                    <div className="bms-panel-title">
                      <span>Real-Time Inventory &amp; Point-of-Sale (POS) Stock Manager</span>
                      <span className="badge bg-warning-subtle text-warning" style={{ fontSize: '0.75rem' }}>Auto-Deduction Active</span>
                    </div>
                    <div className="table-responsive">
                      <table className="table table-borderless align-middle" style={{ color: 'var(--text)', fontSize: '0.84rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--muted)' }}>
                            <th>SKU / Product</th>
                            <th>Category</th>
                            <th>Stock Level</th>
                            <th>Threshold Alert</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[
                            { sku: 'MED-7021', name: 'Amoxicillin Trihydrate 500mg', cat: 'Pharmacy Retail', stock: '1,420 units', thresh: '200 units', status: 'Optimal', badge: 'bg-success' },
                            { sku: 'CLIN-4012', name: 'Sterile Diagnostic Kit A4', cat: 'Medical Clinic', stock: '84 units', thresh: '100 units', status: 'Low Stock Alert', badge: 'bg-warning' },
                            { sku: 'RET-9901', name: 'Barcoded Thermal Rolls (Bulk)', cat: 'Hardware Supply', stock: '650 rolls', thresh: '150 rolls', status: 'Optimal', badge: 'bg-success' },
                            { sku: 'POS-1120', name: 'Smart Wireless Barcode Scanner', cat: 'POS Hardware', stock: '14 units', thresh: '5 units', status: 'Re-ordered', badge: 'bg-info' },
                          ].map((item, iIdx) => (
                            <tr key={iIdx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                              <td><strong>{item.sku}</strong> &mdash; {item.name}</td>
                              <td><span className="badge bg-secondary-subtle" style={{ fontSize: '0.72rem' }}>{item.cat}</span></td>
                              <td>{item.stock}</td>
                              <td>{item.thresh}</td>
                              <td><span className={`badge ${item.badge}`} style={{ fontSize: '0.72rem' }}>{item.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activePreviewTab === 'ai' && (
                  <div>
                    <div className="bms-panel-title">
                      <span>AI Workflow &amp; Automated Pipeline Dispatcher</span>
                      <span className="badge bg-danger-subtle text-danger" style={{ fontSize: '0.75rem' }}>Intelligent Agents</span>
                    </div>
                    <div className="row g-3">
                      <div className="col-md-6">
                        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(226,65,60,0.3)', borderRadius: '12px', padding: '16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                            <i className="fas fa-file-invoice text-danger" style={{ fontSize: '1.2rem' }} />
                            <strong style={{ fontSize: '0.9rem' }}>Smart Invoice OCR Extraction</strong>
                          </div>
                          <p style={{ color: 'var(--muted)', fontSize: '0.8rem', lineHeight: 1.5, margin: 0 }}>
                            Drag &amp; drop any supplier PDF or scanned receipt. The AI model extracts line items, tax IDs, invoice totals, and pushes directly into your accounting ledger with 99.8% precision.
                          </p>
                          <div style={{ marginTop: '12px', padding: '8px 12px', background: 'rgba(34,197,94,0.1)', borderRadius: '6px', fontSize: '0.75rem', color: '#22c55e' }}>
                            <i className="fas fa-check-circle me-1" /> Automated 1,480 PDF invoices processed this month
                          </div>
                        </div>
                      </div>
                      <div className="col-md-6">
                        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(43,107,243,0.3)', borderRadius: '12px', padding: '16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                            <i className="fab fa-whatsapp text-success" style={{ fontSize: '1.2rem' }} />
                            <strong style={{ fontSize: '0.9rem' }}>Automated WhatsApp Dispatch Gateway</strong>
                          </div>
                          <p style={{ color: 'var(--muted)', fontSize: '0.8rem', lineHeight: 1.5, margin: 0 }}>
                            Send appointment reminders, payment receipts, delivery dispatches, and emergency alerts directly to clients and patients through verified official WhatsApp Business API endpoints.
                          </p>
                          <div style={{ marginTop: '12px', padding: '8px 12px', background: 'rgba(56,189,248,0.1)', borderRadius: '6px', fontSize: '0.75rem', color: '#38bdf8' }}>
                            <i className="fas fa-paper-plane me-1" /> 98.6% Open Rate &bull; Real-time read receipt webhook
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tech Architecture Badges */}
            <div className="bms-tech-architecture-strip">
              <span className="bms-tech-pill"><i className="fab fa-react" /> React 19 Frontend</span>
              <span className="bms-tech-pill"><i className="fab fa-node-js" /> Node.js &amp; Express API</span>
              <span className="bms-tech-pill"><i className="fas fa-database" /> PostgreSQL / SQLite Engine</span>
              <span className="bms-tech-pill"><i className="fas fa-shield-halved" /> AES-256 Cloud Encryption</span>
              <span className="bms-tech-pill"><i className="fas fa-key" /> Granular RBAC Permissions</span>
              <span className="bms-tech-pill"><i className="fas fa-cloud-arrow-up" /> Automated S3 Snapshots</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Service Overview */}
      <section className="py-5">
        <div className="container">
          <div className="bms-section-header">
            <span className="bms-section-badge">Service Overview</span>
            <h2 className="bms-section-title">One Centralized Platform Built for Your Business</h2>
            <p className="bms-section-desc">
              Next Vision Creators develops customized Business Management Systems (BMS) that help businesses manage their entire operation through one intuitive digital platform. From customer CRM and financial invoicing to employee administration, inventory management, and business analytics, our solutions are architected around your organization's specific operational needs.
            </p>
          </div>

          {/* Quick Specifications Table */}
          <div className="row justify-content-center mb-5">
            <div className="col-lg-9">
              <table className="bms-badge-table" aria-label="BMS Service Details">
                <thead>
                  <tr>
                    <th>Service Specification</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Service Name</strong></td>
                    <td>Business Management Systems (BMS)</td>
                  </tr>
                  <tr>
                    <td><strong>Category</strong></td>
                    <td>Software Development &amp; Business Process Automation</td>
                  </tr>
                  <tr>
                    <td><strong>Service Type</strong></td>
                    <td>Custom Modular Development (Web, Tablet &amp; Mobile Responsive)</td>
                  </tr>
                  <tr>
                    <td><strong>Pricing Model</strong></td>
                    <td>Custom Quotation (Based on requested modules, users &amp; database scope)</td>
                  </tr>
                  <tr>
                    <td><strong>Delivery &amp; Deployment</strong></td>
                    <td>Staged Milestones based on project scope &bull; Worldwide Availability</td>
                  </tr>
                  <tr>
                    <td><strong>Primary Call to Action</strong></td>
                    <td>Request a 1-on-1 Consultation &amp; System Architecture Discovery</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Core Modules Grid */}
      <section className="py-5 bms-alt-section">
        <div className="container">
          <div className="bms-section-header">
            <span className="bms-section-badge">Modular Architecture</span>
            <h2 className="bms-section-title">Key Features &amp; Functional Modules</h2>
            <p className="bms-section-desc">
              Select only the modules your business needs today, and scale seamlessly with new features as your company expands.
            </p>
          </div>

          <div className="bms-modules-grid">
            {MODULES.map((mod, idx) => (
              <div
                key={idx}
                className={`bms-module-card ${mod.isAi ? 'featured-ai' : ''}`}
              >
                <div className="bms-module-header">
                  <div className="bms-module-icon">
                    <i className={mod.icon} aria-hidden="true" />
                  </div>
                  <span className={`bms-module-pill ${mod.isAi ? 'highlight-ai' : ''}`}>
                    {mod.badge}
                  </span>
                </div>
                <h3 className="bms-module-title">{mod.title}</h3>
                <p className="bms-module-desc">{mod.desc}</p>
                <ul className="bms-module-bullets">
                  {mod.bullets.map((b, bIdx) => (
                    <li key={bIdx}>
                      <i className="fas fa-check-circle" aria-hidden="true" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Industries We Serve */}
      <section className="py-5">
        <div className="container">
          <div className="bms-section-header">
            <span className="bms-section-badge">Target Sectors</span>
            <h2 className="bms-section-title">Industries We Serve</h2>
            <p className="bms-section-desc">
              Whether you run a medical clinic, pharmacy, digital agency, retail store, or growing enterprise, we adapt our management system to your operational reality.
            </p>
          </div>

          <div className="bms-industry-grid">
            {INDUSTRIES.map((ind, idx) => (
              <div key={idx} className="bms-industry-card">
                <div className="bms-industry-icon">
                  <i className={ind.icon} aria-hidden="true" />
                </div>
                <h3 className="bms-industry-title">{ind.name}</h3>
                <p className="bms-industry-desc">{ind.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. BMS Systems Portfolio: Completed Client Deployments */}
      <section className="py-5 bms-portfolio-section" id="bms-portfolio">
        <div className="container">
          <div className="bms-section-header">
            <span className="bms-section-badge">
              <i className="fas fa-layer-group me-1" aria-hidden="true" />
              Client Deployments
            </span>
            <h2 className="bms-section-title">BMS Systems Portfolio</h2>
            <p className="bms-section-desc">
              Explore completed, real-world business management platforms engineered and deployed by Next Vision Creators. These customized workspaces are actively powering daily client operations.
            </p>
          </div>

          <div className="bms-portfolio-list">
            {bmsProjects.map((project, idx) => (
              <article key={project.id || idx} className="bms-portfolio-card">
                <div className="row g-4 align-items-center">
                  {/* Visual System Preview */}
                  <div className={`col-lg-6 ${idx % 2 === 1 ? 'order-lg-2' : ''}`}>
                    <div className="bms-portfolio-preview-wrap">
                      <div className="bms-portfolio-preview-bar">
                        <div className="bms-traffic-dots">
                          <span className="bms-dot bms-dot-red" />
                          <span className="bms-dot bms-dot-yellow" />
                          <span className="bms-dot bms-dot-green" />
                        </div>
                        <div className="bms-portfolio-preview-url">
                          <i className="fas fa-lock text-success" />
                          <span>{project.liveUrl ? project.liveUrl.replace('https://', '') : 'workspace.live'}</span>
                        </div>
                        <span className="bms-portfolio-live-tag">
                          <span className="bms-live-pulse" /> Live Client System
                        </span>
                      </div>
                      <div className="bms-portfolio-img-container">
                        <PublicImage
                          src={project.dashboard_image || '/images/bms/bfc-dashboard.svg'}
                          alt={`${project.title} Interface Preview`}
                          className="bms-portfolio-img"
                          loading="lazy"
                        />
                        {project.liveUrl && (
                          <div className="bms-portfolio-overlay">
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bms-portfolio-overlay-btn"
                            >
                              <i className="fas fa-arrow-up-right-from-square me-2" />
                              Open Live Production Workspace
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Project Details */}
                  <div className={`col-lg-6 ${idx % 2 === 1 ? 'order-lg-1' : ''}`}>
                    <div className="bms-portfolio-content">
                      <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
                        {project.logo_image && (
                          <div className="bms-portfolio-logo-badge">
                            <PublicImage src={project.logo_image} alt={`${project.client_name} logo`} />
                          </div>
                        )}
                        <div>
                          <span className="bms-portfolio-category-pill">
                            {project.industry_category || project.service_category}
                          </span>
                          <div className="bms-portfolio-client-sub">{project.client_name}</div>
                        </div>
                      </div>

                      <h3 className="bms-portfolio-heading">{project.title}</h3>
                      <p className="bms-portfolio-summary">{project.summary}</p>

                      {/* Key Features Grid */}
                      <div className="bms-portfolio-features">
                        <h4 className="bms-portfolio-features-title">
                          <i className="fas fa-cubes text-info me-2" />
                          Key Operational Modules &amp; Features:
                        </h4>
                        <div className="bms-features-grid">
                          {(project.key_features || project.strategy_highlights || []).slice(0, 8).map((feat, fIdx) => (
                            <div key={fIdx} className="bms-feature-chip">
                              <i className="fas fa-check-circle" />
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* CTA Actions */}
                      <div className="bms-portfolio-actions">
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bms-btn-primary bms-btn-sm"
                          >
                            <i className="fas fa-external-link-alt" />
                            <span>View Live Project</span>
                          </a>
                        )}
                        <Link
                          to={`/case-studies/${project.slug}`}
                          className="bms-btn-secondary bms-btn-sm"
                        >
                          <i className="fas fa-file-alt" />
                          <span>View Case Study</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Why Choose NVC */}
      <section className="py-5 bms-alt-section">
        <div className="container">
          <div className="bms-section-header">
            <span className="bms-section-badge">Competitive Advantage</span>
            <h2 className="bms-section-title">Why Choose NVC for BMS Development?</h2>
            <p className="bms-section-desc">
              Avoid rigid off-the-shelf software and costly monthly per-user licensing fees. We build custom platforms engineered for long-term ownership.
            </p>
          </div>

          <div className="bms-benefits-grid">
            <div className="bms-benefit-box">
              <div className="bms-benefit-icon"><i className="fas fa-sliders-h" /></div>
              <div>
                <h4 className="bms-benefit-title">Tailored Workflow Engineering</h4>
                <p className="bms-benefit-desc">Built 100% around your exact business stages, terminology, forms, and approval chains.</p>
              </div>
            </div>

            <div className="bms-benefit-box">
              <div className="bms-benefit-icon"><i className="fas fa-layer-group" /></div>
              <div>
                <h4 className="bms-benefit-title">Centralized Operations</h4>
                <p className="bms-benefit-desc">Eliminate disjointed spreadsheets and fragmented tools with a single source of operational truth.</p>
              </div>
            </div>

            <div className="bms-benefit-box">
              <div className="bms-benefit-icon"><i className="fas fa-expand-arrows-alt" /></div>
              <div>
                <h4 className="bms-benefit-title">Modular &amp; Expandable</h4>
                <p className="bms-benefit-desc">Start lean with essential modules and easily plug in inventory, HR, or AI features later.</p>
              </div>
            </div>

            <div className="bms-benefit-box">
              <div className="bms-benefit-icon"><i className="fas fa-bolt" /></div>
              <div>
                <h4 className="bms-benefit-title">Automated Daily Tasks</h4>
                <p className="bms-benefit-desc">Automate recurring invoices, inventory replenishment triggers, and WhatsApp status alerts.</p>
              </div>
            </div>

            <div className="bms-benefit-box">
              <div className="bms-benefit-icon"><i className="fas fa-user-shield" /></div>
              <div>
                <h4 className="bms-benefit-title">Role-Based Security</h4>
                <p className="bms-benefit-desc">Ensure cashiers, doctors, managers, and staff only access the specific data their role permits.</p>
              </div>
            </div>

            <div className="bms-benefit-box">
              <div className="bms-benefit-icon"><i className="fas fa-headset" /></div>
              <div>
                <h4 className="bms-benefit-title">Ongoing Support &amp; SLA</h4>
                <p className="bms-benefit-desc">Dedicated onboarding training, database health monitoring, and reliable technical assistance.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Development Process */}
      <section className="py-5">
        <div className="container">
          <div className="bms-section-header">
            <span className="bms-section-badge">How We Build</span>
            <h2 className="bms-section-title">Our 5-Step Development Process</h2>
            <p className="bms-section-desc">
              From initial discovery to final staff onboarding, our structured methodology ensures seamless implementation with zero downtime.
            </p>
          </div>

          <div className="bms-process-timeline">
            {PROCESS_STEPS.map((step, idx) => (
              <div key={idx} className="bms-process-card">
                <div className="bms-step-number">{step.num}</div>
                <h3 className="bms-process-title">{step.title}</h3>
                <p className="bms-process-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Interactive Consultation & Scope Builder Form */}
      <section className="py-5" ref={formRef} id="consultation">
        <div className="container">
          <div className="bms-quote-section">
            <div className="row g-5 align-items-center">
              <div className="col-lg-5">
                <span className="bms-section-badge">Start Your Digital Transformation</span>
                <h2 style={{ fontSize: 'clamp(2rem, 3.2vw, 2.7rem)', fontWeight: 800, color: 'var(--text)', marginBottom: '1rem' }}>
                  Ready to Digitize Your Business?
                </h2>
                <p style={{ color: 'var(--text-soft)', fontSize: '1.05rem', lineHeight: 1.6, marginBottom: '2rem' }}>
                  Let's engineer a management platform that fits your exact workflow, simplifies daily operations, and supports your future growth.
                </p>

                <div className="d-flex flex-column gap-3 mb-4">
                  <div className="d-flex align-items-center gap-3">
                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(34, 211, 238, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#22d3ee' }}>
                      <i className="fas fa-check" />
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text)' }}>No Generic Off-the-Shelf Compromises</strong>
                      <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Engineered to your custom operating procedure</div>
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-3">
                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(52, 211, 153, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34d399' }}>
                      <i className="fas fa-database" />
                    </div>
                    <div>
                      <strong style={{ color: 'var(--text)' }}>Full Database &amp; Code Ownership</strong>
                      <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>Host on your own cloud or private servers</div>
                    </div>
                  </div>
                </div>

                <div className="p-3 bms-contact-panel">
                  <div className="d-flex align-items-center gap-2 mb-1" style={{ color: '#e2413c', fontWeight: 700, fontSize: '0.9rem' }}>
                    <i className="fab fa-whatsapp" /> Direct Creative Technical Team
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-soft)', margin: 0 }}>
                    Have urgent architectural questions? WhatsApp us directly at <a href={`https://wa.me/${cleanPhone}`} style={{ color: '#22d3ee', textDecoration: 'underline' }}>+92 331 6996815</a>.
                  </p>
                </div>
              </div>

              <div className="col-lg-7">
                {submitSuccess ? (
                  <div className="p-4 text-center" style={{ background: 'rgba(52, 211, 153, 0.1)', border: '1px solid rgba(52, 211, 153, 0.3)', borderRadius: '18px' }}>
                    <i className="fas fa-check-circle text-success mb-3" style={{ fontSize: '3rem' }} />
                    <h3 style={{ color: 'var(--text)', fontWeight: 700 }}>Consultation Request Received!</h3>
                    <p style={{ color: 'var(--text-soft)', marginBottom: '1.5rem' }}>
                      Thank you for detailing your business requirements. Our senior systems architect will review your requested modules and reach out within 24 hours with an initial scope outline and quotation.
                    </p>
                    <button
                      type="button"
                      className="bms-btn-primary"
                      onClick={() => setSubmitSuccess(false)}
                    >
                      Submit Another Scope
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} style={{ background: 'var(--glass-bg)', padding: '2rem', borderRadius: '18px', border: '1px solid var(--glass-border)' }}>
                    {errorMessage && (
                      <div className="alert alert-danger mb-4" role="alert">
                        {errorMessage}
                      </div>
                    )}

                    {whatsappUrl && !errorMessage && (
                      <div className="alert alert-info mb-4" role="status">
                        Your request is ready in WhatsApp. Press Send there to deliver it. If WhatsApp did not open, <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">open your prepared message</a>.
                      </div>
                    )}
                    {whatsappUrl && errorMessage && (
                      <p className="mb-4"><a href={whatsappUrl} target="_blank" rel="noopener noreferrer">Open your prepared WhatsApp message</a></p>
                    )}

                    <div className="row g-3 mb-3">
                      <div className="col-md-6">
                        <label className="bms-form-label">Your Name *</label>
                        <input
                          type="text"
                          required
                          className="bms-form-input"
                          placeholder="e.g. John Doe"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="bms-form-label">Business Email *</label>
                        <input
                          type="email"
                          required
                          className="bms-form-input"
                          placeholder="john@company.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="row g-3 mb-3">
                      <div className="col-md-6">
                        <label className="bms-form-label">Phone / WhatsApp *</label>
                        <input
                          type="text"
                          required
                          className="bms-form-input"
                          placeholder="+92 331 6996815"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="bms-form-label">Company / Organization Name</label>
                        <input
                          type="text"
                          className="bms-form-input"
                          placeholder="e.g. Alpha Clinic, Tech Media"
                          value={formData.company}
                          onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="row g-3 mb-3">
                      <div className="col-md-6">
                        <label className="bms-form-label">Industry Sector</label>
                        <select
                          className="bms-form-select"
                          value={formData.industry}
                          onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                        >
                          <option value="Healthcare & Medical Centers">Healthcare &amp; Medical Centers</option>
                          <option value="Pharmacies & Retail Businesses">Pharmacies &amp; Retail Businesses</option>
                          <option value="Digital Marketing Agency">Digital Marketing Agency</option>
                          <option value="E-Commerce & Logistics">E-Commerce &amp; Logistics</option>
                          <option value="Educational Institutions">Educational Institutions</option>
                          <option value="Corporate Office">Corporate Office</option>
                          <option value="Service & Maintenance">Service &amp; Maintenance</option>
                          <option value="Startup / Other">Startup / Other</option>
                        </select>
                      </div>
                      <div className="col-md-6">
                        <label className="bms-form-label">Staff / Active Users</label>
                        <select
                          className="bms-form-select"
                          value={formData.staffCount}
                          onChange={(e) => setFormData({ ...formData, staffCount: e.target.value })}
                        >
                          <option value="1-5 staff members">1 - 5 staff members</option>
                          <option value="6-20 staff members">6 - 20 staff members</option>
                          <option value="21-50 staff members">21 - 50 staff members</option>
                          <option value="50+ enterprise staff">50+ enterprise staff</option>
                        </select>
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="bms-form-label">Select Desired Functional Modules</label>
                      <div className="bms-checkbox-grid">
                        {[
                          'Dashboard & Analytics',
                          'Client & CRM Management',
                          'Projects & Task Management',
                          'Finance & Invoice Management',
                          'Inventory & Stock Management',
                          'HR & Team Management',
                          'Administration & RBAC',
                        ].map((modName) => {
                          const isChecked = formData.selectedModules.includes(modName);
                          return (
                            <label key={modName} className="bms-checkbox-label">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleModuleSelection(modName)}
                              />
                              <span>{modName}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mb-3 p-3 bms-ai-addon-box">
                      <label className="bms-checkbox-label" style={{ background: 'transparent', border: 'none', padding: 0 }}>
                        <input
                          type="checkbox"
                          checked={formData.includeAiAddon}
                          onChange={(e) => setFormData({ ...formData, includeAiAddon: e.target.checked })}
                        />
                        <span style={{ fontWeight: 600, color: 'var(--text)' }}>
                          Include AI &amp; Automation Add-On (Smart OCR, auto-notifications, AI reports)
                        </span>
                      </label>
                    </div>

                    <div className="mb-4">
                      <label className="bms-form-label">Project Scope &amp; Specific Challenges</label>
                      <textarea
                        rows="3"
                        className="bms-form-textarea"
                        placeholder="Tell us about your current operational workflow, tools you are replacing, or specific features you need..."
                        value={formData.requirements}
                        onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                      />
                    </div>

                    {/* Honeypot */}
                    <input
                      type="text"
                      name="website"
                      value={formData.website}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      style={{ display: 'none' }}
                      tabIndex="-1"
                      autoComplete="off"
                    />

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="bms-btn-primary w-100 justify-content-center"
                      style={{ padding: '0.95rem' }}
                    >
                      {isSubmitting ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                          Submitting Scope Details...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-paper-plane me-2" aria-hidden="true" />
                          {source === 'server' ? 'Request BMS Architecture Consultation' : 'Continue Consultation on WhatsApp'}
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. BMS Frequently Asked Questions */}
      <section className="py-5 bms-alt-section">
        <div className="container">
          <div className="bms-section-header">
            <span className="bms-section-badge">FAQ</span>
            <h2 className="bms-section-title">Frequently Asked Questions</h2>
            <p className="bms-section-desc">
              Answers regarding development timelines, quotation-based pricing, data ownership, and system customization.
            </p>
          </div>

          <div className="row justify-content-center">
            <div className="col-lg-9">
              <div className="d-flex flex-column gap-3">
                {BMS_FAQS.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={idx}
                      className={`bms-faq-card${isOpen ? ' is-open' : ''}`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          background: 'transparent',
                          border: 'none',
                          padding: '1.25rem 1.4rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '1rem',
                          color: 'var(--text)',
                          fontWeight: 600,
                          fontSize: '1.05rem',
                          cursor: 'pointer',
                        }}
                      >
                        <span>{faq.q}</span>
                        <i
                          className={`fas fa-chevron-${isOpen ? 'up' : 'down'}`}
                          style={{ color: isOpen ? '#22d3ee' : '#8d9bb5', transition: 'transform 0.2s' }}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div style={{ padding: '0 1.4rem 1.35rem', color: 'var(--text-soft)', fontSize: '0.95rem', lineHeight: 1.65 }}>
                          <hr style={{ borderColor: 'rgba(146, 178, 235, 0.15)', margin: '0 0 1rem' }} />
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-5 text-center">
        <div className="container">
          <div className="bms-cta-block">
            <h3 style={{ fontSize: 'clamp(1.6rem, 2.5vw, 2.2rem)', fontWeight: 800, color: 'var(--text)', marginBottom: '0.85rem' }}>
              Transform Your Organization with Tailored Software
            </h3>
            <p style={{ color: 'var(--text-soft)', fontSize: '1.05rem', marginBottom: '1.75rem', maxWidth: '600px', margin: '0 auto 1.75rem' }}>
              Say goodbye to messy spreadsheets and disconnected tools. Build a custom Business Management System with NVC Digital Solutions.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-3">
              <button type="button" onClick={scrollToForm} className="bms-btn-primary">
                <span>Start Your BMS Consultation</span>
                <i className="fas fa-arrow-right" aria-hidden="true" />
              </button>
              <Link to="/booking" className="bms-btn-secondary">
                <i className="fas fa-calendar-alt" aria-hidden="true" />
                <span>Book 1-on-1 Video Strategy Call</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

