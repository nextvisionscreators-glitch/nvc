import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCms } from '../data/CmsContext';
import { api, ApiError } from '../lib/api';
import { useSeo } from '../lib/useSeo';
import Footer from '../components/Footer';
import { trackConversion } from '../utils/analytics';

/**
 * Public appointment booking.
 *
 * Flow: customer picks a service → fills contact + date/time → the request is
 * saved to the API first (that is the authoritative record) → the success
 * screen offers a prefilled WhatsApp message to the business number so the
 * team is notified instantly.
 *
 * The WhatsApp step is deliberately a button rather than an automatic popup:
 * browsers block popups opened after an await, so an auto-open would silently
 * fail and the customer would think nothing happened.
 */

const TIME_SLOTS = [
  '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
];

export default function Booking() {
  const { data } = useCms();
  const general = data?.general || {};
  const services = data?.services || [];

  useSeo({
    title: 'Book an Appointment',
    description: 'Book a consultation with Next Vision Creators. Pick a service, choose a time, and we confirm on WhatsApp.',
    siteName: 'Next Vision Creators',
  });

  const alertNumber = (data?.integrations?.whatsappAlertNumber || general.whatsapp || '923316996815')
    .replace(/[^0-9]/g, '');

  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    name: '', email: '', phone: '',
    service: services[0]?.title || 'General Consultation',
    date: '', preferredTime: TIME_SLOTS[1], notes: '',
    consentGiven: false,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const pending = useRef(false);
  const [failure, setFailure] = useState('');
  const [booked, setBooked] = useState(null);

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    if (failure) setFailure('');
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Please enter a valid email address.';
    if (form.phone.replace(/[^0-9]/g, '').length < 7) next.phone = 'Please enter a reachable phone number.';
    if (!form.service) next.service = 'Please choose a service.';
    if (!form.date) next.date = 'Please choose a date.';
    else if (form.date < today) next.date = 'Please choose today or a later date.';
    if (!form.preferredTime) next.preferredTime = 'Please choose a preferred time.';
    if (!form.consentGiven) next.consentGiven = 'You must accept the privacy policy to proceed.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const whatsappUrl = useMemo(() => {
    if (!booked) return '#';
    const lines = [
      '*New Appointment Booking — NVC*',
      `📌 *Reference:* ${booked.reference}`,
      '',
      `👤 *Name:* ${form.name.trim()}`,
      `📧 *Email:* ${form.email.trim()}`,
      `📱 *Phone:* ${form.phone.trim()}`,
      '',
      `🛠️ *Service:* ${form.service}`,
      `📅 *Date:* ${form.date}`,
      `⏰ *Preferred Time:* ${form.preferredTime}`,
      form.notes.trim() ? `📝 *Notes:* ${form.notes.trim()}` : '',
    ].filter(Boolean);
    return `https://wa.me/${alertNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [booked, form, alertNumber]);

  const submit = async (event) => {
    event.preventDefault();
    if (pending.current || !validate()) return;
    pending.current = true;
    setSubmitting(true);
    setFailure('');
    try {
      const result = await api.post('/api/v1/bookings', { ...form, website: '' });
      trackConversion('booking_submitted');
      setBooked(result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFailure(
        err instanceof ApiError && err.isOffline
          ? 'We could not reach our booking system. Please send your request on WhatsApp instead and we will confirm right away.'
          : (err?.message || 'Your booking could not be saved. Please try again.')
      );
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  };

  const field = (name) => ({
    className: `form-control${errors[name] ? ' is-invalid' : ''}`,
    value: form[name],
    onChange: (e) => set(name, e.target.value),
    id: `booking-${name}`,
  });

  /* ------------------------------------------------------- success state */
  if (booked) {
    return (
      <div className="booking-page page-enter">
        <section className="booking-hero">
          <div className="container" style={{ maxWidth: '720px' }}>
            <div className="glass booking-confirm">
              <div className="booking-tick" aria-hidden="true"><i className="fas fa-check"></i></div>
              <h1 className="booking-title">Appointment requested</h1>
              <p className="booking-sub">
                Thanks {form.name.split(' ')[0]} — your request is saved. Send it on WhatsApp below and our
                team will confirm your slot.
              </p>

              <div className="booking-ref">
                Reference <span>{booked.reference}</span>
              </div>

              <dl className="booking-summary">
                <div><dt>Service</dt><dd>{form.service}</dd></div>
                <div><dt>Date</dt><dd>{form.date}</dd></div>
                <div><dt>Preferred time</dt><dd>{form.preferredTime}</dd></div>
                <div><dt>Contact</dt><dd>{form.phone}</dd></div>
              </dl>

              <div className="d-flex flex-wrap justify-content-center gap-3 mt-4">
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-primary-custom">
                  <i className="fab fa-whatsapp fs-5" aria-hidden="true"></i> Confirm on WhatsApp
                </a>
                <Link to="/" className="btn-outline-custom">Back to home</Link>
              </div>
            </div>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  /* ---------------------------------------------------------- form state */
  return (
    <div className="booking-page page-enter">
      <section className="booking-hero">
        <div className="container" style={{ maxWidth: '980px' }}>
          <div className="text-center mb-5">
            <h1 className="booking-title">Book your consultation</h1>
            <p className="booking-sub">
              Pick a service and a time that suits you. We confirm every booking on WhatsApp,
              usually within a few hours during business hours.
            </p>
          </div>

          <form className="glass booking-card" onSubmit={submit} noValidate>
            <fieldset className="booking-group">
              <legend>1 · Choose a service</legend>
              <div className="booking-services">
                {services.map((service) => {
                  const selected = form.service === service.title;
                  return (
                    <button
                      type="button"
                      key={service.title}
                      className={`booking-service${selected ? ' selected' : ''}`}
                      onClick={() => set('service', service.title)}
                      aria-pressed={selected}
                    >
                      <i className={service.icon} aria-hidden="true"></i>
                      <span>{service.title}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  className={`booking-service${form.service === 'General Consultation' ? ' selected' : ''}`}
                  onClick={() => set('service', 'General Consultation')}
                  aria-pressed={form.service === 'General Consultation'}
                >
                  <i className="fas fa-comments" aria-hidden="true"></i>
                  <span>General Consultation</span>
                </button>
              </div>
              {errors.service && <p className="booking-error">{errors.service}</p>}
            </fieldset>

            <fieldset className="booking-group">
              <legend>2 · When suits you?</legend>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label" htmlFor="booking-date">Date <span className="req">*</span></label>
                  <input type="date" min={today} {...field('date')} />
                  {errors.date && <div className="invalid-feedback d-block">{errors.date}</div>}
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="booking-preferredTime">Preferred time <span className="req">*</span></label>
                  <select
                    id="booking-preferredTime"
                    className="form-select"
                    value={form.preferredTime}
                    onChange={(e) => set('preferredTime', e.target.value)}
                  >
                    {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                  </select>
                </div>
              </div>
              <p className="booking-hint">
                <i className="fas fa-clock me-2" aria-hidden="true"></i>
                Business hours are Mon–Fri 9:00–18:00 and Sat 10:00–16:00 (PKT).
              </p>
            </fieldset>

            <fieldset className="booking-group">
              <legend>3 · Your details</legend>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label" htmlFor="booking-name">Full name <span className="req">*</span></label>
                  <input type="text" autoComplete="name" {...field('name')} />
                  {errors.name && <div className="invalid-feedback d-block">{errors.name}</div>}
                </div>
                <div className="col-md-6">
                  <label className="form-label" htmlFor="booking-phone">WhatsApp / phone <span className="req">*</span></label>
                  <input type="tel" autoComplete="tel" placeholder="+92 331 6996815" {...field('phone')} />
                  {errors.phone && <div className="invalid-feedback d-block">{errors.phone}</div>}
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor="booking-email">Email <span className="req">*</span></label>
                  <input type="email" autoComplete="email" placeholder="you@example.com" {...field('email')} />
                  {errors.email && <div className="invalid-feedback d-block">{errors.email}</div>}
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor="booking-notes">Anything we should know? <span className="opt">optional</span></label>
                  <textarea rows="3" placeholder="Brief, budget, references, or anything else." {...field('notes')} />
                </div>
              </div>
            </fieldset>

            {failure && (
              <div className="alert alert-danger d-flex align-items-start" role="alert">
                <i className="fas fa-triangle-exclamation me-2 mt-1" aria-hidden="true"></i>
                <div>{failure}</div>
              </div>
            )}

            {/* Item 6: GDPR explicit consent */}
            <div className="form-check mb-3">
              <input
                className={`form-check-input${errors.consentGiven ? ' is-invalid' : ''}`}
                type="checkbox"
                id="booking-consent"
                checked={form.consentGiven}
                onChange={(e) => setForm((prev) => ({ ...prev, consentGiven: e.target.checked }))}
              />
              <label className="form-check-label small text-muted" htmlFor="booking-consent">
                I agree to Next Vision Creators using my contact details to manage this booking, as described in the{' '}
                <Link to="/privacy" className="text-info">Privacy Policy</Link>. *
              </label>
              {errors.consentGiven && <div className="invalid-feedback d-block">{errors.consentGiven}</div>}
            </div>

            <button type="submit" className="btn-primary-custom booking-submit" disabled={submitting || !form.consentGiven}>
              {submitting
                ? (<><i className="fas fa-spinner fa-spin me-2" aria-hidden="true"></i> Requesting…</>)
                : (<>Request appointment <i className="fas fa-arrow-right" aria-hidden="true"></i></>)}
            </button>
            <p className="booking-foot">
              No payment is taken now. We confirm your slot on WhatsApp before anything is booked.
            </p>
          </form>
        </div>
      </section>
      <Footer />
    </div>
  );
}
