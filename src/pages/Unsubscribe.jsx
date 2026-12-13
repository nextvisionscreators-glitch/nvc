import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useSeo } from '../lib/useSeo';
import Footer from '../components/Footer';
import { api } from '../lib/api';
import '../styles/legal.css';

export default function Unsubscribe() {
  useSeo({
    title: 'Unsubscribe from Communications | Next Vision Creators',
    description: 'Manage your email and messaging preferences or unsubscribe from Next Vision Creators marketing updates.',
    siteName: 'Next Vision Creators',
  });

  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get('email') || '';

  const [email, setEmail] = useState(initialEmail);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // 'success' | 'error'
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  const handleUnsubscribe = async (e) => {
    e.preventDefault();
    if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setResult('error');
      setMessage('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    setResult(null);
    setMessage('');

    try {
      await api.post('/api/v1/unsubscribe', { email: email.trim() });
      setResult('success');
      setMessage(`You have been successfully unsubscribed. ${email.trim()} will no longer receive non-essential marketing emails or promotional messages.`);
    } catch (err) {
      setResult('error');
      setMessage(err?.message || 'Could not process unsubscribe request. Please email nextvisionscreators@gmail.com directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="legal-page-wrapper">
      <div className="container py-5" style={{ paddingTop: '140px', minHeight: '80vh' }}>
        <div className="row justify-content-center">
          <div className="col-lg-7 col-md-9">
            <div className="p-4 p-md-5 rounded-4" style={{ background: 'var(--surface, #0C1120)', border: '1px solid var(--line)' }}>
              <div className="text-center mb-4">
                <span className="badge-compliance mb-3">
                  <i className="fas fa-envelope-open-text me-1" aria-hidden="true"></i> CAN-SPAM &amp; GDPR Opt-Out
                </span>
                <h1 className="h2 font-weight-bold mb-2">Email Subscription Preferences</h1>
                <p className="text-muted small">
                  We respect your inbox. You may unsubscribe from our marketing, promotional, and course announcement emails at any time.
                </p>
              </div>

              {result === 'success' ? (
                <div className="text-center py-4">
                  <div className="text-success mb-3" style={{ fontSize: '3rem' }}>
                    <i className="fas fa-check-circle" aria-hidden="true"></i>
                  </div>
                  <h3 className="h4 mb-2">Unsubscribed Successfully</h3>
                  <p className="text-muted mb-4">{message}</p>
                  <p className="small text-muted mb-4">
                    Please note that essential service transaction receipts (such as invoice links or project access codes) may still be delivered when you actively place orders.
                  </p>
                  <Link to="/" className="btn btn-outline-light">
                    Return to Home
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleUnsubscribe}>
                  {result === 'error' && (
                    <div className="alert alert-danger d-flex align-items-center mb-3" role="alert">
                      <i className="fas fa-exclamation-circle me-2 flex-shrink-0" aria-hidden="true"></i>
                      <div>{message}</div>
                    </div>
                  )}

                  <div className="mb-3">
                    <label htmlFor="unsub-email" className="form-label small text-muted">
                      Your Email Address
                    </label>
                    <input
                      id="unsub-email"
                      type="email"
                      required
                      className="form-control"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="mb-4">
                    <div className="form-check">
                      <input 
                        className="form-check-input" 
                        type="checkbox" 
                        id="unsub-confirm" 
                        defaultChecked 
                        required 
                      />
                      <label className="form-check-label small text-muted" htmlFor="unsub-confirm">
                        Confirm that you wish to opt out of future marketing newsletters, creative advice emails, and course promotions.
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="btn btn-danger w-100 py-2 font-weight-bold"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Processing Opt-Out...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-user-minus me-2" aria-hidden="true"></i> Unsubscribe Me
                      </>
                    )}
                  </button>
                </form>
              )}

              <hr className="my-4 opacity-25" />
              <div className="small text-muted text-center">
                <strong>Sender:</strong> Next Vision Creators &bull; Main GT Road, near Taxi Stand, Kamoke, District Gujranwala, Pakistan.<br />
                Need assistance? Contact our team at <a href="mailto:nextvisionscreators@gmail.com" className="text-info">nextvisionscreators@gmail.com</a>.
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
