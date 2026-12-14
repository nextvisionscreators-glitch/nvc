import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import emailjs from '@emailjs/browser';
import { useCms } from '../data/CmsContext';
import { api } from '../lib/api';
import Footer from '../components/Footer';
import { useSeo } from '../lib/useSeo';

/* ── EmailJS Configuration ───────────────────────────────────────────────────
   Set these in .env (VITE_EMAILJS_SERVICE / _TEMPLATE / _KEY) or in the admin
   Integrations tab. There are deliberately no hard-coded fallbacks: an unset
   value disables email delivery rather than silently using someone else's
   account quota. The request is still saved to the API either way.
   ─────────────────────────────────────────────────────────────────────────── */
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE || '';
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE || '';
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_KEY || '';

const SERVICES_CONFIG = [
  {
    id: 'video',
    title: 'Video Editing',
    icon: 'fas fa-video',
    desc: 'YouTube videos, advertisements, reels, weddings, cinematic & social content.',
    detailKey: 'videoDetails'
  },
  {
    id: 'graphic',
    title: 'Graphic Designing',
    icon: 'fas fa-palette',
    desc: 'Logos, full brand identity, social media kits, banners and premium mockups.',
    detailKey: 'graphicDetails'
  },
  {
    id: 'marketing',
    title: 'Digital Marketing & SEO',
    icon: 'fas fa-chart-line',
    desc: 'Paid ad campaigns (Meta/Google), search optimization, and lead generation.',
    detailKey: 'marketingDetails'
  },
  {
    id: 'youtube',
    title: 'YouTube Automation',
    icon: 'fab fa-youtube',
    desc: 'Channel management, scripting, voiceover, editing, thumbnails & SEO.',
    detailKey: 'youtubeDetails'
  },
  {
    id: 'social',
    title: 'Social Media Management',
    icon: 'fas fa-share-alt',
    desc: 'Multi-platform posting, engagement, organic growth strategy & analytics.',
    detailKey: 'socialDetails'
  },
  {
    id: 'ecommerce',
    title: 'E-Commerce & Amazon',
    icon: 'fas fa-shopping-cart',
    desc: 'Store setup, product listing optimization, PPC advertising & management.',
    detailKey: 'ecommerceDetails'
  },
  {
    id: 'custom',
    title: 'Custom Solution',
    icon: 'fas fa-wand-magic-sparkles',
    desc: 'Bespoke requirements tailored specifically to your unique vision.',
    detailKey: 'customDetails'
  }
];

const BUDGET_OPTIONS = [
  'Under PKR 25,000',
  'PKR 25,000 – 50,000',
  'PKR 50,000 – 100,000',
  'PKR 100,000 – 250,000',
  'PKR 250,000+',
  "I'm not sure — Recommend an option"
];

