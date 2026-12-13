import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCms } from '../data/CmsContext';
import { api } from '../lib/api';
import { trackConversion } from '../utils/analytics';

export default function Contact() {
  const { data } = useCms();
  const { general, services } = data;

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    service: '',
    message: '',
    website: '',        // honeypot anti-spam field
    consentGiven: false // explicit GDPR consent
  });

  const [validated, setValidated] = useState(false);
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);
  const [submitStatus, setSubmitStatus] = useState(null); // 'success' | 'partial' | 'error' | null
  const [statusDetail, setStatusDetail] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting.current) return;
    const form = e.currentTarget;

    if (form.checkValidity() === false) {
      e.stopPropagation();
      setValidated(true);
      return;
    }

    submitting.current = true;
    setValidated(true);
    setLoading(true);
    setSubmitStatus(null);

    // Format WhatsApp prefilled message
    const cleanPhone = (general.whatsapp || '923316996815').replace(/[^0-9]/g, '');
    const messageLines = [
      `*New Project Inquiry - Next Vision Creators*`,
      ``,
      `👤 *Name:* ${formData.name.trim()}`,
      `📧 *Email:* ${formData.email.trim()}`,
      `📱 *Phone:* ${formData.phone.trim()}`,
      `💼 *Service:* ${formData.service || 'General Inquiry'}`,
      `📝 *Message:* ${formData.message.trim()}`,
      ``,
      `Sent via nextvisioncreators.com`
    ];
    const encodedMessage = encodeURIComponent(messageLines.join('\n'));
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedMessage}`;

    // Open WhatsApp in a new tab immediately
    try {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (_) {}

    // Parallel attempt to save to backend API / Google Script if configured
    try {
      if (general.googleScriptUrl) {
        fetch(general.googleScriptUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        }).catch(() => {});
      }

      await api.post('/api/v1/contact-messages', { ...formData, website: '' });
      trackConversion('contact_submitted');

      setLoading(false);
      setSubmitStatus('success');
      setFormData({ name: '', email: '', phone: '', service: '', message: '' });
      setValidated(false);
      setTimeout(() => setSubmitStatus(null), 8000);
    } catch (error) {
      setLoading(false);
      // WhatsApp opened, so the enquiry is not lost — but be honest that our
      // own copy did not save rather than reporting a clean success.
      setSubmitStatus('partial');
      setStatusDetail(error?.message || 'Could not reach our server.');
      setTimeout(() => setSubmitStatus(null), 10000);
    } finally {
      submitting.current = false;
    }
  };

  return (
    <section id="contact" className="contact">
      <div className="container">
        <h2 className="section-title">Get In Touch</h2>
        <p className="section-subtitle">Let's start your next digital project today</p>
        
        <div className="row">
          <div className="col-lg-6 mb-5 mb-lg-0">
            <div className="contact-info-card">
              <i className="fas fa-map-marker-alt" aria-hidden="true"></i>
              <div>
                <h4>Our Location</h4>
                <p id="contact-address">{general.address}</p>
              </div>
            </div>
            
            <div className="contact-info-card">
              <i className="fas fa-envelope" aria-hidden="true"></i>
              <div>
                <h4>Email Address</h4>
                <p id="contact-email">
                  <a href={`mailto:${general.email}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {general.email}
                  </a>
                </p>
              </div>
            </div>
            
            <div className="contact-info-card">
              <i className="fas fa-phone-alt" aria-hidden="true"></i>
              <div>
                <h4>Phone Number</h4>
                <p id="contact-phone">
                  <a href={`tel:${general.phone}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {general.phone}
                  </a>
                </p>
              </div>
            </div>
            
            <div className="contact-info-card">
              <i className="fab fa-whatsapp text-success" aria-hidden="true"></i>
              <div>
                <h4>WhatsApp Direct</h4>
                <p id="contact-whatsapp">
                  <a 
                    href={`https://wa.me/${(general.whatsapp || '923316996815').replace(/[^0-9]/g, '')}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    style={{ color: 'inherit', textDecoration: 'none' }}
                  >
                    +{general.whatsapp} (Instant Chat)
                  </a>
                </p>
              </div>
            </div>
            
            <div className="contact-info-card">
              <i className="fas fa-clock" aria-hidden="true"></i>
              <div>
                <h4>Business Hours</h4>
                <p id="contact-hours" dangerouslySetInnerHTML={{ __html: general.hours }}></p>
              </div>
            </div>
            
            <div className="map-container mt-4">
              <iframe
                title="Google Maps Location"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3384.8105073121544!2d74.22557451516147!3d31.966023781224217!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x391f2be8b7762d1b%3A0xc3f58a36c8413b5e!2sKamoke%2C%20Gujranwala%2C%20Punjab%2C%20Pakistan!5e0!3m2!1sen!2s!4v1698293721021!5m2!1sen!2s"
                width="100%"
                height="300"
                style={{ border: 0, borderRadius: '16px' }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            </div>
          </div>
          
          <div className="col-lg-6">
            <div className="contact-form-wrapper">
              <form
                id="contactForm"
                noValidate
                aria-label="Project inquiry contact form"
                className={validated ? 'was-validated' : ''}
                onSubmit={handleSubmit}
              >
                {/* Honeypot: hidden from users, traps bots */}
                <input
                  type="text"
                  name="website"
                  value={formData.website}
                  onChange={handleInputChange}
                  tabIndex={-1}
                  autoComplete="off"
                  style={{ display: 'none' }}
                  aria-hidden="true"
                />

                <div className="mb-3">
                  <label htmlFor="contact-name" className="visually-hidden">Your Full Name (required)</label>
                  <input
                    id="contact-name"
                    type="text"
                    className="form-control"
                    placeholder="Your Name *"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    autoComplete="name"
                  />
                  <div className="invalid-feedback">Please enter your full name.</div>
                </div>
                
                <div className="mb-3">
                  <label htmlFor="contact-email" className="visually-hidden">Email Address (required)</label>
                  <input
                    id="contact-email"
                    type="email"
                    className="form-control"
                    placeholder="Your Email *"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    autoComplete="email"
                  />
                  <div className="invalid-feedback">Please enter a valid email address.</div>
                </div>
                
                <div className="mb-3">
                  <label htmlFor="contact-phone" className="visually-hidden">WhatsApp or Phone Number (required)</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    className="form-control"
                    placeholder="Your WhatsApp / Phone Number *"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                    autoComplete="tel"
                  />
                  <div className="invalid-feedback">Please enter your phone number.</div>
                </div>
                
                <div className="mb-3">
                  <select
                    className="form-select"
                    name="service"
                    value={formData.service}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="" disabled>Select Service Needed *</option>
                    {services.map((srv, idx) => (
                      <option value={srv.title} key={idx}>
                        {srv.title}
                      </option>
                    ))}
                    <option value="Enroll in Academy Course">Enroll in Academy Course</option>
                    <option value="Other Inquiry">Other Inquiry</option>
                  </select>
                  <div className="invalid-feedback">Please select a service.</div>
                </div>
                
                <div className="mb-3">
                  <textarea
                    className="form-control"
                    rows="5"
                    placeholder="Tell us about your project or courses you want to enroll in... *"
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    required
                  ></textarea>
                  <div className="invalid-feedback">Please enter your message.</div>
                </div>
                
                {/* Item 6: Explicit GDPR consent checkbox */}
                <div className="mb-3">
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id="contact-consent"
                      name="consentGiven"
                      checked={formData.consentGiven}
                      onChange={(e) => setFormData((prev) => ({ ...prev, consentGiven: e.target.checked }))}
                      required
                    />
                    <label className="form-check-label small text-muted" htmlFor="contact-consent">
                      I agree to Next Vision Creators collecting and using my contact details to respond to this inquiry, as described in the{' '}
                      <Link to="/privacy" className="text-info">Privacy Policy</Link>. *
                    </label>
                    <div className="invalid-feedback">You must accept the privacy policy to submit this form.</div>
                  </div>
                </div>

                <button
                  type="submit"
                  id="contact-submit-btn"
                  disabled={loading || !formData.consentGiven}
                  className="btn-primary-custom w-100 justify-content-center border-0 py-3"
                  aria-label="Submit inquiry and open WhatsApp chat"
                >
                  {loading ? (
                    <>
                      <i className="fas fa-spinner fa-spin me-2" aria-hidden="true"></i> Connecting to WhatsApp...
                    </>
                  ) : (
                    <>
                      <i className="fab fa-whatsapp me-2 fs-5" aria-hidden="true"></i> Submit &amp; Chat on WhatsApp
                    </>
                  )}
                </button>
              </form>
              
              {submitStatus === 'success' && (
                <div className="alert alert-success mt-3 d-flex align-items-center" role="alert">
                  <i className="fas fa-check-circle me-2 fs-5"></i>
                  <div>
                    <strong>Inquiry Sent!</strong> WhatsApp chat opened with your project details. We will respond shortly!
                  </div>
                </div>
              )}
              {submitStatus === 'partial' && (
                <div className="alert alert-warning mt-3 d-flex align-items-start" role="alert">
                  <i className="fas fa-triangle-exclamation me-2 fs-5 mt-1" aria-hidden="true"></i>
                  <div>
                    <strong>WhatsApp opened with your details.</strong> We could not save a copy on our
                    server{statusDetail ? ` (${statusDetail})` : ''}, so please send the WhatsApp message
                    to make sure it reaches us.
                  </div>
                </div>
              )}
              {submitStatus === 'error' && (
                <div className="alert alert-danger mt-3" role="alert">
                  <i className="fas fa-exclamation-circle me-2"></i> Something went wrong. Please try again or message us directly on WhatsApp.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