export default function EstimatePage() {
  const { data: cmsData, source } = useCms();

  useSeo({
    title: 'Request an Estimate',
    description: 'Tell us about your project and get a customised budget estimate from NVC.',
    siteName: 'Next Vision Creators',
  });
  const general = cmsData?.general || {};
  const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');

  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 6;

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Client Info
    fullName: '',
    company: '',
    email: '',
    phone: '',
    country: '',
    language: 'English',

    // Step 2: Selected Services (Array of titles)
    services: ['Video Editing'],

    // Step 3: Project Info
    // NOTE: every default below must match an <option> value exactly, or the
    // browser shows the first option while the form submits this stale string.
    projectName: '',
    projectType: 'One-Time Project',
    startTime: 'ASAP (Within 48 hours)',
    projectDescription: '',

    // Step 4: Conditional Requirements
    videoType: 'YouTube Videos (Long Form)',
    videoQuantity: '5',
    videoDuration: '5–10 minutes',
    videoLevel: 'Professional (Motion graphics, SFX, color grade)',

    graphicType: 'Complete Brand Identity & Guidelines',
    graphicQuantity: '10',
    graphicLevel: 'Professional Agency Grade',

    marketingGoal: 'Generate Qualified Leads',
    targetMarket: 'Pakistan & UAE',
    adBudget: 'PKR 50,000',

    existingChannel: 'Yes, active channel',
    youtubeNiche: 'Tech & Lifestyle',
    youtubeQuantity: '8',

    socialPlatform: 'Instagram + Facebook',
    socialQuantity: '15',

    ecommercePlatform: 'Amazon (FBA / FBM)',
    productQuantity: '20',

    customService: '',

    // Step 5: Budget & Files
    budget: 'PKR 50,000 – 100,000',
    currency: 'PKR (Pakistani Rupee)',
    reference: '',
    fileNames: '',
    additionalInfo: '',

    // Step 6: Confirmation
    termsAccepted: false
  });

  const [validationError, setValidationError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedRequestId, setSubmittedRequestId] = useState(null);
  const [deliveryNote, setDeliveryNote] = useState('');
  const [deliveryFailed, setDeliveryFailed] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError('');
  };

  const toggleService = (title) => {
    setFormData((prev) => {
      const exists = prev.services.includes(title);
      const updated = exists
        ? prev.services.filter((s) => s !== title)
        : [...prev.services, title];
      return { ...prev, services: updated };
    });
    if (validationError) setValidationError('');
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const names = files.map((f) => f.name).join(', ');
      setFormData((prev) => ({ ...prev, fileNames: names }));
    }
  };

  const validateStep = () => {
    if (currentStep === 1) {
      if (!formData.fullName.trim()) return 'Please enter your full name.';
      if (!formData.email.trim()) return 'Please enter your email address.';
      if (!formData.phone.trim()) return 'Please enter your WhatsApp / phone number.';
      if (!formData.country.trim()) return 'Please select your country.';
    }
    if (currentStep === 2) {
      if (formData.services.length === 0) return 'Please select at least one service.';
    }
    if (currentStep === 3) {
      if (!formData.projectDescription.trim()) {
        return 'Please provide a brief description of your project requirements.';
      }
    }
    if (currentStep === 6) {
      if (!formData.termsAccepted) {
        return 'Please check the confirmation box before submitting.';
      }
    }
    return '';
  };

  const handleNext = () => {
    const error = validateStep();
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError('');
    if (currentStep < totalSteps) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 120, behavior: 'smooth' });
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setValidationError('');
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  };

  const generateRequestId = () => {
    const year = new Date().getFullYear();
    const rand = Math.floor(100000 + Math.random() * 900000);
    return `NVC-REQ-${year}-${rand}`;
  };

  const handleSubmit = async () => {
    setLoading(true);
    setValidationError('');
    setDeliveryFailed(false);
    const reqId = generateRequestId();

    // Build a human-readable text body for the email
    const reqDetails = [
      `Request ID: ${reqId}`,
      `Submitted: ${new Date().toLocaleString()}`,
      ``,
      `── CLIENT ─────────────────────────────`,
      `Name:     ${formData.fullName}`,
      `Company:  ${formData.company || 'Individual'}`,
      `Email:    ${formData.email}`,
      `Phone:    ${formData.phone}`,
      `Country:  ${formData.country}`,
      `Language: ${formData.language}`,
      ``,
      `── SERVICES ────────────────────────────`,
      formData.services.join(', '),
      ``,
      `── PROJECT ─────────────────────────────`,
      `Name:       ${formData.projectName || 'N/A'}`,
      `Type:       ${formData.projectType}`,
      `Start:      ${formData.startTime}`,
      `Description:`,
      formData.projectDescription,
      ``,
      `── BUDGET ──────────────────────────────`,
      `Budget:   ${formData.budget}`,
      `Currency: ${formData.currency}`,
      formData.reference ? `Reference: ${formData.reference}` : '',
      formData.additionalInfo ? `\nAdditional Notes:\n${formData.additionalInfo}` : '',
    ].filter(l => l !== undefined).join('\n');

    // 1. Send via EmailJS (primary delivery channel)
    const activeServiceId = cmsData?.integrations?.emailjsServiceId || EMAILJS_SERVICE_ID;
    const activeTemplateId = cmsData?.integrations?.emailjsTemplateId || EMAILJS_TEMPLATE_ID;
    const activePublicKey = cmsData?.integrations?.emailjsPublicKey || EMAILJS_PUBLIC_KEY;
    const targetEmail = cmsData?.integrations?.emailAlertAddress || cmsData?.general?.email || 'nextvisionscreators@gmail.com';

    // Delivery has two independent channels. The request counts as received if
    // EITHER succeeds; we only show success when at least one actually did.
    let emailDelivered = false;
    let apiSaved = false;

    try {
      if (!activeServiceId || !activeTemplateId || !activePublicKey) {
        throw new Error('EmailJS is not configured');
      }
      await emailjs.send(
        activeServiceId,
        activeTemplateId,
        {
          to_email: targetEmail,
          from_name: formData.fullName,
          from_email: formData.email,
          from_phone: formData.phone,
          request_id: reqId,
          services: formData.services.join(', '),
          budget: `${formData.budget} (${formData.currency})`,
          project_name: formData.projectName || 'N/A',
          project_type: formData.projectType,
          start_time: formData.startTime,
          country: formData.country,
          message_body: reqDetails,
          reply_to: formData.email,
        },
        activePublicKey
      );
      emailDelivered = true;
    } catch (emailErr) {
      console.warn('EmailJS delivery failed:', emailErr?.message || emailErr);
    }

    // The static Vercel deployment has no lead API. Avoid a request that would
    // return the app's HTML page instead of storing the lead.
    if (source === 'server') {
      try {
        await api.post('/api/v1/leads', {
          name: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          message: formData.projectDescription,
          service: formData.services.join(', '),
          projectType: formData.projectType,
          budgetRange: `${formData.budget} (${formData.currency})`,
          timeline: formData.startTime,
          website: '',
        });
        apiSaved = true;
      } catch (apiErr) {
        console.warn('Lead API save failed:', apiErr?.message || apiErr);
      }
    }

    setLoading(false);

    if (emailDelivered || apiSaved) {
      setSubmittedRequestId(reqId);
      setDeliveryNote(
        apiSaved && emailDelivered ? ''
          : apiSaved ? 'Saved to our system. Email confirmation is unavailable right now.'
            : 'Sent by email. Our system copy could not be saved — please keep your request ID.'
      );
      window.scrollTo({ top: 100, behavior: 'smooth' });
    } else {
      // Nothing got through. Offer a manual delivery path without claiming receipt.
      setDeliveryFailed(true);
      setValidationError(
        'Your request has not been sent yet. Continue on WhatsApp and tap Send to deliver your project brief.'
      );
    }
  };

  // Build a mailto: fallback URL so the user can also email manually
  const getMailtoUrl = () => {
    const subject = encodeURIComponent(
      `New NVC Budget Estimate Request — ${submittedRequestId || 'NVC-REQ'}`
    );
    const lines = [
      `Request ID: ${submittedRequestId || 'NVC-REQ'}`,
      ``,
      `Name: ${formData.fullName}`,
      `Company: ${formData.company || 'N/A'}`,
      `Email: ${formData.email}`,
      `Phone: ${formData.phone}`,
      `Country: ${formData.country}`,
      ``,
      `Services: ${formData.services.join(', ')}`,
      `Budget: ${formData.budget} (${formData.currency})`,
      `Project Type: ${formData.projectType}`,
      `Start: ${formData.startTime}`,
      ``,
      `Project Description:`,
      formData.projectDescription,
      formData.additionalInfo ? `\nAdditional Notes:\n${formData.additionalInfo}` : '',
    ].filter(Boolean).join('\n');
    const body = encodeURIComponent(lines);
    return `mailto:nextvisionscreators@gmail.com?subject=${subject}&body=${body}`;
  };

  const getWhatsAppEstimateUrl = () => {
    const lines = [
      `*New NVC Estimated Budget Request*`,
      `📌 *Request ID:* ${submittedRequestId || 'NVC-ESTIMATE'}`,
      ``,
      `👤 *Client Name:* ${formData.fullName}`,
      `🏢 *Company:* ${formData.company || 'N/A'}`,
      `📧 *Email:* ${formData.email}`,
      `📱 *Phone / WhatsApp:* ${formData.phone}`,
      `🌍 *Country:* ${formData.country}`,
      ``,
      `🛠️ *Selected Services:* ${formData.services.join(', ')}`,
      `🎯 *Project Type:* ${formData.projectType}`,
      `⏰ *Target Start:* ${formData.startTime}`,
      `💰 *Expected Budget:* ${formData.budget} (${formData.currency})`,
      ``,
      `📝 *Project Description:*`,
      formData.projectDescription,
      formData.reference ? `🔗 *Reference:* ${formData.reference}` : '',
      formData.additionalInfo ? `💡 *Additional Notes:* ${formData.additionalInfo}` : '',
      ``,
      `Please reply with an estimated proposal.`
    ].filter(Boolean);

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const progressPercent = Math.round((currentStep / totalSteps) * 100);

  return (
    <div className="estimate-page-wrapper">
      <section className="estimate-page-section">
        <div className="estimate-container">
        {/* Intro */}
        <div className="estimate-header-intro">
          <span className="estimate-eyebrow">Next Vision Creators</span>
          <h1 className="estimate-main-title">Request Your Estimated Budget</h1>
          <p className="estimate-intro-p">
            Tell us about your project, select the services you need, and our agency will prepare
            a customized estimated proposal tailored to your vision.
          </p>
        </div>

        {/* Card Form */}
        <div className="estimate-card">
          {!submittedRequestId ? (
            <>
              {/* Progress Bar Area */}
              <div className="estimate-progress-bar-area">
                <div className="estimate-progress-top">
                  <span className="estimate-progress-label">
                    Step {currentStep} of {totalSteps}
                  </span>
                  <span className="estimate-progress-percent">
                    {progressPercent}% Completed
                  </span>
                </div>

                <div className="estimate-progress-track">
                  <div
                    className="estimate-progress-fill"
                    style={{ width: `${progressPercent}%` }}
                  ></div>
                </div>

                <div className="estimate-steps-dots">
                  {[1, 2, 3, 4, 5, 6].map((num) => (
                    <div
                      key={num}
                      className={`estimate-step-dot ${currentStep === num
                          ? 'active'
                          : currentStep > num
                            ? 'completed'
                            : ''
                        }`}
                      onClick={() => {
                        if (num < currentStep) setCurrentStep(num);
                      }}
                      title={`Step ${num}`}
                    >
                      {num < currentStep ? '✓' : num}
                    </div>
                  ))}
                </div>
              </div>

              {/* Form Body */}
              <div className="estimate-form-body">
                {/* STEP 1: CLIENT INFORMATION */}
                {currentStep === 1 && (
                  <div>
                    <div className="estimate-step-header">
                      <div className="estimate-step-num">01 — Client Information</div>
                      <h2 className="estimate-step-title">Let's Start Your Project</h2>
                      <p className="estimate-step-subtitle">
                        Tell us a little about yourself, your brand, and how to reach you.
                      </p>
                    </div>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          Full Name <span className="text-danger">*</span>
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Alex Morgan"
                          value={formData.fullName}
                          onChange={(e) => handleInputChange('fullName', e.target.value)}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          Business / Brand Name
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Your company or channel name"
                          value={formData.company}
                          onChange={(e) => handleInputChange('company', e.target.value)}
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          Email Address <span className="text-danger">*</span>
                        </label>
                        <input
                          type="email"
                          className="form-control"
                          placeholder="you@example.com"
                          value={formData.email}
                          onChange={(e) => handleInputChange('email', e.target.value)}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          WhatsApp / Phone Number <span className="text-danger">*</span>
                        </label>
                        <input
                          type="tel"
                          className="form-control"
                          placeholder="+1 202 555 0148"
                          value={formData.phone}
                          onChange={(e) => handleInputChange('phone', e.target.value)}
                          required
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          Country <span className="text-danger">*</span>
                        </label>
                        <select
                          className="form-select"
                          value={formData.country}
                          onChange={(e) => handleInputChange('country', e.target.value)}
                        >
                          <option value="" disabled>Select your country</option>
                          <option>Pakistan</option>
                          <option>United Arab Emirates</option>
                          <option>Saudi Arabia</option>
                          <option>United Kingdom</option>
                          <option>United States</option>
                          <option>Canada</option>
                          <option>Australia</option>
                          <option>Germany</option>
                          <option>Finland</option>
                          <option>Türkiye</option>
                          <option>Other</option>
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          Preferred Communication Language
                        </label>
                        <select
                          className="form-select"
                          value={formData.language}
                          onChange={(e) => handleInputChange('language', e.target.value)}
                        >
                          <option>English</option>
                          <option>Urdu</option>
                          <option>Roman Urdu</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: SERVICES SELECTION */}
                {currentStep === 2 && (
                  <div>
                    <div className="estimate-step-header">
                      <div className="estimate-step-num">02 — Service Selection</div>
                      <h2 className="estimate-step-title">What Do You Need?</h2>
                      <p className="estimate-step-subtitle">
                        Select one or multiple services you'd like an estimated budget for.
                      </p>
                    </div>

                    <div className="estimate-service-grid">
                      {SERVICES_CONFIG.map((srv) => {
                        const isSelected = formData.services.includes(srv.title);
                        return (
                          <div
                            key={srv.id}
                            className={`estimate-service-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => toggleService(srv.title)}
                          >
                            <div className="estimate-service-icon">
                              <i className={srv.icon}></i>
                            </div>
                            <div className="estimate-service-title">
                              <span>{srv.title}</span>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => { }}
                                style={{ accentColor: '#ef4444' }}
                              />
                            </div>
                            <div className="estimate-service-desc">{srv.desc}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* STEP 3: PROJECT DETAILS */}
                {currentStep === 3 && (
                  <div>
                    <div className="estimate-step-header">
                      <div className="estimate-step-num">03 — Project Details</div>
                      <h2 className="estimate-step-title">Tell Us About Your Vision</h2>
                      <p className="estimate-step-subtitle">
                        Give us the core details, timelines, and scope of what you are aiming to build.
                      </p>
                    </div>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          Project / Campaign Name
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. YouTube Channel Rebrand 2026"
                          value={formData.projectName}
                          onChange={(e) => handleInputChange('projectName', e.target.value)}
                        />
                      </div>

                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          Project Type
                        </label>
                        <select
                          className="form-select"
                          value={formData.projectType}
                          onChange={(e) => handleInputChange('projectType', e.target.value)}
                        >
                          <option>One-Time Project</option>
                          <option>Monthly Retainer / Ongoing</option>
                          <option>Long-Term Partnership</option>
                          <option>Not Sure Yet</option>
                        </select>
                      </div>

                      <div className="col-md-12">
                        <label className="form-label text-secondary small fw-bold">
                          When Do You Want To Start?
                        </label>
                        <select
                          className="form-select"
                          value={formData.startTime}
                          onChange={(e) => handleInputChange('startTime', e.target.value)}
                        >
                          <option>ASAP (Within 48 hours)</option>
                          <option>Within 1 Week</option>
                          <option>Within 2–4 Weeks</option>
                          <option>Within 1–3 Months</option>
                          <option>Flexible / Exploring options</option>
                        </select>
                      </div>

                      <div className="col-md-12">
                        <label className="form-label text-secondary small fw-bold">
                          What exactly do you need? <span className="text-danger">*</span>
                        </label>
                        <textarea
                          className="form-control"
                          rows="5"
                          placeholder="Describe your project goals, expectations, brand style, and any specific deliverables required..."
                          value={formData.projectDescription}
                          onChange={(e) => handleInputChange('projectDescription', e.target.value)}
                          required
                        ></textarea>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: SERVICE SPECIFIC REQUIREMENTS */}
                {currentStep === 4 && (
                  <div>
                    <div className="estimate-step-header">
                      <div className="estimate-step-num">04 — Scope & Specifications</div>
                      <h2 className="estimate-step-title">Specific Requirements</h2>
                      <p className="estimate-step-subtitle">
                        Fine-tune the deliverables for each of your selected services.
                      </p>
                    </div>

                    {/* Video Requirements */}
                    {formData.services.includes('Video Editing') && (
                      <div className="estimate-conditional-box">
                        <h4 className="estimate-conditional-title">
                          <i className="fas fa-video text-danger"></i> Video Editing Specifications
                        </h4>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Content Type</label>
                            <select
                              className="form-select"
                              value={formData.videoType}
                              onChange={(e) => handleInputChange('videoType', e.target.value)}
                            >
                              <option>YouTube Videos (Long Form)</option>
                              <option>YouTube Shorts / Instagram Reels / TikToks</option>
                              <option>Commercial Advertisements / Promo</option>
                              <option>Wedding / Event Highlights</option>
                              <option>Corporate / Documentary / Short Film</option>
                              <option>Podcast Audio & Video Cut</option>
                            </select>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Number of Videos</label>
                            <input
                              type="number"
                              min="1"
                              className="form-control"
                              value={formData.videoQuantity}
                              onChange={(e) => handleInputChange('videoQuantity', e.target.value)}
                            />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Average Video Duration</label>
                            <select
                              className="form-select"
                              value={formData.videoDuration}
                              onChange={(e) => handleInputChange('videoDuration', e.target.value)}
                            >
                              <option>Under 1 minute (Shorts/Reels)</option>
                              <option>1–5 minutes</option>
                              <option>5–10 minutes</option>
                              <option>10–20 minutes</option>
                              <option>20+ minutes</option>
                            </select>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Editing Level</label>
                            <select
                              className="form-select"
                              value={formData.videoLevel}
                              onChange={(e) => handleInputChange('videoLevel', e.target.value)}
                            >
                              <option>Basic (Cuts, subtitles, simple music)</option>
                              <option>Professional (Motion graphics, SFX, color grade)</option>
                              <option>Premium / High-End Cinematic</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Graphic Requirements */}
                    {formData.services.includes('Graphic Designing') && (
                      <div className="estimate-conditional-box">
                        <h4 className="estimate-conditional-title">
                          <i className="fas fa-palette text-danger"></i> Graphic Designing Specifications
                        </h4>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Design Type</label>
                            <select
                              className="form-select"
                              value={formData.graphicType}
                              onChange={(e) => handleInputChange('graphicType', e.target.value)}
                            >
                              <option>Logo & Iconography</option>
                              <option>Complete Brand Identity & Guidelines</option>
                              <option>Social Media Creatives & Ads</option>
                              <option>YouTube Thumbnails Pack</option>
                              <option>Posters, Banners & Flyers</option>
                              <option>Product Mockups & Packaging</option>
                            </select>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Number of Creatives</label>
                            <input
                              type="number"
                              min="1"
                              className="form-control"
                              value={formData.graphicQuantity}
                              onChange={(e) => handleInputChange('graphicQuantity', e.target.value)}
                            />
                          </div>
                          <div className="col-md-12">
                            <label className="form-label text-secondary small">Design Fidelity</label>
                            <select
                              className="form-select"
                              value={formData.graphicLevel}
                              onChange={(e) => handleInputChange('graphicLevel', e.target.value)}
                            >
                              <option>Standard / Clean</option>
                              <option>Professional Agency Grade</option>
                              <option>Premium Luxury Custom Artwork</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Marketing Requirements */}
                    {formData.services.includes('Digital Marketing & SEO') && (
                      <div className="estimate-conditional-box">
                        <h4 className="estimate-conditional-title">
                          <i className="fas fa-chart-line text-danger"></i> Digital Marketing & SEO
                        </h4>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Primary Campaign Goal</label>
                            <select
                              className="form-select"
                              value={formData.marketingGoal}
                              onChange={(e) => handleInputChange('marketingGoal', e.target.value)}
                            >
                              <option>Generate Qualified Leads</option>
                              <option>E-Commerce Sales & Conversions</option>
                              <option>Brand Awareness & Reach</option>
                              <option>Organic Search Ranking (SEO)</option>
                              <option>Social Following & Engagement</option>
                            </select>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Target Market / Location</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="e.g. Pakistan, UAE, USA"
                              value={formData.targetMarket}
                              onChange={(e) => handleInputChange('targetMarket', e.target.value)}
                            />
                          </div>
                          <div className="col-md-12">
                            <label className="form-label text-secondary small">Estimated Monthly Ad Spend</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="e.g. PKR 100,000 or $500/mo"
                              value={formData.adBudget}
                              onChange={(e) => handleInputChange('adBudget', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* YouTube Automation */}
                    {formData.services.includes('YouTube Automation') && (
                      <div className="estimate-conditional-box">
                        <h4 className="estimate-conditional-title">
                          <i className="fab fa-youtube text-danger"></i> YouTube Automation
                        </h4>
                        <div className="row g-3">
                          <div className="col-md-4">
                            <label className="form-label text-secondary small">Existing Channel?</label>
                            <select
                              className="form-select"
                              value={formData.existingChannel}
                              onChange={(e) => handleInputChange('existingChannel', e.target.value)}
                            >
                              <option>Yes, active channel</option>
                              <option>No, starting from scratch</option>
                            </select>
                          </div>
                          <div className="col-md-4">
                            <label className="form-label text-secondary small">Target Niche</label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="e.g. Tech, Finance, AI"
                              value={formData.youtubeNiche}
                              onChange={(e) => handleInputChange('youtubeNiche', e.target.value)}
                            />
                          </div>
                          <div className="col-md-4">
                            <label className="form-label text-secondary small">Videos Per Month</label>
                            <input
                              type="number"
                              min="1"
                              className="form-control"
                              value={formData.youtubeQuantity}
                              onChange={(e) => handleInputChange('youtubeQuantity', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Social Media */}
                    {formData.services.includes('Social Media Management') && (
                      <div className="estimate-conditional-box">
                        <h4 className="estimate-conditional-title">
                          <i className="fas fa-share-alt text-danger"></i> Social Media Management
                        </h4>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Main Platforms</label>
                            <select
                              className="form-select"
                              value={formData.socialPlatform}
                              onChange={(e) => handleInputChange('socialPlatform', e.target.value)}
                            >
                              <option>Instagram + Facebook</option>
                              <option>TikTok + Instagram Reels</option>
                              <option>LinkedIn (B2B)</option>
                              <option>All Major Platforms</option>
                            </select>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Posts / Month</label>
                            <input
                              type="number"
                              min="1"
                              className="form-control"
                              value={formData.socialQuantity}
                              onChange={(e) => handleInputChange('socialQuantity', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* E-Commerce */}
                    {formData.services.includes('E-Commerce & Amazon') && (
                      <div className="estimate-conditional-box">
                        <h4 className="estimate-conditional-title">
                          <i className="fas fa-shopping-cart text-danger"></i> E-Commerce & Amazon
                        </h4>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Platform</label>
                            <select
                              className="form-select"
                              value={formData.ecommercePlatform}
                              onChange={(e) => handleInputChange('ecommercePlatform', e.target.value)}
                            >
                              <option>Amazon (FBA / FBM)</option>
                              <option>Shopify Custom Store</option>
                              <option>WooCommerce / WordPress</option>
                              <option>Daraz / Local Marketplace</option>
                              <option>Multi-Store</option>
                            </select>
                          </div>
                          <div className="col-md-6">
                            <label className="form-label text-secondary small">Product SKUs</label>
                            <input
                              type="number"
                              min="1"
                              className="form-control"
                              value={formData.productQuantity}
                              onChange={(e) => handleInputChange('productQuantity', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Custom */}
                    {formData.services.includes('Custom Solution') && (
                      <div className="estimate-conditional-box">
                        <h4 className="estimate-conditional-title">
                          <i className="fas fa-wand-magic-sparkles text-danger"></i> Custom Solution Details
                        </h4>
                        <textarea
                          className="form-control"
                          rows="4"
                          placeholder="Describe your custom service requirements in detail..."
                          value={formData.customService}
                          onChange={(e) => handleInputChange('customService', e.target.value)}
                        ></textarea>
                      </div>
                    )}
                  </div>
                )}

                {/* STEP 5: BUDGET & REFERENCES */}
                {currentStep === 5 && (
                  <div>
                    <div className="estimate-step-header">
                      <div className="estimate-step-num">05 — Budget & References</div>
                      <h2 className="estimate-step-title">Your Investment Range</h2>
                      <p className="estimate-step-subtitle">
                        Selecting a budget tier helps us propose the best balance of scale, speed, and deliverables.
                      </p>
                    </div>

                    <div className="mb-4">
                      <label className="form-label text-secondary small fw-bold mb-3">
                        Expected Budget Range
                      </label>
                      <div className="estimate-budget-grid">
                        {BUDGET_OPTIONS.map((opt, i) => (
                          <div
                            key={i}
                            className={`estimate-budget-card ${formData.budget === opt ? 'selected' : ''
                              }`}
                            onClick={() => handleInputChange('budget', opt)}
                          >
                            <i className={`far ${formData.budget === opt ? 'fa-check-circle text-danger' : 'fa-circle text-muted'}`}></i>
                            <span>{opt}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="row g-3 mb-4">
                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          Preferred Currency
                        </label>
                        <select
                          className="form-select"
                          value={formData.currency}
                          onChange={(e) => handleInputChange('currency', e.target.value)}
                        >
                          <option>PKR (Pakistani Rupee)</option>
                          <option>USD ($ United States)</option>
                          <option>AED (UAE Dirham)</option>
                          <option>SAR (Saudi Riyal)</option>
                          <option>GBP (£ British Pound)</option>
                          <option>EUR (€ Euro)</option>
                        </select>
                      </div>

                      <div className="col-md-6">
                        <label className="form-label text-secondary small fw-bold">
                          Inspiration / Reference Link
                        </label>
                        <input
                          type="url"
                          className="form-control"
                          placeholder="https://youtube.com/... or https://behance.net/..."
                          value={formData.reference}
                          onChange={(e) => handleInputChange('reference', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="form-label text-secondary small fw-bold">
                        Upload Project Assets / Brief (Optional)
                      </label>
                      <label className="estimate-upload-box">
                        <input
                          type="file"
                          multiple
                          className="d-none"
                          onChange={handleFileUpload}
                        />
                        <div className="fs-2 text-danger mb-2">
                          <i className="fas fa-cloud-arrow-up"></i>
                        </div>
                        <strong className="d-block" style={{ color: 'var(--nvc-text)' }}>Click or tap to upload reference files</strong>
                        <p className="text-secondary small mb-0">
                          Supports briefs, images, video references, or PDF guidelines.
                        </p>
                      </label>
                      {formData.fileNames && (
                        <p className="text-danger small mt-2">
                          <i className="fas fa-paperclip me-1"></i> Selected: {formData.fileNames}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="form-label text-secondary small fw-bold">
                        Anything Else We Should Know?
                      </label>
                      <textarea
                        className="form-control"
                        rows="3"
                        placeholder="Additional expectations, deadlines, tone of voice, or special preferences..."
                        value={formData.additionalInfo}
                        onChange={(e) => handleInputChange('additionalInfo', e.target.value)}
                      ></textarea>
                    </div>
                  </div>
                )}

                {/* STEP 6: REVIEW & SUBMIT */}
                {currentStep === 6 && (
                  <div>
                    <div className="estimate-step-header">
                      <div className="estimate-step-num">06 — Review & Submit</div>
                      <h2 className="estimate-step-title">Review Your Estimate Request</h2>
                      <p className="estimate-step-subtitle">
                        Please verify your information before sending your project brief to the NVC team.
                      </p>
                    </div>

                    <div className="estimate-review-card">
                      <div className="estimate-review-header">
                        <i className="fas fa-user-check"></i> Client & Contact Details
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Full Name</span>
                        <span className="estimate-review-val">{formData.fullName || '—'}</span>
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Company / Brand</span>
                        <span className="estimate-review-val">{formData.company || 'Individual / Personal'}</span>
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Email Address</span>
                        <span className="estimate-review-val">{formData.email || '—'}</span>
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">WhatsApp / Phone</span>
                        <span className="estimate-review-val">{formData.phone || '—'}</span>
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Location / Country</span>
                        <span className="estimate-review-val">{formData.country}</span>
                      </div>
                    </div>

                    <div className="estimate-review-card">
                      <div className="estimate-review-header">
                        <i className="fas fa-layer-group"></i> Project & Services
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Selected Services</span>
                        <span className="estimate-review-val text-danger">
                          {formData.services.join(', ')}
                        </span>
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Project Name</span>
                        <span className="estimate-review-val">{formData.projectName || 'Not Specified'}</span>
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Project Type</span>
                        <span className="estimate-review-val">{formData.projectType}</span>
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Start Timeline</span>
                        <span className="estimate-review-val">{formData.startTime}</span>
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Summary Brief</span>
                        <span className="estimate-review-val">{formData.projectDescription}</span>
                      </div>
                    </div>

                    <div className="estimate-review-card">
                      <div className="estimate-review-header">
                        <i className="fas fa-coins"></i> Budget & Delivery
                      </div>
                      <div className="estimate-review-row">
                        <span className="estimate-review-label">Target Investment</span>
                        <span className="estimate-review-val text-success">
                          {formData.budget} ({formData.currency})
                        </span>
                      </div>
                      {formData.reference && (
                        <div className="estimate-review-row">
                          <span className="estimate-review-label">Reference</span>
                          <span className="estimate-review-val">{formData.reference}</span>
                        </div>
                      )}
                      {formData.fileNames && (
                        <div className="estimate-review-row">
                          <span className="estimate-review-label">Attachments</span>
                          <span className="estimate-review-val">{formData.fileNames}</span>
                        </div>
                      )}
                    </div>

                    <div className="form-check my-4">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        id="termsCheck"
                        checked={formData.termsAccepted}
                        onChange={(e) => handleInputChange('termsAccepted', e.target.checked)}
                        style={{ accentColor: '#ef4444' }}
                      />
                      <label className="form-check-label text-secondary small" htmlFor="termsCheck">
                        I confirm that the provided information is accurate and understand that this is an
                        estimated budget request shared through the selected contact method.
                        Final pricing is confirmed upon formal project scope agreement.
                      </label>
                    </div>
                  </div>
                )}

                {/* Validation Error Message */}
                {validationError && (
                  <div className={`alert ${deliveryFailed ? 'alert-info' : 'alert-danger'} py-2 px-3 small my-3 d-flex align-items-center`}>
                    <i className={`fas ${deliveryFailed ? 'fa-circle-info' : 'fa-exclamation-circle'} me-2 fs-6`}></i>
                    <div>{validationError}</div>
                  </div>
                )}
                {deliveryFailed && (
                  <a
                    href={getWhatsAppEstimateUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary-custom d-inline-flex align-items-center gap-2 mb-3"
                  >
                    <i className="fab fa-whatsapp" aria-hidden="true" /> Continue on WhatsApp
                  </a>
                )}

                {/* Navigation Buttons */}
                <div className="estimate-nav-btns">
                  {currentStep > 1 ? (
                    <button
                      type="button"
                      className="btn btn-outline-custom"
                      onClick={handleBack}
                    >
                      ← Back
                    </button>
                  ) : (
                    <div></div>
                  )}

                  <button
                    type="button"
                    className="btn-primary-custom"
                    onClick={handleNext}
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <i className="fas fa-spinner fa-spin me-2"></i> Submitting Request...
                      </>
                    ) : currentStep === totalSteps ? (
                      <>
                        Submit Estimate Request <i className="fas fa-paper-plane ms-2"></i>
                      </>
                    ) : (
                      <>
                        Continue →
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* SUCCESS STATE */
            <div className="estimate-success-area">
              <div className="estimate-success-badge-icon">
                <i className="fas fa-check"></i>
              </div>

              <h2 className="fw-bold mb-2" style={{ color: 'var(--nvc-text)' }}>Estimate Request Received!</h2>
              <p className="text-secondary mx-auto" style={{ maxWidth: '580px', lineHeight: 1.7 }}>
                Thank you, <strong>{formData.fullName}</strong>! Your detailed project requirements have been
                sent to <strong style={{ color: '#ef4444' }}>nextvisionscreators@gmail.com</strong>.
                Our team will review your brief and prepare a customized estimated proposal for you.
              </p>

              <div className="estimate-req-code-box">
                Request ID: <span>{submittedRequestId}</span>
              </div>

              {deliveryNote && (
                <div className="alert alert-warning mx-auto mt-3 py-2 px-3 small" style={{ maxWidth: '560px' }} role="status">
                  <i className="fas fa-circle-info me-2" aria-hidden="true"></i>{deliveryNote}
                </div>
              )}

              {/* Action buttons */}
              <div className="d-flex justify-content-center gap-3 flex-wrap mt-4">
                <a
                  href={getWhatsAppEstimateUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary-custom d-inline-flex align-items-center gap-2"
                >
                  <i className="fab fa-whatsapp fs-5"></i> Discuss on WhatsApp
                </a>

                <a
                  href={getMailtoUrl()}
                  className="btn btn-outline-custom d-inline-flex align-items-center gap-2"
                  title="Open email client to send your brief"
                >
                  <i className="fas fa-envelope me-1"></i> Send via Email
                </a>

                <Link to="/" className="btn btn-outline-secondary">
                  Return to Home
                </Link>

                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => {
                    setSubmittedRequestId(null);
                    setCurrentStep(1);
                  }}
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>

    <Footer onNavigate={() => { }} />
  </div>
);
}
